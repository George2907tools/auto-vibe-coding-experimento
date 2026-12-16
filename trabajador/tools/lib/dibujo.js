// Primitivas de pixel art: cada "grupo" (una extremidad, el torso, la cabeza) se rasteriza
// con sombreado de 3 tonos y contorno propio, y se compone sobre el lienzo en orden.

export const CONTORNO = [22, 16, 28];
const LUZ = [0.55, -0.83]; // desde arriba y adelante

export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));

/** Material de 3 tonos [sombra, base, luz] a partir de un color base '#rrggbb'. */
export function material(base) {
  const c = hex(base);
  return [
    [c[0] * 0.62, c[1] * 0.58, c[2] * 0.68].map(Math.round),
    c,
    c.map((v, i) => Math.round(v + (255 - v) * [0.32, 0.32, 0.24][i])),
  ];
}

export const oscurecer = (mat) => mat.map((c) => c.map((v) => Math.round(v * 0.74)));

export class Grupo {
  constructor(ancho, alto) {
    this.ancho = ancho;
    this.alto = alto;
    this.pix = new Map(); // indice -> color
    this.detalles = []; // [x, y, color] sin contorno
  }

  poner(x, y, color) {
    // Se deja 1 px libre alrededor para el contorno y 1 px de margen de cuadro.
    if (x >= 2 && y >= 2 && x < this.ancho - 2 && y < this.alto - 2) this.pix.set(y * this.ancho + x, color);
  }

  #recorrer(x0, y0, x1, y1, fn) {
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) fn(x, y, x + 0.5, y + 0.5);
    }
  }

  #tono(mat, nx, ny) {
    const d = nx * LUZ[0] + ny * LUZ[1];
    return mat[d < -0.22 ? 0 : d > 0.62 ? 2 : 1];
  }

  /** Cápsula afinada de a (radio r0) a b (radio r1). */
  capsula(a, b, r0, r1, mat) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy || 1;
    const r = Math.max(r0, r1);
    this.#recorrer(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r,
      (x, y, px, py) => {
        const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2));
        const radio = r0 + (r1 - r0) * t;
        const ox = px - (a[0] + dx * t), oy = py - (a[1] + dy * t);
        if (ox * ox + oy * oy <= radio * radio) this.poner(x, y, this.#tono(mat, ox / radio, oy / radio));
      });
  }

  /** Elipse rotada `ang` radianes. */
  elipse(c, rx, ry, ang, mat) {
    const cs = Math.cos(ang), sn = Math.sin(ang), r = Math.max(rx, ry);
    this.#recorrer(c[0] - r, c[1] - r, c[0] + r, c[1] + r, (x, y, px, py) => {
      const ox = px - c[0], oy = py - c[1];
      const u = (ox * cs + oy * sn) / rx, v = (-ox * sn + oy * cs) / ry;
      if (u * u + v * v <= 1) this.poner(x, y, this.#tono(mat, u * cs - v * sn, u * sn + v * cs));
    });
  }

  /** Polígono relleno de un tono (0 sombra, 1 base, 2 luz). */
  poligono(puntos, mat, tono = 1) {
    const xs = puntos.map((p) => p[0]), ys = puntos.map((p) => p[1]);
    this.#recorrer(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y, px, py) => {
      let dentro = false;
      for (let i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
        const [xi, yi] = puntos[i], [xj, yj] = puntos[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) dentro = !dentro;
      }
      if (dentro) this.poner(x, y, mat[tono]);
    });
  }

  /** Píxel de detalle (ojos, costuras) que se pinta encima del grupo. */
  punto(p, color) {
    this.detalles.push([Math.floor(p[0]), Math.floor(p[1]), color]);
  }

  linea(a, b, color) {
    const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1));
    for (let i = 0; i <= n; i++) this.punto([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], color);
  }
}

export class Lienzo {
  constructor(ancho, alto) {
    this.ancho = ancho;
    this.alto = alto;
    this.rgba = new Uint8Array(ancho * alto * 4);
  }

  pintar(x, y, c, a = 255) {
    if (x < 0 || y < 0 || x >= this.ancho || y >= this.alto) return;
    this.rgba.set([c[0], c[1], c[2], a], (y * this.ancho + x) * 4);
  }

  /** Dibuja el grupo con contorno oscuro de 1 px. */
  componer(g, contorno = CONTORNO) {
    for (const i of g.pix.keys()) {
      const x = i % g.ancho, y = Math.floor(i / g.ancho);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!g.pix.has((y + dy) * g.ancho + x + dx)) this.pintar(x + dx, y + dy, contorno);
      }
    }
    for (const [i, c] of g.pix) this.pintar(i % g.ancho, Math.floor(i / g.ancho), c);
    for (const [x, y, c] of g.detalles) {
      if (x >= 1 && y >= 1 && x < this.ancho - 1 && y < this.alto - 1) this.pintar(x, y, c);
    }
  }
}

// ---------------------------------------------------------------------------
// Accesorios (def.accesorios.<nombre> = { color: clave de paleta, ... }).
// Firma: (grupo, e = esqueleto, material, opciones). La capa de dibujo la indica ACCESORIOS.

// +1 si el cuerpo se lanza o cae (las telas vuelan más).
const vuelo = (e) => (e.pose.mf[0] > 0.8 || Math.abs(e.pose.inc) > 15 ? 1 : 0);
const sobreSuelo = (p, r = 4) => [Math.max(r, p[0]), Math.min(p[1], 101 - r)];

export const ACCESORIOS = {
  cresta: {
    capa: 'cabeza',
    pintar(g, e, mat, { alto = 8 } = {}) {
      const c = e.cabeza, ry = e.md.cabezaAlto, rx = e.md.cabezaAncho;
      for (let i = 0; i < 5; i++) {
        const u = -rx * 0.7 + i * rx * 0.34, h = alto * (i === 0 || i === 4 ? 0.7 : 1);
        g.poligono([c.en(u - 2.5, -ry * 0.7), c.en(u + 2, -ry - h), c.en(u + 3, -ry * 0.7)], mat, i % 2 ? 2 : 1);
      }
      g.capsula(c.en(-rx * 0.8, -ry * 0.65), c.en(rx * 0.55, -ry * 0.85), 2, 2, mat);
    },
  },
  cintaLarga: {
    capa: 'fondo',
    pintar(g, e, mat, { largo = 30 } = {}) {
      const c = e.cabeza, v = vuelo(e), o = e.pose.resp ?? 0;
      for (const [dy, f] of [[0, 1], [5, 0.75]]) {
        const a = c.en(-e.md.cabezaAncho, -4);
        const b = sobreSuelo([a[0] - largo * f * 0.55, a[1] + 6 + dy - v * 6 + o]);
        const d = sobreSuelo([a[0] - largo * f, a[1] + 12 + dy - v * 14 - o]);
        g.capsula(a, b, 2, 2.6, mat);
        g.capsula(b, d, 2.6, 1.2, mat);
      }
    },
  },
  orejeras: {
    capa: 'cabeza',
    pintar(g, e, mat, { radio = 4.5 } = {}) {
      const c = e.cabeza, ry = e.md.cabezaAlto;
      g.capsula(c.en(-3, 0), c.en(-1, -ry - 1), 1.2, 1.2, mat);
      g.capsula(c.en(-1, -ry - 1), c.en(4, -ry), 1.2, 1.2, mat);
      g.elipse(c.en(-3, 1), radio * 0.85, radio, c.ang, mat);
      // orejas puntiagudas sobre la diadema
      g.poligono([c.en(-6, -ry + 1), c.en(-6, -ry - 7), c.en(-1, -ry - 1)], mat, 1);
      g.poligono([c.en(2, -ry), c.en(6, -ry - 6), c.en(7, -ry + 2)], mat, 2);
    },
  },
  capa: {
    capa: 'fondo',
    pintar(g, e, mat, { largo = 46, ancho = 20 } = {}) {
      const v = vuelo(e), o = e.pose.resp ?? 0;
      const a = e.enTorso(0.98, 2), b = e.enTorso(0.95, -e.md.hombro - 3);
      const d = sobreSuelo([b[0] - ancho * (0.7 + v * 0.7), b[1] + largo * (1 - v * 0.3) - o], 1);
      const f = sobreSuelo([e.cadera[0] - 2 - v * 6, b[1] + largo * (1 - v * 0.15)], 1);
      g.poligono([a, b, d, f], mat, 1);
      g.poligono([b, d, [d[0] + 5, d[1]]], mat, 0);
      g.capsula(b, a, 3, 3, mat);
    },
  },
  mascara: {
    capa: 'cabeza',
    // cubre de la nariz a la barbilla; con `completa` tapa toda la cara y deja una ranura
    pintar(g, e, mat, { completa = false, ojos = [255, 90, 220] } = {}) {
      const c = e.cabeza, rx = e.md.cabezaAncho, ry = e.md.cabezaAlto;
      const alto = completa ? -ry * 0.7 : 1;
      g.poligono([c.en(-rx * 0.1, alto), c.en(rx + 1, alto), c.en(rx + 1, ry * 0.45), c.en(rx * 0.5, ry + 1), c.en(-rx * 0.2, ry * 0.7)], mat, 1);
      if (completa) g.linea(c.en(rx * 0.25, -1.5), c.en(rx * 0.85, -1.5), ojos);
      else g.linea(c.en(0, 2), c.en(rx, 2), mat[2]);
    },
  },
  // Sustituye el grosor de las piernas (lo aplica el generador), no se pinta aparte.
  pantalonAncho: { capa: 'pierna' },
};

// ---------------------------------------------------------------------------
// Efectos del especial. Firma: (grupo, { e, mat, nivel 1..3, limite }) -> void.
// Todo queda por encima de y=101 para no alterar el apoyo en el suelo.

const acotar = (p, m = 5) => [Math.max(m, Math.min(127 - m, p[0])), Math.max(m, Math.min(101 - m, p[1]))];
const claro = (mat) => [mat[2], [255, 252, 235], [255, 255, 255]];

export const EFECTOS = {
  orbe(g, { e, mat, nivel }) {
    const r = 2.5 + nivel * 1.8, mano = e.brazoF.mano;
    const c = acotar([mano[0] + (nivel > 1 ? 4 : 0), mano[1]], r + 4);
    g.elipse(c, r, r, 0, mat);
    g.elipse([c[0] + 0.5, c[1] - 0.5], r * 0.45, r * 0.45, 0, claro(mat));
    for (let i = 0; i < nivel * 3; i++) {
      const a = i * 2.4 + nivel;
      g.punto([c[0] + Math.cos(a) * (r + 2.5), c[1] + Math.sin(a) * (r + 2.5)], mat[2]);
    }
  },
  // líneas de velocidad detrás y arco de choque delante del hombro
  estela(g, { e, mat, nivel }) {
    const h = e.brazoF.raiz;
    for (let i = -1; i <= 2; i++) {
      const y = h[1] + i * 11, x = e.cadera[0] - 14 - Math.abs(i) * 3;
      g.capsula(acotar([x - 8 - nivel * 7, y]), acotar([x, y]), 0.6, 2, mat);
    }
    const c = [h[0] + 8, h[1] + 4], r = 7 + nivel * 2.5;
    for (let a = -1.1; a < 1.1; a += 0.22) {
      g.capsula(acotar([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]), acotar([c[0] + Math.cos(a + 0.22) * r, c[1] + Math.sin(a + 0.22) * r]), 1.8, 1.8, claro(mat));
    }
  },
  // tres tajos curvos delante de la mano
  zarpas(g, { e, mat, nivel }) {
    const h = e.brazoF.mano, l = 6 + nivel * 4;
    for (let i = -1; i <= 1; i++) {
      const a = acotar([h[0] + 2, h[1] - l + i * 7]), b = acotar([h[0] + 7 + nivel * 2, h[1] + i * 7]), c = acotar([h[0] + 1, h[1] + l + i * 7]);
      g.capsula(a, b, 0.6, 2, mat);
      g.capsula(b, c, 2, 0.6, mat);
    }
  },
  // arco de barrida a ras de suelo alrededor del pie delantero
  barrida(g, { e, mat, nivel }) {
    const t = e.piernaF.tobillo, rx = 12 + nivel * 8, c = [t[0] - rx * 0.6, t[1] - 9];
    const q = (x) => acotar([c[0] + Math.cos(x) * rx, c[1] + Math.sin(x) * 9], 3);
    for (let a = -0.6; a < 2.8; a += 0.2) {
      const grueso = (x) => Math.max(0.6, 3.2 - (x + 0.6) * 0.8);
      g.capsula(q(a), q(a + 0.2), grueso(a), grueso(a + 0.2), mat);
    }
  },
  // energía oscura: núcleo negro con halo y esquirlas
  oscuro(g, { e, mat, nivel }) {
    const r = 3 + nivel * 2.2, m = e.brazoF.mano;
    const c = acotar([m[0] + 4, m[1]], r + 6);
    g.elipse(c, r + 1.5, r + 1.5, 0, mat);
    g.elipse(c, r * 0.7, r * 0.7, 0, [[10, 4, 18], [28, 8, 40], [60, 20, 80]]);
    for (let i = 0; i < 3 + nivel * 2; i++) {
      const a = i * 1.9 + nivel * 0.7, p = (d, k) => acotar([c[0] + Math.cos(a + k) * d, c[1] + Math.sin(a + k) * d], 2);
      g.poligono([p(r, -0.3), p(r + 6, 0), p(r, 0.3)], mat, i % 2 ? 2 : 1);
    }
  },
  // golpe contra el suelo: onda aplastada, grietas de energía y escombros
  impacto(g, { e, mat, nivel }) {
    const x = Math.max(30, Math.min(98, e.brazoF.mano[0])), roca = [[70, 62, 58], [128, 116, 102], [176, 164, 146]];
    g.elipse([x, 98], 10 + nivel * 6, 2.5, 0, mat);
    for (let i = 0; i < 4 + nivel * 2; i++) {
      const lado = i % 2 ? 1 : -1, d = 9 + ((i * 7) % 17) + nivel * 3;
      const p = acotar([x + lado * d, 96 - ((i * 11) % (8 + nivel * 7))], 5);
      const t = 2 + (i % 3);
      g.poligono([[p[0] - t, p[1] + 1], [p[0], p[1] - t], [p[0] + t, p[1]], [p[0] + 1, p[1] + t]], roca, i % 3);
    }
    for (const lado of [-1, 1]) g.capsula(acotar([x + lado * 6, 95]), acotar([x + lado * (10 + nivel * 4), 90 - nivel * 5]), 2.2, 0.8, claro(mat));
  },
};
