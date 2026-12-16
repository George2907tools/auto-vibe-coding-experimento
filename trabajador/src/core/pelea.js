// Simulación de una pelea. Todo el estado es JSON puro.
import { ANCHO_ESCENARIO, SEPARACION_INICIAL, ANIMACIONES } from './constantes.js';
import { crearRng } from './rng.js';
import { crearLuchador, aplicarEntrada, avanzarAnimacion } from './luchador.js';
import { integrar, aplicarEmpujes, limitarDistancia, separar, orientar } from './fisica.js';
import {
  actualizarTemporizadores, actualizarEspecial, actualizarCombo, hayAmenaza, controlarCombate,
  resolverImpactos,
} from './combate.js';
import { moverProyectiles, tieneProyectil } from './proyectil.js';
import { MOVIMIENTOS, cuadroEspecial } from '../data/movimientos.js';
import { crearRound, actualizarRound } from './round.js';
import { calcularCamara } from './camara.js';

/**
 * @param {{p1: string, p2: string, escenario?: string, semilla?: number,
 *          duraciones?: Object<string, number[]>, rounds?: boolean}} opciones
 *   `duraciones` (ticks por cuadro, por animación) sustituye las de constantes.js.
 *   Con `rounds` se pelea al mejor de 3 con anuncios; sin él, `estado.round` es null.
 */
export function crearPelea({ p1, p2, escenario = 'mercado', semilla = 1, duraciones = {}, rounds = false }) {
  const centro = ANCHO_ESCENARIO / 2;
  const luchadores = [
    crearLuchador(p1, centro - SEPARACION_INICIAL / 2, 1),
    crearLuchador(p2, centro + SEPARACION_INICIAL / 2, -1),
  ];
  const propias = {};
  for (const [anim, { duracion }] of Object.entries(ANIMACIONES)) {
    propias[anim] = [...(duraciones[anim] ?? duracion)];
  }
  return {
    tick: 0,
    escenario,
    rng: crearRng(semilla),
    duraciones: propias,
    luchadores,
    proyectiles: [],
    camara: calcularCamara(...luchadores),
    round: rounds ? crearRound() : null,
  };
}

/** Avanza un tick. Modifica `estado` y devuelve los eventos ocurridos. */
export function pasoPelea(estado, entradas) {
  const eventos = [];
  const { luchadores } = estado;
  const [a, b] = luchadores;
  const enCombate = !estado.round || estado.round.fase === 'pelea';
  const bits = enCombate ? [entradas?.p1 ?? 0, entradas?.p2 ?? 0] : [0, 0];
  const previoA = a.x;
  const previoB = b.x;

  luchadores.forEach(actualizarTemporizadores);
  if (enCombate) moverProyectiles(estado, eventos);
  const enVuelo = [0, 1].map((i) => tieneProyectil(estado, i));
  luchadores.forEach((_, i) => actualizarEspecial(estado, i));
  luchadores.forEach((l, i) => actualizarCombo(l, luchadores[1 - i]));
  // Las amenazas se calculan antes de leer entradas para no favorecer a ningún jugador.
  const amenazas = luchadores.map((l, i) => hayAmenaza(l, luchadores[1 - i], estado.proyectiles, i));
  luchadores.forEach((l, i) => {
    if (!controlarCombate(l, luchadores[1 - i], bits[i], amenazas[i], i, eventos, enVuelo[i])) {
      aplicarEntrada(l, bits[i], i, eventos);
    }
  });
  luchadores.forEach((l, i) => integrar(l, i, eventos));
  aplicarEmpujes(a, b);
  limitarDistancia(a, b, previoA, previoB);
  separar(a, b);
  orientar(a, b);
  orientar(b, a);
  if (enCombate) {
    resolverImpactos(estado, bits, eventos);
    // Un golpe puede levantar a quien estaba agachado y agrandar su caja de empuje.
    separar(a, b);
  }
  luchadores.forEach((l) => {
    avanzarAnimacion(l, estado.duraciones);
    // Los especiales reparten su animación según sus propias fases.
    if (l.estado === 'especial' && l.ataque) {
      l.cuadro = cuadroEspecial(MOVIMIENTOS[l.id][l.ataque.id], l.ataque.tick);
    }
  });

  estado.camara = calcularCamara(a, b);
  estado.tick++;
  if (estado.round) actualizarRound(estado, eventos);
  return eventos;
}
