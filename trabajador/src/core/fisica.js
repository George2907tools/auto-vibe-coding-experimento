// Gravedad, límites del escenario, distancia máxima, separación de cuerpos y orientación.
import { ANCHO_ESCENARIO, SUELO, GRAVEDAD, DISTANCIA_MAXIMA } from './constantes.js';
import { cajaEmpuje, seSolapan } from './cajas.js';
import { cambiarEstado } from './luchador.js';
import { obtenerPersonaje } from '../data/personajes.js';

const mitad = (l) => obtenerPersonaje(l.id).cuerpo.ancho / 2;
const acotar = (v, min, max) => Math.min(max, Math.max(min, v));

function limitarAlEscenario(l) {
  l.x = acotar(l.x, mitad(l), ANCHO_ESCENARIO - mitad(l));
}

export function integrar(l, jugador, eventos) {
  l.x += l.vx;
  if (!l.enSuelo) {
    l.vy += GRAVEDAD;
    l.y += l.vy;
    if (l.y >= SUELO) {
      l.y = SUELO;
      l.vy = 0;
      l.vx = 0;
      l.enSuelo = true;
      l.usoAereo = false;
      // Aterrizar corta el ataque aéreo.
      if (l.estado === 'saltar' || l.estado === 'ataque_aereo') {
        l.ataque = null;
        cambiarEstado(l, 'reposo');
      }
      eventos.push({ tipo: 'aterrizaje', jugador });
    }
  }
  limitarAlEscenario(l);
}

const DECAIMIENTO_EMPUJE = 0.8;

/** Retroceso por impacto. Lo que no cabe contra la pared empuja al otro en sentido contrario. */
export function aplicarEmpujes(a, b) {
  const sobrante = [a, b].map((l) => {
    const deseado = l.x + l.empuje;
    l.x = acotar(deseado, mitad(l), ANCHO_ESCENARIO - mitad(l));
    const resto = deseado - l.x;
    l.empuje *= DECAIMIENTO_EMPUJE;
    if (Math.abs(l.empuje) < 0.05) l.empuje = 0;
    return resto;
  });
  a.x -= sobrante[1];
  b.x -= sobrante[0];
  limitarAlEscenario(a);
  limitarAlEscenario(b);
}

/** Impide que se alejen más de lo que cabe en pantalla; retrocede quien se haya alejado. */
export function limitarDistancia(a, b, previoA, previoB) {
  const exceso = Math.abs(b.x - a.x) - DISTANCIA_MAXIMA;
  if (exceso <= 0) return;
  const lado = b.x >= a.x ? 1 : -1; // +1: b está a la derecha
  const alejoA = Math.max(0, (previoA - a.x) * lado);
  const alejoB = Math.max(0, (b.x - previoB) * lado);
  const total = alejoA + alejoB;
  const parteA = total > 0 ? alejoA / total : 0.5;
  a.x += lado * exceso * parteA;
  b.x -= lado * exceso * (1 - parteA);
}

/** Separa dos cuerpos solapados; si uno topa con la pared, el otro absorbe el resto. */
export function separar(a, b) {
  if (!seSolapan(cajaEmpuje(a), cajaEmpuje(b))) return;
  // Con la misma x se respeta la orientación: cada uno queda detrás de donde mira.
  const lado = b.x > a.x ? 1 : b.x < a.x ? -1 : (a.mira >= 0 ? 1 : -1);
  const minima = mitad(a) + mitad(b);
  const falta = minima - (b.x - a.x) * lado;
  a.x -= (lado * falta) / 2;
  b.x += (lado * falta) / 2;
  limitarAlEscenario(a);
  limitarAlEscenario(b);
  if ((b.x - a.x) * lado >= minima) return;
  const [izq, der] = lado > 0 ? [a, b] : [b, a];
  if (izq.x <= mitad(izq)) der.x = izq.x + minima;
  else izq.x = der.x - minima;
}

/** En el suelo y con el control, cada luchador mira al rival. */
export function orientar(l, rival) {
  if (l.enSuelo && l.ataque === null && l.estado !== 'caer' && l.x !== rival.x) l.mira = rival.x > l.x ? 1 : -1;
}
