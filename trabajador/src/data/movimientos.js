// Ataques de los 8 personajes. Fases en ticks (su suma es la duración de la animación).
// El aturdimiento es menor que (recuperación restante + arranque del golpe más rápido), así que
// un combo solo continúa cancelando; no se puede repetir un ataque tras otro sin escape.
// Las cajas [x, y, ancho, alto] son relativas al ancla, mirando a la derecha.
import { PERSONAJES } from './personajes.js';

const base = (datos) => Object.freeze({
  costoEnergia: 0, cancelaEn: Object.freeze([]), ...datos, anim: datos.id,
});

// 'especial' representa cualquiera de los especiales del personaje.
const CADENA = Object.freeze(['golpe', 'patada', 'golpe_agachado', 'patada_agachada', 'especial']);
const REMATE = Object.freeze(['especial']);

export const COMUNES = Object.freeze({
  golpe: base({
    id: 'golpe', arranque: 3, activo: 3, recuperacion: 8, altura: 'alto',
    danio: 40, aturdimiento: 14, aturdimientoBloqueo: 8, retroceso: 1.6,
    energiaAlPegar: 6, energiaAlRecibir: 4, cancelaEn: CADENA,
  }),
  patada: base({
    id: 'patada', arranque: 5, activo: 4, recuperacion: 11, altura: 'alto',
    danio: 70, aturdimiento: 18, aturdimientoBloqueo: 12, retroceso: 3.4,
    energiaAlPegar: 9, energiaAlRecibir: 6, cancelaEn: REMATE,
  }),
  golpe_agachado: base({
    id: 'golpe_agachado', arranque: 4, activo: 3, recuperacion: 8, altura: 'bajo',
    danio: 35, aturdimiento: 14, aturdimientoBloqueo: 8, retroceso: 1.6,
    energiaAlPegar: 5, energiaAlRecibir: 4, cancelaEn: CADENA,
  }),
  patada_agachada: base({
    id: 'patada_agachada', arranque: 6, activo: 4, recuperacion: 12, altura: 'bajo',
    danio: 65, aturdimiento: 19, aturdimientoBloqueo: 12, retroceso: 3.4,
    energiaAlPegar: 8, energiaAlRecibir: 6, cancelaEn: REMATE,
  }),
  ataque_aereo: base({
    id: 'ataque_aereo', arranque: 5, activo: 8, recuperacion: 5, altura: 'alto',
    danio: 70, aturdimiento: 20, aturdimientoBloqueo: 10, retroceso: 2.4,
    energiaAlPegar: 8, energiaAlRecibir: 5,
  }),
});

// Medidas tomadas del cuadro de impacto (cuadro 1) de cada hoja de assets/sprites:
// [borde frontal del puño o pie, fila superior, fila inferior] respecto al ancla.
const ALCANCES = {
  //           golpe            patada           golpe_agachado   patada_agachada  ataque_aereo
  brasa:     [[55, -63, -54], [53, -46, -32], [57, -46, -37], [51, -15, -6], [45, -24, -11]],
  tundra:    [[59, -55, -42], [50, -45, -27], [60, -40, -27], [48, -13, -2], [42, -23, -7]],
  voltio:    [[58, -68, -58], [58, -50, -37], [60, -49, -38], [56, -15, -7], [49, -26, -13]],
  marea:     [[50, -57, -49], [52, -43, -30], [51, -42, -34], [48, -14, -6], [42, -24, -10]],
  granito:   [[48, -75, -62], [59, -52, -37], [48, -55, -42], [60, -15, -6], [52, -28, -12]],
  lince:     [[62, -58, -47], [56, -42, -28], [63, -40, -29], [55, -17, -9], [44, -40, -11]],
  ceiba:     [[55, -65, -56], [55, -47, -34], [56, -49, -40], [53, -17, -9], [46, -26, -12]],
  obsidiana: [[58, -69, -58], [53, -50, -33], [59, -47, -35], [57, -14, -4], [49, -27, -12]],
};

const IDS_MOVIMIENTO = Object.keys(COMUNES);
const LARGO = { golpe: 28, patada: 30, golpe_agachado: 28, patada_agachada: 32, ataque_aereo: 28 };
const HOLGURA_Y = 4;

function caja(id, [frente, arriba, abajo]) {
  const largo = LARGO[id];
  const y = arriba - HOLGURA_Y;
  return Object.freeze([frente + 2 - largo, y, largo, Math.min(0, abajo + HOLGURA_Y) - y]);
}

// Especiales. Fases en ticks; la animación 'especial' se reparte según ellas (cuadroEspecial).
// Aturdimiento sin derribo < recuperacion + 4: ningún especial deja enlazar otro golpe.
// `caja`: hitbox relativa; `avance`: [px/tick, desde, hasta]; `salto`: impulso en un tick;
// `proyectil`: se lanza al terminar el arranque.
const ESPECIALES = {
  puno_igneo: { tipo: 'proyectil', altura: 'medio', arranque: 8, activo: 10, recuperacion: 12,
    danio: 65, aturdimiento: 15, retroceso: 2.4,
    proyectil: { dx: 46, dy: -56, velocidad: 6, ancho: 26, alto: 20 } },
  remolino_ardiente: { tipo: 'area', altura: 'medio', arranque: 8, activo: 12, recuperacion: 14,
    danio: 125, derriba: true, retroceso: 4, caja: [-70, -92, 140, 92], avance: [2, 8, 20] },
  embestida_glaciar: { tipo: 'embestida', altura: 'medio', arranque: 8, activo: 12, recuperacion: 16,
    danio: 80, aturdimiento: 18, retroceso: 4.5, caja: [6, -70, 52, 56], avance: [6, 6, 20] },
  avalancha: { tipo: 'area', altura: 'alto', arranque: 12, activo: 10, recuperacion: 18,
    danio: 135, derriba: true, retroceso: 3, caja: [20, -140, 130, 140] },
  patada_relampago: { tipo: 'embestida', altura: 'alto', arranque: 5, activo: 10, recuperacion: 14,
    danio: 65, aturdimiento: 16, retroceso: 3, caja: [6, -66, 58, 30], avance: [9, 4, 14] },
  descarga_total: { tipo: 'area', altura: 'medio', arranque: 10, activo: 10, recuperacion: 16,
    danio: 125, derriba: true, retroceso: 5, caja: [-90, -104, 180, 104] },
  ola_giratoria: { tipo: 'salto', altura: 'medio', arranque: 6, activo: 16, recuperacion: 12,
    danio: 70, aturdimiento: 15, retroceso: 3, caja: [-14, -68, 76, 56],
    salto: { tick: 4, vy: 4.6, vx: 3.6 } },
  resaca: { tipo: 'onda', altura: 'bajo', arranque: 10, activo: 10, recuperacion: 18,
    danio: 100, aturdimiento: 18, retroceso: -4, caja: [20, -26, 150, 26] },
  puno_sismico: { tipo: 'onda', altura: 'bajo', arranque: 14, activo: 8, recuperacion: 18,
    danio: 80, derriba: true, retroceso: 3, caja: [14, -22, 165, 22] },
  zarpazo: { tipo: 'embestida', altura: 'medio', arranque: 6, activo: 8, recuperacion: 16,
    danio: 85, aturdimiento: 18, retroceso: 2.5, caja: [12, -68, 56, 56], avance: [5, 3, 12] },
  salto_felino: { tipo: 'salto', altura: 'alto', arranque: 8, activo: 22, recuperacion: 12,
    danio: 115, derriba: true, retroceso: 3, caja: [-6, -48, 62, 48],
    salto: { tick: 5, vy: 6.6, vx: 6 } },
  raiz_barredora: { tipo: 'barrida', altura: 'bajo', arranque: 8, activo: 10, recuperacion: 18,
    danio: 60, derriba: true, retroceso: 2, caja: [10, -20, 92, 20], avance: [2.5, 6, 16] },
  semilla_estallante: { tipo: 'proyectil', altura: 'medio', arranque: 12, activo: 10, recuperacion: 14,
    danio: 120, derriba: true, retroceso: 4,
    proyectil: { dx: 46, dy: -40, velocidad: 4, ancho: 34, alto: 34 } },
  esquirla_negra: { tipo: 'proyectil', altura: 'alto', arranque: 9, activo: 8, recuperacion: 13,
    danio: 60, aturdimiento: 15, retroceso: 2,
    proyectil: { dx: 50, dy: -66, velocidad: 8.5, ancho: 34, alto: 12 } },
  eclipse: { tipo: 'area', altura: 'medio', arranque: 16, activo: 12, recuperacion: 20,
    danio: 160, derriba: true, retroceso: 5, caja: [-115, -130, 230, 130] },
};

/** Alcance de un proyectil: toda la pantalla. */
const ALCANCE_PROYECTIL = 500;

/** Distancia que cubre hacia adelante: su caja más lo que avanza mientras está activa. */
function alcanceDe({ caja: c, arranque, activo, avance, salto }) {
  if (!c) return ALCANCE_PROYECTIL;
  const hasta = arranque + activo;
  let recorrido = 0;
  if (avance) recorrido = avance[0] * Math.max(0, Math.min(avance[2], hasta) - avance[1]);
  if (salto) recorrido = salto.vx * (hasta - salto.tick);
  return Math.round(c[0] + c[2] + recorrido);
}

function movimientoEspecial({ id, costo }) {
  const { caja: c, ...datos } = ESPECIALES[id];
  return Object.freeze({
    aturdimiento: 0, derriba: false, ...datos, id, anim: 'especial', alcance: alcanceDe(ESPECIALES[id]),
    aturdimientoBloqueo: 12, costoEnergia: costo, cancelaEn: Object.freeze([]),
    // Solo los especiales gratuitos cargan energía.
    energiaAlPegar: costo ? 0 : 8, energiaAlRecibir: 6,
    cajas: Object.freeze({ golpe: Object.freeze(c ? [Object.freeze(c)] : []) }),
  });
}

export const MOVIMIENTOS = Object.freeze(Object.fromEntries(PERSONAJES.map(({ id, especiales }) => [
  id,
  Object.freeze(Object.fromEntries([
    ...IDS_MOVIMIENTO.map((mov, i) => [
      mov,
      Object.freeze({
        ...COMUNES[mov],
        cajas: Object.freeze({ golpe: Object.freeze([caja(mov, ALCANCES[id][i])]) }),
      }),
    ]),
    ...especiales.map((e) => [e.id, movimientoEspecial(e)]),
  ])),
])));

/** Cuadro de la animación 'especial': 0 en el arranque, 1 y 2 activos, 3 al recuperar. */
export function cuadroEspecial(m, tick) {
  if (tick < m.arranque) return 0;
  if (tick >= m.arranque + m.activo) return 3;
  return tick < m.arranque + m.activo / 2 ? 1 : 2;
}

export const duracionTotal = (m) => m.arranque + m.activo + m.recuperacion;
