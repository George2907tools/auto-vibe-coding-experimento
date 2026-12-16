// Sintetizador minimo y determinista: osciladores, ruido con semilla, envolventes, filtros de un polo y mezcla
// CIRCULAR (lo que sobrepasa el final continua en el inicio, asi el bucle de la musica no tiene costura).
export const SR = 22050;
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const db = (v) => 20 * Math.log10(Math.max(v, 1e-9));
export const lineal = (d) => 10 ** (d / 20);
export const muestras = (seg) => Math.round(seg * SR);

/** RNG mulberry32 en [-1,1]. */
export function ruido(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

export const ONDAS = {
  seno: (f) => Math.sin(2 * Math.PI * f),
  triangulo: (f) => 1 - 4 * Math.abs(f - Math.floor(f + 0.5)),
  sierra: (f) => 2 * (f - Math.floor(f + 0.5)),
  cuadrada: (f) => (f - Math.floor(f) < 0.5 ? 1 : -1),
  pulso: (f) => (f - Math.floor(f) < 0.25 ? 1.5 : -0.5),
};

/**
 * Tono de `dur` segundos. `frec` es numero o funcion(t). Envolvente: ataque lineal `a`, caida exponencial `tau`
 * (opcional) y relajacion lineal `r` al final (siempre termina en 0, sin clics).
 */
export function tono({ dur, frec, onda = 'seno', a = 0.004, r = 0.02, tau = 0, vol = 1, vib = 0, vibF = 5.5 }) {
  const n = muestras(dur), out = new Float64Array(n), f = typeof frec === 'function' ? frec : () => frec, w = ONDAS[onda];
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / a) * Math.min(1, (n - 1 - i) / SR / r) * (tau ? Math.exp(-t / tau) : 1);
    out[i] = w(p) * env * vol;
    p += (f(t) * (1 + (vib ? vib * Math.min(1, t / 0.25) * Math.sin(2 * Math.PI * vibF * t) : 0))) / SR;
  }
  return out;
}

export function soplo({ dur, semilla, a = 0.001, r = 0.01, tau = 0, vol = 1 }) {
  const n = muestras(dur), out = new Float64Array(n), z = ruido(semilla);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = z() * Math.min(1, t / a) * Math.min(1, (n - 1 - i) / SR / r) * (tau ? Math.exp(-t / tau) : 1) * vol;
  }
  return out;
}

export function pasaBajos(x, corte) {
  const k = 1 - Math.exp((-2 * Math.PI * corte) / SR), out = new Float64Array(x.length);
  let y = 0;
  for (let i = 0; i < x.length; i++) out[i] = y += k * (x[i] - y);
  return out;
}

export function pasaAltos(x, corte) {
  const bajo = pasaBajos(x, corte);
  return x.map((v, i) => v - bajo[i]);
}

/** Suma `senal` en `buf` a partir de `inicio` (muestras); con `circular` la cola continua al principio. */
export function mezclar(buf, senal, inicio, gan = 1, circular = false) {
  const n = buf.length;
  for (let i = 0; i < senal.length; i++) {
    let k = inicio + i;
    if (k >= n) {
      if (!circular) break;
      k %= n;
    }
    buf[k] += senal[i] * gan;
  }
  return buf;
}

export function pico(x) {
  let m = 0;
  for (const v of x) if (Math.abs(v) > m) m = Math.abs(v);
  return m;
}

export function rms(x, desde = 0, hasta = x.length) {
  let s = 0;
  for (let i = desde; i < hasta; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, hasta - desde));
}

/** Limitador suave sin estado (no rompe bucles): lineal hasta `codo`, despues tiende a `techo`. */
export function limitar(x, techo, codo = techo * 0.7) {
  const m = techo - codo;
  return x.map((v) => (Math.abs(v) <= codo ? v : Math.sign(v) * (codo + m * Math.tanh((Math.abs(v) - codo) / m))));
}

export const normalizarPico = (x, objetivo) => { const g = objetivo / (pico(x) || 1); return x.map((v) => v * g); };

/** Ajusta el RMS al objetivo y limita los picos a `techo`. Repite porque limitar baja un poco el RMS. */
export function normalizarRMS(x, objetivo, techo) {
  let out = x;
  for (let i = 0; i < 4; i++) {
    const g = objetivo / (rms(out) || 1);
    out = limitar(out.map((v) => v * g), techo);
  }
  return out;
}
