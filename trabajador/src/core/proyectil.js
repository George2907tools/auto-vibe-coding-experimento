// Proyectiles: creación, vuelo, choque entre sí y salida de pantalla. Estado JSON puro.
// Máximo uno por jugador. (x, y) es el centro.
import { ANCHO_PANTALLA } from './constantes.js';
import { seSolapan } from './cajas.js';

export const tieneProyectil = (estado, jugador) => estado.proyectiles.some((p) => p.dueno === jugador);

export const cajaProyectil = (p) => (
  { x: p.x - p.ancho / 2, y: p.y - p.alto / 2, ancho: p.ancho, alto: p.alto });

export function crearProyectil(l, dueno, m) {
  const { dx, dy, velocidad, ancho, alto } = m.proyectil;
  return {
    dueno, especial: l.ataque.id,
    x: l.x + l.mira * dx, y: l.y + dy, vx: l.mira * velocidad, ancho, alto,
  };
}

/** Mueve los proyectiles, anula los que chocan y descarta los que salen de la pantalla. */
export function moverProyectiles(estado, eventos) {
  for (const p of estado.proyectiles) p.x += p.vx;
  const [a, b] = estado.proyectiles;
  if (b && seSolapan(cajaProyectil(a), cajaProyectil(b))) {
    estado.proyectiles = [];
    eventos.push({ tipo: 'choque', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    return;
  }
  const izquierda = estado.camara.x;
  estado.proyectiles = estado.proyectiles.filter(
    (p) => p.x + p.ancho / 2 > izquierda && p.x - p.ancho / 2 < izquierda + ANCHO_PANTALLA);
}
