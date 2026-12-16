// Evidencia visual: hojas de contacto, detalle ampliado y cajas. Usa png.js y una fuente bitmap 5x7 propia.
// Uso: node scripts/gen/hojas.js [id]  (genera los sprites en memoria y escribe evidencia/assets/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePNG } from './png.js';
import { CELDA } from './skeleton.js';
import { ORDEN_FILAS } from './poses.js';

// Glifos 5x7: cada fila es un string de 5 caracteres ('#' = pixel).
const G = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.', D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####', F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.####', H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '.###.|..#..|..#..|..#..|..#..|..#..|.###.', J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.####|#....|#....|.###.|....#|....#|####.', T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.', V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#', X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', 1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####', 3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', 5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '..##.|.#...|#....|####.|#...#|#...#|.###.', 7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|.####|....#|...#.|.##..',
  '-': '.....|.....|.....|#####|.....|.....|.....', _: '.....|.....|.....|.....|.....|.....|#####',
  '.': '.....|.....|.....|.....|.....|.##..|.##..', ':': '.....|.##..|.##..|.....|.##..|.##..|.....',
  '/': '....#|...#.|...#.|..#..|.#...|.#...|#....', '(': '..#..|.#...|#....|#....|#....|.#...|..#..',
  ')': '..#..|...#.|....#|....#|....#|...#.|..#..', '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  '=': '.....|.....|#####|.....|#####|.....|.....', ' ': '.....|.....|.....|.....|.....|.....|.....',
  ',': '.....|.....|.....|.....|.##..|..#..|.#...', '%': '##..#|##.#.|...#.|..#..|.#...|.#.##|#..##',
  '#': '.#.#.|#####|.#.#.|.#.#.|#####|.#.#.|.....',
};

export class Lienzo {
  constructor(w, h, bg = [58, 62, 74]) {
    this.w = w; this.h = h; this.data = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { this.data[i * 4] = bg[0]; this.data[i * 4 + 1] = bg[1]; this.data[i * 4 + 2] = bg[2]; this.data[i * 4 + 3] = 255; }
  }
  px(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const k = (y * this.w + x) * 4;
    this.data[k] = c[0]; this.data[k + 1] = c[1]; this.data[k + 2] = c[2]; this.data[k + 3] = 255;
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  caja(x, y, w, h, c, grosor = 1) {
    this.rect(x, y, w, grosor, c); this.rect(x, y + h - grosor, w, grosor, c);
    this.rect(x, y, grosor, h, c); this.rect(x + w - grosor, y, grosor, h, c);
  }
  texto(x, y, s, c = [240, 240, 240], escala = 1) {
    let cx = x;
    for (const ch of String(s).toUpperCase()) {
      const g = (G[ch] || G[' ']).split('|');
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j][i] === '#') this.rect(cx + i * escala, y + j * escala, escala, escala, c);
      cx += 6 * escala;
    }
  }
  /** Copia un RGBA (sw x sh) con recorte (sx,sy,cw,ch), escala entera y mezcla alfa. */
  blit(src, sw, sh, sx, sy, cw, ch, dx, dy, esc = 1) {
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const xs = sx + i, ys = sy + j;
      if (xs < 0 || ys < 0 || xs >= sw || ys >= sh) continue;
      const k = (ys * sw + xs) * 4;
      if (src[k + 3] === 0) continue;
      const c = [src[k], src[k + 1], src[k + 2]];
      this.rect(dx + i * esc, dy + j * esc, esc, esc, c);
    }
  }
  png() { return encodePNG({ width: this.w, height: this.h, data: this.data }); }
}

const guardar = (ruta, buf) => { fs.mkdirSync(path.dirname(ruta), { recursive: true }); fs.writeFileSync(ruta, buf); return ruta; };

function hojaContacto(id, r, filas, ruta) {
  const margenL = 96, margenT = 14, W = margenL + 8 * CELDA.w, H = margenT + filas.length * CELDA.h;
  const L = new Lienzo(W, H, [60, 64, 78]);
  filas.forEach((nombre, fila) => {
    const y = margenT + fila * CELDA.h;
    L.rect(0, y, W, 1, [84, 88, 104]);
    L.texto(4, y + 4, nombre, [255, 232, 140]);
    L.texto(4, y + 16, `${r.json.animations[nombre].frames}F ${r.json.animations[nombre].fps}FPS`, [170, 176, 196]);
    for (let i = 0; i < 8; i++) {
      const x = margenL + i * CELDA.w;
      L.rect(x, y, 1, CELDA.h, [76, 80, 96]);
      if (i < r.frames[nombre].length) {
        // linea de suelo (ancla)
        L.rect(x + 8, y + CELDA.ancla[1] + 1, CELDA.w - 16, 1, [96, 100, 118]);
        L.blit(r.frames[nombre][i], CELDA.w, CELDA.h, 0, 0, CELDA.w, CELDA.h, x, y, 1);
        L.texto(x + 3, y + 3, String(i), [150, 156, 176]);
      }
    }
  });
  L.texto(4, 3, id, [255, 255, 255]);
  return guardar(ruta, L.png());
}

function detalle(id, r, ruta, pedidos) {
  const esc = 3, cw = 156, ch = 122, sx = 2, sy = 2;
  const cols = 3, filas = Math.ceil(pedidos.length / cols);
  const L = new Lienzo(cols * (cw * esc + 8) + 8, filas * (ch * esc + 28) + 8, [60, 64, 78]);
  pedidos.forEach(([anim, idx], k) => {
    const x = 8 + (k % cols) * (cw * esc + 8), y = 8 + Math.floor(k / cols) * (ch * esc + 28);
    L.texto(x, y + 2, `${anim} ${idx}`, [255, 232, 140], 2);
    L.rect(x, y + 24 + (CELDA.ancla[1] - sy + 1) * esc, cw * esc, 2, [90, 94, 112]);
    L.blit(r.frames[anim][idx], CELDA.w, CELDA.h, sx, sy, cw, ch, x, y + 24, esc);
  });
  return guardar(ruta, L.png());
}

function cajas(id, r, ruta, pedidos) {
  const esc = 2, cw = 150, ch = 124, sx = 5, sy = 2;
  const L = new Lienzo(pedidos.length * (cw * esc + 6) + 6, ch * esc + 34, [60, 64, 78]);
  pedidos.forEach(([anim, idx], k) => {
    const x = 6 + k * (cw * esc + 6), y = 28;
    L.texto(x, 6, `${anim} ${idx}`, [255, 232, 140], 2);
    L.rect(x, y + (CELDA.ancla[1] - sy + 1) * esc, cw * esc, 1, [90, 94, 112]);
    L.blit(r.frames[anim][idx], CELDA.w, CELDA.h, sx, sy, cw, ch, x, y, esc);
    const d = r.json.anims[anim][idx];
    const pr = (b, c, g = 1) => L.caja(x + (CELDA.ancla[0] + b[0] - sx) * esc, y + (CELDA.ancla[1] + b[1] - sy) * esc, b[2] * esc, b[3] * esc, c, g);
    pr(d.pushbox, [90, 160, 255]);
    for (const h of d.hurtboxes) pr(h, [60, 255, 90], 2);
    if (d.hitbox) pr(d.hitbox, [255, 50, 50], 2);
    // ancla
    L.rect(x + (CELDA.ancla[0] - sx) * esc - 2, y + (CELDA.ancla[1] - sy) * esc, 5, 1, [255, 255, 255]);
    L.rect(x + (CELDA.ancla[0] - sx) * esc, y + (CELDA.ancla[1] - sy) * esc - 2, 1, 5, [255, 255, 255]);
  });
  return guardar(ruta, L.png());
}

const primerActivo = (r, anim) => Math.max(0, r.json.anims[anim].findIndex((f) => f.active));

/** Personaje + efecto compuestos, para los ataques que salen de la celda. */
function efectosCompuestos(id, r, efectos, ruta) {
  const casos = [];
  for (const [anim, frames] of Object.entries(r.json.anims)) frames.forEach((f, i) => { if (f.fx) casos.push([anim, i, f]); });
  if (!casos.length) return null;
  const esc = 2, cw = 260, ch = 132, cols = 3;
  const L = new Lienzo(cols * (cw * esc + 6) + 6, Math.ceil(casos.length / cols) * (ch * esc + 28) + 6, [60, 64, 78]);
  casos.forEach(([anim, i, f], k) => {
    const x = 6 + (k % cols) * (cw * esc + 6), y = 6 + Math.floor(k / cols) * (ch * esc + 28);
    const ax = 100, ay = 122; // ancla del personaje dentro del recuadro
    L.texto(x, y + 2, `${anim} ${i} + ${f.fx.id} ${f.fx.frame}`, [255, 232, 140], 2);
    const by = y + 22;
    L.rect(x, by + (ay + 1) * esc, cw * esc, 2, [90, 94, 112]);
    const fx = efectos[f.fx.id];
    const { w, h, anchor } = fx.json.frame;
    const pintaFx = () => L.blit(fx.celdas[f.fx.frame], w, h, 0, 0, w, h, x + (ax + f.fx.x - anchor[0]) * esc, by + (ay + f.fx.y - anchor[1]) * esc, esc);
    const atras = f.fx.id === 'ofira-muda';
    if (atras) pintaFx();
    L.blit(r.frames[anim][i], CELDA.w, CELDA.h, 0, 0, CELDA.w, CELDA.h, x + (ax - CELDA.ancla[0]) * esc, by + (ay - CELDA.ancla[1]) * esc, esc);
    if (!atras) pintaFx();
  });
  return guardar(ruta, L.png());
}

/** Todos los efectos (frame a frame, x2), etiquetados con su id, tamano y dueno. Cruz blanca = ancla. */
function hojaEfectos(efectos, ruta) {
  const esc = 2, ids = Object.keys(efectos);
  const W = Math.max(...ids.map((i) => (efectos[i].json.frame.w * esc + 6) * efectos[i].celdas.length)) + 12;
  const H = ids.reduce((s, i) => s + efectos[i].json.frame.h * esc + 30, 8);
  const L = new Lienzo(W, H, [60, 64, 78]);
  let y = 6;
  for (const id of ids) {
    const { celdas, json } = efectos[id];
    const { w, h, anchor } = json.frame;
    L.texto(6, y, `fx-${id} (${w}x${h}, ${celdas.length} frames, ${json.owner})`, [255, 232, 140], 2);
    celdas.forEach((c, i) => {
      const x = 6 + i * (w * esc + 6);
      L.rect(x, y + 20, w * esc, h * esc, [44, 48, 62]);
      L.blit(c, w, h, 0, 0, w, h, x, y + 20, esc);
      L.rect(x + anchor[0] * esc - 2, y + 20 + anchor[1] * esc, 5, 1, [255, 255, 255]);
      L.rect(x + anchor[0] * esc, y + 20 + anchor[1] * esc - 2, 1, 5, [255, 255, 255]);
    });
    y += h * esc + 30;
  }
  return guardar(ruta, L.png());
}

/** Los personajes en idle (frame 0), misma escala y misma linea de suelo. `negro` = siluetas solidas. */
function elenco(resultados, ruta, negro) {
  const esc = 3, cw = 124, ids = Object.keys(resultados);
  const L = new Lienzo(Math.min(ids.length, 4) * cw * esc, Math.ceil(ids.length / 4) * (124 * esc + 24), negro ? [214, 214, 220] : [60, 64, 78]);
  ids.forEach((id, k) => {
    const x = (k % 4) * cw * esc, y = Math.floor(k / 4) * (124 * esc + 24);
    let f = resultados[id].frames.idle[0];
    if (negro) {
      f = f.slice();
      for (let i = 0; i < f.length; i += 4) f[i] = f[i + 1] = f[i + 2] = 0;
    }
    L.rect(x, y + (CELDA.ancla[1] + 1) * esc, cw * esc, 2, negro ? [120, 120, 130] : [110, 114, 134]);
    L.blit(f, CELDA.w, CELDA.h, 18, 0, cw, 122, x, y, esc);
    if (!negro) L.texto(x + 8, y + 124 * esc, id, [255, 232, 140], 2);
  });
  return guardar(ruta, L.png());
}

export function generarEvidencia(resultados, dir, efectos = {}) {
  const out = [];
  if (Object.keys(resultados).length > 1) {
    out.push(elenco(resultados, path.join(dir, 'elenco.png'), false));
    out.push(elenco(resultados, path.join(dir, 'siluetas.png'), true));
  }
  if (Object.keys(efectos).length) out.push(hojaEfectos(efectos, path.join(dir, 'efectos.png')));
  for (const [id, r] of Object.entries(resultados)) {
    out.push(hojaContacto(id, r, ORDEN_FILAS.slice(0, 9), path.join(dir, `hoja-${id}-1.png`)));
    out.push(hojaContacto(id, r, ORDEN_FILAS.slice(9), path.join(dir, `hoja-${id}-2.png`)));
    const comp = efectosCompuestos(id, r, efectos, path.join(dir, `${id}-efectos.png`));
    if (comp) out.push(comp);
    const dev = process.env.RUDOS_DETALLE ? process.env.RUDOS_DETALLE.split(',').map((t) => { const [a, i] = t.split(':'); return [a, +i]; }) : null;
    out.push(detalle(id, r, path.join(dir, `${id}-detalle.png`), dev || [
      ['idle', 0], ['punch', primerActivo(r, 'punch')], ['kick', primerActivo(r, 'kick')], ['special', primerActivo(r, 'special')], ['special2', primerActivo(r, 'special2')], ['win', r.json.anims.win.length - 1],
    ]));
    out.push(cajas(id, r, path.join(dir, `${id}-cajas.png`), [
      ['idle', 0], ['punch', primerActivo(r, 'punch')], ['highPunch', primerActivo(r, 'highPunch') + 1], ['kick', primerActivo(r, 'kick')], ['crouchKick', primerActivo(r, 'crouchKick')],
    ]));
  }
  return out;
}

const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const { construir, raizProyecto } = await import('./build.js');
  const os = await import('node:os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rudos-hojas-'));
  const { resultados, efectos } = construir({ out: tmp, solo: process.argv[2] || null });
  for (const f of generarEvidencia(resultados, path.join(raizProyecto, 'evidencia', 'assets'), efectos)) console.log('evidencia', path.relative(raizProyecto, f));
  fs.rmSync(tmp, { recursive: true, force: true });
}
