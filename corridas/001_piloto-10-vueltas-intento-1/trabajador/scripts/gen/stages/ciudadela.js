// Ciudadela de Obsidiana (jefe): plataforma negra sobre lava, cristales violeta y cielo purpura agrietado.
import { Tela, azar, bayer, hex, mezcla } from '../pintura.js';

/** Grieta ramificada del cielo, con halo. */
function grieta(t, r, x, y, ang, largo, grosor) {
  let px = x, py = y, a = ang;
  for (let i = 0; i < largo; i++) {
    a += r.entre(-0.7, 0.7);
    a = a * 0.75 + ang * 0.25;
    const nx = px + Math.cos(a) * 9, ny = py + Math.sin(a) * 9;
    const g = Math.max(1, Math.round(grosor * (1 - i / largo)));
    t.halo((px + nx) / 2, (py + ny) / 2, 10, 10, hex('#c060e8'), 0.22);
    t.linea(px, py, nx, ny, hex('#f4d0ff'), g);
    if (grosor > 1 && r() < 0.28) grieta(t, r, nx, ny, a + r.uno([-1, 1]) * r.entre(0.6, 1.3), Math.ceil(largo / 3), grosor - 1);
    px = nx; py = ny;
  }
}

function cielo() {
  const t = new Tela(), r = azar(131);
  t.degradado([[0, hex('#14061f')], [58, hex('#2e1048')], [118, hex('#59206c')], [170, hex('#94386e')], [215, hex('#d8685c')], [270, hex('#e87a50')]], { pasos: 9 });
  for (let i = 0; i < 22; i++) t.elipse(r.entre(0, 960), r.entre(20, 130), r.entre(40, 90), r.entre(4, 9), hex('#1c0a2c'), 0.45);
  grieta(t, r, 96, 0, 1.25, 13, 3);
  grieta(t, r, 392, 0, 1.95, 15, 3);
  grieta(t, r, 250, 4, 1.5, 7, 2);
  grieta(t, r, 640, 0, 1.6, 12, 3);
  for (let i = 0; i < 90; i++) t.px(r.ent(0, 959), r.ent(0, 110), hex('#e8b8f8'), r.entre(0.3, 0.8));
  return t;
}

function lejos() {
  const t = new Tela(), r = azar(242);
  // cordillera de vidrio
  for (const [color, base, alto] of [[hex('#3e1a50'), 196, 70], [hex('#2c1240'), 206, 44]]) {
    const pts = [[0, 270], [0, base]];
    for (let x = 0; x <= 990; x += r.ent(22, 40)) pts.push([x, base - r.ent(4, alto)]);
    pts.push([990, 270]);
    t.poli(pts, color);
  }
  // Ciudadela: torres en aguja con ventanas violetas
  const torre = (x, w, alto, color) => {
    const y = 200 - alto;
    t.poli([[x - w / 2, 210], [x - w * 0.32, y + 22], [x - w / 2, y + 16], [x, y - 14], [x + w / 2, y + 16], [x + w * 0.32, y + 22], [x + w / 2, 210]], color);
    t.linea(x, y - 14, x + w / 2, y + 16, hex('#a050b8'), 1);
    for (let j = y + 30; j < 180; j += 16) t.rect(x - 1, j, 3, 7, hex('#e890ff'));
  };
  for (const [x, w, alto] of [[262, 24, 80], [306, 20, 108], [396, 20, 100], [440, 24, 74]]) torre(x, w, alto, hex('#24102f'));
  torre(352, 46, 140, hex('#1c0a28'));
  t.halo(352, 62, 30, 30, hex('#e070ff'), 0.6);
  t.poli([[352, 50], [359, 62], [352, 76], [345, 62]], hex('#f8d8ff'));
  for (const [x, w, alto] of [[60, 30, 66], [580, 26, 90]]) torre(x, w, alto, hex('#2a1238'));
  // bruma ardiente detras de la zona de pelea
  t.bruma(112, 196, 214, hex('#b8607c'), 0.62);
  t.bruma(196, 226, 270, hex('#e08060'), 0.55);
  return t;
}

function cristal(t, x, y, w, h, brillo = true) {
  if (brillo) t.halo(x, y, w * 1.8, h * 0.9, hex('#c058f0'), 0.45);
  const arr = [x, y - h / 2], abj = [x, y + h / 2], izq = [x - w / 2, y - h * 0.08], der = [x + w / 2, y + h * 0.02], c = [x - w * 0.08, y];
  t.poli([arr, c, izq], hex('#c884f4'));
  t.poli([arr, der, c], hex('#9448d0'));
  t.poli([izq, c, abj], hex('#7a34b4'));
  t.poli([c, der, abj], hex('#552088'));
  t.linea(arr[0], arr[1], izq[0], izq[1], hex('#f4d8ff'));
  t.linea(arr[0], arr[1], c[0], c[1], hex('#f4d8ff'));
}

function medio() {
  const t = new Tela(), r = azar(353);
  // mar de lava
  t.halo(240, 214, 330, 46, hex('#ffa050'), 0.4);
  t.halo(720, 214, 330, 46, hex('#ffa050'), 0.4);
  t.degradado([[204, hex('#ffc070')], [214, hex('#f07848')], [228, hex('#c04048')], [270, hex('#601828')]], { pasos: 7 });
  for (let i = 0; i < 420; i++) {
    const y = r.ent(206, 262), x = r.ent(0, 955);
    t.rect(x, y, r.ent(4, 14), 1, r() < 0.6 ? hex('#ffd070') : hex('#6a1c34'), 0.8);
  }
  for (let x = 0; x < 960; x += r.ent(34, 66)) {
    const w = r.ent(14, 36);
    const yr = r.ent(214, 224);
    t.poli([[x, yr + 5], [x + w * 0.3, yr - 3], [x + w * 0.8, yr - 1], [x + w, yr + 6]], hex('#3a1230'));
    t.linea(x + w * 0.3, yr - 3, x + w * 0.8, yr - 1, hex('#ff9858'));
  }
  // pilares de obsidiana a los lados, con cadenas y cristal incrustado
  for (const [x, w, y] of [[14, 30, 40], [74, 20, 110], [560, 22, 100], [626, 34, 30], [720, 26, 80]]) {
    t.poli([[x, 230], [x + 3, y + 14], [x + w * 0.45, y], [x + w - 3, y + 20], [x + w, 230]], hex('#1c0e2a'));
    t.poli([[x + w * 0.45, y], [x + w - 3, y + 20], [x + w, 230], [x + w * 0.62, 230]], hex('#321848'));
    t.linea(x + w * 0.45, y, x + 3, y + 14, hex('#a860c8'));
    cristal(t, x + w / 2, y + 44, 9, 22);
  }
  for (const [xa, xb, y] of [[40, 80, 96], [582, 630, 90], [656, 724, 94]]) {
    for (let x = xa; x < xb; x += 5) {
      const yy = y + Math.sin(((x - xa) / (xb - xa)) * Math.PI) * 16;
      t.rect(x, yy, 4, 3, hex('#4a2c60'));
      t.px(x + 1, yy, hex('#b070d0'));
    }
  }
  // cristales flotantes (por encima y a los lados de la zona de pelea)
  for (const [x, y, w, h] of [[150, 74, 24, 52], [196, 116, 11, 24], [118, 124, 9, 18], [486, 66, 28, 62], [452, 118, 12, 26], [532, 112, 10, 20], [292, 40, 12, 28], [690, 150, 16, 34], [830, 80, 22, 48]]) {
    cristal(t, x, y, w, h);
  }
  for (let i = 0; i < 110; i++) t.px(r.ent(0, 959), r.ent(90, 220), r() < 0.5 ? hex('#ffc068') : hex('#e898ff'));
  return t;
}

function suelo() {
  const t = new Tela(), r = azar(464);
  const atras = 226, frente = 258;
  // plataforma de obsidiana: cara superior pulida (refleja el cielo) y canto frontal negro
  t.degradado([[atras, hex('#765482')], [236, hex('#584470')], [248, hex('#4a3a62')], [frente, hex('#2c1e44')]], { pasos: 8 });
  t.rect(0, atras - 2, 960, 2, hex('#f0a0d8'));
  t.rect(0, atras, 960, 1, hex('#b478bc'));
  const fx = 480, fy = 118, enX = (x250, y) => fx + ((x250 - fx) * (y - fy)) / (250 - fy);
  for (let x = -620; x < 1600; x += 70) {
    t.poli([[enX(x, atras), atras], [enX(x + 26, atras), atras], [enX(x + 14, frente), frente], [enX(x, frente), frente]], hex('#b08cc4'), 0.13);
    t.linea(enX(x, atras), atras, enX(x, frente), frente, hex('#2c1c40'), 1);
  }
  t.rect(0, 236, 960, 1, hex('#2c1c40'));
  // borde almenado de obsidiana al fondo de la plataforma
  for (let x = 8; x < 960; x += 48) {
    t.poli([[x, atras], [x + 3, atras - 7], [x + 8, atras - 11], [x + 13, atras - 6], [x + 15, atras]], hex('#140a20'));
    t.linea(x + 3, atras - 7, x + 8, atras - 11, hex('#c884f4'));
  }
  for (let x = 24; x < 960; x += 96) {
    const y = 242;
    for (const [a, b, c, d] of [[0, 0, 7, -5], [7, -5, 14, 0], [14, 0, 7, 5], [7, 5, 0, 0], [20, 0, 34, 0]]) t.linea(x + a, y + b, x + c, y + d, hex('#b068e0'), 1, 0.75);
  }
  for (let i = 0; i < 300; i++) t.rect(r.ent(0, 955), r.ent(224, 256), r.ent(2, 7), 1, r() < 0.5 ? hex('#9478ac') : hex('#3c2a52'), 0.6);
  t.rect(0, frente, 960, 270 - frente, hex('#160a22'));
  t.rect(0, frente, 960, 2, hex('#c488d0'));
  for (let x = 0; x < 960; x += r.ent(18, 40)) {
    let px = x, py = 269;
    for (let k = 0; k < 3; k++) {
      const nx = px + r.ent(-5, 5), ny = py - r.ent(2, 3);
      t.linea(px, py, nx, ny, hex('#f07848'));
      px = nx; py = ny;
    }
  }
  for (let x = 0; x < 960; x++) for (let y = 266; y < 270; y++) if (bayer(x, y) < 0.3) t.px(x, y, mezcla(hex('#f07848'), hex('#160a22'), 0.4));
  return t;
}

export const ciudadela = () => ({ cielo: cielo(), lejos: lejos(), medio: medio(), suelo: suelo() });
