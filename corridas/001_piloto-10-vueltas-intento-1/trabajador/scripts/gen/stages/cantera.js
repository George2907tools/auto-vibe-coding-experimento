// Cantera de los Ecos: mediodia en el desierto, paredes escalonadas de roca, grua de madera y polvo.
import { Tela, azar, bayer, hex, mezcla } from '../pintura.js';

function cielo() {
  const t = new Tela(), r = azar(121);
  t.degradado([[0, hex('#3f7ec8')], [62, hex('#72aade')], [120, hex('#b4d6ec')], [175, hex('#eef0e4')], [270, hex('#f6e6c8')]], { pasos: 8 });
  t.halo(150, 34, 74, 60, hex('#fffbe0'), 0.85);
  t.elipse(150, 34, 14, 14, hex('#ffffee'));
  for (const [x, y, w] of [[270, 46, 70], [420, 26, 54], [44, 90, 60], [480, 84, 40], [700, 52, 90]]) {
    for (let k = 0; k < 9; k++) t.elipse(x + r.entre(-w / 2, w / 2), y + r.entre(-4, 2), r.entre(9, 18), r.entre(4, 8), hex('#f8fbff'), 0.92);
    t.rect(x - w / 2, y + 4, w, 2, hex('#c8dcf0'), 0.9);
  }
  // aves lejanas
  for (const [x, y] of [[330, 70], [346, 64], [358, 74]]) {
    t.linea(x - 5, y - 2, x, y, hex('#5a5a68'));
    t.linea(x, y, x + 5, y - 2, hex('#5a5a68'));
  }
  return t;
}

function mesa(t, x, w, alto, base, color, r) {
  const y = base - alto;
  t.poli([[x, base], [x + w * 0.1, y + alto * 0.45], [x + w * 0.18, y + alto * 0.42], [x + w * 0.24, y], [x + w * 0.74, y + r.ent(-3, 3)], [x + w * 0.8, y + alto * 0.35], [x + w * 0.9, y + alto * 0.4], [x + w, base]], color);
  t.poli([[x + w * 0.74, y], [x + w * 0.8, y + alto * 0.35], [x + w * 0.9, y + alto * 0.4], [x + w, base], [x + w * 0.66, base]], mezcla(color, hex('#7a5a78'), 0.22));
  for (let k = 0.18; k < 0.9; k += 0.2) t.rect(x + w * 0.22, y + alto * k, w * 0.52, 2, mezcla(color, hex('#fff0d8'), 0.4));
}

function lejos() {
  const t = new Tela(), r = azar(232);
  for (const [x, w, alto] of [[-40, 200, 76], [190, 150, 124], [420, 190, 66], [580, 170, 96], [800, 200, 80]]) {
    mesa(t, x, w, alto, 190, hex('#d4ac9c'), r);
  }
  for (const [x, w, alto] of [[80, 190, 48], [320, 120, 70], [520, 130, 52], [720, 180, 44]]) mesa(t, x, w, alto, 206, hex('#c8947c'), r);
  // pared lejana de la cantera, cortada en bancales (escalera de roca, palida por la distancia)
  const bancal = (x, w, y, color) => {
    t.rect(x, y, w, 210 - y, color);
    t.rect(x, y, w, 3, hex('#f4ddbc'));
    t.rect(x, y + 3, w, 3, mezcla(color, hex('#8a5c68'), 0.4));
    for (let i = x + r.ent(6, 16); i < x + w - 3; i += r.ent(12, 26)) t.rect(i, y + 6, 1, r.ent(8, 22), mezcla(color, hex('#8a5c68'), 0.3));
  };
  [[318, 210, 138], [342, 162, 122], [366, 114, 106], [390, 66, 90]].forEach(([x, w, y], i) => bancal(x, w, y, mezcla(hex('#c49078'), hex('#dcb4a0'), i / 4)));
  t.bruma(130, 204, 270, hex('#f0dcc0'), 0.45);
  t.rect(0, 208, 960, 62, hex('#d8b490'));
  return t;
}

/**
 * Terraza de roca cortada entre x0 y x1: borde superior mellado, repisa iluminada, sombra bajo la repisa,
 * estratos, grietas y la cara lateral en sombra (lado `lado`: 1 = derecha, -1 = izquierda, 0 = ninguna).
 */
function terraza(t, r, x0, x1, y, base, cara, lado = 0) {
  const cresta = [];
  for (let x = x0; x < x1; x += r.ent(14, 30)) {
    const dy = r.ent(-4, 4);
    cresta.push([x, y + dy], [Math.min(x1, x + r.ent(10, 18)), y + dy + r.ent(-1, 1)]);
  }
  cresta.push([x1, y + r.ent(-2, 2)]);
  t.poli([[x0, base], ...cresta, [x1, base]], cara);
  for (let i = 0; i + 1 < cresta.length; i++) {
    const [ax, ay] = cresta[i], [bx, by] = cresta[i + 1];
    t.linea(ax, ay + 1, bx, by + 1, hex('#f6d8a4'), 3);
    t.linea(ax, ay + 5, bx, by + 5, hex('#9a6040'), 2, 0.7);
  }
  for (let yy = y + 16; yy < base - 6; yy += r.ent(12, 19)) {
    for (let x = x0; x < x1; x += r.ent(30, 60)) {
      const w = Math.min(r.ent(20, 48), x1 - x), sube = r.ent(-2, 2);
      t.rect(x, yy + sube, w, 2, hex('#a46a46'), 0.6);
      t.rect(x, yy + sube - 1, w, 1, hex('#f2c894'), 0.7);
    }
  }
  for (let x = x0 + r.ent(8, 30); x < x1 - 8; x += r.ent(34, 70)) {
    let px = x, py = y + 6;
    const fin = Math.min(base - 2, y + r.ent(20, 80));
    while (py < fin) {
      const nx = px + r.ent(-3, 3), ny = py + r.ent(5, 10);
      t.linea(px, py, nx, ny, hex('#8a5034'), 1, 0.75);
      t.linea(px + 1, py, nx + 1, ny, hex('#f0c08c'), 1, 0.5);
      px = nx; py = ny;
    }
  }
  for (let i = 0; i < ((x1 - x0) * (base - y)) / 130; i++) t.rect(r.ent(x0, x1 - 4), r.ent(y + 7, base - 2), r.ent(1, 4), 1, r() < 0.5 ? hex('#96603e') : hex('#efc08a'), 0.6);
  if (lado) {
    const x = lado > 0 ? x1 : x0;
    t.poli([[x, y], [x - lado * 9, y + 7], [x - lado * 13, base], [x, base]], hex('#8a5468'), 0.55);
  }
}

function medio() {
  const t = new Tela(), r = azar(343);
  const tonos = [hex('#bc7c56'), hex('#c68a60'), hex('#ce9870'), hex('#d6a67c')];
  // fondo del corte: pared baja y palida en el centro (poco detalle, detras de los luchadores)
  terraza(t, r, 150, 580, 166, 232, hex('#dcb892'));
  // flanco izquierdo y derecho en escalones, de atras hacia delante
  [[0, 70, 58], [0, 116, 94], [0, 152, 130], [0, 188, 182]].forEach(([x, x1, y], i) => terraza(t, r, x, x1, y, 232, tonos[i], 1));
  [[636, 960, 48], [600, 960, 86], [562, 960, 124], [528, 960, 172]].forEach(([x, x1, y], i) => terraza(t, r, x, x1, y, 232, tonos[i], -1));
  // bocamina del eco, hito en el flanco derecho
  t.poli([[668, 232], [668, 200], [676, 188], [694, 184], [712, 188], [720, 200], [720, 232]], hex('#5c3438'));
  for (const x of [665, 718]) t.rect(x, 192, 6, 40, hex('#7a4a2c'));
  t.rect(660, 186, 70, 6, hex('#8c5a38'));
  // grua de madera con bloque colgando
  const madera = hex('#6a4028');
  t.rect(214, 56, 7, 112, madera);
  t.rect(214, 56, 2, 112, hex('#a8704a'));
  t.linea(217, 62, 306, 80, madera, 5);
  t.linea(217, 56, 306, 78, hex('#4a3020'), 1);
  t.linea(217, 100, 262, 72, madera, 3);
  t.linea(192, 188, 217, 96, madera, 3);
  t.linea(248, 188, 219, 120, madera, 3);
  t.linea(304, 80, 304, 116, hex('#4a3020'), 1);
  t.rect(289, 116, 30, 20, hex('#e4bc8c'));
  t.rect(289, 116, 30, 4, hex('#f8dcb0'));
  t.rect(289, 132, 30, 4, hex('#9a6444'));
  t.linea(304, 106, 290, 116, hex('#4a3020'));
  t.linea(304, 106, 318, 116, hex('#4a3020'));
  // andamio de dos pisos con escalera
  for (const x of [578, 622]) t.rect(x, 116, 3, 116, madera);
  for (const y of [118, 154, 192]) { t.rect(570, y, 62, 4, hex('#8c5a38')); t.rect(570, y, 62, 1, hex('#d09c68')); t.linea(580, y + 4, 622, y + 34, madera, 1); }
  for (let y = 160; y < 232; y += 8) t.rect(594, y, 14, 2, madera);
  for (const x of [593, 607]) t.rect(x, 156, 2, 76, madera);
  // bloques cortados apilados
  for (const [x, y] of [[70, 198], [100, 198], [86, 180], [424, 200], [486, 208], [756, 200], [786, 200], [771, 182]]) {
    t.rect(x - 2, y + 16, 34, 4, hex('#9a6444'), 0.5);
    t.rect(x, y, 28, 18, hex('#d4a478'));
    t.rect(x, y, 28, 3, hex('#f6dcac'));
    t.rect(x + 21, y + 3, 7, 15, hex('#a47052'));
  }
  return t;
}

function suelo() {
  const t = new Tela(), r = azar(454);
  const borde = 217;
  t.degradado([[borde, hex('#d4ae84')], [236, hex('#dcba8e')], [256, hex('#c89c70')], [270, hex('#9c6c48')]], { pasos: 7 });
  // borde trasero irregular (escombros) para que no sea una franja recta
  for (let x = 0; x < 960; x += r.ent(5, 13)) {
    const w = r.ent(8, 18), h = r.ent(2, 6);
    t.poli([[x, borde + 2], [x + w * 0.25, borde - h], [x + w * 0.7, borde - h + 1], [x + w, borde + 2]], hex('#c2966e'));
    t.linea(x + w * 0.25, borde - h, x + w * 0.7, borde - h + 1, hex('#f4dcb0'));
  }
  const fx = 480, fy = 112, enX = (x250, y) => fx + ((x250 - fx) * (y - fy)) / (250 - fy);
  for (let x = -640; x < 1620; x += 84) {
    let px = enX(x, borde + 3), py = borde + 3;
    for (let y = borde + 12; y <= 275; y += 9) {
      const nx = enX(x + r.ent(-5, 5), y);
      t.linea(px, py, nx, y, hex('#aa7e58'), 1);
      px = nx; py = y;
    }
  }
  for (const y of [225, 238, 260]) for (let x = 0; x < 960; x += r.ent(30, 70)) t.rect(x, y + r.ent(-2, 2), r.ent(12, 36), 1, hex('#ac8058'), 0.8);
  // rodadas de carreta
  for (const y of [231, 263]) for (let x = 0; x < 960; x += 3) t.rect(x, y + Math.round(Math.sin(x / 90) * 2), 2, 2, hex('#b88c64'), 0.6);
  for (let i = 0; i < 900; i++) t.px(r.ent(0, 959), r.ent(borde + 2, 268), r() < 0.5 ? hex('#a67850') : hex('#f0d4a8'));
  for (let i = 0; i < 40; i++) {
    const x = r.ent(0, 955), y = r() < 0.5 ? r.ent(220, 232) : r.ent(256, 267), s = r.entre(2, 5);
    t.elipse(x, y + 2, s + 1, s * 0.4, hex('#96704c'), 0.7);
    t.elipse(x, y, s, s * 0.7, hex('#b88a64'));
    t.elipse(x - 1, y - 1, s * 0.6, s * 0.3, hex('#f0d0a4'));
  }
  // nubes de polvo arrastradas por el viento
  for (const [x, y, w] of [[60, 212, 80], [330, 216, 90], [600, 210, 70], [860, 216, 90]]) {
    for (let k = 0; k < 9; k++) t.halo(x + r.entre(-w / 2, w / 2), y + r.entre(-5, 4), r.entre(14, 28), r.entre(5, 11), hex('#fbeacc'), 0.6);
  }
  for (let x = 0; x < 960; x++) for (let y = 264; y < 270; y++) if (bayer(x, y) < (y - 262) / 10) t.px(x, y, hex('#86583c'));
  return t;
}

export const cantera = () => ({ cielo: cielo(), lejos: lejos(), medio: medio(), suelo: suelo() });
