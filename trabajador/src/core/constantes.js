// Constantes de la simulación. Unidades: píxeles lógicos y ticks (1 tick = 1/60 s).

export const HZ = 60;

export const ANCHO_PANTALLA = 640;
export const ALTO_PANTALLA = 360;
export const ANCHO_ESCENARIO = 960;
export const SUELO = 320;
export const CAMARA_MAX = ANCHO_ESCENARIO - ANCHO_PANTALLA;

/** Margen mínimo entre los pies de un luchador y el borde de pantalla cuando están lo más separados. */
export const MARGEN_CAMARA = 48;
export const DISTANCIA_MAXIMA = ANCHO_PANTALLA - 2 * MARGEN_CAMARA;

export const GRAVEDAD = 0.42; // px/tick²
/** La velocidad horizontal de un salto es la de caminar por este factor. */
export const FACTOR_SALTO_HORIZONTAL = 1.15;

export const SEPARACION_INICIAL = 200;
export const ENERGIA_MAXIMA = 100;

// Altura de la caja de empuje (la que impide atravesarse). Es menor que la hurtbox
// para que un salto pueda pasar por encima del rival.
export const ALTO_EMPUJE = 56;
export const ALTO_EMPUJE_AGACHADO = 42;

// Entradas por jugador, como máscara de bits.
export const ARRIBA = 1;
export const ABAJO = 2;
export const IZQ = 4;
export const DER = 8;
export const GOLPE = 16;
export const PATADA = 32;
export const INICIO = 64;

function unaVez(...duracion) {
  return Object.freeze({ duracion: Object.freeze(duracion), bucle: false });
}

/**
 * Animaciones: duración en ticks de cada cuadro (mismos valores que
 * assets/sprites/manifest.json). crearPelea admite `duraciones` para sustituirlas.
 */
export const ANIMACIONES = Object.freeze({
  reposo: Object.freeze({ duracion: Object.freeze([8, 8, 8, 8]), bucle: true }),
  caminar: Object.freeze({ duracion: Object.freeze([6, 6, 6, 6, 6, 6]), bucle: true }),
  saltar: Object.freeze({ duracion: Object.freeze([4, 24, 8]), bucle: false }),
  agacharse: Object.freeze({ duracion: Object.freeze([3, 3]), bucle: false }),
  golpe: unaVez(3, 3, 8),
  patada: unaVez(5, 4, 11),
  golpe_agachado: unaVez(4, 3, 8),
  patada_agachada: unaVez(6, 4, 12),
  ataque_aereo: unaVez(5, 8, 5),
  bloqueo_pie: unaVez(3, 6),
  bloqueo_agachado: unaVez(3, 6),
  recibir_golpe: unaVez(6, 8),
  caer: unaVez(6, 8, 8, 24),
  especial: unaVez(6, 6, 6, 10),
  victoria: unaVez(8, 8, 8, 24),
});
