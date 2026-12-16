// Combos: cancelaciones, contador de golpes y escalado de daño. Lógica pura.
import { CADENA, ESCALADO_MINIMO, ESCALADO_PASO, VENTANA_CANCELACION } from '../datos/reglas.js';

/**
 * ¿Puede el ataque en curso cancelarse en `eslabon` ('golpe', 'patada', 'especial'...)
 * en el tick que se va a procesar? Exige que haya conectado (golpe o bloqueo).
 */
export function puedeCancelar(l, eslabon) {
  const a = l.ataque;
  if (!a?.conectado) return false;
  const desde = CADENA.indexOf(a.eslabon);
  if (desde < 0 || CADENA.indexOf(eslabon) <= desde) return false;
  return l.tickEstado + 1 < a.arranque + a.activo + VENTANA_CANCELACION;
}

/** Número de golpe que sería este impacto limpio sobre `def` (1 si podía actuar). */
export function golpeDeCombo(def) {
  return def.estado === 'recibir_golpe' && def.aturdido > 0 ? def.combo + 1 : 1;
}

/** 100 %, 90 %, 80 %... con mínimo del 50 %. */
export function escalaCombo(golpe) {
  return Math.max(ESCALADO_MINIMO, 1 - ESCALADO_PASO * (golpe - 1));
}
