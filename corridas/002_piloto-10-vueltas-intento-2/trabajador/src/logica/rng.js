// Azar con semilla (mulberry32). Puro y determinista.
// rng.estado() devuelve el estado interno (uint32); crearRng(rng.estado())
// continúa exactamente la misma secuencia.
export function crearRng(semilla) {
  let a = semilla >>> 0;
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.estado = () => a;
  return rng;
}
