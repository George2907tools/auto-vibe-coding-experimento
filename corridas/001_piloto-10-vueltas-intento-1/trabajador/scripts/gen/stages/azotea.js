// Azotea de Ciudad Brea: noche lluviosa, rascacielos, tanques de agua y letreros de neon con rotulos genericos (sin nombres de marca).
import { Tela, azar, bayer, hex, mezcla } from '../pintura.js';

function cielo() {
  const t = new Tela(), r = azar(111);
  t.degradado([[0, hex('#0d1028')], [60, hex('#242552')], [120, hex('#4a3c70')], [185, hex('#8a6090')], [270, hex('#a8749a')]], { pasos: 8 });
  t.halo(392, 40, 60, 46, hex('#a8b4e8'), 0.45);
  t.elipse(392, 40, 13, 13, hex('#dfe4f8'));
  t.elipse(397, 36, 11, 11, hex('#b8c0e4'), 0.55);
  for (let i = 0; i < 34; i++) {
    const x = r.entre(-60, 960), y = r.entre(4, 92), w = r.entre(60, 170);
    const c = y < 45 ? hex('#171a3c') : hex('#332f60');
    for (let k = 0; k < 5; k++) t.elipse(x + r.entre(0, w), y + r.entre(-5, 5), r.entre(18, 34), r.entre(5, 10), c, 0.75);
    t.rect(x + 14, y + 9, w * 0.6, 1, hex('#7a68a0'), 0.45);
  }
  return t;
}

function ventanas(t, r, x, y, w, h, colores, prob) {
  for (let j = y + 5; j < y + h - 4; j += 7) {
    for (let i = x + 4; i < x + w - 4; i += 6) if (r() < prob) t.rect(i, j, 2, 3, r.uno(colores));
  }
}

function lejos() {
  const t = new Tela(), r = azar(222);
  const luces = [hex('#f0d890'), hex('#8cd8e0'), hex('#d890c0')];
  for (const [color, base, min, max, prob] of [[hex('#3c3466'), 200, 60, 140, 0.16], [hex('#282650'), 214, 40, 112, 0.24]]) {
    for (let x = -8; x < 960; x += r.ent(28, 50)) {
      const w = r.ent(24, 46), h = r.ent(min, max), y = base - h;
      t.rect(x, y, w, 270 - y, color);
      const remate = r();
      if (remate < 0.25) { t.rect(x + w / 2, y - 18, 1, 18, color); t.rect(x + w / 2 - 1, y - 20, 3, 3, hex('#ff5a68')); }
      else if (remate < 0.5) t.rect(x + 6, y - 7, w - 12, 7, color);
      else if (remate < 0.65) t.poli([[x, y], [x + w / 2, y - 16], [x + w, y]], color);
      ventanas(t, r, x, y, w, h, luces.map((c) => mezcla(c, color, 0.35)), prob);
    }
  }
  // Aguja Brea: rascacielos-hito con anillos iluminados
  t.poli([[452, 210], [462, 50], [470, 12], [478, 50], [488, 210]], hex('#221e48'));
  for (const y of [54, 62, 70]) t.rect(461, y, 18, 3, hex('#78e0e8'));
  t.halo(470, 62, 34, 22, hex('#78e0e8'), 0.4);
  t.rect(469, 6, 2, 8, hex('#ff5a68'));
  ventanas(t, r, 456, 84, 28, 110, [hex('#8cb8d0')], 0.35);
  // resplandor de la calle: banda clara detras de la zona de pelea
  t.bruma(122, 200, 270, hex('#9a72a0'), 0.56);
  return t;
}

function letrero(t, x, y, texto, color, escala = 2, vertical = false) {
  const n = texto.length;
  const w = vertical ? 5 * escala + 10 : n * 6 * escala + 9;
  const h = vertical ? n * 9 * escala + 8 : 7 * escala + 10;
  t.halo(x + w / 2, y + h / 2, w / 2 + 22, h / 2 + 18, color, 0.5);
  t.rect(x, y, w, h, hex('#131230'));
  for (const [a, b, c, d] of [[x + 1, y + 1, w - 2, 1], [x + 1, y + h - 2, w - 2, 1], [x + 1, y + 1, 1, h - 2], [x + w - 2, y + 1, 1, h - 2]]) t.rect(a, b, c, d, color);
  const claro = mezcla(color, [255, 255, 255], 0.45);
  if (vertical) for (let i = 0; i < n; i++) t.texto(x + 5, y + 5 + i * 9 * escala, texto[i], claro, escala);
  else t.texto(x + 6, y + 5, texto, claro, escala);
}

function tanque(t, x, base, s = 1) {
  const madera = hex('#5c4660'), sombra = hex('#3a2c48'), aro = hex('#221a34');
  const w = 40 * s, h = 38 * s, y = base - 24 * s - h;
  for (const dx of [4, w - 7]) t.rect(x + dx, y + h, 3, 24 * s, aro);
  t.linea(x + 5, y + h, x + w - 6, base, aro, 1);
  t.linea(x + w - 6, y + h, x + 5, base, aro, 1);
  t.rect(x, y, w, h, madera);
  for (let i = 5; i < w; i += 6) t.rect(x + i, y, 1, h, sombra);
  t.rect(x, y, 9 * s, h, sombra);
  for (const k of [0.15, 0.55, 0.9]) t.rect(x - 1, y + h * k, w + 2, 2, aro);
  t.poli([[x - 3, y + 1], [x + w / 2, y - 17 * s], [x + w + 3, y + 1]], aro);
  t.linea(x + w / 2, y - 17 * s, x + w + 3, y, hex('#9a80b0'), 1);
  t.rect(x + w - 1, y + 2, 1, h - 3, hex('#b88cc0'));
}

function medio() {
  const t = new Tela(), r = azar(333);
  const muro = hex('#1d1c40'), canto = hex('#5a5288');
  const lluvia = (n) => {
    for (let i = 0; i < n; i++) {
      const x = r.ent(0, 959), y = r.ent(0, 225), l = r.ent(6, 13);
      t.linea(x, y, x - l * 0.3, y + l, hex('#b8c4ee'), 1, 0.3);
    }
  };
  for (const [x, w, y] of [[-10, 100, 150], [128, 90, 122], [250, 84, 150], [388, 60, 174], [492, 128, 116], [668, 92, 140], [800, 170, 140]]) {
    t.rect(x, y, w, 270 - y, muro);
    t.rect(x - 2, y, w + 4, 3, canto);
    ventanas(t, r, x, y + 4, w, 196 - y, [hex('#5a5480'), hex('#a89870'), hex('#4c7488')], 0.3);
  }
  tanque(t, 22, 150);
  tanque(t, 572, 116, 1.1);
  tanque(t, 396, 174, 0.8);
  lluvia(380);
  letrero(t, 153, 62, 'FIDEOS', hex('#ff5aa8'), 1);
  letrero(t, 150, 92, 'TALLER', hex('#ffb04a'), 2);
  letrero(t, 312, 68, 'HOTEL', hex('#58e0e8'), 2, true);
  t.rect(319, 160, 3, 8, hex('#131230'));
  letrero(t, 505, 130, 'FARMACIA', hex('#6ca0ff'), 1);
  letrero(t, 694, 118, 'JUGOS', hex('#90e870'), 1);
  for (const x of [698, 727]) t.rect(x, 135, 2, 6, canto);
  letrero(t, 252, 130, 'AZOTEA 7', hex('#c878ff'), 1);
  for (const x of [260, 292]) t.rect(x, 147, 2, 4, canto);
  for (const x of [120, 250, 512, 660]) { t.rect(x, 96, 1, 90, hex('#15142c')); t.rect(x - 6, 100, 13, 1, hex('#15142c')); }
  lluvia(140);
  return t;
}

function suelo() {
  const t = new Tela(), r = azar(444);
  // pretil de ladrillo al fondo (bajo, para no recargar la zona de pelea)
  t.rect(0, 206, 960, 16, hex('#57466e'));
  for (let y = 209; y < 222; y += 5) {
    for (let x = (y % 10 ? 0 : 7); x < 960; x += 14) t.rect(x, y, 1, 4, hex('#453660'));
    t.rect(0, y + 4, 960, 1, hex('#453660'));
  }
  t.rect(0, 203, 960, 3, hex('#b896c0'));
  // barandilla de tubo sobre el pretil
  t.rect(0, 190, 960, 2, hex('#2a2648'));
  t.rect(0, 189, 960, 1, hex('#9c84b4'));
  for (let x = 10; x < 960; x += 34) t.rect(x, 190, 2, 13, hex('#2a2648'));
  // caseta de escalera, aires acondicionados, chimeneas y tuberias (bajos y apagados)
  const caja = hex('#4a4268'), tapa = hex('#8c7ca8'), hueco = hex('#2a2446');
  t.rect(34, 158, 54, 64, caja);
  t.poli([[30, 160], [92, 148], [92, 156], [30, 168]], tapa);
  t.rect(48, 176, 22, 46, hueco);
  t.rect(50, 178, 18, 44, hex('#3a3458'));
  t.rect(63, 200, 3, 3, hex('#e8c070'));
  t.halo(59, 170, 18, 12, hex('#f0c880'), 0.7);
  t.rect(56, 169, 6, 3, hex('#ffe4a8'));
  for (const x of [250, 694, 858]) {
    t.rect(x, 196, 40, 25, caja);
    t.rect(x, 196, 40, 3, tapa);
    t.elipse(x + 13, 210, 9, 9, hueco);
    t.linea(x + 6, 210, x + 20, 210, tapa);
    t.linea(x + 13, 203, x + 13, 217, tapa);
    for (let y = 203; y < 218; y += 4) t.rect(x + 26, y, 11, 1, hueco);
  }
  for (const x of [144, 470, 786]) {
    t.rect(x, 192, 9, 30, caja);
    t.rect(x - 3, 190, 15, 4, tapa);
    t.halo(x + 6, 178, 12, 10, hex('#b8a8cc'), 0.4);
    t.halo(x + 12, 166, 15, 11, hex('#b8a8cc'), 0.3);
  }
  t.rect(560, 213, 110, 5, caja);
  t.rect(560, 213, 110, 1, tapa);
  for (let x = 566; x < 670; x += 30) t.rect(x, 211, 4, 11, hueco);
  // losas mojadas en perspectiva
  t.degradado([[222, hex('#5c5a86')], [248, hex('#6e6c9a')], [270, hex('#383660')]], { pasos: 7 });
  const fx = 480, fy = 110, enX = (x250, y) => fx + ((x250 - fx) * (y - fy)) / (250 - fy);
  for (let x = -720; x < 1700; x += 62) t.linea(enX(x, 222), 222, enX(x, 270), 270, hex('#3c3a64'), 1);
  for (const y of [229, 240, 257]) t.rect(0, y, 960, 1, hex('#3c3a64'));
  // charcos con reflejos de neon
  const neones = [hex('#ff70b8'), hex('#68e0e8'), hex('#ffb860'), hex('#a890ff')];
  for (let i = 0; i < 17; i++) {
    const x = 20 + i * 58 + r.ent(-15, 15), y = r.ent(232, 262), w = r.ent(18, 38), c = neones[i % 4];
    t.elipse(x, y, w, w * 0.16 + 2, hex('#8482b4'), 0.7);
    for (let k = -3; k <= 3; k++) t.rect(x - r.ent(4, w - 6) + r.ent(-4, 4), y + k, r.ent(6, 18), 1, c, 0.55);
  }
  for (let i = 0; i < 260; i++) {
    const x = r.ent(0, 959), y = r.ent(224, 268);
    t.rect(x, y, r.ent(2, 4), 1, hex('#b4b0e0'), 0.5);
  }
  for (let x = 0; x < 960; x++) for (let y = 262; y < 270; y++) if (bayer(x, y) < (y - 260) / 14) t.px(x, y, hex('#201e40'));
  return t;
}

export const azotea = () => ({ cielo: cielo(), lejos: lejos(), medio: medio(), suelo: suelo() });
