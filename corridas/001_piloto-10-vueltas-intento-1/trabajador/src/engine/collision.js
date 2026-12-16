// Cajas del frame vigente colocadas en el mundo (T-10). Las cajas del sprite son [x, y, ancho, alto] relativas
// al ancla (pies) mirando a la derecha; y del mundo crece hacia abajo. Modulo puro.

/** Coloca una caja local en el mundo, reflejada si mira a la izquierda. */
export function aMundo([x, y, w, h], fx, fy, mirando) {
  return [mirando >= 0 ? fx + x : fx - x - w, fy + y, w, h];
}

export const frameActual = (f, datos) => datos.anims[f.anim][f.frame];

export const INVULNERABLES = new Set(['launch', 'down', 'getup', 'ko']);

export function hurtboxesDe(f, datos) {
  if (INVULNERABLES.has(f.estado)) return [];
  return frameActual(f, datos).hurtboxes.map((c) => aMundo(c, f.x, f.y, f.mirando));
}

export function hitboxDe(f, datos) {
  const fr = f.ataque ? frameActual(f, datos) : null;
  return fr?.active && fr.hitbox ? aMundo(fr.hitbox, f.x, f.y, f.mirando) : null;
}

/** Interseccion de dos cajas, o null si no se solapan (tocarse no cuenta). */
export function solape(a, b) {
  const x = Math.max(a[0], b[0]);
  const y = Math.max(a[1], b[1]);
  const w = Math.min(a[0] + a[2], b[0] + b[2]) - x;
  const h = Math.min(a[1] + a[3], b[1] + b[3]) - y;
  return w > 0 && h > 0 ? [x, y, w, h] : null;
}

/** Punto de contacto {x, y} del golpe de `atacante` sobre `defensor`, o null. Un golpe ya usado no vuelve a dar. */
export function contacto(atacante, datosAtacante, defensor, datosDefensor) {
  if (!atacante.ataque || atacante.ataque.impacto) return null;
  const hit = hitboxDe(atacante, datosAtacante);
  if (!hit) return null;
  for (const hurt of hurtboxesDe(defensor, datosDefensor)) {
    const s = solape(hit, hurt);
    if (s) return { x: s[0] + s[2] / 2, y: s[1] + s[3] / 2 };
  }
  return null;
}
