// TUERCA: automata de chatarra. Cabeza de cubo con un solo lente ambar y antena doblada, brazos de piston,
// articulaciones metalicas visibles y movimiento rigido (poses escalonadas, torso vertical).
import { elipse, poligono, cadena, capsula, unir, hex } from '../raster.js';
import { ANIMACIONES, ajustar } from '../poses.js';
import { rampa, dirAbajo, RAD } from './comun.js';

const paleta = {
  chapa: rampa('#6a3a1e', '#b0662c', '#e59a4c'),
  oxido: rampa('#4a2414', '#7a3c1c', '#9c5428'),
  acero: rampa('#4a5262', '#848fa2', '#c6d0de'),
  hierro: rampa('#22252e', '#3c414e', '#5c6374'),
  lente: rampa('#a85a00', '#ffab14', '#ffe680'),
  iman: rampa('#7a1420', '#cc2c38', '#ff6a68'),
  contorno: hex('#121016'),
};

// R aro oscuro, A ambar, L luz, D pupila
const lente = (filas) => ({ f0: 1, u0: 5, filas });
const caras = {
  neutral: lente(['..RRRR..', '.RAAAAR.', 'RALLAAAR', 'RALADDAR', 'RAAADDAR', 'RAAAAAAR', '.RAAAAR.', '..RRRR..']),
  foco: lente(['..RRRR..', '.RRRRRR.', 'RRRRRRRR', 'RAALDDAR', 'RAAADDAR', 'RAAAAAAR', '.RAAAAR.', '..RRRR..']),
  grito: lente(['..RRRR..', '.RLLLLR.', 'RLLLLLLR', 'RLLDDLLR', 'RLLDDLLR', 'RLLLLLLR', '.RLLLLR.', '..RRRR..']),
  dolor: lente(['..RRRR..', '.RAAAAR.', 'RADAADAR', 'RAADDAAR', 'RAADDAAR', 'RADAADAR', '.RAAAAR.', '..RRRR..']),
  feliz: lente(['..RRRR..', '.RAAAAR.', 'RAADDAAR', 'RADAADAR', 'RDAAAADR', 'RAAAAAAR', '.RAAAAR.', '..RRRR..', '........', 'L......L', '.LLLLLL.']),
  ko: lente(['..RRRR..', '.RRRRRR.', 'RRRRRRRR', 'RRRRRRRR', 'RLLLLLLR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..']),
};

const bola = (add, slot, nombre, p, r, ramp) => {
  const m = elipse(p[0], p[1], r, r);
  add(slot, nombre, m, (x, y, tono) => (Math.hypot(x + 0.5 - p[0], y + 0.5 - p[1]) < r * 0.34 ? ramp[0] : ramp[tono]), { opciones: { desenfoque: 1 } });
  return m;
};
const entre = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function piernas({ J, add, lejos }) {
  const p = paleta;
  const masks = {};
  for (const [lado, leg, tinte] of [['B', J.legB, lejos], ['A', J.legA, (r) => r]]) {
    const slot = lado === 'A' ? 'piernaA' : 'piernaB';
    const muslo = capsula(...leg.H, 2.6, ...leg.K, 2.6);
    add(slot, 'muslo' + lado, muslo, tinte(p.acero), { opciones: { desenfoque: 1 } });
    const espinilla = cadena([entre(leg.K, leg.A, 0.12), leg.A], [4.4, 4.6]);
    add(slot, 'espinilla' + lado, espinilla, (x, y, tono, mm) => {
      const t = mm.auxEn(x, y);
      return tinte(t < 0.14 || (t > 0.5 && t < 0.64) ? p.hierro : p.chapa)[tono];
    }, { opciones: { desenfoque: 2 } });
    const rodilla = bola(add, slot, 'rodilla' + lado, leg.K, 4.2, tinte(p.acero));
    const c = Math.cos(leg.phi * RAD), s = Math.sin(leg.phi * RAD);
    const P = (f, d) => [leg.A[0] + c * f - s * d, leg.A[1] + s * f + c * d];
    const pie = poligono([P(-6, -3), P(5, -3), P(10, -1), P(10, 5), P(-7, 5)]);
    add(slot, 'pie' + lado, pie, (x, y, tono) => {
      const dd = -(x + 0.5 - leg.A[0]) * s + (y + 0.5 - leg.A[1]) * c;
      return tinte(dd > 2 ? p.hierro : p.acero)[tono];
    });
    masks[lado] = unir(muslo, espinilla, rodilla);
    leg.pieMask = pie;
  }
  return masks;
}

function torso({ char, J, add }) {
  const d = char.dims, p = paleta;
  const pelvis = poligono([J.P(-6.5, -3), J.P(6.5, -3), J.P(7.5, 4), J.P(-7.5, 4)]);
  const fuelle = poligono([J.P(-4, 3), J.P(4, 3), J.P(4, 11), J.P(-4, 11)]);
  const pecho = poligono([J.P(-10.5, 10), J.P(9.5, 10), J.P(12, 28), J.P(9.5, d.torso + 1), J.P(-9.5, d.torso + 1), J.P(-12.5, 27)]);
  const local = (x, y) => {
    const px = x + 0.5 - J.H[0], py = y + 0.5 - J.H[1];
    return [px * J.fw[0] + py * J.fw[1], px * J.up[0] + py * J.up[1]];
  };
  add('torso', 'cuello', capsula(...J.P(0, d.torso - 1), 2.6, ...J.P(0, d.torso + d.neck + 3), 2.6), p.hierro, { opciones: { desenfoque: 1 } });
  add('torso', 'pelvis', pelvis, p.hierro);
  add('torso', 'fuelle', fuelle, (x, y, tono) => (Math.floor(local(x, y)[1]) % 3 === 0 ? p.hierro[0] : p.acero[tono]), { opciones: { desenfoque: 1 } });
  add('torso', 'torso', pecho, (x, y, tono) => {
    const [v, u] = local(x, y);
    if (u < 12.2) return p.acero[tono];
    // rejilla de ventilacion, parche de oxido y remaches
    if (v > 1 && v < 9 && u > 15 && u < 24 && Math.floor(u) % 3 === 0) return p.hierro[0];
    if ((v + 7) ** 2 + (u - 18) ** 2 < 14) return p.oxido[tono];
    if ((Math.abs(v + 8.5) < 1 || Math.abs(v - 8.5) < 1) && (Math.abs(u - 28) < 1 || Math.abs(u - 13.8) < 1)) return p.acero[2];
    return p.chapa[tono];
  }, { opciones: { desenfoque: 3, luz: 0.45, sombra: 0.3 } });
  return unir(pelvis, fuelle, pecho);
}

function brazos({ J, pose, add, lejos }) {
  const p = paleta;
  for (const [lado, arm, tinte, z] of [['B', J.armB, lejos, pose.zB], ['A', J.armA, (r) => r, pose.zA]]) {
    const slot = z === 'front' ? 'brazo' + lado : 'brazoAtras' + lado;
    const ext = lado === 'A' ? pose.extA : 0;
    const largo = Math.hypot(arm.W[0] - arm.E[0], arm.W[1] - arm.E[1]);
    const finCil = entre(arm.E, arm.W, Math.min(1, 14 / largo)); // el cilindro no crece: sale el vastago
    const humero = capsula(...arm.S, 2.4, ...arm.E, 2.4);
    add(slot, 'humero' + lado, humero, tinte(p.acero), { opciones: { desenfoque: 1 } });
    const vastago = capsula(...finCil, 2.2, ...arm.W, 2.2);
    add(slot, 'vastago' + lado, vastago, tinte(p.acero), { opciones: { desenfoque: 1 } });
    const cil = capsula(...arm.E, 4.4, ...finCil, 4.8);
    add(slot, 'cilindro' + lado, cil, (x, y, tono, mm) => {
      const t = mm.auxEn(x, y);
      return tinte((t > 0.72 && t < 0.9) || t < 0.1 ? p.hierro : p.chapa)[tono];
    }, { opciones: { desenfoque: 2 } });
    const codo = bola(add, slot, 'codo' + lado, arm.E, 3.6, tinte(p.acero));
    bola(add, slot, 'hombro' + lado, arm.S, 4.8, tinte(p.acero));
    // tenaza de dos dedos; cuando el brazo lanza el efecto telescopico, la tenaza va en el efecto
    const u = dirAbajo(arm.fa), n = [u[1], -u[0]];
    const M = (a, b) => [arm.W[0] + u[0] * a + n[0] * b, arm.W[1] + u[1] * a + n[1] * b];
    const conEfecto = lado === 'A' && pose.fx && pose.fx.id === 'tuerca-piston';
    const pinza = conEfecto ? capsula(...M(-1, 0), 2.8, ...M(2, 0), 2.8)
      : unir(poligono([M(-1, -4.6), M(3, -5), M(3, 5), M(-1, 4.6)]),
        cadena([M(2, -3.8), M(6, -5), M(9.5, -2)], [2, 1.8, 1.2]), cadena([M(2, 3.8), M(6, 5), M(9.5, 2)], [2, 1.8, 1.2]));
    add(slot, 'pinza' + lado, pinza, tinte(p.hierro), { opciones: { desenfoque: 1 } });
    arm.masc = unir(humero, cil, codo, pinza, vastago);
  }
}

function cabeza({ J, pose, add, partes }) {
  const p = paleta;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const cubo = poligono([P(-10.5, -9), P(10.5, -9), P(10.5, 9.5), P(-10.5, 9.5)]);
  // antena doblada: sube y se quiebra hacia atras
  const antena = cadena([P(-4, 9), P(-4.5, 15), P(-11, 17.5)], [1.1, 1.1, 1.1]);
  add('torso', 'antena', antena, p.acero, { opciones: { desenfoque: 1 }, noApoya: true });
  const punta = P(-11.5, 17.5);
  add('torso', 'punta', elipse(punta[0], punta[1], 2, 2), p.lente, { opciones: { desenfoque: 1 }, noApoya: true });
  add('cabeza', 'cabeza', cubo, (x, y, tono) => {
    const px = x + 0.5 - Cx, py = y + 0.5 - Cy;
    const f = px * J.fwH[0] + py * J.fwH[1], u = px * J.upH[0] + py * J.upH[1];
    if (u > 7 || f < -8.5) return p.acero[tono];
    if (f > -7 && f < -4.5 && u < 4 && u > -6 && Math.floor(u + 30) % 3 === 0) return p.hierro[0];
    if (Math.abs(f + 2.5) < 0.9 && (Math.abs(u - 4.5) < 0.9 || Math.abs(u + 6) < 0.9)) return p.acero[2];
    if (u < -6.5) return p.hierro[tono];
    return p.chapa[tono];
  }, { opciones: { desenfoque: 3, luz: 0.45, sombra: 0.3 } });
  partes.push({ slot: 'cabeza', nombre: 'cara', cara: pose.face, mask: null });
  return cubo;
}

/** Iman de herradura sostenido entre las tenazas durante `special2`. */
function herradura({ J, pose }) {
  if (!pose.iman) return [];
  const [x, y] = J.armA.F;
  const u = cadena([[x + 12, y - 7], [x + 4, y - 7], [x + 1, y - 2], [x + 1, y + 2], [x + 4, y + 7], [x + 12, y + 7]], [2.8, 2.8, 2.8, 2.8, 2.8, 2.8]);
  const color = (px, py, tono) => (px >= x + 9 ? paleta.acero[tono] : paleta.iman[tono]);
  return [{ slot: 'frente', nombre: 'iman', mask: u, color, opciones: { desenfoque: 1 }, noApoya: true }];
}

// ------------------------------------------------------------------ poses propias
// Rigidez: torso vertical, codos en angulo recto, angulos en pasos secos y sin balanceo de cabeza.
const FIRME = { tor: 0, hd: 0, uaA: 10, faA: 90, uaB: -20, faB: 90, thA: 14, shA: 6, thB: -14, shB: -6 };
const EXT = { ...FIRME, hx: -10, uaA: 90, faA: 90, uaB: -70, faB: 0, thA: 34, shA: 8, thB: -34, shB: -18 };
const IMAN = { ...FIRME, hx: -12, tor: -10, uaA: 90, faA: 90, uaB: 80, faB: 100, iman: 1, thA: 44, shA: 2, thB: -36, shB: -22 };

const propias = {
  // "tic" mecanico: dos posiciones secas
  idle: {
    fps: 4, loop: true, frames: 4, claves: [
      { f: 0, ...FIRME },
      { f: 1, ...FIRME },
      { f: 2, ...FIRME, uaA: 0, faA: 100, uaB: -10, faB: 80, thA: 18, shA: 2, thB: -18, shB: -2 },
      { f: 3, ...FIRME, uaA: 0, faA: 100, uaB: -10, faB: 80, thA: 18, shA: 2, thB: -18, shB: -2, hd: 8 },
    ],
  },
  // paso de ganso: piernas rectas (la rodilla casi no dobla) y codos en angulo recto
  walk: {
    fps: 8, loop: true, frames: 6, claves: [
      { f: 0, ...FIRME, uaA: -30, faA: 60, uaB: 30, faB: 120, thA: 32, shA: 32, thB: -28, shB: -28 },
      { f: 1, apoyo: 'A', ...FIRME, uaA: -10, faA: 80, uaB: 10, faB: 100, thA: 8, shA: 8, thB: 24, shB: -60 },
      { f: 2, apoyo: 'A', ...FIRME, uaA: 10, faA: 100, uaB: -10, faB: 80, thA: -10, shA: -10, thB: 56, shB: 22 },
      { f: 3, ...FIRME, uaA: 30, faA: 120, uaB: -30, faB: 60, thA: -28, shA: -28, thB: 32, shB: 32 },
      { f: 4, apoyo: 'B', ...FIRME, uaA: 10, faA: 100, uaB: -10, faB: 80, thA: 24, shA: -60, thB: 8, shB: 8 },
      { f: 5, apoyo: 'B', ...FIRME, uaA: -10, faA: 80, uaB: 10, faB: 100, thA: 56, shA: 22, thB: -10, shB: -10 },
    ],
  },
  // PISTON EXTENDIDO: el antebrazo dispara el vastago; la tenaza y el tramo extra van en fx-tuerca-piston
  special: {
    fps: 12, loop: false, frames: 7, claves: [
      { f: 0, ...FIRME, hx: -10, uaA: -60, faA: 90, uaB: 60, faB: 90, thA: 30, shA: 10, thB: -30, shB: -14, face: 'foco' },
      { f: 1, ...EXT, uaB: -60, face: 'foco' },
      { f: 2, ...EXT, extA: 12, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'tuerca-piston', frame: 0, en: 'punoA' } },
      { f: 3, ...EXT, extA: 20, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'tuerca-piston', frame: 1, en: 'punoA' } },
      { f: 4, ...EXT, extA: 24, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'tuerca-piston', frame: 2, en: 'punoA' } },
      { f: 5, ...EXT, extA: 12, uaB: -50, faB: 30, face: 'foco', fx: { id: 'tuerca-piston', frame: 0, en: 'punoA' } },
      { f: 6, ...FIRME },
    ],
  },
  // IMAN OXIDADO: saca el iman y atrae (ondas en fx-tuerca-iman)
  special2: {
    fps: 10, loop: false, frames: 6, claves: [
      { f: 0, ...FIRME, tor: -10, uaA: -40, faA: 50, uaB: -40, faB: 50, face: 'foco' },
      { f: 1, ...IMAN, tor: 0, uaB: 90, faB: 90, face: 'foco' },
      { f: 2, ...IMAN, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'tuerca-iman', frame: 0, en: 'punoA' } },
      { f: 3, ...IMAN, hx: -13, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'tuerca-iman', frame: 1, en: 'punoA' } },
      { f: 4, ...IMAN, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'tuerca-iman', frame: 2, en: 'punoA' } },
      { f: 5, ...FIRME, uaA: 40, faA: 90 },
    ],
  },
  // victoria escalonada: levanta los brazos en dos pasos secos y "reinicia la sonrisa"
  win: {
    fps: 4, loop: false, frames: 4, claves: [
      { f: 0, ...FIRME, face: 'ko' },
      { f: 1, ...FIRME, uaB: -80, faB: -100, face: 'neutral' },
      { f: 2, ...FIRME, uaA: 0, faA: 90, uaB: -105, faB: -175, face: 'feliz' },
      { f: 3, ...FIRME, hd: -10, uaA: 0, faA: 90, uaB: -105, faB: -175, face: 'feliz' },
    ],
  },
};

// resto: base sin inclinaciones suaves (torso a pasos de 10 grados, casi vertical)
const rigido = (p) => ({ tor: Math.round(p.tor * 0.5 / 10) * 10, hd: Math.round(p.hd / 10) * 10 });
const derivadas = {};
for (const n of ['punch', 'kick', 'block', 'highPunch', 'jump', 'crouchPunch', 'jumpKick']) derivadas[n] = ajustar(ANIMACIONES[n], rigido);
// el mazazo arranca con el piston atras y arriba (con la antena no cabe vertical)
derivadas.punch = ajustar(derivadas.punch, (p) => (p.hit ? { uaA: p.uaA - 20 } : {}));
derivadas.highPunch = ajustar(derivadas.highPunch, (p) => (p.f < 2 ? { uaA: p.f ? -140 : -100, faA: p.f ? -200 : -170 } : {}));

export default {
  id: 'tuerca',
  nombre: 'TUERCA',
  dims: {
    thigh: 22, shin: 22, torso: 32, neck: 5, head: { rx: 10, ry: 10.5 },
    upperArm: 15, foreArm: 17, fistOff: 4, fistR: 4,
    hombroA: [1, -4], hombroB: [-3, -4], caderaA: 2, caderaB: -3, pushAncho: 28,
    legR: [3, 3, 3], armR: [3, 3, 3], hitPad: 3, punta: 10,
  },
  paleta,
  coloresCara: { R: hex('#1a0e04'), A: hex('#ffab14'), L: hex('#ffe680'), D: hex('#7a3200') },
  caras,
  torso: { poli: [] },
  partes: { piernas, torso, brazos, cabeza },
  accesorios: [herradura],
  animaciones: { ...ANIMACIONES, ...derivadas, ...propias },
};
