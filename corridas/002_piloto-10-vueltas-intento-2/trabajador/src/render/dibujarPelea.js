// Fondo desplazado por la cámara y los dos luchadores. Solo lee el estado.
import { PERSONAJES } from '../datos/personajes.js';
import { cajasDano, cajasGolpe } from '../logica/cajas.js';
import { cajaDe } from '../logica/proyectiles.js';
import { ANCHO } from '../motor/lienzo.js';
import { dibujarLuchador } from './sprites.js';

export const SUELO_Y = 320;
const COLOR_DANO = '#27e0ff';
const COLOR_GOLPE = '#ff2d55';

/** Proyectiles desde el atlas de efectos, centrados en su caja y mirando a donde van. */
function dibujarProyectiles(ctx, lista, efectos, camara) {
  if (!efectos) return;
  for (const p of lista) {
    const { cuadros } = efectos.datos.animaciones[p.sprite];
    const total = cuadros.reduce((suma, c) => suma + c.dur, 0);
    let resto = p.tick % total;
    const c = cuadros.find((q) => (resto -= q.dur) < 0);
    ctx.save();
    ctx.translate(Math.round(p.x + p.w / 2) - camara, SUELO_Y + Math.round(p.y + p.h / 2));
    ctx.scale(p.orientacion, 1);
    ctx.drawImage(efectos.atlas, c.x, c.y, c.w, c.h, -c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
}

function dibujarCajas(ctx, cajas, camara, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  for (const c of cajas) {
    const x = Math.round(c.x) - camara;
    const y = SUELO_Y + Math.round(c.y);
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x, y, Math.round(c.w), Math.round(c.h));
    ctx.globalAlpha = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, Math.round(c.w) - 1, Math.round(c.h) - 1);
  }
}

export function dibujarPelea(ctx, estado, recursos, { cajas = false, efectos = null } = {}) {
  // La sacudida mueve la escena (no el HUD) sin salirse del fondo.
  const maxima = (recursos.fondo.width ?? Infinity) - ANCHO;
  const sacudida = efectos?.desplazamiento() ?? 0;
  const camara = sacudida
    ? Math.min(maxima, Math.max(0, Math.round(estado.camara.x) + sacudida))
    : Math.round(estado.camara.x);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(recursos.fondo, -camara, 0);
  // Quien ataca va por delante: su extremidad no queda tapada por el rival.
  const orden = [...estado.luchadores].sort((a, b) => Boolean(a.ataque) - Boolean(b.ataque));
  for (const l of orden) {
    dibujarLuchador(ctx, recursos.personajes[l.id], l, Math.round(l.x) - camara, SUELO_Y + Math.round(l.y));
  }
  const proyectiles = estado.proyectiles ?? [];
  dibujarProyectiles(ctx, proyectiles, recursos.efectos, camara);
  efectos?.dibujar(ctx, recursos.efectos, camara, SUELO_Y);
  if (!cajas) return;
  ctx.save();
  ctx.lineWidth = 1;
  for (const l of estado.luchadores) {
    dibujarCajas(ctx, cajasDano(l), camara, COLOR_DANO);
    // La caja de ataque se ve durante toda la fase activa, aunque ya haya conectado.
    const ataque = l.ataque && { ...l, ataque: { ...l.ataque, conectado: false, hechos: [] } };
    if (ataque) dibujarCajas(ctx, cajasGolpe(ataque, PERSONAJES[l.id].movimientos), camara, COLOR_GOLPE);
  }
  dibujarCajas(ctx, proyectiles.map(cajaDe), camara, COLOR_GOLPE);
  ctx.restore();
}
