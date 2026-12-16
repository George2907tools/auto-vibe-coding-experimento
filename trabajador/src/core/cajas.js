// Cajas AABB. Una caja relativa es [x, y, ancho, alto] respecto al ancla (pies),
// con el personaje mirando a la derecha.
import { ALTO_EMPUJE, ALTO_EMPUJE_AGACHADO } from './constantes.js';
import { obtenerPersonaje } from '../data/personajes.js';

/** Convierte una caja relativa a coordenadas del mundo, espejándola si mira a la izquierda. */
export function cajaMundo([rx, ry, ancho, alto], x, y, mira) {
  return { x: mira >= 0 ? x + rx : x - rx - ancho, y: y + ry, ancho, alto };
}

// El margen iguala los dos lados: sin él, el redondeo decide quién toca cuando dos bordes coinciden.
const MARGEN = 1e-6;

export function seSolapan(a, b) {
  return a.x + MARGEN < b.x + b.ancho && b.x + MARGEN < a.x + a.ancho
    && a.y + MARGEN < b.y + b.alto && b.y + MARGEN < a.y + a.alto;
}

const ESTADOS_AGACHADOS = ['agacharse', 'golpe_agachado', 'patada_agachada', 'bloqueo_agachado'];
export const estaAgachado = (l) => ESTADOS_AGACHADOS.includes(l.estado);

/** Zona vulnerable de un luchador según su estado. */
export function hurtbox(l) {
  const { ancho, alto, altoAgachado } = obtenerPersonaje(l.id).cuerpo;
  let h = alto;
  if (estaAgachado(l)) h = altoAgachado;
  else if (!l.enSuelo) h = Math.round(alto * 0.85);
  return cajaMundo([-ancho / 2, -h, ancho, h], l.x, l.y, l.mira);
}

/** Caja que impide que dos cuerpos se atraviesen. */
export function cajaEmpuje(l) {
  const { ancho } = obtenerPersonaje(l.id).cuerpo;
  const h = estaAgachado(l) ? ALTO_EMPUJE_AGACHADO : ALTO_EMPUJE;
  return cajaMundo([-ancho / 2, -h, ancho, h], l.x, l.y, l.mira);
}
