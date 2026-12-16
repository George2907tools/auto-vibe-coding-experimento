// Bucle de paso fijo a 60 Hz sobre requestAnimationFrame, con métricas.

export const PASO_MS = 1000 / 60;
export const MAX_PASOS = 5;
// Margen para que la fluctuación de rAF en pantallas de 60 Hz no alterne 0 y 2 pasos.
const TOLERANCIA_MS = 1;
// Tope de muestras por serie: 5 minutos a 60 Hz.
const MAX_MUESTRAS = 18000;

/** Parte pura: convierte tiempo real transcurrido en pasos lógicos. */
export function crearAcumulador({ pasoMs = PASO_MS, maxPasos = MAX_PASOS, toleranciaMs = TOLERANCIA_MS } = {}) {
  let acumulado = 0;
  return {
    avanzar(deltaMs) {
      acumulado += Math.max(0, deltaMs);
      const debidos = Math.max(0, Math.floor((acumulado + toleranciaMs) / pasoMs));
      acumulado -= debidos * pasoMs;
      const pasos = Math.min(debidos, maxPasos);
      return { pasos, descartados: debidos - pasos };
    },
    reiniciar() {
      acumulado = 0;
    },
  };
}

/** Percentil por rango más cercano (p entre 0 y 1). Devuelve 0 sin muestras. */
export function percentil(muestras, p) {
  if (muestras.length === 0) return 0;
  const orden = [...muestras].sort((a, b) => a - b);
  return orden[Math.max(0, Math.ceil(p * orden.length) - 1)];
}

const suma = (v) => v.reduce((total, x) => total + x, 0);
const resumen = (v) => ({ promedio: v.length ? suma(v) / v.length : 0, p95: percentil(v, 0.95) });

function anotar(serie, valor) {
  serie.push(valor);
  if (serie.length > MAX_MUESTRAS) serie.shift();
}

/**
 * paso() se ejecuta una vez por tick lógico; render() una vez por cuadro.
 * reloj, pedirCuadro y cancelarCuadro se pueden inyectar en las pruebas.
 */
export function crearBucle({
  paso,
  render,
  maxPasos = MAX_PASOS,
  reloj = () => performance.now(),
  pedirCuadro = (fn) => requestAnimationFrame(fn),
  cancelarCuadro = (id) => cancelAnimationFrame(id),
}) {
  const acumulador = crearAcumulador({ maxPasos });
  let idCuadro = null;
  let activo = false;
  let anterior = null;
  let medirDesde = false; // el primer cuadro tras reiniciar solo fija la referencia
  let descartadosTotal = 0;
  let ventana;

  function reiniciarMetricas() {
    ventana = { intervalos: [], ticks: [], pasos: [], renders: [], descartados: 0 };
    medirDesde = false;
  }
  reiniciarMetricas();

  function medir(fn, serie) {
    const inicio = reloj();
    fn();
    anotar(serie, reloj() - inicio);
  }

  function cuadro(marca) {
    if (!activo) return;
    idCuadro = pedirCuadro(cuadro);
    const delta = anterior === null ? 0 : marca - anterior;
    anterior = marca;
    const { pasos, descartados } = acumulador.avanzar(delta);
    descartadosTotal += descartados;
    for (let i = 0; i < pasos; i++) medir(paso, ventana.pasos);
    medir(render, ventana.renders);
    if (medirDesde) {
      anotar(ventana.intervalos, delta);
      anotar(ventana.ticks, pasos);
      ventana.descartados += descartados;
    }
    medirDesde = true;
  }

  return {
    iniciar() {
      if (activo) return;
      activo = true;
      anterior = null;
      acumulador.reiniciar();
      idCuadro = pedirCuadro(cuadro);
    },
    detener() {
      activo = false;
      if (idCuadro !== null) cancelarCuadro(idCuadro);
      idCuadro = null;
    },
    reiniciarMetricas,
    /** Todo se refiere a la ventana abierta desde el último reiniciarMetricas(). */
    metricas() {
      const { intervalos, ticks, pasos, renders, descartados } = ventana;
      const ms = suma(intervalos);
      return {
        duracionMs: ms,
        cuadros: intervalos.length,
        fps: ms > 0 ? (intervalos.length * 1000) / ms : 0,
        intervaloP95: percentil(intervalos, 0.95),
        ticks: suma(ticks),
        ticksPorSegundo: ms > 0 ? (suma(ticks) * 1000) / ms : 0,
        paso: resumen(pasos),
        render: resumen(renders),
        descartados,
        descartadosTotal,
      };
    },
  };
}
