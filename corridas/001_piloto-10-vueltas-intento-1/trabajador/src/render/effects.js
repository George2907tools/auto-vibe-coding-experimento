// Efectos visuales del combate (T-10): chispas, polvo, sacudida de camara y cajas de depuracion.
// Solo leen el estado y los eventos: nunca alteran la simulacion.
import { hitboxDe, hurtboxesDe } from '../engine/collision.js';
import { medioDe, tramoVertical } from '../engine/physics.js';
import { SUELO_Y, VISTA, CAMARA } from '../data/stages.js';

const PASOS_SACUDIDA = 10;

/** Cual de los efectos comunes corresponde a un evento (o null). */
export function efectoDe(ev) {
  if (ev.tipo === 'hit') return { id: 'hit-spark', x: ev.x, y: ev.y };
  if (ev.tipo === 'block') return { id: 'block-spark', x: ev.x, y: ev.y };
  if (ev.tipo === 'caida' || ev.tipo === 'aterrizaje') return { id: 'polvo', x: ev.x, y: SUELO_Y };
  return null;
}

/** @param {Record<string, {imagen:any, datos:object}>} fx  efectos cargados por el loader */
export function crearEfectos(fx) {
  let activos = [];
  let sacudida = 0;
  return {
    emitir(eventos) {
      for (const ev of eventos) {
        const e = efectoDe(ev);
        if (e) activos.push({ ...e, t: 0 });
        if ((ev.tipo === 'hit' && ev.fuerte) || ev.tipo === 'ko') sacudida = PASOS_SACUDIDA;
      }
    },
    update() {
      for (const e of activos) e.t++;
      activos = activos.filter((e) => Math.floor((e.t * fx[e.id].datos.fps) / 60) < fx[e.id].datos.frames.length);
      if (sacudida > 0) sacudida--;
    },
    /** Camara con la que dibujar: vaiven de pocos pixeles, siempre dentro del escenario. */
    camara(base) {
      if (!sacudida) return base;
      const d = (sacudida % 4 < 2 ? 1 : -1) * Math.ceil((3 * sacudida) / PASOS_SACUDIDA);
      return Math.min(CAMARA.max, Math.max(CAMARA.min, base + d));
    },
    dibujar(ctx, camara) {
      for (const e of activos) {
        const { imagen, datos } = fx[e.id];
        const { w, h, anchor } = datos.frame;
        const i = Math.floor((e.t * datos.fps) / 60);
        const x = Math.round(e.x) - Math.round(camara) - anchor[0];
        const y = Math.round(e.y) - anchor[1];
        if (x < VISTA.ancho && x + w > 0) ctx.drawImage(imagen, i * w, 0, w, h, x, y, w, h);
      }
    },
    lista: () => activos.map((e) => ({ id: e.id, t: e.t, x: e.x, y: e.y })),
  };
}

/** Sombra eliptica en el suelo; se encoge y aclara al subir. */
export function medidasSombra(f) {
  const k = Math.max(0.35, 1 - f.altura / 160);
  return { rx: Math.round((f.cuerpo.medio + 8) * k), ry: Math.max(2, Math.round(5 * k)), alfa: 0.45 * k };
}

export function dibujarSombra(ctx, f, camara) {
  const { rx, ry, alfa } = medidasSombra(f);
  ctx.fillStyle = `rgba(0, 0, 0, ${alfa.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(Math.round(f.x) - Math.round(camara), SUELO_Y - 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Modo ?boxes=1: hurt verde, hit roja, cuerpo azul. */
export function dibujarCajas(ctx, luchadores, datos, camara) {
  const c = Math.round(camara);
  const trazar = ([x, y, w, h], color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x) - c + 0.5, Math.round(y) + 0.5, w - 1, h - 1);
  };
  luchadores.forEach((f, i) => {
    const medio = medioDe(f);
    const [abajo, arriba] = tramoVertical(f);
    trazar([f.x - medio, SUELO_Y - arriba, 2 * medio, arriba - abajo], '#3399ff');
    for (const hurt of hurtboxesDe(f, datos[i])) trazar(hurt, '#33ff55');
    const hit = hitboxDe(f, datos[i]);
    if (hit) trazar(hit, '#ff3333');
  });
}

// Cabezas por encima del cuerpo del rival (B-013): se redibuja el recorte de la cabeza de quien no ataca.
const CABEZA_ENCIMA = new Set(['idle', 'walk', 'crouch', 'block']);
export const MARGEN_CABEZA = 1;

/** Recortes [x, y, w, h] en el mundo de las cabezas a redibujar; null donde no toca o donde se pisarian. */
export function recortesDeCabeza(luchadores, datos) {
  // Con un golpe en curso no se toca nada: la extremidad que ataca debe verse delante.
  if (luchadores.some((f) => f.ataque)) return [null, null];
  const r = luchadores.map((f, i) => {
    if (!CABEZA_ENCIMA.has(f.estado)) return null;
    const [cabeza] = hurtboxesDe(f, datos[i]);
    const m = MARGEN_CABEZA;
    return [cabeza[0] - m, cabeza[1] - m, cabeza[2] + 2 * m, cabeza[3] + 2 * m];
  });
  const [a, b] = r;
  if (a && b && a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) return [null, null];
  return r;
}
