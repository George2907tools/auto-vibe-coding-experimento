// Texto y estadísticas que muestra la selección de personaje (PLAN 4.1).
// Las cifras salen de los datos del juego; aquí solo se define el estilo.
import { PERSONAJES } from './personajes.js';
import { MOVIMIENTO } from './reglas.js';

const ESTILOS = {
  cobalto: 'Lucha de plancha, equilibrado',
  ventisca: 'Patadas de remolino, rápida',
  tonelada: 'Fuerza bruta, lento',
  chispa: 'Zonas eléctricas, inventora',
  ocote: 'Grulla vieja, técnico y evasivo',
  jaguara: 'Garras acrobáticas, presión',
  ferro: 'Boxeo de acero',
  obsidiano: 'Dominio del eclipse',
};

export const ORDEN = Object.freeze(Object.keys(ESTILOS));

/** Nombre que se muestra en pantalla; el jefe en paleta `sombra` es "Obsidiano Sombra". */
export const nombreVisible = (id, variante) => `${PERSONAJES[id].nombre}${variante === 'sombra' ? ' Sombra' : ''}`;

export const FICHAS = Object.freeze(Object.fromEntries(ORDEN.map((id) => {
  const p = PERSONAJES[id];
  const m = MOVIMIENTO[id];
  return [id, Object.freeze({
    id,
    nombre: p.nombre,
    estilo: ESTILOS[id],
    stats: Object.freeze({
      vida: p.vida, danio: p.danio, defensa: p.defensa, energia: p.energia, velocidad: m.caminar, salto: m.salto,
    }),
  })];
})));

/** Barras de la ficha: clave, etiqueta y rango [mínimo, máximo] de la escala. */
export const BARRAS = Object.freeze([
  ['vida', 'Vida', 800, 1200],
  ['danio', 'Daño', 0.8, 1.25],
  ['defensa', 'Defensa', 0.8, 1.15],
  ['energia', 'Energía', 0.8, 1.2],
  ['velocidad', 'Rapidez', 1, 3.2],
  ['salto', 'Salto', 7, 11],
]);
