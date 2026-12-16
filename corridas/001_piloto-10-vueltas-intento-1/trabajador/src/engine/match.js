// Combate: dos luchadores, buffers de entrada, golpes y camara. PURO y determinista:
// mismo estado inicial + mismas entradas = mismo resultado. Los datos de sprites se inyectan.
import { personajePorId } from '../data/characters.js';
import { MUNDO } from '../data/stages.js';
import { faseDeGolpe, golpeDe } from '../data/moves.js';
import { resolverGolpes } from './combat.js';
import { actualizarAnimacion, crearLuchador, moverLuchador } from './fighter.js';
import { crearBuffer, registrar } from './inputBuffer.js';
import { aplicarRetroceso, empujar, limitar, limitarSeparacion, medioDe } from './physics.js';
import { objetivoCamara, seguirCamara } from './camera.js';

export const DISTANCIA_INICIAL = 180;
export const ALCANCE_GUARDIA = 110; // px entre centros a los que "atras" pasa a ser guardia

/**
 * @param {object} o
 * @param {string} o.p1  id de personaje
 * @param {string} o.p2
 * @param {Record<string, object>} o.datos  id -> JSON del sprite ({animations, anims})
 */
export function crearMatch({ p1, p2, datos, stageId = 'mercado' }) {
  const ids = [p1, p2];
  const luchadores = ids.map((id, i) => {
    const personaje = personajePorId(id);
    if (!personaje || !datos[id]) throw new Error(`Faltan datos del personaje: ${id}`);
    const lado = i === 0 ? -1 : 1;
    return crearLuchador({ personaje, datos: datos[id], x: MUNDO.ancho / 2 + (lado * DISTANCIA_INICIAL) / 2, mirando: -lado });
  });
  const state = {
    paso: 0,
    stageId,
    luchadores,
    buffers: [crearBuffer(), crearBuffer()],
    congelado: 0, // pasos de pausa de impacto pendientes
    lado: 1, // 1: el jugador 2 esta a la derecha del 1
    camara: objetivoCamara(luchadores[0].x, luchadores[1].x),
  };
  // Los datos no forman parte del estado serializable.
  Object.defineProperty(state, 'datos', { value: ids.map((id) => datos[id]), enumerable: false });
  return state;
}

/** Lado desde el que `rival` amenaza a `f` (ataque sin terminar su fase activa y cerca), o 0. */
function amenazaDe(f, rival) {
  const a = rival.ataque;
  if (!a || a.impacto || Math.abs(rival.x - f.x) > ALCANCE_GUARDIA) return 0;
  return faseDeGolpe(golpeDe(rival.id, a.id), a.t) === 'recuperacion' ? 0 : Math.sign(rival.x - f.x) || f.mirando;
}

/** Estados en los que el luchador gira para mirar al rival. */
const ENCARA = new Set(['idle', 'walk', 'crouch', 'block']);

/** Avanza un paso logico (modifica `state`). Devuelve los eventos: {tipo, jugador, ...}. */
export function pasoMatch(state, in1, in2) {
  const [a, b] = state.luchadores;
  const entradas = [in1, in2];
  const eventos = [];
  state.paso++;
  // Pausa de impacto: todo se congela. No se registra entrada, asi una pulsacion mantenida cuenta al salir.
  if (state.congelado > 0) {
    state.congelado--;
    return eventos;
  }
  const antes = [a.x, b.x];

  // Se calcula antes de mover a ninguno: asi ningun jugador ve antes el ataque del otro.
  const amenazas = [amenazaDe(a, b), amenazaDe(b, a)];
  state.luchadores.forEach((f, i) => {
    const e = registrar(state.buffers[i], entradas[i], f.mirando, state.paso);
    const pulsos = { punch: e.pulsoPunch, kick: e.pulsoKick };
    for (const tipo of moverLuchador(f, entradas[i], pulsos, state.datos[i], amenazas[i])) eventos.push({ tipo, jugador: i, x: f.x, y: f.y });
  });

  aplicarRetroceso(a, b);
  aplicarRetroceso(b, a);
  limitarSeparacion(a, b, antes);
  a.x = limitar(a.x, medioDe(a));
  b.x = limitar(b.x, medioDe(b));
  empujar(a, b, state.lado);
  state.lado = Math.sign(b.x - a.x) || state.lado;

  // En el suelo se mira al rival; en el aire, atacando o golpeado se conserva la orientacion.
  for (const [f, rival] of [[a, b], [b, a]]) {
    if (ENCARA.has(f.estado)) f.mirando = Math.sign(rival.x - f.x) || f.mirando;
  }
  state.luchadores.forEach((f, i) => actualizarAnimacion(f, state.datos[i]));
  eventos.push(...resolverGolpes(state, entradas));
  // Un golpe puede poner de pie a un agachado contra la pared: su cuerpo crece y no debe salirse.
  a.x = limitar(a.x, medioDe(a));
  b.x = limitar(b.x, medioDe(b));
  state.camara = seguirCamara(state.camara, a.x, b.x);
  return eventos;
}
