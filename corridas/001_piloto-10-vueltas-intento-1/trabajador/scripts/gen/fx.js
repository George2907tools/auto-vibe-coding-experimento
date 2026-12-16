// Efectos separados de la celda del personaje (assets/sprites/fx-*.png): la parte de un ataque que no cabe en
// 160x128 o que se queda en el escenario. Cada frame se dibuja respecto a su ancla, mirando a la derecha, y declara
// hitbox/hurtboxes relativas a esa ancla. La posicion (ancla del efecto respecto al ancla del personaje) va en el
// JSON del personaje, frame a frame (`fx: {id, frame, x, y}`).
import { Capa, hex, elipse, poligono, cadena, capsula, unir, filtrar, restar, tonos, pintar, contorno } from './raster.js';
import { rampa } from './chars/comun.js';
import ofira from './chars/ofira.js';
import { renderizarFrame } from './skeleton.js';
import { muestrear } from './poses.js';

const ACERO = rampa('#4a5262', '#848fa2', '#c6d0de');
const HIERRO = rampa('#22252e', '#3c414e', '#5c6374');
const OCRE = rampa('#6a3a1e', '#b0662c', '#e59a4c');
const AMBAR = rampa('#c47400', '#ffab14', '#ffe680');
const POLVO = rampa('#8a7456', '#c2a878', '#efe0b4');
const PIEDRA = rampa('#4a3c34', '#7a675a', '#a8958a');
const PIEL_VACIA = rampa('#6a9a86', '#a6d6be', '#e4fff0');
const NEGRO = hex('#121016');

const parte = (capa, mask, color, borde = NEGRO, opciones = { desenfoque: 1 }) => {
  if (borde) contorno(capa, mask, borde);
  pintar(capa, mask, tonos(mask, opciones), color);
};

/** Tramo del brazo telescopico (desde la muneca) + tenaza. */
function piston(largo) {
  return {
    dibujar(capa, ax, ay) {
      parte(capa, capsula(ax, ay, 2.2, ax + largo, ay, 2.2), ACERO);
      for (let x = 10; x < largo - 4; x += 14) parte(capa, capsula(ax + x, ay, 3.6, ax + x + 3, ay, 3.6), OCRE);
      const M = (a, b) => [ax + largo + a, ay + b];
      parte(capa, unir(poligono([M(-2, -5), M(3, -5.5), M(3, 5.5), M(-2, 5)]),
        cadena([M(2, -4), M(7, -6), M(12, -2.5)], [2.4, 2, 1.4]), cadena([M(2, 4), M(7, 6), M(12, 2.5)], [2.4, 2, 1.4])), HIERRO);
    },
    hitbox: [largo - 4, -9, 20, 18],
    hurtboxes: [[0, -4, largo + 12, 8]],
  };
}

/** Ondas del iman: arcos que convergen hacia la herradura y chatarra arrastrada. */
function iman(fase) {
  return {
    dibujar(capa, ax, ay) {
      for (let k = 0; k < 4; k++) {
        const r = 16 + ((k * 13 - fase * 4.4 + 52) % 52);
        const anillo = restar(elipse(ax, ay, r, r), elipse(ax - 0.4, ay, r - 2.6, r - 2.6));
        parte(capa, filtrar(anillo, (x, y) => x - ax > r * 0.66 && Math.abs(y - ay) < 27), k % 2 ? AMBAR : ACERO, null);
      }
      for (let k = 0; k < 6; k++) {
        const x = ax + 14 + ((k * 23 - fase * 9 + 90) % 62), y = ay + ((k * 17) % 41) - 20;
        parte(capa, poligono([[x, y - 2.4], [x + 3, y], [x, y + 2.4], [x - 2, y]]), HIERRO);
      }
    },
    hitbox: [14, -26, 62, 52],
    hurtboxes: [],
  };
}

/** Onda del pisoton: polvo y piedras a ras de suelo, expandiendose a ambos lados. */
function onda(i) {
  const radio = [22, 42, 62][i], alto = [20, 15, 9][i];
  return {
    dibujar(capa, ax, ay) {
      for (const s of [-1, 1]) {
        const x = ax + s * radio;
        let m = poligono([[x - s * 16, ay], [x - s * 7, ay - alto * 0.55], [x - s * 2, ay - alto * 0.3], [x + s * 4, ay - alto], [x + s * 6, ay - alto * 0.35], [x + s * 10, ay]]);
        m = unir(m, elipse(x - s * 9, ay - 3, 6, 3.5), elipse(x - s * 2, ay - 4, 4.5, 4));
        parte(capa, filtrar(m, (_x, y) => y < ay), POLVO, NEGRO, { desenfoque: 2 });
        for (let k = 0; k < 3; k++) {
          const px = x - s * (k * 8 - 4), py = ay - alto * (0.9 + (k % 2) * 0.4) + k * 2;
          parte(capa, poligono([[px - 2.4, py], [px, py - 2.6], [px + 2.8, py + 0.4], [px, py + 2.2]]), PIEDRA);
        }
      }
    },
    hitbox: [-radio - 10, -alto, 2 * radio + 20, alto],
    hurtboxes: [],
  };
}

/** Piel vacia de OFIRA: su propia figura en guardia, palida y con huecos de escamas; se arruga y colapsa. */
let pielBase = null;
function muda(i) {
  const k = [1, 0.7, 0.36][i];
  return {
    dibujar(capa, ax, ay) {
      pielBase ??= renderizarFrame(ofira, muestrear(ofira.animaciones.idle)[0], { etiqueta: 'fx-ofira-muda' }).celda;
      const ancho = 1 + (1 - k) * 0.3; // al colapsar se ensancha
      for (let y = Math.floor(-100 * k); y <= 0; y++) {
        for (let x = -70; x < 70; x++) {
          const sx = Math.round(80 + x / ancho + Math.sin(y * 0.35) * (1 - k) * 5);
          const sy = Math.round(120 + y / k);
          if (sx < 0 || sx >= 160 || sy < 0 || sy > 120) continue;
          const p = (sy * 160 + sx) * 4;
          if (!pielBase[p + 3]) continue;
          const lum = pielBase[p] * 0.3 + pielBase[p + 1] * 0.59 + pielBase[p + 2] * 0.11;
          if (lum < 30) { capa.poner(ax + x, ay + y, hex('#2f5a4a')); continue; } // contornos
          // huecos en forma de escama
          if ((((x + 200) % 6) === 0 && (y + 200) % 4 < 2) || (i > 0 && (x + 2 * y + 600) % 9 === 0)) continue;
          capa.poner(ax + x, ay + y, PIEL_VACIA[lum > 120 ? 2 : lum > 65 ? 1 : 0]);
        }
      }
    },
    hitbox: null,
    hurtboxes: [],
  };
}

// ---------------------------------------------------------------- efectos comunes (sin hitbox: solo visuales)
const BLANCO = rampa('#ffd21e', '#fff38a', '#ffffff');
const CIAN = rampa('#1c7ac8', '#4cc4ff', '#d8f6ff');
const sinGolpe = (dibujar) => ({ dibujar, hitbox: null, hurtboxes: [] });
const rayoPunta = (cx, cy, a, r0, r1, g) => {
  const c = Math.cos(a), s = Math.sin(a);
  return poligono([[cx + c * r0 - s * g, cy + s * r0 + c * g], [cx + c * r1, cy + s * r1], [cx + c * r0 + s * g, cy + s * r0 - c * g]]);
};

/** Chispa de golpe: estrella calida que crece y se deshace. */
const chispa = (i) => sinGolpe((capa, ax, ay) => {
  const r = [10, 17, 21, 22][i];
  for (let k = 0; k < 8; k++) parte(capa, rayoPunta(ax, ay, k * 0.785 + 0.3, [1, 4, 10, 16][i], r - (k % 2) * 6, [3, 2.8, 2, 1.2][i]), k % 2 ? OCRE : BLANCO, i < 2 ? NEGRO : null);
  if (i < 2) parte(capa, elipse(ax, ay, 6 - i * 1.5, 6 - i * 1.5), BLANCO, null);
});

/** Chispa de bloqueo: escudo en arco azul con esquirlas. */
const bloqueo = (i) => sinGolpe((capa, ax, ay) => {
  const r = [9, 13, 16, 18][i];
  const arco = filtrar(restar(elipse(ax - 4, ay, r, r + 3), elipse(ax - 7, ay, r, r + 3)), (x) => x > ax - 4);
  parte(capa, arco, CIAN, i < 3 ? NEGRO : null);
  for (let k = -2; k <= 2; k++) parte(capa, rayoPunta(ax - 4, ay, k * 0.55, r + 1, r + 7 - Math.abs(k) - i, 1.6 - i * 0.2), CIAN, null);
});

/** Polvo a ras de suelo (aterrizajes, derribos, arrastres). */
const polvo = (i) => sinGolpe((capa, ax, ay) => {
  for (const s of [-1, 1]) {
    const d = 6 + i * 6, r = [6, 7, 5.5, 3.5][i];
    const nube = unir(elipse(ax + s * d, ay - r, r, r * 0.85), elipse(ax + s * (d - r), ay - r * 0.7, r * 0.7, r * 0.65),
      elipse(ax + s * (d + r * 0.8), ay - r * 0.5, r * 0.55, r * 0.5));
    parte(capa, filtrar(nube, (_x, y) => y < ay), POLVO, i < 2 ? NEGRO : null, { desenfoque: 2 });
  }
});

/** Proyectil de aire de KAIRA: medias lunas verdes que avanzan y crecen. */
const AIRE = rampa('#1a8a52', '#4ee08c', '#dcffec');
const rafaga = (i) => ({
  dibujar(capa, ax, ay) {
    const x = ax + [12, 30, 52][i], r = [9, 13, 16][i];
    for (let k = 0; k < 3; k++) {
      const rr = r - k * 3, cx = x - k * 8;
      parte(capa, filtrar(restar(elipse(cx, ay, rr, rr + 2), elipse(cx - 5, ay, rr, rr + 1)), (px) => px > cx - 3), AIRE, k ? null : NEGRO);
    }
    for (const [dx, dy, l] of [[-30, -9, 12], [-36, 1, 16], [-28, 10, 10]]) {
      if (x + dx > ax) parte(capa, capsula(x + dx, ay + dy, 0.8, x + dx + l, ay + dy, 1.2), AIRE, null);
    }
  },
  hitbox: [[12, 30, 52][i] - 8, -[9, 13, 16][i] - 2, [9, 13, 16][i] + 8, 2 * [9, 13, 16][i] + 4],
  hurtboxes: [],
});

/** Arcos electricos de TEO alrededor del guante. */
const voltio = (i) => ({
  dibujar(capa, ax, ay) {
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + i * 0.5, r = 12 + ((k + i) % 3) * 4;
      const P = (rr, off) => [ax + 4 + Math.cos(a + off) * rr, ay + Math.sin(a + off) * rr];
      parte(capa, cadena([P(8, 0), P(r * 0.8, 0.3), P(r * 0.85, -0.1), P(r + 3, 0.15)], [1.3, 1.1, 1, 0.6]), k % 2 ? CIAN : BLANCO, null);
    }
  },
  hitbox: [-8, -14, 30, 28],
  hurtboxes: [],
});

/** Raices de DON CEIBA: surgen del suelo lejos de el. */
const MADERA = rampa('#3a2414', '#6e4628', '#a0744a');
const HOJA = rampa('#1c6a26', '#36a83c', '#7ee066');
const raiz = (i) => {
  const alto = [20, 52, 38][i];
  return {
    dibujar(capa, ax, ay) {
      const base = ax + 92;
      for (const [dx, k, inc] of [[-22, 0.55, -7], [-6, 0.85, 4], [12, 1, -3], [28, 0.65, 9]]) {
        const h = alto * k;
        const m = cadena([[base + dx, ay - 1], [base + dx + inc * 0.6, ay - h * 0.45], [base + dx - inc * 0.2, ay - h * 0.75], [base + dx + inc, ay - h]], [5 * (0.5 + k / 2), 3.6, 2.4, 0.8]);
        parte(capa, filtrar(m, (_x, y) => y < ay), MADERA);
        if (i > 0) parte(capa, elipse(base + dx + inc + 3, ay - h + 4, 3.6, 2, -0.5), HOJA);
      }
      for (const s of [-1, 1]) parte(capa, filtrar(elipse(base + 4 + s * 36, ay - 1, 7, 4), (_x, y) => y < ay), PIEDRA);
    },
    hitbox: [62, -alto, 68, alto],
    hurtboxes: [],
  };
};

/** Savia Antigua: hojas y motas verdes que suben alrededor (curacion, sin golpe). */
const savia = (i) => sinGolpe((capa, ax, ay) => {
  for (let k = 0; k < 9; k++) {
    const x = ax + ((k * 29) % 67) - 33, y = ay - 8 - ((k * 17 + i * 19) % 86);
    if (k % 3 === 0) {
      parte(capa, capsula(x, y - 3, 1.2, x, y + 3, 1.2), HOJA, null);
      parte(capa, capsula(x - 3, y, 1.2, x + 3, y, 1.2), HOJA, null);
    } else parte(capa, elipse(x, y, 3.6, 2, (k + i) * 0.7), HOJA);
  }
});

/** Llamas: nucleo amarillo dentro de naranja. */
const FUEGO = rampa('#a81c0a', '#f25a10', '#ff9a24');
const NUCLEO = rampa('#ff9a24', '#ffd83a', '#fff8c0');
const bolaFuego = (i) => {
  const x = [4, 24, 46][i], r = [7, 13, 16][i];
  return {
    dibujar(capa, ax, ay) {
      const cx = ax + x + r * 0.3, cola = i === 0 ? r : r + 16;
      const m = unir(elipse(cx, ay, r, r), poligono([[cx, ay - r], [cx - cola, ay - r * 0.9], [cx - cola * 0.6, ay - r * 0.35], [cx - cola * 1.2, ay], [cx - cola * 0.55, ay + r * 0.35], [cx - cola * 0.9, ay + r * 0.95], [cx, ay + r]]));
      parte(capa, m, FUEGO, NEGRO, { desenfoque: 3 });
      parte(capa, unir(elipse(cx + 2, ay, r * 0.62, r * 0.6), capsula(cx - cola * 0.5, ay, 1.5, cx, ay, r * 0.5)), NUCLEO, null, { desenfoque: 2 });
    },
    hitbox: [x + Math.round(r * 0.3) - r, -r, 2 * r, 2 * r],
    hurtboxes: [],
  };
};

/** Estela de brasas en la rodilla de ASCUA. */
const estela = (i) => ({
  dibujar(capa, ax, ay) {
    const l = [22, 32, 26][i];
    const m = unir(elipse(ax + 3, ay, 7, 7), poligono([[ax + 4, ay - 7], [ax - l * 0.6, ay - 6], [ax - l * 0.45, ay - 1], [ax - l, ay + 4], [ax - l * 0.5, ay + 5], [ax - l * 0.7, ay + 13], [ax + 4, ay + 7]]));
    parte(capa, m, FUEGO, NEGRO, { desenfoque: 2 });
    parte(capa, capsula(ax - l * 0.4, ay + 2, 1.4, ax + 4, ay, 4), NUCLEO, null);
  },
  hitbox: [-6, -9, 18, 18],
  hurtboxes: [],
});

/** Lanza de vidrio de OBSIDIO. */
const VIDRIO = rampa('#6a22c0', '#b060ff', '#f0d4ff');
const lanza = (i) => {
  const x = [-14, 14, 46][i];
  return {
    dibujar(capa, ax, ay) {
      const M = (a, b) => [ax + x + a, ay + b];
      parte(capa, poligono([M(0, 0), M(12, -3.5), M(46, -3), M(50, -7), M(72, 0), M(50, 7), M(46, 3), M(12, 3.5)]), VIDRIO);
      parte(capa, capsula(...M(8, -1), 0.9, ...M(62, -1), 0.9), BLANCO, null);
      if (i) for (const [a, b] of [[-10, -6], [-16, 4], [-5, 8]]) parte(capa, poligono([M(a, b - 2.4), M(a + 7, b), M(a, b + 2.4), M(a - 3, b)]), VIDRIO, null);
    },
    hitbox: i ? [x + 30, -7, 42, 14] : null,
    hurtboxes: [],
  };
};

/** Cupula Prisma: anillo de cristales que estalla alrededor de OBSIDIO. */
const cupula = (i) => {
  const r = [40, 62, 74][i], alto = [20, 28, 17][i];
  return {
    dibujar(capa, ax, ay) {
      for (let k = 0; k < 9; k++) {
        const a = Math.PI + (k / 8) * Math.PI;
        const c = Math.cos(a), s = Math.sin(a);
        const base = [ax + c * r, ay - 6 + s * r * 1.05];
        const P = (l, w) => [base[0] + c * l - s * w, Math.min(ay - 1, base[1] + s * l + c * w)];
        parte(capa, poligono([P(-alto * 0.5, 0), P(0, -6), P(alto * (k % 2 ? 0.55 : 0.8), 0), P(0, 6)]), VIDRIO);
      }
    },
    hitbox: i < 2 ? [-r - 8, -r - 18, 2 * r + 16, r + 18] : null,
    hurtboxes: [],
  };
};

export const EFECTOS = {
  'tuerca-piston': { owner: 'tuerca', w: 112, h: 32, anchor: [6, 16], fps: 12, frames: [piston(24), piston(52), piston(84)] },
  'tuerca-iman': { owner: 'tuerca', w: 96, h: 72, anchor: [6, 36], fps: 10, frames: [iman(0), iman(1), iman(2)] },
  'tolo-onda': { owner: 'tolo', w: 176, h: 48, anchor: [88, 44], fps: 10, frames: [onda(0), onda(1), onda(2)] },
  'ofira-muda': { owner: 'ofira', w: 144, h: 112, anchor: [72, 108], fps: 8, frames: [muda(0), muda(1), muda(2)] },
  'hit-spark': { owner: 'comun', w: 48, h: 48, anchor: [24, 24], fps: 18, frames: [chispa(0), chispa(1), chispa(2), chispa(3)] },
  'block-spark': { owner: 'comun', w: 48, h: 48, anchor: [24, 24], fps: 18, frames: [bloqueo(0), bloqueo(1), bloqueo(2), bloqueo(3)] },
  polvo: { owner: 'comun', w: 80, h: 24, anchor: [40, 22], fps: 14, frames: [polvo(0), polvo(1), polvo(2), polvo(3)] },
  'kaira-rafaga': { owner: 'kaira', w: 96, h: 48, anchor: [12, 24], fps: 14, frames: [rafaga(0), rafaga(1), rafaga(2)] },
  'teo-voltio': { owner: 'teo', w: 56, h: 48, anchor: [22, 24], fps: 14, frames: [voltio(0), voltio(1), voltio(2)] },
  'ceiba-raiz': { owner: 'ceiba', w: 156, h: 64, anchor: [4, 62], fps: 10, frames: [raiz(0), raiz(1), raiz(2)] },
  'ceiba-savia': { owner: 'ceiba', w: 80, h: 104, anchor: [40, 102], fps: 8, frames: [savia(0), savia(1), savia(2), savia(3)] },
  'ascua-bola': { owner: 'ascua', w: 96, h: 48, anchor: [20, 24], fps: 12, frames: [bolaFuego(0), bolaFuego(1), bolaFuego(2)] },
  'ascua-estela': { owner: 'ascua', w: 56, h: 40, anchor: [40, 16], fps: 12, frames: [estela(0), estela(1), estela(2)] },
  'obsidio-lanza': { owner: 'obsidio', w: 144, h: 32, anchor: [20, 16], fps: 12, frames: [lanza(0), lanza(1), lanza(2)] },
  'obsidio-cupula': { owner: 'obsidio', w: 192, h: 112, anchor: [96, 108], fps: 10, frames: [cupula(0), cupula(1), cupula(2)] },
};

/** Genera la tira horizontal de un efecto. Lanza Error si algun pixel toca el borde de su celda. */
export function generarEfecto(id) {
  const fx = EFECTOS[id];
  const ancho = fx.w * fx.frames.length, alto = fx.h;
  const hoja = new Uint8Array(ancho * alto * 4);
  const celdas = [];
  fx.frames.forEach((f, i) => {
    const P = 40;
    const capa = new Capa(fx.w + 2 * P, fx.h + 2 * P, P, P);
    f.dibujar(capa, fx.anchor[0], fx.anchor[1]);
    for (let y = -P; y < fx.h + P; y++) {
      for (let x = -P; x < fx.w + P; x++) {
        if (capa.alfa(x, y) && (x < 1 || y < 1 || x >= fx.w - 1 || y >= fx.h - 1)) throw new Error(`fx-${id}/frame ${i}: pixel fuera del margen (${x},${y})`);
      }
    }
    const celda = new Uint8Array(fx.w * fx.h * 4);
    for (let y = 0; y < fx.h; y++) {
      const src = capa.data.subarray(((y + P) * capa.w + P) * 4, ((y + P) * capa.w + P + fx.w) * 4);
      celda.set(src, y * fx.w * 4);
      hoja.set(src, (y * ancho + i * fx.w) * 4);
    }
    celdas.push(celda);
  });
  const json = {
    id, owner: fx.owner, frame: { w: fx.w, h: fx.h, anchor: fx.anchor }, fps: fx.fps,
    frames: fx.frames.map((f) => ({ active: !!f.hitbox, hitbox: f.hitbox, hurtboxes: f.hurtboxes })),
  };
  return { ancho, alto, data: hoja, json, celdas };
}
