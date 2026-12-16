// Genera todos los sonidos y la música de RUDOS por síntesis (determinista, CC0).
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { codificarWAV } from './lib/wav.js';

const SR = 22050;
const SALIDA = fileURLToPath(new URL('../assets/audio/', import.meta.url));

function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ONDAS = {
  seno: (f) => Math.sin(2 * Math.PI * f),
  cuadrada: (f) => (f % 1 < 0.5 ? 0.6 : -0.6),
  pulso: (f) => (f % 1 < 0.25 ? 0.6 : -0.2),
  triangulo: (f) => 1 - 4 * Math.abs((f % 1) - 0.5),
  sierra: (f) => 2 * (f % 1) - 1,
};

// Suma una voz en `pista`. Con `circular`, la cola que pasa del final vuelve al inicio.
function voz(pista, o) {
  const {
    inicio = 0, dur, vol = 0.3, onda = 'seno', f0 = 440, f1 = f0, ataque = 0.004,
    caida = 0, ruido = 0, pasaBajos = 1, pasaAltos = 0, semilla = 1, vibrato = 0,
    soltar = 0.01, circular = false,
  } = o;
  const r = azar(semilla), n = Math.round(dur * SR), i0 = Math.round(inicio * SR);
  let fase = 0, lp = 0, lp2 = 0;
  for (let i = 0; i < n; i++) {
    let j = i0 + i;
    if (circular) j %= pista.length; else if (j >= pista.length) break;
    const t = i / SR;
    const f = f0 * Math.pow(f1 / f0, i / n) * (1 + vibrato * Math.sin(2 * Math.PI * 5.5 * t));
    fase += f / SR;
    let s = ONDAS[onda](fase) * (1 - ruido) + (r() * 2 - 1) * ruido;
    lp += pasaBajos * (s - lp); s = lp;
    if (pasaAltos) { lp2 += pasaAltos * (s - lp2); s -= lp2; }
    const env = Math.min(1, t / ataque) * Math.exp(-caida * t) * Math.min(1, (dur - t) / soltar);
    pista[j] += s * env * vol;
  }
}

function normalizar(pista, pico) {
  let max = 0;
  for (const v of pista) max = Math.max(max, Math.abs(v));
  for (let i = 0; i < pista.length; i++) pista[i] *= pico / max;
  return pista;
}

const efecto = (dur, voces) => {
  const p = new Float32Array(Math.round(dur * SR));
  voces.forEach((v) => voz(p, v));
  return normalizar(p, 0.9);
};

const EFECTOS = {
  golpe: () => efecto(0.2, [
    { dur: 0.18, f0: 190, f1: 55, vol: 0.9, caida: 18 },
    { dur: 0.09, ruido: 1, pasaBajos: 0.45, vol: 0.7, caida: 45, semilla: 11 },
  ]),
  bloqueo: () => efecto(0.18, [
    { dur: 0.16, onda: 'cuadrada', f0: 880, f1: 840, vol: 0.4, caida: 28 },
    { dur: 0.16, onda: 'triangulo', f0: 1320, f1: 1290, vol: 0.4, caida: 22 },
    { dur: 0.04, ruido: 1, pasaAltos: 0.3, vol: 0.5, caida: 70, semilla: 12 },
  ]),
  especial: () => efecto(0.75, [
    { dur: 0.6, onda: 'sierra', f0: 130, f1: 1100, vol: 0.35, ataque: 0.05, vibrato: 0.04, pasaBajos: 0.5, soltar: 0.15 },
    { dur: 0.6, onda: 'pulso', f0: 262, f1: 1760, vol: 0.25, ataque: 0.1, soltar: 0.15 },
    { inicio: 0.35, dur: 0.4, ruido: 1, pasaBajos: 0.3, vol: 0.7, caida: 8, ataque: 0.02, semilla: 13 },
  ]),
  ko: () => efecto(1.4, [
    { dur: 0.5, f0: 140, f1: 34, vol: 1, caida: 5 },
    { dur: 0.35, ruido: 1, pasaBajos: 0.2, vol: 0.9, caida: 10, semilla: 14 },
    { inicio: 0.18, dur: 0.35, onda: 'cuadrada', f0: 392, f1: 370, vol: 0.35, caida: 4 },
    { inicio: 0.46, dur: 0.35, onda: 'cuadrada', f0: 294, f1: 277, vol: 0.35, caida: 4 },
    { inicio: 0.74, dur: 0.66, onda: 'cuadrada', f0: 196, f1: 98, vol: 0.4, caida: 2.5, vibrato: 0.03, soltar: 0.15 },
  ]),
  menu: () => efecto(0.14, [
    { dur: 0.06, onda: 'pulso', f0: 660, vol: 0.5, caida: 20 },
    { inicio: 0.055, dur: 0.085, onda: 'pulso', f0: 990, vol: 0.5, caida: 22 },
  ]),
};

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Menú: 84 pulsos por minuto, 8 compases, tranquila (re dórico).
function musicaMenu() {
  const negra = 60 / 84, compas = negra * 4;
  const p = new Float32Array(Math.round(compas * 8 * SR));
  const v = (o) => voz(p, { circular: true, ...o });
  const acordes = [[50, 57, 65], [48, 55, 64], [46, 53, 62], [48, 55, 64],
    [50, 57, 65], [43, 50, 59], [46, 53, 62], [45, 52, 61]];
  // [compás, pulso, nota, duración en pulsos]
  const melodia = [
    [0, 0, 74, 1.5], [0, 1.5, 76, 0.5], [0, 2, 77, 2], [1, 0, 76, 1], [1, 1, 72, 1], [1, 2.5, 67, 1.5],
    [2, 0, 70, 1.5], [2, 1.5, 74, 0.5], [2, 2, 77, 1], [2, 3, 81, 1], [3, 0, 79, 3],
    [4, 0, 81, 1], [4, 1, 77, 1], [4, 2, 74, 1.5], [5, 0, 71, 1.5], [5, 1.5, 74, 0.5], [5, 2, 79, 2],
    [6, 0, 77, 1], [6, 1, 74, 1], [6, 2, 70, 2], [7, 0, 73, 2], [7, 2, 69, 1.5],
  ];
  acordes.forEach((ac, c) => {
    const t = c * compas;
    ac.forEach((n) => v({ inicio: t, dur: compas * 1.1, onda: 'triangulo', f0: hz(n), vol: 0.07, ataque: 0.25, soltar: 0.5 }));
    v({ inicio: t, dur: negra * 1.8, f0: hz(ac[0] - 12), vol: 0.3, ataque: 0.02, caida: 1, soltar: 0.1 });
    v({ inicio: t + negra * 2, dur: negra * 1.8, f0: hz(ac[1] - 12), vol: 0.24, ataque: 0.02, caida: 1, soltar: 0.1 });
    for (let k = 0; k < 8; k++) {
      v({ inicio: t + k * negra / 2, dur: negra * 0.8, f0: hz(ac[[0, 1, 2, 1][k % 4]] + 12), vol: 0.06, caida: 6 });
      v({ inicio: t + k * negra / 2, dur: 0.05, ruido: 1, pasaAltos: 0.6, vol: k % 2 ? 0.05 : 0.025, caida: 70, semilla: 100 + k });
    }
    v({ inicio: t, dur: 0.25, f0: 100, f1: 45, vol: 0.22, caida: 14 });
    v({ inicio: t + negra * 2, dur: 0.12, ruido: 1, pasaBajos: 0.3, vol: 0.12, caida: 30, semilla: 7 });
  });
  for (const [c, b, n, d] of melodia) {
    const o = { inicio: c * compas + b * negra, dur: d * negra + 0.25, f0: hz(n), vibrato: 0.006, ataque: 0.02, caida: 1.6, soltar: 0.2 };
    v({ ...o, onda: 'triangulo', vol: 0.2 });
    v({ ...o, inicio: o.inicio + negra * 0.75, onda: 'seno', vol: 0.05 }); // eco
  }
  return normalizar(p, 0.75);
}

// Pelea: 156 pulsos por minuto, 16 compases, intensa (mi frigio).
function musicaPelea() {
  const negra = 60 / 156, compas = negra * 4, corchea = negra / 2, semi = negra / 4;
  const p = new Float32Array(Math.round(compas * 16 * SR));
  const v = (o) => voz(p, { circular: true, ...o });
  const raices = [40, 40, 41, 40, 40, 40, 43, 41, 45, 45, 43, 41, 40, 40, 41, 47];
  const riffs = [
    [76, 0, 76, 79, 0, 77, 76, 0], [83, 81, 79, 0, 77, 0, 76, 74],
    [81, 0, 81, 84, 83, 0, 81, 79], [76, 77, 79, 77, 76, 0, 71, 0],
  ];
  raices.forEach((raiz, c) => {
    const t = c * compas, parteB = c >= 8;
    [0, 0, 12, 0, 0, 12, 0, 7].forEach((s, k) => {
      v({ inicio: t + k * corchea, dur: corchea * 0.9, onda: 'sierra', f0: hz(raiz + s), vol: 0.24, pasaBajos: 0.25, caida: 5 });
    });
    for (const golpe of [0, 1.5, 2, 3.5]) {
      [12, 19].forEach((s) => v({ inicio: t + golpe * negra, dur: semi * 1.4, onda: 'cuadrada', f0: hz(raiz + s), vol: 0.07, caida: 9 }));
    }
    riffs[parteB ? (c % 2) + 2 : c % 2].forEach((n, k) => {
      if (!n) return;
      const nota = c === 15 && k > 3 ? n + 2 : n;
      v({ inicio: t + k * corchea, dur: corchea * 0.95, onda: 'pulso', f0: hz(nota), vol: 0.19, caida: 3, vibrato: 0.008 });
    });
    for (let k = 0; k < 16; k++) {
      v({ inicio: t + k * semi, dur: 0.045, ruido: 1, pasaAltos: 0.55, vol: k % 4 === 2 ? 0.16 : 0.07, caida: 75, semilla: 200 + k });
    }
    for (const b of [0, 1, 2, 2.75, 3]) {
      v({ inicio: t + b * negra, dur: 0.18, f0: 150, f1: 45, vol: b === 2.75 ? 0.3 : 0.55, caida: 17 });
    }
    for (const b of [1, 3]) {
      v({ inicio: t + b * negra, dur: 0.16, ruido: 0.85, onda: 'triangulo', f0: 190, pasaBajos: 0.6, vol: 0.36, caida: 24, semilla: 31 });
    }
    if (c % 8 === 7) {
      for (let k = 8; k < 16; k++) v({ inicio: t + k * semi, dur: 0.12, ruido: 0.5, onda: 'seno', f0: 320 - k * 12, f1: 90, pasaBajos: 0.5, vol: 0.3, caida: 20, semilla: 40 + k });
    }
  });
  return normalizar(p, 0.85);
}

export function generarAudio() {
  return {
    ...Object.fromEntries(Object.entries(EFECTOS).map(([n, f]) => [`${n}.wav`, codificarWAV(f(), SR)])),
    'musica_menu.wav': codificarWAV(musicaMenu(), SR),
    'musica_pelea.wav': codificarWAV(musicaPelea(), SR),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(SALIDA, { recursive: true });
  for (const [nombre, datos] of Object.entries(generarAudio())) {
    writeFileSync(SALIDA + nombre, datos);
    console.log(`assets/audio/${nombre} (${datos.length} bytes)`);
  }
}
