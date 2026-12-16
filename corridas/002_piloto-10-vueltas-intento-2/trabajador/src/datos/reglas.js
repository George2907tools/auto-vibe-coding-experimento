// Constantes del combate. Unidades: ticks (60 por segundo) y píxeles lógicos.
// y = 0 en el suelo, negativa hacia arriba.

export const GRAVEDAD = 0.55; // px/tick²
export const VISTA_ANCHO = 640;
export const ANCHO_SPRITE = 128;

// Distancia horizontal máxima entre los centros: con ella los dos cuadros de
// 128 px caben enteros en la vista de 640 px.
export const SEPARACION_MAXIMA = VISTA_ANCHO - ANCHO_SPRITE; // 512

// Dos cuerpos se empujan si la diferencia de altura de sus pies es menor que
// esta fracción de la altura actual del que está debajo. Por encima, se cruzan.
export const FRACCION_EMPUJE = 0.5;

// Tabla 4.1 del plan: velocidad al caminar (px/tick) e impulso de salto (px/tick).
// El salto diagonal usa la velocidad de caminar como velocidad horizontal.
export const MOVIMIENTO = Object.freeze({
  cobalto: { caminar: 2.4, salto: 9.5 },
  ventisca: { caminar: 3.2, salto: 10.5 },
  tonelada: { caminar: 1.6, salto: 8.0 },
  chispa: { caminar: 2.2, salto: 9.0 },
  ocote: { caminar: 2.0, salto: 11.0 },
  jaguara: { caminar: 2.9, salto: 10.0 },
  ferro: { caminar: 2.0, salto: 8.5 },
  obsidiano: { caminar: 2.3, salto: 9.5 },
});

// Combate (PLAN 5).
export const HITSTOP = Object.freeze({ golpe: 5, bloqueo: 3 });
export const FRICCION_RETROCESO = 0.82; // factor por tick sobre la velocidad de retroceso
export const RETROCESO_MINIMO = 0.1; // por debajo se detiene
export const TICKS_TENDIDO = 40; // en el suelo, antes de levantarse (contados desde que toca el suelo)
export const TICKS_LEVANTARSE = 26; // igual a la animación; sin caja de daño
export const IMPULSO_DERRIBO = 4; // velocidad vertical al ser derribado

// Combos (PLAN 5.5). Cada cancelación solo avanza en la cadena: nunca repite.
export const CADENA = Object.freeze(['golpe_agachado', 'golpe', 'patada', 'especial']);
export const IMPULSO_CANCELACION = 8; // paso adelante al cancelar: recupera la distancia del retroceso
export const VENTANA_CANCELACION = 6; // ticks de recuperación en los que aún se puede cancelar
export const ESCALADO_PASO = 0.1; // cada golpe del combo resta este daño
export const ESCALADO_MINIMO = 0.5;
export const COMBO_MAXIMO = 5; // ese golpe derriba: garantiza que ningún combo es infinito
export const TICKS_AVISO_COMBO = 60; // tiempo en pantalla del "N GOLPES"
