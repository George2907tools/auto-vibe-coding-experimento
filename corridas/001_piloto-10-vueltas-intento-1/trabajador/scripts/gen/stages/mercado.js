// Mercado Flotante del Lirio: canal al atardecer, barcas con farolillos, toldos de colores y reflejos.
import { Tela, azar, bayer, hex, mezcla } from '../pintura.js';

function cielo() {
  const t = new Tela(), r = azar(101);
  t.degradado([[0, hex('#2b1d55')], [50, hex('#6a2f74')], [96, hex('#c2506c')], [134, hex('#f08a55')], [170, hex('#ffd07a')]]);
  t.rect(0, 170, 960, 100, hex('#ffd07a'));
  t.halo(318, 142, 130, 90, hex('#ffe9a8'), 0.75);
  t.elipse(318, 142, 30, 30, hex('#fff1b8'));
  for (const y of [138, 148, 156]) t.rect(286, y, 66, 2, hex('#f6a262'));
  for (let i = 0; i < 26; i++) {
    const x = r.entre(-40, 940), y = r.entre(14, 128), w = r.entre(50, 150);
    const c = y < 60 ? hex('#8a3f7c') : y < 100 ? hex('#e0707a') : hex('#ffb270');
    t.elipse(x + w / 2, y, w / 2, 3, c, 0.8);
    t.elipse(x + w * 0.6, y - 3, w / 4, 2.5, c, 0.8);
    t.rect(x + w * 0.15, y + 2, w * 0.7, 1, hex('#ffd9a0'), 0.6);
  }
  for (let i = 0; i < 46; i++) t.px(r.ent(0, 959), r.ent(2, 44), hex('#f4e4ff'), r.entre(0.3, 0.9));
  return t;
}

function lejos() {
  const t = new Tela(), r = azar(202);
  const casa = hex('#6b3668'), techo = hex('#4c2454'), luz = hex('#ffc46a');
  // Ribera lejana: casas sobre pilotes con tejados curvos
  for (let x = -10; x < 960; x += r.ent(30, 52)) {
    const w = r.ent(26, 44), h = r.ent(16, 36), y = 166 - h;
    t.rect(x, y, w, h, casa);
    t.poli([[x - 7, y + 2], [x + 4, y - 3], [x + w / 2, y - r.ent(10, 17)], [x + w - 4, y - 3], [x + w + 7, y + 2]], techo);
    for (let j = y + 6; j < 158; j += 10) for (let i = x + 5; i < x + w - 6; i += 9) if (r() < 0.55) t.rect(i, j, 3, 4, luz);
    for (let i = x + 3; i < x + w; i += 8) t.rect(i, 166, 2, 7, techo);
  }
  // Torre del Lirio: faro-flor, hito del escenario
  const tx = 448;
  t.poli([[tx - 17, 168], [tx - 9, 74], [tx + 9, 74], [tx + 17, 168]], hex('#5c2c62'));
  for (const [y, w] of [[140, 26], [112, 22], [88, 18]]) {
    t.poli([[tx - w, y + 4], [tx - w + 8, y - 5], [tx + w - 8, y - 5], [tx + w, y + 4]], techo);
    t.rect(tx - 4, y + 8, 8, 9, luz);
  }
  t.halo(tx, 62, 46, 34, hex('#ffd9a8'), 0.6);
  for (const [dx, alto, w] of [[-20, 16, 9], [20, 16, 9], [-10, 26, 10], [10, 26, 10], [0, 34, 10]]) {
    t.poli([[tx, 76], [tx + dx - w, 76 - alto * 0.55], [tx + dx, 76 - alto], [tx + dx + w * 0.5, 76 - alto * 0.45]], mezcla(hex('#ff8fb0'), hex('#ffe2c0'), Math.abs(dx) === 10 ? 0.45 : 0.1));
  }
  t.rect(tx - 14, 74, 28, 5, techo);
  // Palmeras
  for (const px of [96, 236, 566]) {
    const alto = r.ent(52, 72);
    t.linea(px, 168, px + 7, 168 - alto, techo, 3);
    const cx = px + 7, cy = 168 - alto;
    for (const [dx, sube, cae] of [[-28, 6, 14], [-20, 14, 0], [-6, 18, -8], [12, 16, -4], [25, 10, 8], [30, 1, 18]]) {
      let ax = cx, ay = cy;
      for (let k = 1; k <= 8; k++) {
        const u = k / 8;
        const nx = cx + dx * u, ny = cy - sube * 4 * u * (1 - u) + cae * u * u;
        t.linea(ax, ay, nx, ny, techo, k < 5 ? 2 : 1);
        if (k > 1 && k < 8) t.linea(nx, ny, nx + Math.sign(dx) * 2, ny + 6 - k / 2, techo);
        ax = nx; ay = ny;
      }
    }
    t.elipse(cx, cy + 3, 4, 3, techo);
  }
  // Muro de la ribera y canal
  t.rect(0, 168, 960, 5, hex('#4c2454'));
  t.degradado([[173, hex('#c9707a')], [196, hex('#9a5a86')], [230, hex('#66477c')], [270, hex('#40325e')]], { pasos: 8 });
  for (let i = 0; i < 620; i++) {
    const y = r.ent(176, 262), x = r.ent(0, 950), w = r.ent(5, 9 + ((y - 176) >> 3));
    t.rect(x, y, w, 1, r() < 0.5 ? hex('#d88a86') : hex('#5a3c74'), 0.45);
  }
  // Reflejo del sol y de las casas
  for (let y = 175; y < 240; y += 3) {
    const w = 34 - (y - 175) * 0.25 + r.entre(-8, 8);
    t.rect(318 - w / 2 + r.entre(-5, 5), y, w, 1, hex('#ffd58e'), 0.75 - (y - 175) * 0.008);
  }
  for (let i = 0; i < 90; i++) t.rect(r.ent(0, 955), r.ent(174, 196), 2, r.ent(2, 5), luz, 0.45);
  return t;
}

function farolillo(t, x, y, color, s = 1) {
  t.halo(x, y + 4 * s, 13 * s, 12 * s, hex('#ffcf80'), 0.5);
  t.rect(x - 2 * s, y - s, 4 * s, s, hex('#3a1c34'));
  t.elipse(x, y + 4 * s, 4 * s, 4.5 * s, color);
  t.rect(x - s, y + 2 * s, 2 * s, 4 * s, hex('#ffe6a8'));
  t.rect(x - 2 * s, y + 8 * s, 4 * s, s, hex('#3a1c34'));
  t.rect(x, y + 9 * s, 1, 3 * s, hex('#e8b060'));
}

function barca(t, r, x, y, w, toldo) {
  const casco = hex('#6a3440'), borde = hex('#a4604c');
  // postes y toldo a rayas
  const top = y - r.ent(46, 58);
  t.rect(x + 14, top, 3, y - top, hex('#5a2e42'));
  t.rect(x + w - 17, top, 3, y - top, hex('#5a2e42'));
  for (let i = 0; i < w - 14; i++) {
    const c = toldo[Math.floor(i / 9) % 2];
    const comba = Math.round(Math.sin((i / (w - 14)) * Math.PI) * -7);
    t.rect(x + 7 + i, top + comba, 1, 11, c);
    t.rect(x + 7 + i, top + comba + 11, 1, 3 + ((i % 9) < 5 ? 2 : 0), mezcla(c, hex('#4a2040'), 0.25));
  }
  // mercancia: cajas, canastas y frutas apagadas
  for (let i = x + 22; i < x + w - 26; i += r.ent(15, 22)) {
    const h = r.ent(7, 13);
    t.rect(i, y - h, 13, h, hex('#8a5248'));
    for (let k = 0; k < 6; k++) t.elipse(i + 2 + k * 1.8, y - h - 1 - (k % 2) * 2, 2.2, 2.2, r.uno([hex('#c8785c'), hex('#a8a060'), hex('#b05a70')]));
  }
  t.poli([[x - 8, y - 6], [x + 6, y], [x + w - 6, y], [x + w + 8, y - 8], [x + w - 8, y + 12], [x + 10, y + 12]], casco);
  t.linea(x + 4, y, x + w - 4, y, borde, 2);
  t.linea(x + 8, y + 6, x + w - 10, y + 6, hex('#4c2234'), 1);
  farolillo(t, x + 7, top + 12, hex('#e0505a'));
  farolillo(t, x + w - 8, top + 12, hex('#e8904a'));
  for (let k = 0; k < 8; k++) t.rect(x + r.ent(0, w - 14), y + 14 + k * 2, r.ent(8, 20), 1, k < 4 ? hex('#3c2450') : hex('#e89a78'), 0.55);
}

function medio() {
  const t = new Tela(), r = azar(303);
  const toldos = [[hex('#3f8c90'), hex('#e8d6bc')], [hex('#b8505c'), hex('#e8d6bc')], [hex('#c89040'), hex('#7a3e6c')], [hex('#5a78a8'), hex('#e0c49c')]];
  let k = 0;
  for (const [x, y, w] of [[18, 201, 118], [190, 188, 92], [372, 196, 104], [530, 186, 96], [668, 200, 122], [846, 190, 100]]) {
    barca(t, r, x, y, w, toldos[k++ % toldos.length]);
  }
  // guirnaldas de farolillos (por encima de la zona de pelea)
  for (const x of [-4, 170, 344, 520, 694, 868]) {
    t.rect(x, 22, 4, 172, hex('#3e1e3c'));
    t.rect(x - 3, 20, 10, 4, hex('#5a2e42'));
    const fin = x + 174;
    for (let i = 0; i <= 174; i++) t.px(x + i, 28 + Math.round(Math.sin((i / 174) * Math.PI) * 26), hex('#3a1c34'));
    for (let i = 22; i < fin - x - 10; i += 30) {
      farolillo(t, x + i, 29 + Math.round(Math.sin((i / 174) * Math.PI) * 26), r.uno([hex('#e85a5a'), hex('#f0a040'), hex('#e86a98')]));
    }
  }
  // lirios de agua entre las barcas (dan nombre al mercado)
  for (let i = 0; i < 34; i++) {
    const x = r.ent(0, 950), y = r.ent(203, 217), w = r.ent(5, 10);
    t.elipse(x, y, w, 2.4, hex('#3e6a66'));
    t.elipse(x - 1, y - 0.6, w * 0.7, 1.4, hex('#568a78'));
    t.rect(x + w * 0.3, y - 1, w * 0.7, 1, hex('#66477c'));
    if (i % 3 === 0) {
      for (const [dx, dy] of [[-3, -2], [3, -2], [-1, -4], [1, -4], [0, -5]]) t.rect(x + dx, y + dy, 2, 3, hex('#f4a8c4'));
      t.rect(x, y - 2, 2, 2, hex('#ffe4a0'));
    }
  }
  return t;
}

function suelo() {
  const t = new Tela(), r = azar(404);
  const borde = 222, fx = 480, fy = 96;
  const enX = (x250, y) => fx + ((x250 - fx) * (y - fy)) / (250 - fy);
  // tablones en perspectiva
  for (let x = -600; x < 1560; x += 34) {
    const base = r.uno([hex('#8d6466'), hex('#86606a'), hex('#946a64'), hex('#805a64')]);
    t.poli([[enX(x, borde), borde], [enX(x + 34, borde), borde], [enX(x + 34, 270), 270], [enX(x, 270), 270]], (px, py) => {
      const osc = Math.max(0, (py - 250) / 30);
      return mezcla(mezcla(base, hex('#a87c78'), bayer(px, py) < 0.22 ? 0.25 : 0), hex('#3c2438'), osc);
    });
    t.linea(enX(x, borde), borde, enX(x, 270), 270, hex('#4a2c40'), 1);
    const yj = r.ent(228, 264);
    t.linea(enX(x, yj), yj, enX(x + 34, yj), yj, hex('#54344a'), 1);
    t.px(enX(x + 6, yj + 3), yj + 3, hex('#d8a890'));
    t.px(enX(x + 28, yj + 3), yj + 3, hex('#d8a890'));
  }
  for (let i = 0; i < 520; i++) t.rect(r.ent(0, 955), r.ent(226, 268), r.ent(3, 8), 1, r() < 0.5 ? hex('#6a4454') : hex('#a67872'), 0.55);
  // canto del muelle y norays bajos con cuerda
  t.rect(0, borde - 3, 960, 3, hex('#d8a08a'));
  t.rect(0, borde, 960, 3, hex('#5a3448'));
  for (let x = 40; x < 960; x += 150) {
    t.rect(x, borde - 14, 9, 15, hex('#5c3446'));
    t.elipse(x + 4.5, borde - 14, 5.5, 3, hex('#b8806c'));
    t.rect(x - 1, borde - 9, 11, 3, hex('#c8a070'));
  }
  return t;
}

export const mercado = () => ({ cielo: cielo(), lejos: lejos(), medio: medio(), suelo: suelo() });
