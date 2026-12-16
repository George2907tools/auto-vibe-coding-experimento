// Acumulador de paso fijo. No usa DOM ni relojes: recibe los milisegundos transcurridos
// y dice cuántos pasos de simulación tocan.
import { HZ } from './constantes.js';

export const MAX_PASOS = 5;
/** Un hueco mayor que este (pestaña oculta, depurador) es una pausa: no se recupera. */
const PAUSA_MS = 250;
// Margen para que el ruido del reloj (y del coma flotante) a 60 Hz no alterne 0 y 2 pasos.
// El acumulador puede quedar negativo hasta este valor, así que la media no se altera.
const TOLERANCIA_MS = 1;

export function crearBucle({ hz = HZ, maxPasos = MAX_PASOS } = {}) {
  const dt = 1000 / hz;
  let acumulado = 0;
  return {
    /** Devuelve el número de pasos (0..maxPasos) que hay que simular en este cuadro. */
    avanzar(deltaMs) {
      if (!(deltaMs > 0)) return 0;
      if (deltaMs > PAUSA_MS) {
        acumulado = 0;
        return 1;
      }
      acumulado += deltaMs;
      let pasos = Math.floor((acumulado + TOLERANCIA_MS) / dt);
      if (pasos > maxPasos) {
        // Se descarta el exceso: no queda deuda para los cuadros siguientes.
        pasos = maxPasos;
        acumulado = 0;
      } else {
        acumulado -= pasos * dt;
      }
      return pasos;
    },
    reiniciar() {
      acumulado = 0;
    },
  };
}
