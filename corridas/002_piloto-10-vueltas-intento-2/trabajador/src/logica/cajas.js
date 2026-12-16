// Hitboxes y hurtboxes en coordenadas de mundo. Lógica pura.
// Una caja es { x, y, w, h } con (x, y) la esquina superior izquierda.
import { movEspecial } from '../datos/especiales.js';

/** Caja relativa al ancla (x hacia delante) llevada al mundo según la orientación. */
export function aMundo(luchador, caja) {
  const x = luchador.orientacion === 1 ? luchador.x + caja.x : luchador.x - caja.x - caja.w;
  return { x, y: luchador.y + caja.y, w: caja.w, h: caja.h };
}

/** Intersección AABB estricta: tocarse por el borde no cuenta. */
export function seCruzan(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Fase del ataque en curso: 'arranque' | 'activo' | 'recuperacion' | null. */
export function faseDe(l) {
  if (!l.ataque) return null;
  const { arranque, activo } = l.ataque;
  if (l.tickEstado < arranque) return 'arranque';
  return l.tickEstado < arranque + activo ? 'activo' : 'recuperacion';
}

export function esInvulnerable(l) {
  return l.estado === 'caer' || l.estado === 'levantarse' || l.vida <= 0;
}

/** Cajas que reciben daño (mundo). Tendido o levantándose: ninguna. */
export function cajasDano(l) {
  if (esInvulnerable(l)) return [];
  const { alto, ancho } = l;
  const caja = (w, arriba, abajo) => aMundo(l, { x: -w / 2, y: -arriba, w, h: arriba - abajo });
  const propia = l.ataque?.especial && faseDe(l) === 'activo' && movEspecial(l.ataque).cajaDano;
  if (propia) return [aMundo(l, propia)];
  if (l.estado === 'saltar' || l.y < 0) return [caja(ancho, alto * 0.85, alto * 0.05)];
  if (l.altoActual < alto) return [caja(ancho + 8, l.altoAgachado, 0)];
  return [caja(ancho, alto, alto * 0.45), caja(ancho, alto * 0.45, 0)];
}

/** Impactos del especial vigentes en este tick y aún sin conectar: [{ indice, impacto }]. */
export function impactosActivos(l) {
  if (!l.ataque?.especial || faseDe(l) !== 'activo') return [];
  const t = l.tickEstado - l.ataque.arranque;
  return movEspecial(l.ataque).impactos
    .map((impacto, indice) => ({ indice, impacto }))
    .filter(({ indice, impacto: c }) => t >= c.desde && t <= c.hasta && !l.ataque.hechos.includes(indice));
}

/** Cajas de ataque activas en este tick (mundo). Vacío si ya conectó. */
export function cajasGolpe(l, movimientos) {
  if (l.ataque?.especial) return impactosActivos(l).map(({ impacto }) => aMundo(l, impacto));
  if (faseDe(l) !== 'activo' || l.ataque.conectado) return [];
  const t = l.tickEstado - l.ataque.arranque;
  return movimientos[l.ataque.id].cajas.golpe
    .filter((c) => t >= c.desde && t <= c.hasta)
    .map((c) => aMundo(l, c));
}
