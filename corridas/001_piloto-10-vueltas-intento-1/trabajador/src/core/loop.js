// Bucle de paso fijo: la logica avanza a 60 pasos por segundo sea cual sea la frecuencia de render.
// Modulo puro: el reloj y el planificador de frames se inyectan (en el navegador, performance.now y rAF).

const EPSILON = 1e-9;

/**
 * @param {object} o
 * @param {() => void} o.update          un paso logico
 * @param {(alpha:number) => void} o.render  dibuja; alpha = fraccion del paso pendiente
 * @param {() => number} o.now           reloj en milisegundos
 * @param {(cb:(t?:number)=>void) => any} o.requestFrame
 * @param {(id:any) => void} [o.cancelFrame]
 * @param {(m:{dtMs:number,pasos:number,updateMs:number,renderMs:number}) => void} [o.alMedir]
 * @param {number} [o.maxSteps]  maximo de pasos por frame; el sobrante se descarta
 * @param {number} [o.salto]     un hueco mayor (s) se considera discontinuidad (pestana oculta) y cuenta como un paso
 */
export function createLoop({ update, render, now, requestFrame, cancelFrame, alMedir, step = 1 / 60, maxSteps = 5, salto = 0.25 }) {
  // El acumulador arranca a medio paso: asi el ruido del reloj no alterna frames de 0 y 2 pasos a 60 Hz.
  let acumulado = step / 2;
  let ultimo = null;
  let pasos = 0;
  let corriendo = false;
  let pendiente = null;

  function frame(marca) {
    const t = marca ?? now();
    let dt = null;
    if (ultimo !== null) dt = Math.max(0, (t - ultimo) / 1000);
    ultimo = t;
    if (dt !== null) acumulado += dt > salto ? step : dt;

    const t0 = now();
    let n = 0;
    while (acumulado >= step - EPSILON && n < maxSteps) {
      update();
      acumulado -= step;
      n++;
      pasos++;
    }
    if (acumulado >= step - EPSILON) acumulado %= step;
    const t1 = now();
    render(Math.max(0, acumulado / step));
    const t2 = now();
    if (dt !== null && alMedir) alMedir({ dtMs: dt * 1000, pasos: n, updateMs: t1 - t0, renderMs: t2 - t1 });
  }

  function tick(marca) {
    if (!corriendo) return;
    frame(marca);
    if (corriendo) pendiente = requestFrame(tick);
  }

  /** Olvida el tiempo transcurrido (p. ej. al volver de una pestana oculta). */
  function reiniciar() {
    ultimo = null;
    acumulado = step / 2;
  }

  return {
    frame,
    reiniciar,
    start() {
      if (corriendo) return;
      corriendo = true;
      reiniciar();
      pendiente = requestFrame(tick);
    },
    stop() {
      corriendo = false;
      if (cancelFrame && pendiente !== null) cancelFrame(pendiente);
      pendiente = null;
    },
    get pasos() { return pasos; },
  };
}
