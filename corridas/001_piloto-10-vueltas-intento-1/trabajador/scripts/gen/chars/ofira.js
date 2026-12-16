// OFIRA: estilo serpiente. Esbelta, capa de escamas jade con reflejos dorados hasta los tobillos, mascara de
// serpiente con ojos ambar. Postura baja y sinuosa; manos en cuna (cabeza de serpiente).
import { hex, elipse, poligono, cadena, unir, filtrar } from '../raster.js';
import { ANIMACIONES, ajustar } from '../poses.js';
import { rampa, dirAbajo, RAD } from './comun.js';

const paleta = {
  piel: rampa('#5c3a30', '#8e5c48', '#b8826a'),
  traje: rampa('#201430', '#39244e', '#59407a'),
  banda: rampa('#0f5a46', '#1b9470', '#56d2a4'),
  capa: rampa('#0b4236', '#14705a', '#27a07e'),
  escama: rampa('#06291f', '#093a2e', '#0f5444'),
  oro: rampa('#8a6a14', '#d6aa2c', '#ffe680'),
  mascara: rampa('#1c6a48', '#2f9a66', '#74d494'),
  vientre: rampa('#8a7a3a', '#c9b660', '#f2e49a'),
  venda: rampa('#8a6a14', '#d6aa2c', '#ffe680'),
  zapato: rampa('#0f5a46', '#1b9470', '#56d2a4'),
  ojo: hex('#10120c'), blanco: hex('#f8f4ee'),
  contorno: hex('#0e0a16'),
};

// A ambar, P pupila/parpado, H orificio del hocico, M boca, F lengua
const caras = {
  neutral: { f0: 1, u0: 4, filas: ['..PPPP.....', '.PAAPAA....', '..AAPA.....', '...........', '.........H.', '...........', '.....MMMMMM'] },
  foco: { f0: 1, u0: 4, filas: ['.PP........', '..PPPPP....', '..AAPAA....', '...........', '.........H.', '...........', '....MMMMMMM'] },
  grito: { f0: 1, u0: 4, filas: ['.PP........', '..PPPPP....', '..AAPAA....', '...........', '.........H.', '.....MMMMMM', '.....MFFMMM', '......MMMM.'] },
  dolor: { f0: 1, u0: 4, filas: ['..P....P...', '...PPAAP...', '..P....P...', '...........', '.........H.', '.....MMMMM.', '......MMM..'] },
  feliz: { f0: 1, u0: 4, filas: ['...........', '...AAAA....', '..AP..PA...', '...........', '.........H.', '.....M...MM', '......MMMFF', '..........F'] },
  ko: { f0: 1, u0: 4, filas: ['..P.P......', '...P.......', '..P.P......', '...........', '.........H.', '...........', '.....MMMMF.', '........F..'] },
};

function piernas({ char, J, add, lejos }) {
  const d = char.dims, pal = char.paleta;
  const masks = {};
  for (const [lado, leg, tinte] of [['B', J.legB, lejos], ['A', J.legA, (r) => r]]) {
    const slot = lado === 'A' ? 'piernaA' : 'piernaB';
    const m = cadena([leg.H, leg.K, leg.A], d.legR);
    masks[lado] = m;
    add(slot, 'pierna' + lado, m, (x, y, tono, mm) => {
      const t = mm.auxEn(x, y);
      if (t > 0.55 && Math.floor(t * 22) % 3 === 0) return tinte(pal.banda)[tono];
      return tinte(pal.traje)[tono];
    });
    const c = Math.cos(leg.phi * RAD), s = Math.sin(leg.phi * RAD);
    const P = (f, dd) => [leg.A[0] + c * f - s * dd, leg.A[1] + s * f + c * dd];
    const pie = poligono([P(-3, -3), P(2, -3.4), P(11, 0), P(11.5, 2.6), P(-3, 3)]);
    add(slot, 'pie' + lado, pie, tinte(pal.zapato));
    leg.pieMask = pie;
  }
  return masks;
}

function brazos({ char, J, pose, add, lejos }) {
  const d = char.dims, pal = char.paleta;
  for (const [lado, arm, tinte, z] of [['B', J.armB, lejos, pose.zB], ['A', J.armA, (r) => r, pose.zA]]) {
    const slot = z === 'front' ? 'brazo' + lado : 'brazoAtras' + lado;
    const m = cadena([arm.S, arm.E, arm.W], d.armR);
    add(slot, 'brazo' + lado, m, (x, y, tono, mm) => {
      const t = mm.auxEn(x, y);
      if (t < 0.45) return tinte(pal.traje)[tono];
      if (t > 0.82) return tinte(pal.venda)[tono];
      return tinte(pal.piel)[tono];
    });
    // mano en cuna, doblada en la muneca como la cabeza de una cobra
    const u = dirAbajo(arm.fa), q = dirAbajo(arm.fa - 50);
    const per = [-q[1], q[0]];
    const M = (a, b) => [arm.W[0] + q[0] * a + per[0] * b, arm.W[1] + q[1] * a + per[1] * b];
    const mano = unir(poligono([M(-1, -2.8), M(3.5, -3.4), M(9.5, -0.4), M(9.5, 0.9), M(3, 3), M(-1, 2.6)]),
      elipse(arm.W[0] + u[0], arm.W[1] + u[1], 2.4, 2.4));
    add(slot, 'mano' + lado, mano, tinte(pal.piel), { opciones: { desenfoque: 1 } });
    arm.masc = unir(m, mano);
  }
}

function cabeza({ char, J, pose, add, partes, pal }) {
  const hr = char.dims.head;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const loc = (x, y) => {
    const px = x + 0.5 - Cx, py = y + 0.5 - Cy;
    return [px * J.fwH[0] + py * J.fwH[1], px * J.upH[0] + py * J.upH[1]];
  };
  // craneo + hocico plano y largo, y capucha lateral (abanico de cobra, por detras)
  const forma = unir(elipse(Cx, Cy, hr.rx, hr.ry, J.hd),
    poligono([P(0, 6), P(8, 4.5), P(14, -0.5), P(13.5, -3.5), P(5, -6), P(0, -6)]));
  const capucha = poligono([P(1, 11), P(-7, 10), P(-13, 3), P(-13, -5), P(-9, -12), P(-2, -9)]);
  add('torso', 'capucha', filtrar(capucha, (_x, y) => y < 119), (x, y, tono) => { // tumbada no cruza el suelo
    const [f, u] = loc(x, y);
    if (Math.abs(u - (f + 7) * 0.5) < 0.7 || Math.abs(u + (f + 7) * 0.9) < 0.7) return pal.oro[tono];
    return pal.capa[tono];
  }, { opciones: { desenfoque: 2 }, noApoya: true });
  add('cabeza', 'cabeza', forma, (x, y, tono) => {
    const [f, u] = loc(x, y);
    if (u < -5 && f < 9) return pal.piel[tono];                                    // menton al descubierto
    if (u < -2.4 && f > 2) return pal.vientre[tono];                               // mandibula clara
    if (u > 4.6 && f < 7 && (Math.floor((f + 30) / 2.5) & 1) === 0) return pal.oro[tono]; // cresta
    return pal.mascara[tono];
  }, { opciones: { desenfoque: 3, luz: 0.42, sombra: 0.3 } });
  partes.push({ slot: 'cabeza', nombre: 'cara', cara: pose.face, mask: null });
  return forma;
}

/** Capa de escamas: cuelga de los hombros hasta los tobillos, por detras; nunca cruza el suelo. */
function capaEscamas({ J, pose, char, fase = 0, vel = [0, 0] }) {
  const pal = char.paleta, d = char.dims;
  const suelo = 118.5;
  const lim = (p) => [Math.max(4, p[0]), Math.min(suelo, p[1])];
  const top = J.P(3, d.torso), atras = J.P(-7, d.torso - 2);
  const onda = Math.sin(fase) * 3.5;
  const arrastre = 34 + (pose.capaAtras || 0) - vel[0] * 1.4 + onda;
  const bajo = Math.min(suelo - 1, Math.max(top[1], J.H[1]) + 50);
  const x0 = J.H[0] + 1;
  const pts = [top, J.P(2, d.torso * 0.45), [x0, bajo - 16]];
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([x0 - arrastre * t, bajo + (i % 2 ? -6 : 0) - 6 * t + Math.sin(fase - i) * 1.8]);
  }
  pts.push([Math.min(x0 - arrastre * 0.7, atras[0] - 10) - onda * 0.5, (bajo + atras[1]) / 2 - 2], J.P(-12, d.torso - 8), atras);
  const m = poligono(pts.map(lim));
  const color = (x, y, tono) => {
    const rx = x - Math.round(top[0]) + 200, ry = y - Math.round(top[1]) + 200;
    const fila = Math.floor(ry / 4), col = Math.floor((rx + (fila & 1) * 3) / 6);
    const lx = (rx + (fila & 1) * 3) % 6, ly = ry % 4;
    if (ly === 3 && lx >= 1 && lx <= 4) return pal.escama[tono];
    if (ly === 2 && (lx === 0 || lx === 5)) return pal.escama[tono];
    if ((col * 7 + fila * 3) % 9 === 0 && ly < 2 && lx >= 2 && lx <= 3) return pal.oro[2];
    return pal.capa[tono];
  };
  return [{ slot: 'fondo', nombre: 'capa', mask: m, color, opciones: { desenfoque: 3, luz: 0.3 } }];
}

/** Broche y ribete dorado sobre los hombros (por delante). */
function broche({ J, char }) {
  const d = char.dims, pal = char.paleta;
  const m = cadena([J.P(-6, d.torso - 2.5), J.P(0, d.torso + 0.5), J.P(4.5, d.torso - 4)], [2.2, 2.0, 1.6]);
  return [{ slot: 'postTorso', nombre: 'broche', mask: m, color: pal.oro, opciones: { desenfoque: 1 }, noApoya: true }];
}

// ------------------------------------------------------------------ poses propias
// Guardia baja: zancada muy abierta, torso adelantado, mano delantera alzada como cobra, la otra en ristre.
const COBRA = { tor: 30, hd: -4, hx: -2, uaA: 62, faA: 156, uaB: 30, faB: 84, thA: 66, shA: 2, thB: -28, shB: -66, fpB: 22 };

const propias = {
  idle: {
    fps: 7, loop: true, frames: 6, claves: [
      { f: 0, ...COBRA },
      { f: 1, ...COBRA, tor: 35, hd: -8, hx: -2, uaA: 70, faA: 148, uaB: 24, faB: 90 },
      { f: 2, ...COBRA, tor: 38, hd: -6, hx: 0, uaA: 78, faA: 136, uaB: 18, faB: 84, thA: 70, shA: 0 },
      { f: 3, ...COBRA, tor: 33, hd: 2, hx: -1, uaA: 74, faA: 150, uaB: 22, faB: 72 },
      { f: 4, ...COBRA, tor: 26, hd: 6, hx: -4, uaA: 66, faA: 166, uaB: 34, faB: 72 },
      { f: 5, ...COBRA, tor: 24, hd: 2, hx: -6, uaA: 56, faA: 164, uaB: 40, faB: 80, thA: 62, shA: 4 },
    ],
  },
  // deslizamiento sinuoso: la cadera se mantiene baja y el torso serpentea
  walk: {
    fps: 12, loop: true, frames: 8, claves: [
      { f: 0, ...COBRA, tor: 38, hd: -10, uaA: 70, faA: 112, uaB: 20, faB: 70, thA: 72, shA: 16, thB: -36, shB: -68 },
      { f: 2, apoyo: 'A', ...COBRA, tor: 30, hd: -2, hx: -2, uaA: 50, faA: 144, uaB: 48, faB: 104, thA: 40, shA: -22, thB: 14, shB: -68, fpB: 30 },
      { f: 4, ...COBRA, tor: 22, hd: 8, uaA: 24, faA: 120, uaB: 84, faB: 120, thA: -20, shA: -62, thB: 66, shB: -4, fpA: 24, fpB: 0 },
      { f: 6, apoyo: 'B', ...COBRA, tor: 30, hd: -2, hx: -2, uaA: 46, faA: 140, uaB: 56, faB: 96, thA: 24, shA: -62, thB: 34, shB: -36, fpA: 30, fpB: 0 },
    ],
  },
  // COLMILLO RASTRERO: barrida deslizante a ras de suelo
  special: {
    fps: 12, loop: false, frames: 6, claves: [
      { f: 0, ...COBRA, hx: -12, tor: 40, uaA: 20, faA: 120, thA: 84, shA: -24, thB: 0, shB: -92, face: 'foco' },
      { f: 1, hx: -10, tor: 4, hd: 6, uaA: -30, faA: 40, uaB: -60, faB: 0, thA: 84, shA: 44, thB: 62, shB: -82, face: 'foco', capaAtras: 8 },
      { f: 2, hx: -4, tor: -40, hd: 34, uaA: 60, faA: 112, uaB: -72, faB: -40, thA: 80, shA: 90, thB: 60, shB: -96, fpA: 20, face: 'grito', hit: 'pieA', activo: true, capaAtras: 16 },
      { f: 3, hx: 2, tor: -48, hd: 42, uaA: 74, faA: 108, uaB: -80, faB: -56, thA: 82, shA: 92, thB: 56, shB: -98, fpA: 20, face: 'grito', hit: 'pieA', activo: true, capaAtras: 18 },
      { f: 4, hx: 6, tor: -36, hd: 30, uaA: 56, faA: 116, uaB: -60, faB: -30, thA: 80, shA: 86, thB: 58, shB: -92, fpA: 20, face: 'foco', hit: 'pieA', activo: true, capaAtras: 10 },
      { f: 5, ...COBRA, tor: 36, thA: 80, shA: -12, face: 'foco' },
    ],
  },
  // MUDA DE PIEL: se enrosca, se desvanece (queda la piel vacia como efecto), reaparece y muerde
  special2: {
    fps: 12, loop: false, frames: 8, claves: [
      { f: 0, ...COBRA, tor: 14, hd: 10, hx: -6, uaA: 20, faA: 160, uaB: 10, faB: 170, thA: 70, shA: -30, thB: 30, shB: -74, face: 'foco' },
      { f: 1, ...COBRA, tor: 50, hd: 20, uaA: 14, faA: 100, uaB: 4, faB: 110, thA: 86, shA: -38, thB: 46, shB: -88, disolver: 0.45, face: 'foco', fx: { id: 'ofira-muda', frame: 0, en: 'ancla' } },
      { f: 2, ...COBRA, tor: 56, hd: 24, uaA: 10, faA: 90, uaB: 0, faB: 100, thA: 90, shA: -40, thB: 50, shB: -90, disolver: 0.8, face: 'foco', fx: { id: 'ofira-muda', frame: 1, en: 'ancla' } },
      { f: 3, ...COBRA, tor: 8, hd: -6, hx: 6, uaA: 150, faA: 196, uaB: 120, faB: 160, disolver: 0.45, face: 'foco', fx: { id: 'ofira-muda', frame: 2, en: 'ancla' } },
      { f: 4, tor: 20, hd: -4, hx: 8, uaA: 126, faA: 150, uaB: -50, faB: -20, thA: 64, shA: 6, thB: -34, shB: -60, face: 'grito' },
      { f: 5, tor: 44, hd: -14, hx: 10, uaA: 90, faA: 88, uaB: -70, faB: -50, thA: 78, shA: 12, thB: -40, shB: -66, fpB: 30, face: 'grito', hit: 'puñoA', activo: true, capaAtras: 12 },
      { f: 6, tor: 48, hd: -16, hx: 11, uaA: 76, faA: 72, uaB: -74, faB: -56, thA: 80, shA: 12, thB: -42, shB: -68, fpB: 30, face: 'grito', hit: 'puñoA', activo: true, capaAtras: 10 },
      { f: 7, ...COBRA, face: 'foco' },
    ],
  },
  // victoria: se yergue, mano cobra al frente a la altura del pecho y la otra atras en alto
  win: {
    fps: 6, loop: false, frames: 5, claves: [
      { f: 0, ...COBRA, face: 'foco' },
      { f: 1, tor: 10, hd: 0, uaA: 40, faA: 140, uaB: -90, faB: -140, thA: 30, shA: -4, thB: -20, shB: -30, face: 'feliz' },
      { f: 2, tor: -6, hd: -4, uaA: 30, faA: 118, uaB: -122, faB: -160, thA: 38, shA: -12, thB: -8, shB: -10, face: 'feliz' },
      { f: 3, tor: -10, hd: 6, uaA: 36, faA: 112, uaB: -128, faB: -190, thA: 44, shA: -16, thB: -6, shB: -8, face: 'feliz' },
      { f: 4, tor: -5, hd: -2, uaA: 32, faA: 122, uaB: -124, faB: -156, thA: 40, shA: -14, thB: -7, shB: -9, face: 'feliz' },
    ],
  },
};

// resto: base con zancada mas baja y torso adelantado
const sinuoso = (p) => ({ tor: p.tor + 10, hd: p.hd - 6, thA: p.thA + 16, shA: p.shA - 2, thB: p.thB - 6, shB: p.shB - 18 });
const derivadas = {};
for (const n of ['punch', 'block', 'highPunch']) derivadas[n] = ajustar(ANIMACIONES[n], sinuoso);
derivadas.kick = ajustar(ANIMACIONES.kick, (p) => ({ tor: p.tor - 8, hd: p.hd + 6, hx: p.hit ? p.hx + 4 : p.hx }));

export default {
  id: 'ofira',
  nombre: 'OFIRA',
  dims: {
    thigh: 27, shin: 25, torso: 27, neck: 4, head: { rx: 8, ry: 8.6 },
    upperArm: 17, foreArm: 16, fistOff: 4, fistR: 3,
    legR: [4.6, 3.5, 2.2], armR: [2.9, 2.3, 1.8], hitPad: 3, punta: 11,
  },
  paleta,
  coloresCara: { A: hex('#ffb31e'), P: hex('#10120c'), H: hex('#10120c'), M: hex('#0b2a1e'), F: hex('#e0446a') },
  caras,
  torso: {
    poli: [[-3.6, -1], [-5, 4], [-3.2, 12], [-5, 19], [-5.6, 25], [-2.4, 28.5], [2, 28.5], [5, 25], [6.2, 19.5], [3.2, 13.5], [2.6, 9], [4.8, 3], [4, -1]],
    cuelloR: [2.5, 2.2],
    color(u, v, tono, pal) {
      if (u > 4 && u < 8) return pal.banda[tono];
      if (u >= 8 && v > 0.5 && u < 24 && (Math.floor((u + v) / 3.2) & 1) === 0) return pal.banda[tono];
      if (u >= 25.5) return pal.banda[tono];
      return pal.traje[tono];
    },
  },
  partes: { piernas, brazos, cabeza },
  accesorios: [capaEscamas, broche],
  animaciones: { ...ANIMACIONES, ...derivadas, ...propias },
};
