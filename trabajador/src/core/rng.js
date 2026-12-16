// mulberry32 con el estado en un objeto plano, para que la pelea sea serializable.

export function crearRng(semilla) {
  return { s: semilla >>> 0 };
}

/** Avanza el generador y devuelve un número en [0, 1). */
export function aleatorio(rng) {
  rng.s = (rng.s + 0x6d2b79f5) >>> 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Entero en [0, n). */
export function enteroAleatorio(rng, n) {
  return Math.floor(aleatorio(rng) * n);
}
