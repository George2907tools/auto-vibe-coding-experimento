// Seleccion de frames y dibujo de la celda 160x128 con el ancla (pies) en (80,120).

export const CELDA = { w: 160, h: 128, ax: 80, ay: 120 };
export const PASOS_POR_SEGUNDO = 60;

/** Frame de una animacion tras `pasos` pasos logicos desde que empezo. Sin bucle se queda en el ultimo. */
export function indiceFrame({ frames, fps, loop }, pasos) {
  const i = Math.floor((Math.max(0, pasos) * fps) / PASOS_POR_SEGUNDO);
  return loop ? i % frames : Math.min(i, frames - 1);
}

/** Pasos logicos que dura una pasada completa de la animacion. */
export function duracionPasos({ frames, fps }) {
  return Math.ceil((frames * PASOS_POR_SEGUNDO) / fps);
}

export function rectFuente({ row }, frame) {
  return [frame * CELDA.w, row * CELDA.h, CELDA.w, CELDA.h];
}

/** Dibuja un frame con los pies en (x, y) de pantalla. `mirando` = 1 derecha, -1 izquierda (reflejado). */
export function dibujarSprite(ctx, hoja, anim, frame, x, y, mirando = 1) {
  const [sx, sy, w, h] = rectFuente(anim, frame);
  const px = Math.round(x);
  const py = Math.round(y);
  if (mirando >= 0) {
    ctx.drawImage(hoja, sx, sy, w, h, px - CELDA.ax, py - CELDA.ay, w, h);
    return;
  }
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(-1, 1);
  ctx.drawImage(hoja, sx, sy, w, h, -CELDA.ax, -CELDA.ay, w, h);
  ctx.restore();
}
