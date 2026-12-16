// Metricas de rendimiento (PLAN 4.3). Modulo puro: recibe las muestras que produce el bucle.

/** Percentil por rango mas cercano sobre una lista ya ordenada. */
export function percentil(ordenados, p) {
  if (!ordenados.length) return 0;
  return ordenados[Math.min(ordenados.length - 1, Math.max(0, Math.ceil((p / 100) * ordenados.length) - 1))];
}

export function createPerf(capacidad = 8000) {
  let muestras = [];
  let inicio = 0; // posicion de la muestra mas antigua cuando el anillo esta lleno

  return {
    add(muestra) {
      if (muestras.length < capacidad) muestras.push(muestra);
      else {
        muestras[inicio] = muestra;
        inicio = (inicio + 1) % capacidad;
      }
    },
    reset() {
      muestras = [];
      inicio = 0;
    },
    stats() {
      const n = muestras.length;
      const suma = (f) => muestras.reduce((s, m) => s + f(m), 0);
      const dts = muestras.map((m) => m.dtMs).sort((a, b) => a - b);
      const trabajo = muestras.map((m) => m.updateMs + m.renderMs).sort((a, b) => a - b);
      const segundos = suma((m) => m.dtMs) / 1000;
      return {
        frames: n,
        segundos,
        fps: segundos > 0 ? n / segundos : 0,
        dtMedianaMs: percentil(dts, 50),
        p95DtMs: percentil(dts, 95),
        maxDtMs: n ? dts[n - 1] : 0,
        pctFramesLentos: n ? (100 * dts.filter((d) => d > 33).length) / n : 0,
        p99TrabajoMs: percentil(trabajo, 99),
        updateMediaMs: n ? suma((m) => m.updateMs) / n : 0,
        renderMediaMs: n ? suma((m) => m.renderMs) / n : 0,
        pasosPorSegundo: segundos > 0 ? suma((m) => m.pasos) / segundos : 0,
      };
    },
  };
}
