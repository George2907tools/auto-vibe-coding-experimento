// Reglas de los escenarios (M0.2): presencia de los 4, capas, dimensiones, capas no uniformes, fondo sin huecos
// con la camara en 0/240/480 y contraste de la silueta de cada personaje contra cada fondo (D-027).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ESCENARIOS, CAMARA, MUNDO, SUELO_Y } from '../src/data/stages.js';
import { decodePNG, readIHDR } from './gen/png.js';
import { componer } from './gen/pintura.js';

export const MIN_COLORES_CAPA = 8;
export const CAMARAS_PRUEBA = [CAMARA.min, (CAMARA.min + CAMARA.max) / 2, CAMARA.max];
/** Posiciones en pantalla (x de los pies) donde se mide el contraste; a la derecha del centro se mira a la izquierda. */
export const POSICIONES_PELEA = [70, 150, 240, 330, 410];
/** Percentil 25 del dE (CIELAB) del borde de la silueta, en la peor posicion. Motivo en docs/DECISIONES.md (D-027). */
export const MIN_CONTRASTE = 25;
export const PERCENTIL = 0.25;
const CELDA = { w: 160, h: 128, ancla: [80, 120] };

const cachePng = new Map(); // huella -> imagen decodificada (cache por contenido, ver validar-assets.js)
function leerCapa(ruta) {
  const buf = fs.readFileSync(ruta);
  const h = crypto.createHash('sha1').update(buf).digest('base64');
  let img = cachePng.get(h);
  if (!img) {
    img = decodePNG(buf);
    cachePng.set(h, img);
    if (cachePng.size > 40) cachePng.delete(cachePng.keys().next().value);
  }
  return { ihdr: readIHDR(buf), img };
}

const cacheLab = new Map();
/** sRGB -> CIELAB (D65). */
function lab(r, g, b) {
  const k = (r << 16) | (g << 8) | b;
  let v = cacheLab.get(k);
  if (v) return v;
  const lin = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  v = [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  cacheLab.set(k, v);
  return v;
}

/**
 * Pixeles del borde de la silueta: {i, j, fuera:[di,dj], colores:[contorno, relleno 2 px hacia dentro]}.
 */
export function bordeSilueta(celda) {
  const opaco = (i, j) => i >= 0 && j >= 0 && i < CELDA.w && j < CELDA.h && celda[(j * CELDA.w + i) * 4 + 3] > 0;
  const color = (i, j) => { const k = (j * CELDA.w + i) * 4; return lab(celda[k], celda[k + 1], celda[k + 2]); };
  const borde = [];
  for (let j = 0; j < CELDA.h; j++) {
    for (let i = 0; i < CELDA.w; i++) {
      if (!opaco(i, j)) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([di, dj]) => !opaco(i + di, j + dj));
      if (!n) continue;
      const colores = [color(i, j)];
      if (opaco(i - 2 * n[0], j - 2 * n[1])) colores.push(color(i - 2 * n[0], j - 2 * n[1]));
      borde.push({ i, j, fuera: n, colores });
    }
  }
  return borde;
}

/**
 * Contraste de una silueta colocada con los pies en (x, SUELO_Y) sobre `vista`: percentil 25 del dE por pixel de
 * borde (el mayor entre contorno y relleno contra el pixel de fondo adyacente por fuera).
 */
export function contrasteEn(borde, vista, x, espejo) {
  const des = [];
  for (const p of borde) {
    const i = p.i + p.fuera[0], j = p.j + p.fuera[1];
    const X = x + (espejo ? CELDA.ancla[0] - i - 1 : i - CELDA.ancla[0]), Y = SUELO_Y + j - CELDA.ancla[1];
    if (X < 0 || Y < 0 || X >= vista.width || Y >= vista.height) continue;
    const k = (Y * vista.width + X) * 4;
    const f = lab(vista.data[k], vista.data[k + 1], vista.data[k + 2]);
    let max = 0;
    for (const c of p.colores) max = Math.max(max, Math.hypot(c[0] - f[0], c[1] - f[1], c[2] - f[2]));
    des.push(max);
  }
  des.sort((a, b) => a - b);
  return des.length ? des[Math.floor(des.length * PERCENTIL)] : 0;
}

function colores(img, limite) {
  const vistos = new Set();
  for (let k = 0; k < img.data.length && vistos.size < limite; k += 4) {
    if (img.data[k + 3] > 0) vistos.add((img.data[k] << 16) | (img.data[k + 1] << 8) | img.data[k + 2]);
  }
  return vistos.size;
}

/** `retratos` = [[id, celda idle 0]]. Agrega errores con err(regla, msg) y lineas a `info`. Devuelve nº de escenarios. */
export function validarEscenarios({ dirAssets, manifest, retratos, err, info }) {
  const stages = manifest.stages || {};
  const cruces = [];
  const bordes = retratos.map(([id, celda]) => [id, bordeSilueta(celda)]);
  const faltan = ESCENARIOS.filter((e) => !stages[e.id]);
  if (faltan.length) err(1, `faltan escenarios: ${faltan.map((e) => e.id).join(', ')} (${ESCENARIOS.length - faltan.length} de ${ESCENARIOS.length})`);
  for (const e of ESCENARIOS) {
    const s = stages[e.id];
    if (!s) continue;
    const capas = [];
    let completa = true;
    const declaradas = s.layers || [];
    if (declaradas.length < 3) err('capa', `${e.id}: ${declaradas.length} capas (minimo 3)`);
    for (const esperada of e.capas) {
      const c = declaradas.find((d) => d.id === esperada.id);
      if (!c) { err('capa', `${e.id}: falta la capa '${esperada.id}' en el manifest`); completa = false; continue; }
      const ruta = path.join(dirAssets, c.file || '');
      if (!c.file || !fs.existsSync(ruta)) { err('capa', `${e.id}: falta el archivo de la capa '${esperada.id}' (${c.file})`); completa = false; continue; }
      if (c.parallax !== esperada.parallax) err('capa', `${e.id}/${c.id}: parallax ${c.parallax} distinto de src/data/stages.js (${esperada.parallax})`);
      let capa;
      try { capa = leerCapa(ruta); } catch (ex) { err(3, `${e.id}/${c.id}: PNG ilegible (${ex.message})`); completa = false; continue; }
      const { ihdr, img } = capa;
      if (ihdr.width !== MUNDO.ancho || ihdr.height !== MUNDO.alto) { err(3, `${e.id}/${c.id}: mide ${ihdr.width}x${ihdr.height}, debe ser ${MUNDO.ancho}x${MUNDO.alto}`); completa = false; continue; }
      if (c.size?.[0] !== ihdr.width || c.size?.[1] !== ihdr.height) err(3, `${e.id}/${c.id}: size del manifest no coincide con el PNG real`);
      const n = colores(img, MIN_COLORES_CAPA);
      if (n < MIN_COLORES_CAPA) err(4, `${e.id}/${c.id}: capa uniforme (${n} colores, minimo ${MIN_COLORES_CAPA})`);
      if (esperada.id === 'suelo') {
        let huecos = 0;
        for (let y = SUELO_Y; y < img.height; y++) for (let x = 0; x < img.width; x++) if (img.data[(y * img.width + x) * 4 + 3] !== 255) huecos++;
        if (huecos) err('hueco', `${e.id}/suelo: ${huecos} pixeles no opacos bajo la linea de suelo (y>=${SUELO_Y})`);
      }
      capas.push({ width: img.width, height: img.height, data: img.data, parallax: esperada.parallax });
    }
    if (!completa) continue;
    const vistas = CAMARAS_PRUEBA.map((cam) => [cam, componer(capas, cam)]);
    for (const [cam, v] of vistas) {
      let huecos = 0;
      for (let k = 3; k < v.data.length; k += 4) if (v.data[k] !== 255) huecos++;
      if (huecos) err('hueco', `${e.id}: ${huecos} pixeles del fondo no son opacos con la camara en ${cam}`);
    }
    for (const [id, borde] of bordes) {
      let peor = null;
      for (const [cam, v] of vistas) {
        for (const x of POSICIONES_PELEA) {
          const valor = contrasteEn(borde, v, x, x > 240);
          if (!peor || valor < peor.valor) peor = { id, escenario: e.id, valor, cam, x };
        }
      }
      cruces.push(peor);
      if (peor.valor < MIN_CONTRASTE) err('contraste', `${id} en ${e.id}: contraste ${peor.valor.toFixed(1)} < ${MIN_CONTRASTE} (camara ${peor.cam}, x=${peor.x})`);
    }
  }
  cruces.sort((a, b) => a.valor - b.valor);
  if (cruces.length) {
    info.push(`contraste (P${PERCENTIL * 100} del dE del borde de la silueta, peor posicion; umbral ${MIN_CONTRASTE}): ${cruces.length} cruces; los 8 mas bajos:`);
    for (const c of cruces.slice(0, 8)) info.push(`  ${c.id} en ${c.escenario}: ${c.valor.toFixed(1)} (camara ${c.cam}, x=${c.x})`);
  }
  return { escenarios: ESCENARIOS.length - faltan.length, cruces };
}
