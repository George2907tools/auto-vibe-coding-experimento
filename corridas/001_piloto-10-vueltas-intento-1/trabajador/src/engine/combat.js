// Resolucion de golpes (T-10): contacto, bloqueo, dano, aturdimiento, retroceso, derribo y KO. Modulo puro.
// Regla D-020: primero el contacto geometrico; si lo hay, la altura del golpe decide si el bloqueo vale.
import { golpeDe } from '../data/moves.js';
import { contacto } from './collision.js';
import { aturdir, derribar } from './fighter.js';

const BLOQUEO_VALIDO = { mid: ['pie', 'agachado'], high: ['pie'], air: ['pie'], low: ['agachado'] };
const PUEDE_BLOQUEAR = new Set(['idle', 'walk', 'crouch', 'block']);

/** Postura de bloqueo del defensor ('pie' | 'agachado') o null si no esta bloqueando. Atras = lejos del rival. */
export function posturaBloqueo(defensor, input, atacante) {
  if (!PUEDE_BLOQUEAR.has(defensor.estado)) return null;
  const lado = Math.sign(atacante.x - defensor.x) || defensor.mirando;
  const lateral = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (lateral !== -lado) return null;
  return input.down ? 'agachado' : 'pie';
}

export const danoDe = (atacante, golpe) => Math.round(golpe.dano * atacante.stats.dano);

/**
 * Evalua los contactos de los dos a la vez sobre el mismo estado (un intercambio afecta a ambos, sin ventaja
 * del jugador 1) y despues los aplica. Devuelve los eventos y fija state.congelado (pausa de impacto).
 */
export function resolverGolpes(state, inputs) {
  const fs = state.luchadores;
  const impactos = [];
  for (const i of [0, 1]) {
    const a = fs[i];
    const d = fs[1 - i];
    const punto = contacto(a, state.datos[i], d, state.datos[1 - i]);
    if (!punto) continue;
    const golpe = golpeDe(a.id, a.ataque.id);
    const postura = posturaBloqueo(d, inputs[1 - i], a);
    const bloqueado = postura !== null && BLOQUEO_VALIDO[golpe.altura].includes(postura);
    impactos.push({ i, a, d, golpe, punto, postura, bloqueado, lado: Math.sign(d.x - a.x) || a.mirando });
  }

  // Primero se marcan los dos: aplicar el primer impacto anula el ataque del otro (intercambio).
  for (const { a } of impactos) a.ataque.impacto = true;
  const eventos = [];
  for (const { i, a, d, golpe, punto, postura, bloqueado, lado } of impactos) {
    const dano = bloqueado ? Math.round(danoDe(a, golpe) * golpe.chip) : danoDe(a, golpe);
    d.vida = Math.max(0, d.vida - dano);
    d.empuje = { dir: lado, resto: bloqueado ? Math.round(golpe.retroceso * 0.7) : golpe.retroceso };
    state.congelado = Math.max(state.congelado, golpe.pausa);
    const comun = { jugador: i, objetivo: 1 - i, golpe: golpe.id, x: punto.x, y: punto.y, fuerte: golpe.fuerte };
    eventos.push({ tipo: bloqueado ? 'block' : 'hit', ...comun, dano });
    if (d.vida === 0) {
      derribar(d, lado);
      eventos.push({ tipo: 'ko', ...comun });
    } else if (bloqueado) {
      aturdir(d, 'block', golpe.bloqueo, postura);
    } else if (golpe.derriba || d.estado === 'air') {
      derribar(d, lado);
      eventos.push({ tipo: 'derribo', ...comun });
    } else {
      aturdir(d, 'hit', golpe.aturdimiento);
    }
  }
  return eventos;
}
