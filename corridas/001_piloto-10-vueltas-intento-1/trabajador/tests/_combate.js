// Utilidades compartidas por las pruebas de colisiones y combate (no es un archivo de pruebas).
import fs from 'node:fs';
import { crearMatch, pasoMatch } from '../src/engine/match.js';
import { cuerpoDesde } from '../src/engine/physics.js';
import { PERSONAJES } from '../src/data/characters.js';
import { inputVacio } from '../src/input/bindings.js';

export const IDS = PERSONAJES.map((p) => p.id);
export const DATOS = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url), 'utf8'))]));
export const CUERPOS = Object.fromEntries(IDS.map((id) => [id, cuerpoDesde(DATOS[id])]));
export const E = (...a) => ({ ...inputVacio(), ...Object.fromEntries(a.map((k) => [k, true])) });
export const NADA = E();
export const BAJOS = new Set(['crouchPunch', 'crouchKick']);

export const COLUMNAS = ['pie', 'pieBloqueando', 'agachado', 'agachadoBloqueando', 'aire'];

/**
 * Coloca atacante y defensor a la distancia de contacto. `quien` = indice del atacante; `izq` = si el atacante
 * queda a la izquierda. Devuelve { m, a, d, atras, adelante, distancia }.
 */
export function montar(atacante, defensor, { quien = 0, izq = true, golpe = 'punch', columna = 'pie', distancia = null } = {}) {
  const ids = quien === 0 ? [atacante, defensor] : [defensor, atacante];
  const m = crearMatch({ p1: ids[0], p2: ids[1], datos: DATOS });
  const a = m.luchadores[quien];
  const d = m.luchadores[1 - quien];
  const ma = CUERPOS[atacante][BAJOS.has(golpe) ? 'medioAgachado' : 'medio'];
  const md = CUERPOS[defensor][columna.startsWith('agachado') ? 'medioAgachado' : 'medio'];
  const dist = distancia ?? ma + md;
  const s = izq ? 1 : -1;
  a.x = 480 - (s * dist) / 2;
  d.x = 480 + (s * dist) / 2;
  a.mirando = s;
  d.mirando = -s;
  m.lado = Math.sign(m.luchadores[1].x - m.luchadores[0].x);
  return { m, a, d, quien, distancia: dist, adelante: s > 0 ? 'right' : 'left', atrasDef: s > 0 ? 'right' : 'left' };
}

export function paso(esc, inAtacante, inDefensor) {
  return esc.quien === 0 ? pasoMatch(esc.m, inAtacante, inDefensor) : pasoMatch(esc.m, inDefensor, inAtacante);
}

export function entradaAtaque(esc, golpe) {
  if (golpe === 'punch') return E('punch');
  if (golpe === 'highPunch') return E('punch', esc.adelante);
  if (golpe === 'crouchPunch') return E('down', 'punch');
  if (golpe === 'crouchKick') return E('down', 'kick');
  return E('kick');
}

export function entradaDefensa(esc, columna) {
  if (columna === 'pieBloqueando' || columna === 'aire') return E(esc.atrasDef);
  if (columna === 'agachado') return E('down');
  if (columna === 'agachadoBloqueando') return E('down', esc.atrasDef);
  return NADA;
}

/** Fija a un luchador en el aire a una altura (para las celdas "en el aire"). */
export function sostener(f, altura) {
  f.estado = 'air';
  if (!f.ataque) f.anim = 'jump';
  f.altura = altura;
  f.y = 250 - altura;
  f.vy = 0;
  f.vx = 0;
}

/**
 * Un intercambio completo: el atacante pulsa una vez el golpe y el defensor mantiene su postura.
 * `altura` sostiene al defensor en el aire; la patada aerea sostiene al atacante a `alturaAtacante`.
 */
export function intercambio(atacante, defensor, golpe, columna, { quien = 0, izq = true, espera = 8, altura = 60, alturaAtacante = 30, distancia } = {}) {
  const esc = montar(atacante, defensor, { quien, izq, golpe, columna, distancia });
  const defensa = entradaDefensa(esc, columna);
  const enAire = () => {
    if (columna === 'aire') sostener(esc.d, altura);
    if (golpe === 'jumpKick') sostener(esc.a, alturaAtacante);
  };
  const previa = golpe === 'jumpKick' ? NADA : BAJOS.has(golpe) ? E('down') : NADA;
  // Antes de atacar, el defensor adopta la postura sin desplazarse.
  const postura = columna.startsWith('agachado') ? E('down') : NADA;
  for (let i = 0; i < espera; i++) { enAire(); paso(esc, previa, postura); }
  const eventos = [];
  for (let i = 0; i < 80; i++) {
    enAire();
    eventos.push(...paso(esc, i === 0 ? entradaAtaque(esc, golpe) : previa, defensa));
    if (eventos.some((e) => e.tipo === 'hit' || e.tipo === 'block' || e.tipo === 'whiff')) break;
  }
  return { ...esc, eventos, impactos: eventos.filter((e) => e.tipo === 'hit' || e.tipo === 'block') };
}
