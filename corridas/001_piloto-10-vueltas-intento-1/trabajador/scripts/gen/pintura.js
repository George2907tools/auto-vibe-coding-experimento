// Primitivas de pintura para los fondos (pixel-art sin antialias, deterministas).
// Una "Tela" es una capa RGBA de 960x270; los colores son [r,g,b] y `a` (0..1) mezcla sobre lo ya pintado.
import { hex } from './raster.js';
import { Lienzo } from './hojas.js';

export { hex };
export const ANCHO = 960, ALTO = 270;

/** Generador pseudoaleatorio con semilla (mulberry32). Nunca usar Math.random en los fondos. */
export function azar(semilla) {
  let s = semilla >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.entre = (a, b) => a + r() * (b - a);
  r.ent = (a, b) => Math.floor(a + r() * (b - a + 1));
  r.uno = (lista) => lista[Math.floor(r() * lista.length)];
  return r;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
export const mezcla = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));

export class Tela {
  constructor(w = ANCHO, h = ALTO) { this.width = w; this.height = h; this.data = new Uint8Array(w * h * 4); }
  px(x, y, c, a = 1) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || a <= 0) return;
    const d = this.data, k = (y * this.width + x) * 4;
    const ad = d[k + 3] / 255;
    if (a >= 1 || ad === 0) {
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = Math.round(Math.min(1, a) * 255);
      return;
    }
    const sal = a + ad * (1 - a);
    for (let i = 0; i < 3; i++) d[k + i] = Math.round((c[i] * a + d[k + i] * ad * (1 - a)) / sal);
    d[k + 3] = Math.round(sal * 255);
  }
  rect(x, y, w, h, c, a = 1) {
    const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width, Math.round(x + w)), y1 = Math.min(this.height, Math.round(y + h));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.px(i, j, c, a);
  }
  /** Degradado vertical con dithering ordenado. paradas = [[y, color], ...]; `pasos` = bandas por tramo. */
  degradado(paradas, { x = 0, w = this.width, a = 1, pasos = 6 } = {}) {
    for (let p = 0; p + 1 < paradas.length; p++) {
      const [ya, ca] = paradas[p], [yb, cb] = paradas[p + 1];
      for (let y = ya; y < yb; y++) {
        const t = ((y - ya) / (yb - ya)) * pasos;
        const n = Math.floor(t), f = t - n;
        for (let i = x; i < x + w; i++) {
          const q = n + (f > bayer(i, y) ? 1 : 0);
          this.px(i, y, mezcla(ca, cb, q / pasos), a);
        }
      }
    }
  }
  /** Bruma sin bordes duros: la opacidad sube de 0 (y0) a `a` (y1), dithering incluido, y se mantiene hasta y2. */
  bruma(y0, y1, y2, c, a) {
    for (let y = y0; y < y2; y++) {
      const v = Math.min(1, (y - y0) / (y1 - y0)) * 10;
      for (let x = 0; x < this.width; x++) this.px(x, y, c, ((Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)) / 10) * a);
    }
  }
  /** Poligono relleno (par-impar). `color` puede ser funcion (x,y) => [r,g,b]. */
  poli(puntos, color, a = 1) {
    const ys = puntos.map((p) => p[1]);
    const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(this.height - 1, Math.ceil(Math.max(...ys)));
    const fn = typeof color === 'function';
    for (let y = y0; y <= y1; y++) {
      const cy = y + 0.5, cortes = [];
      for (let i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
        const [xa, ya] = puntos[i], [xb, yb] = puntos[j];
        if ((ya > cy) !== (yb > cy)) cortes.push(((xb - xa) * (cy - ya)) / (yb - ya) + xa);
      }
      cortes.sort((p, q) => p - q);
      for (let k = 0; k + 1 < cortes.length; k += 2) {
        for (let x = Math.ceil(cortes[k] - 0.5); x + 0.5 < cortes[k + 1]; x++) this.px(x, y, fn ? color(x, y) : color, a);
      }
    }
  }
  elipse(cx, cy, rx, ry, c, a = 1) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.px(x, y, c, a);
      }
    }
  }
  /** Halo luminoso: opacidad por bandas con dithering que decae desde el centro. */
  halo(cx, cy, rx, ry, c, fuerza = 0.6, bandas = 8) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        if (d >= 1) continue;
        const v = (1 - d) ** 1.6 * bandas;
        const q = Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0);
        this.px(x, y, c, (q / bandas) * fuerza);
      }
    }
  }
  linea(x0, y0, x1, y1, c, grosor = 1, a = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    let ux = null, uy = null;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      if (x === ux && y === uy) continue;
      ux = x; uy = y;
      this.rect(x - (grosor >> 1), y - (grosor >> 1), grosor, grosor, c, a);
    }
  }
  /** Texto con la fuente bitmap 5x7 de hojas.js. */
  texto(x, y, s, c, escala = 1, a = 1) {
    const ancho = s.length * 6 * escala, L = new Lienzo(ancho, 7 * escala, [0, 0, 0]);
    L.texto(0, 0, s, [255, 255, 255], escala);
    for (let j = 0; j < 7 * escala; j++) for (let i = 0; i < ancho; i++) if (L.data[(j * ancho + i) * 4] === 255) this.px(x + i, y + j, c, a);
  }
}

/** Compone capas [{data,width,parallax}] tal como se ven con la camara en `cam` (vista ancho x 270). */
export function componer(capas, cam = 0, ancho = 480) {
  const data = new Uint8Array(ancho * ALTO * 4);
  for (const capa of capas) {
    const dx = Math.round(cam * capa.parallax);
    for (let y = 0; y < ALTO; y++) {
      for (let x = 0; x < ancho; x++) {
        const xs = x + dx;
        if (xs < 0 || xs >= capa.width) continue;
        const s = (y * capa.width + xs) * 4, al = capa.data[s + 3];
        if (al === 0) continue;
        const d = (y * ancho + x) * 4;
        if (al === 255 || data[d + 3] === 0) {
          data[d] = capa.data[s]; data[d + 1] = capa.data[s + 1]; data[d + 2] = capa.data[s + 2]; data[d + 3] = al;
          continue;
        }
        const a = al / 255, ad = data[d + 3] / 255, sal = a + ad * (1 - a);
        for (let i = 0; i < 3; i++) data[d + i] = Math.round((capa.data[s + i] * a + data[d + i] * ad * (1 - a)) / sal);
        data[d + 3] = Math.round(sal * 255);
      }
    }
  }
  return { width: ancho, height: ALTO, data };
}
