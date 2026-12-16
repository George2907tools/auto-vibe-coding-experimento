// Escalera del modo Arcade: los otros 6 personajes en orden variado y el jefe al final.
// Puro y serializable: avanzar devuelve un objeto nuevo.
import { PERSONAJES } from '../data/personajes.js';
import { crearRng, enteroAleatorio } from './rng.js';

const JEFE = PERSONAJES.find((p) => p.jefe).id;
const ESCENARIOS_PREVIOS = ['mercado', 'puerto', 'templo'];

/** Niveles de IA para [peleas 1 y 2, peleas 3 a 6, jefe] según la dificultad elegida. */
export const TABLA_DIFICULTAD = Object.freeze({
  facil: Object.freeze(['facil', 'facil', 'normal']),
  normal: Object.freeze(['facil', 'normal', 'normal']),
  dificil: Object.freeze(['normal', 'dificil', 'dificil']),
});

export function crearArcade({ jugador, dificultad = 'normal', semilla = 1, indice = 0 }) {
  if (!PERSONAJES.some((p) => p.id === jugador && !p.jefe)) {
    throw new Error(`Personaje no elegible en Arcade: ${jugador}`);
  }
  const rivales = PERSONAJES.filter((p) => !p.jefe && p.id !== jugador).map((p) => p.id);
  const rng = crearRng(semilla);
  for (let i = rivales.length - 1; i > 0; i--) {
    const j = enteroAleatorio(rng, i + 1);
    [rivales[i], rivales[j]] = [rivales[j], rivales[i]];
  }
  rivales.push(JEFE);
  return {
    jugador,
    rivales,
    indice: Math.min(rivales.length - 1, Math.max(0, indice)),
    dificultad: Object.hasOwn(TABLA_DIFICULTAD, dificultad) ? dificultad : 'normal',
    semilla,
  };
}

export const esUltima = (arcade) => arcade.indice >= arcade.rivales.length - 1;
export const rivalActual = (arcade) => arcade.rivales[arcade.indice];

export function nivelActual(arcade) {
  const tramo = esUltima(arcade) ? 2 : arcade.indice < 2 ? 0 : 1;
  return TABLA_DIFICULTAD[arcade.dificultad][tramo];
}

export function escenarioActual(arcade) {
  if (esUltima(arcade)) return 'azotea';
  return ESCENARIOS_PREVIOS[(arcade.indice + Math.abs(arcade.semilla)) % ESCENARIOS_PREVIOS.length];
}

export function avanzar(arcade) {
  return { ...arcade, indice: Math.min(arcade.rivales.length - 1, arcade.indice + 1) };
}
