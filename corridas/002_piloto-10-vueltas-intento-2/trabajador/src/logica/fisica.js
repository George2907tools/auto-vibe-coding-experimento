// Física pura: gravedad, límites del escenario, separación máxima y empuje.
import { FRACCION_EMPUJE, GRAVEDAD, SEPARACION_MAXIMA } from '../datos/reglas.js';

const acotar = (v, min, max) => Math.min(max, Math.max(min, v));

/** Rango válido para el centro del luchador: nunca deja el cuerpo fuera del mundo. */
export function limitesDe(luchador, escenario) {
  const medio = luchador.ancho / 2;
  return {
    min: Math.max(escenario.limiteIzq, medio),
    max: Math.min(escenario.limiteDer, escenario.ancho - medio),
  };
}

export function limitarAlEscenario(luchador, escenario) {
  const { min, max } = limitesDe(luchador, escenario);
  luchador.x = acotar(luchador.x, min, max);
}

/** Integra un tick de vuelo. Devuelve true si el luchador tocó el suelo. */
export function volar(luchador) {
  luchador.x += luchador.vx;
  luchador.y += luchador.vy;
  luchador.vy += GRAVEDAD;
  if (luchador.y < 0) return false;
  luchador.y = 0;
  luchador.vx = 0;
  luchador.vy = 0;
  return true;
}

/**
 * Impide superar la separación máxima. Solo frena a quien se alejó en este tick,
 * en proporción a cuánto se alejó.
 */
export function limitarSeparacion(a, b, xPreviaA, xPreviaB, maxima = SEPARACION_MAXIMA) {
  const exceso = Math.abs(b.x - a.x) - maxima;
  if (exceso <= 0) return;
  const lado = b.x >= a.x ? 1 : -1; // hacia dónde queda b visto desde a
  const alejaA = Math.max(0, (xPreviaA - a.x) * lado);
  const alejaB = Math.max(0, (b.x - xPreviaB) * lado);
  const total = alejaA + alejaB;
  if (total <= 0) return;
  a.x += lado * exceso * (alejaA / total);
  b.x -= lado * exceso * (alejaB / total);
}

export function seSolapanEnAltura(a, b) {
  const debajo = a.y >= b.y ? a : b;
  return Math.abs(a.y - b.y) < debajo.altoActual * FRACCION_EMPUJE;
}

/**
 * Separa dos cuerpos encimados repartiendo el empuje; si uno topa con el borde,
 * el otro absorbe el resto.
 */
export function empujar(a, b, escenario) {
  const minima = (a.anchoEmpuje + b.anchoEmpuje) / 2;
  if (a.estado === 'caer' || b.estado === 'caer') return; // a un derribado se le puede pasar
  if (Math.abs(b.x - a.x) >= minima || !seSolapanEnAltura(a, b)) return;

  // Si coinciden los centros, a conserva el lado desde el que miraba.
  const aALaIzquierda = a.x !== b.x ? a.x < b.x : a.orientacion === 1;
  const [izq, der] = aALaIzquierda ? [a, b] : [b, a];
  const limIzq = limitesDe(izq, escenario);
  const limDer = limitesDe(der, escenario);
  const centro = (a.x + b.x) / 2;
  const xIzq = acotar(centro - minima / 2, limIzq.min, limDer.max - minima);
  izq.x = xIzq;
  der.x = xIzq + minima;
}
