// TEO CHISPA: boxeador atletico. Cabeza rapada con un zigzag pintado hacia la nuca, gafas de soldador sobre la
// frente, guantes azules enormes con cables a una bateria en la espalda. Guardia alta y rebote.
import { hex, elipse, poligono, cadena, capsula, unir, filtrar } from '../raster.js';
import { ANIMACIONES, ajustar } from '../poses.js';
import { rampa, dirAbajo } from './comun.js';

const paleta = {
  piel: rampa('#4e2c20', '#83513a', '#b47a58'),
  pelo: rampa('#241816', '#3a2a26', '#54403a'),
  top: rampa('#1a1c26', '#2c3040', '#474e66'),
  rayo: rampa('#c08a00', '#ffd21e', '#fff38a'),
  pantalon: rampa('#a87c06', '#eab814', '#ffe35e'),
  dobladillo: rampa('#14141c', '#24242e', '#3a3a4a'),
  venda: rampa('#9aa0b0', '#dfe4ee', '#ffffff'),
  zapato: rampa('#9aa0b0', '#dfe4ee', '#ffffff'),
  puntera: rampa('#14141c', '#24242e', '#3a3a4a'),
  suela: rampa('#0c0c12', '#181820', '#26262e'),
  guante: rampa('#0f2a8a', '#2458e8', '#6aa4ff'),
  puno: rampa('#9aa0b0', '#dfe4ee', '#ffffff'),
  cable: rampa('#0c0c12', '#2a2a38', '#55556a'),
  metal: rampa('#3c4250', '#737d90', '#b4bfd2'),
  lente: rampa('#1a6a6a', '#38c8c0', '#c8fff6'),
  lazo: rampa('#4e2c20', '#83513a', '#b47a58'),
  ojo: hex('#140c0c'), blanco: hex('#f8f4ee'), ceja: hex('#180e0c'), boca: hex('#4a1418'),
  interiorBoca: hex('#c84858'), rubor: hex('#9a5a44'),
  contorno: hex('#110c12'), contornoPelo: hex('#110c12'), contornoPiel: hex('#3a1c12'),
};

/** Brazos: piel musculada y guante enorme; el cable va del puno del guante a la espalda. */
function brazos({ char, J, pose, add, lejos }) {
  const d = char.dims, pal = char.paleta;
  const bateria = J.P(-10, d.torso - 9);
  for (const [lado, arm, tinte, z] of [['B', J.armB, lejos, pose.zB], ['A', J.armA, (r) => r, pose.zA]]) {
    const slot = z === 'front' ? 'brazo' + lado : 'brazoAtras' + lado;
    const u = dirAbajo(arm.fa);
    const m = cadena([arm.S, arm.E, arm.W], d.armR);
    add(slot, 'brazo' + lado, m, tinte(pal.piel));
    // cable colgante (detras del torso; no es golpeable ni apoya)
    const medio = [(arm.W[0] + bateria[0]) / 2 - 3, Math.min(116, Math.max(arm.W[1], bateria[1]) + 17 + (lado === 'A' ? 5 : 0))];
    const cable = cadena([[arm.W[0], Math.min(117, arm.W[1] + 3)], medio, bateria], [1.5, 1.5, 1.5]);
    add('fondo', 'cable' + lado, filtrar(cable, (_x, y) => y < 119), tinte(pal.cable), { noApoya: true, opciones: { desenfoque: 1 } });
    const c = arm.F, per = [u[1], -u[0]];
    const guante = unir(elipse(c[0] + u[0], c[1] + u[1], d.fistR, d.fistR - 0.6),
      elipse(c[0] - per[0] * 3.6 + u[0] * -1, c[1] - per[1] * 3.6 + u[1] * -1, 3.6, 3.6));
    add(slot, 'guante' + lado, guante, (x, y, tono) => {
      const a = (x + 0.5 - c[0]) * u[0] + (y + 0.5 - c[1]) * u[1];
      const b = (x + 0.5 - c[0]) * per[0] + (y + 0.5 - c[1]) * per[1];
      if (Math.abs(a - 3.4) < 0.8 && Math.abs(b) < 4.5) return tinte(pal.rayo)[tono];
      return tinte(pal.guante)[tono];
    }, { opciones: { desenfoque: 2 } });
    const manga = capsula(arm.W[0] - u[0] * 2.5, arm.W[1] - u[1] * 2.5, 3.0, arm.W[0] - u[0] * 0.5, arm.W[1] - u[1] * 0.5, 3.3);
    add(slot, 'manga' + lado, manga, tinte(pal.puno), { opciones: { desenfoque: 1 } });
    arm.masc = unir(m, guante, manga);
  }
}

/** Bateria de la espalda con una luz amarilla. */
function bateria({ J, char }) {
  const d = char.dims, pal = char.paleta;
  const m = poligono([J.P(-13, d.torso - 3), J.P(-7, d.torso - 3), J.P(-7, d.torso - 15), J.P(-13, d.torso - 15)]);
  const luz = J.P(-10.5, d.torso - 7);
  return [
    { slot: 'piernaB', nombre: 'bateria', mask: m, color: pal.metal, opciones: { desenfoque: 1 }, noApoya: true },
    { slot: 'piernaB', nombre: 'luz', mask: elipse(luz[0], luz[1], 1.8, 1.8), color: pal.rayo, contorno: null, noApoya: true },
  ];
}

/** Zigzag pintado hacia la nuca y gafas de soldador sobre la frente. */
function gafasYZigzag({ J, pose, char }) {
  const pal = char.paleta;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const out = [{
    slot: 'postCabeza', nombre: 'zigzag', contorno: null, noApoya: true, opciones: { desenfoque: 1 },
    mask: cadena([P(-1, 8), P(-7, 6), P(-3.5, 2.5), P(-9, 0)], [0.9, 0.9, 0.9, 0.7]),
    color: pal.rayo,
  }];
  if (pose.vista === 'espalda') return out;
  const correa = cadena([P(-9.5, 6.5), P(0, 10.6), P(9, 9.5)], [1.2, 1.2, 1.2]);
  out.push({ slot: 'postCabeza', nombre: 'correa', mask: correa, color: pal.cable, noApoya: true, opciones: { desenfoque: 1 } });
  for (const [i, f] of [[0, 2.5], [1, 8]]) {
    const c = P(f, 10.4 - i * 0.4);
    out.push({ slot: 'postCabeza', nombre: 'aro' + i, mask: elipse(c[0], c[1], 3.4, 3.2), color: pal.metal, noApoya: true, opciones: { desenfoque: 1 } });
    out.push({ slot: 'postCabeza', nombre: 'lente' + i, mask: elipse(c[0], c[1], 1.9, 1.8), color: pal.lente, contorno: null, noApoya: true, opciones: { desenfoque: 1 } });
  }
  return out;
}

// ------------------------------------------------------------------ poses propias
const G = { tor: 12, hd: 6, uaA: 16, faA: 106, uaB: 66, faB: 122, zB: 'back', thA: 30, shA: 4, thB: -22, shB: -20, fpB: 24 };

const propias = {
  // rebote de boxeador: las rodillas suben y bajan, los guantes acompanan
  idle: {
    fps: 10, loop: true, frames: 6, claves: [
      { f: 0, ...G },
      { f: 1, ...G, thA: 37, shA: -4, thB: -18, shB: -34, uaA: 13, faA: 102, uaB: 62, faB: 118 },
      { f: 2, ...G, thA: 43, shA: -10, thB: -12, shB: -42, tor: 14, uaA: 10, faA: 100, uaB: 58, faB: 116 },
      { f: 3, ...G, thA: 34, shA: 0, thB: -20, shB: -28, uaA: 18, faA: 108 },
      { f: 4, ...G, thA: 24, shA: 8, thB: -24, shB: -16, tor: 10, uaA: 22, faA: 112, uaB: 68, faB: 126, fpA: 8 },
      { f: 5, ...G, thA: 27, shA: 6, thB: -23, shB: -18, uaA: 19, faA: 109 },
    ],
  },
  // paso deslizado de boxeador, siempre en guardia
  walk: {
    fps: 14, loop: true, frames: 6, claves: [
      { f: 0, ...G, thA: 42, shA: 14, thB: -32, shB: -30, apoyo: 'AB' },
      { f: 1, ...G, thA: 46, shA: -8, thB: -16, shB: -26, apoyo: 'B', tor: 14 },
      { f: 2, ...G, thA: 34, shA: 10, thB: -8, shB: -46, apoyo: 'A', fpB: 40 },
      { f: 3, ...G, thA: 20, shA: 2, thB: -14, shB: -30, apoyo: 'AB', uaA: 22, faA: 110 },
      { f: 4, ...G, thA: 20, shA: -4, thB: 16, shB: -44, apoyo: 'A', fpB: 20 },
      { f: 5, ...G, thA: 34, shA: 8, thB: -30, shB: -24, apoyo: 'AB' },
    ],
  },
  // GANCHO VOLTIO: baja, sube el puno en gancho ascendente y despega
  special: {
    fps: 13, loop: false, frames: 6, claves: [
      { f: 0, ...G, tor: 24, hd: 12, hx: -6, uaA: -20, faA: 60, thA: 66, shA: -22, thB: 14, shB: -60, face: 'foco' },
      { f: 1, ...G, tor: 30, hd: 16, hx: -6, uaA: -34, faA: 40, thA: 78, shA: -30, thB: 30, shB: -68, face: 'foco' },
      { f: 2, ...G, tor: 6, hd: 0, hx: 2, uaA: 76, faA: 124, thA: 36, shA: 6, thB: -28, shB: -20, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'teo-voltio', frame: 0, en: 'punoA' } },
      { f: 3, tor: -8, hd: -8, hx: 4, lift: 8, uaA: 118, faA: 164, uaB: 30, faB: 110, thA: 42, shA: -20, thB: -10, shB: -36, fpA: 30, fpB: 30, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'teo-voltio', frame: 1, en: 'punoA' } },
      { f: 4, tor: -4, hd: -4, hx: 4, lift: 4, uaA: 122, faA: 172, uaB: 40, faB: 120, thA: 34, shA: -10, thB: -14, shB: -30, face: 'foco', fx: { id: 'teo-voltio', frame: 2, en: 'punoA' } },
      { f: 5, ...G },
    ],
  },
  // TORMENTA DE PUNOS: directos alternados, cinco impactos
  special2: {
    fps: 16, loop: false, frames: 8, claves: [
      { f: 0, ...G, tor: 8, hx: -4, uaA: -20, faA: 120, face: 'foco' },
      { f: 1, ...G, tor: 20, hx: 3, uaA: 86, faA: 92, uaB: 30, faB: 130, thA: 40, shA: 8, thB: -30, shB: -26, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'teo-voltio', frame: 0, en: 'punoA' } },
      { f: 2, ...G, tor: 24, hx: 4, uaA: -6, faA: 116, uaB: 86, faB: 92, zB: 'front', thA: 42, shA: 8, thB: -30, shB: -26, face: 'grito', hit: 'puñoB', activo: true, fx: { id: 'teo-voltio', frame: 1, en: 'punoB' } },
      { f: 3, ...G, tor: 20, hx: 5, uaA: 74, faA: 82, uaB: 20, faB: 134, thA: 42, shA: 8, thB: -30, shB: -26, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'teo-voltio', frame: 2, en: 'punoA' } },
      { f: 4, ...G, tor: 24, hx: 6, uaA: -6, faA: 116, uaB: 96, faB: 104, zB: 'front', thA: 44, shA: 8, thB: -30, shB: -26, face: 'grito', hit: 'puñoB', activo: true, fx: { id: 'teo-voltio', frame: 0, en: 'punoB' } },
      { f: 5, ...G, tor: 22, hx: 8, uaA: 92, faA: 96, uaB: 10, faB: 136, thA: 46, shA: 10, thB: -32, shB: -28, face: 'grito', hit: 'puñoA', activo: true, fx: { id: 'teo-voltio', frame: 1, en: 'punoA' } },
      { f: 6, ...G, tor: 16, hx: 4, uaA: 50, faA: 120, face: 'foco' },
      { f: 7, ...G },
    ],
  },
  // victoria: guante lejano en alto por detras, el cercano golpea el pecho
  win: {
    fps: 7, loop: false, frames: 5, claves: [
      { f: 0, ...G, face: 'foco' },
      // guante cercano en alto por delante; el lejano golpea el pecho
      { f: 1, tor: 2, hd: 0, uaA: 80, faA: 130, uaB: 10, faB: 110, thA: 26, shA: 2, thB: -20, shB: -10, face: 'feliz' },
      { f: 2, tor: -6, hd: -6, uaA: 112, faA: 158, uaB: 0, faB: 104, thA: 24, shA: 2, thB: -18, shB: -8, face: 'feliz' },
      { f: 3, tor: -4, hd: -4, uaA: 104, faA: 148, uaB: 14, faB: 116, thA: 24, shA: 2, thB: -18, shB: -8, face: 'feliz' },
      { f: 4, tor: -6, hd: -6, uaA: 114, faA: 162, uaB: -2, faB: 100, thA: 24, shA: 2, thB: -18, shB: -8, face: 'feliz' },
    ],
  },
};

// resto: base con la guardia de boxeador en el brazo que no ataca
const boxeo = (p) => (p.hit === 'puñoA' || p.tor < -50 ? {} : { uaB: p.uaB + 20 });
const derivadas = {};
for (const n of ['punch', 'kick', 'crouchPunch', 'block']) derivadas[n] = ajustar(ANIMACIONES[n], boxeo);
derivadas.highPunch = ajustar(ANIMACIONES.highPunch, (p) => (p.f === 0 ? { uaA: 130, faA: 196 } : p.f === 1 ? { uaA: 140, faA: 170 } : {}));

export default {
  id: 'teo',
  nombre: 'TEO CHISPA',
  dims: {
    thigh: 24, shin: 23, torso: 29, neck: 3, head: { rx: 9.5, ry: 10.5 },
    upperArm: 15, foreArm: 12, fistOff: 4.6, fistR: 8.3,
    hombroA: [1.5, -3], hombroB: [-2.5, -3], pushAncho: 26,
    legR: [6.2, 5, 3.4], armR: [4.8, 4, 3.2], hitPad: 3,
  },
  paleta,
  torso: {
    poli: [[-5.8, 0], [-6, 8], [-8.6, 19], [-9.4, 26], [-4.5, 30.5], [3.5, 30.5], [8.8, 27], [9.8, 21], [7, 15], [5.6, 8], [6, 0]],
    color(u, v, tono, pal) {
      if (u < 8) return pal.pantalon[tono];
      if (u < 11) return pal.dobladillo[tono];
      if (u > 26.5 && v > -5 && v < 5.5) return pal.piel[tono];
      if (v < -6.5 && u > 22) return pal.piel[tono];
      // rayo amarillo en el pecho
      const z = v - 1 - (u > 19 ? (u - 19) * 0.5 - 2.5 : (u - 19) * 0.5 + 1.5);
      if (u > 13 && u < 25 && z > -1.2 && z < 2) return pal.rayo[tono];
      return pal.top[tono];
    },
  },
  pierna: { pantalon: 0.44 },
  pie: { poli: [[-4, -6], [2.6, -6.4], [4.4, -2.8], [9.6, -0.8], [11.2, 1.6], [11, 4], [-4.2, 4]], suela: 2.2 },
  brazo: { venda: 2 },
  peloRegion: (f, u) => u >= 7.6 - 0.2 * f && f < 6,
  oreja: { f: 0.2, u: -1.6, rx: 1.7, ry: 2.4 },
  partes: { brazos },
  accesorios: [bateria, gafasYZigzag],
  animaciones: { ...ANIMACIONES, ...derivadas, ...propias },
};
