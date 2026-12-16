// Primitivas de pixel-art: mascaras binarias (sin antialias), contorno y sombreado de 3 tonos.
// Coordenadas en "espacio de celda" (flotantes); el pixel (x,y) tiene su centro en (x+.5, y+.5).
// Luz fija arriba-izquierda.

export const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const LUZ = [-0.55, -0.83]; // direccion HACIA la luz (arriba-izquierda)

/** Capa RGBA con origen desplazado para admitir coordenadas negativas (para detectar y no recortar). */
export class Capa {
  constructor(w, h, ox = 0, oy = 0) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy;
    this.data = new Uint8Array(w * h * 4);
  }
  dentro(x, y) { const i = x + this.ox, j = y + this.oy; return i >= 0 && j >= 0 && i < this.w && j < this.h; }
  poner(x, y, rgb, a = 255) {
    const i = x + this.ox, j = y + this.oy;
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    const k = (j * this.w + i) * 4;
    this.data[k] = rgb[0]; this.data[k + 1] = rgb[1]; this.data[k + 2] = rgb[2]; this.data[k + 3] = a;
  }
  alfa(x, y) {
    const i = x + this.ox, j = y + this.oy;
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return 0;
    return this.data[(j * this.w + i) * 4 + 3];
  }
}

export class Mascara {
  constructor(x0, y0, w, h) {
    this.x0 = x0; this.y0 = y0; this.w = Math.max(0, w); this.h = Math.max(0, h);
    this.d = new Uint8Array(this.w * this.h);
    this.aux = null; // Float32Array opcional (parametro t a lo largo de una cadena)
  }
  tiene(x, y) {
    const i = x - this.x0, j = y - this.y0;
    return i >= 0 && j >= 0 && i < this.w && j < this.h && this.d[j * this.w + i] !== 0;
  }
  poner(x, y, v = 1) {
    const i = x - this.x0, j = y - this.y0;
    if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.d[j * this.w + i] = v;
  }
  auxEn(x, y) {
    if (!this.aux) return 0;
    return this.aux[(y - this.y0) * this.w + (x - this.x0)];
  }
  cuenta() { let n = 0; for (let i = 0; i < this.d.length; i++) if (this.d[i]) n++; return n; }
  vacia() { return this.cuenta() === 0; }
  cada(fn) {
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (this.d[j * this.w + i]) fn(this.x0 + i, this.y0 + j);
  }
  /** Caja ajustada de los pixeles activos: [x0,y0,x1,y1] (x1,y1 exclusivos) o null. */
  caja() {
    let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity;
    this.cada((x, y) => { if (x < a) a = x; if (y < b) b = y; if (x + 1 > c) c = x + 1; if (y + 1 > e) e = y + 1; });
    return a === Infinity ? null : [a, b, c, e];
  }
  clon() { const m = new Mascara(this.x0, this.y0, this.w, this.h); m.d.set(this.d); if (this.aux) m.aux = this.aux.slice(); return m; }
  trasladar(dx, dy) { const m = this.clon(); m.x0 += dx; m.y0 += dy; return m; }
}

function crear(bx0, by0, bx1, by1) {
  const x0 = Math.floor(bx0), y0 = Math.floor(by0);
  return new Mascara(x0, y0, Math.ceil(bx1) - x0 + 1, Math.ceil(by1) - y0 + 1);
}

export function unir(...ms) {
  const lista = ms.filter((m) => m && m.w && m.h);
  if (!lista.length) return new Mascara(0, 0, 0, 0);
  const x0 = Math.min(...lista.map((m) => m.x0)), y0 = Math.min(...lista.map((m) => m.y0));
  const x1 = Math.max(...lista.map((m) => m.x0 + m.w)), y1 = Math.max(...lista.map((m) => m.y0 + m.h));
  const r = new Mascara(x0, y0, x1 - x0, y1 - y0);
  const conAux = lista.some((m) => m.aux);
  if (conAux) r.aux = new Float32Array(r.w * r.h);
  for (const m of lista) {
    m.cada((x, y) => {
      const k = (y - r.y0) * r.w + (x - r.x0);
      if (!r.d[k]) { r.d[k] = 1; if (m.aux) r.aux[k] = m.auxEn(x, y); }
    });
  }
  return r;
}
export function interseccion(a, b) {
  const r = new Mascara(a.x0, a.y0, a.w, a.h);
  if (a.aux) r.aux = a.aux.slice();
  a.cada((x, y) => { if (b.tiene(x, y)) r.poner(x, y); });
  return r;
}
export function restar(a, b) {
  const r = new Mascara(a.x0, a.y0, a.w, a.h);
  if (a.aux) r.aux = a.aux.slice();
  a.cada((x, y) => { if (!b.tiene(x, y)) r.poner(x, y); });
  return r;
}
/** Filtra una mascara con un predicado f(x,y). */
export function filtrar(a, f) {
  const r = new Mascara(a.x0, a.y0, a.w, a.h);
  if (a.aux) r.aux = a.aux.slice();
  a.cada((x, y) => { if (f(x, y)) r.poner(x, y); });
  return r;
}

/** Elipse (con rotacion en radianes). */
export function elipse(cx, cy, rx, ry, rot = 0) {
  const R = Math.max(rx, ry) + 1;
  const m = crear(cx - R, cy - R, cx + R, cy + R);
  const c = Math.cos(rot), s = Math.sin(rot);
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
    const px = m.x0 + i + 0.5 - cx, py = m.y0 + j + 0.5 - cy;
    const u = (px * c + py * s) / rx, v = (-px * s + py * c) / ry;
    if (u * u + v * v <= 1) m.d[j * m.w + i] = 1;
  }
  return m;
}

/** Poligono (even-odd) con puntos [[x,y],...]. */
export function poligono(pts) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const m = crear(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
    const px = m.x0 + i + 0.5, py = m.y0 + j + 0.5;
    let dentro = false;
    for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
      const [xa, ya] = pts[a], [xb, yb] = pts[b];
      if ((ya > py) !== (yb > py) && px < ((xb - xa) * (py - ya)) / (yb - ya) + xa) dentro = !dentro;
    }
    if (dentro) m.d[j * m.w + i] = 1;
  }
  return m;
}

/** Capsula afilada entre dos puntos con radios r1 y r2. `t0`,`t1` = rango del parametro aux. */
export function capsula(x1, y1, r1, x2, y2, r2, t0 = 0, t1 = 1) {
  const R = Math.max(r1, r2) + 1;
  const m = crear(Math.min(x1, x2) - R, Math.min(y1, y2) - R, Math.max(x1, x2) + R, Math.max(y1, y2) + R);
  m.aux = new Float32Array(m.w * m.h);
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
    const px = m.x0 + i + 0.5, py = m.y0 + j + 0.5;
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    const qx = x1 + dx * t, qy = y1 + dy * t;
    const r = r1 + (r2 - r1) * t;
    if ((px - qx) ** 2 + (py - qy) ** 2 <= r * r) { m.d[j * m.w + i] = 1; m.aux[j * m.w + i] = t0 + (t1 - t0) * t; }
  }
  return m;
}

/** Cadena de cápsulas por puntos [[x,y],...] y radios []. El parametro aux va de 0 a 1 por longitud. */
export function cadena(pts, radios) {
  const segs = [];
  let total = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segs.push(l); total += l;
  }
  let acum = 0;
  const ms = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const t0 = total ? acum / total : 0;
    acum += segs[i];
    const t1 = total ? acum / total : 1;
    ms.push(capsula(pts[i][0], pts[i][1], radios[i], pts[i + 1][0], pts[i + 1][1], radios[i + 1], t0, t1));
  }
  return unir(...ms);
}

/** Dilata 4-conectado `n` veces. */
export function dilatar(a, n = 1) {
  let cur = a;
  for (let k = 0; k < n; k++) {
    const r = new Mascara(cur.x0 - 1, cur.y0 - 1, cur.w + 2, cur.h + 2);
    cur.cada((x, y) => { r.poner(x, y); r.poner(x + 1, y); r.poner(x - 1, y); r.poner(x, y + 1); r.poner(x, y - 1); });
    cur = r;
  }
  return cur;
}

/** Mapa de tonos 0=sombra,1=base,2=luz (Uint8Array del tamano de la mascara), luz arriba-izquierda. */
export function tonos(m, { desenfoque = 2, luz = 0.5, sombra = 0.3 } = {}) {
  const pad = desenfoque * 2 + 2;
  const W = m.w + pad * 2, H = m.h + pad * 2;
  let a = new Float32Array(W * H);
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.d[j * m.w + i]) a[(j + pad) * W + i + pad] = 1;
  const caja = (src, horiz) => {
    const out = new Float32Array(W * H);
    const r = desenfoque, n = 2 * r + 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) {
        const xx = horiz ? x + k : x, yy = horiz ? y : y + k;
        if (xx >= 0 && yy >= 0 && xx < W && yy < H) s += src[yy * W + xx];
      }
      out[y * W + x] = s / n;
    }
    return out;
  };
  for (let p = 0; p < 2; p++) a = caja(caja(a, true), false);
  const s = new Float32Array(m.w * m.h);
  let maxS = 1e-6;
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
    if (!m.d[j * m.w + i]) continue;
    const x = i + pad, y = j + pad;
    const gx = (a[y * W + x + 1] - a[y * W + x - 1]) / 2, gy = (a[(y + 1) * W + x] - a[(y - 1) * W + x]) / 2;
    const v = -(gx * LUZ[0] + gy * LUZ[1]);
    s[j * m.w + i] = v;
    if (Math.abs(v) > maxS) maxS = Math.abs(v);
  }
  const t = new Uint8Array(m.w * m.h);
  for (let k = 0; k < t.length; k++) {
    if (!m.d[k]) continue;
    const v = s[k] / maxS;
    t[k] = v > luz ? 2 : v < -sombra ? 0 : 1;
  }
  return t;
}

/** Pinta la mascara. `color(x,y,tono,m)` devuelve [r,g,b] o `rampa` = [sombra, base, luz]. */
export function pintar(capa, m, t, color) {
  m.cada((x, y) => {
    const tono = t[(y - m.y0) * m.w + (x - m.x0)];
    const c = typeof color === 'function' ? color(x, y, tono, m) : color[tono];
    if (c) capa.poner(x, y, c);
  });
}

/** Contorno exterior de 1 px (4-conectado). */
export function contorno(capa, m, rgb) {
  m.cada((x, y) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!m.tiene(x + dx, y + dy)) capa.poner(x + dx, y + dy, rgb);
    }
  });
}

/** Oscurece una rampa (para extremidades lejanas). */
export function oscurecer(rampa, f = 0.72) {
  return rampa.map((c) => [Math.round(c[0] * f), Math.round(c[1] * f), Math.min(255, Math.round(c[2] * (f + 0.06)))]);
}

/** Dibuja una parte completa: contorno + relleno sombreado. */
export function dibujarParte(capa, m, color, { contornoRgb, oscuro = false, opciones } = {}) {
  if (m.vacia()) return;
  if (contornoRgb) contorno(capa, m, contornoRgb);
  pintar(capa, m, tonos(m, opciones), color);
}
