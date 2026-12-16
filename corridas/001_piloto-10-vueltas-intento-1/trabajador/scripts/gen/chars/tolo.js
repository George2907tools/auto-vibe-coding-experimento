// TOLO MAZA: fuerza bruta. Torso enorme, brazos gruesos, piernas cortas, mascara roja con dos cuernos cortos
// (diseno propio: costura central, visor ocre y mandibula cuadrada al descubierto). Postura pesada.
import { hex, elipse, poligono, cadena, unir } from '../raster.js';
import { ANIMACIONES, ajustar } from '../poses.js';
import { rampa } from './comun.js';

const paleta = {
  piel: rampa('#7a4a3c', '#b57560', '#dd9f82'),
  pantalon: rampa('#16343c', '#265c66', '#3f8a90'),
  dobladillo: rampa('#6e5220', '#b98c34', '#e8c25c'),
  venda: rampa('#8d8574', '#cfc6b0', '#f4eedc'),
  cinto: rampa('#3c2016', '#6b3a22', '#94593a'),
  hebilla: rampa('#8a6418', '#d9a72e', '#ffe07a'),
  zapato: rampa('#17141c', '#2f2a38', '#4c455c'),
  puntera: rampa('#17141c', '#2f2a38', '#4c455c'),
  suela: rampa('#0c0a10', '#18141e', '#26212e'),
  mascara: rampa('#6c1218', '#b9222a', '#ea4a42'),
  cuerno: rampa('#8f8268', '#d8ccaa', '#fff6dc'),
  ojo: hex('#140c10'), blanco: hex('#f8f4ee'), boca: hex('#4a1418'),
  contorno: hex('#140c12'), costura: hex('#3e080c'),
};

// rejillas sobre la mascara: V visor ocre, W blanco, K pupila, L piel (mandibula), M boca, T dientes
const cara = (ojos, boca) => ({ f0: -1, u0: 4, filas: [...ojos, '...........', ...boca] });
const caras = {
  neutral: cara(['..VVVVVVVVV', '..VWKK.VWKV', '...VVV..VVV'], ['....LLLLLL.', '....LLMMMM.', '....LLLLLL.', '.....LLLL..']),
  foco: cara(['..VVV....VV', '..VWKVVVWKV', '...VVV..VVV'], ['....LLLLLL.', '....LMMMMM.', '....LLLLLL.', '.....LLLL..']),
  grito: cara(['..VVV....VV', '..VKKVVVKKV', '...VVV..VVV'], ['....LTTTTL.', '....LMMMML.', '....LMMMML.', '.....LTTL..']),
  dolor: cara(['..V.....V..', '...VKKVKKV.', '..V.....V..'], ['....LLLLLL.', '....LTTTTL.', '....LMMMML.', '.....LLLL..']),
  feliz: cara(['..VVVVVVVVV', '..VVKV.VKVV', '...K.K..K.K'], ['....LMLLML.', '....LTTTTL.', '....LLMMLL.', '.....LLLL..']),
  ko: cara(['..K.K..K.K.', '...K....K..', '..K.K..K.K.'], ['....LLLLLL.', '....LMMMLL.', '....LLLLLL.', '.....LLLL..']),
};

function cabeza({ char, J, pose, add, partes, pal }) {
  const hr = char.dims.head;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const craneo = unir(elipse(Cx, Cy, hr.rx, hr.ry, J.hd), poligono([P(-3, -2), P(10.5, -2), P(11, -8), P(7, -11.5), P(-1, -10)]));
  // dos cuernos cortos y gruesos curvados hacia delante; el lejano va detras y mas oscuro
  const cuerno = (f) => cadena([P(f, 6.5), P(f + 1.5, 11.5), P(f + 5.5, 14)], [3.2, 2.3, 0.9]);
  add('torso', 'cuernoB', cuerno(3.5), (x, y, t) => pal.cuerno[Math.max(0, t - 1)], { opciones: { desenfoque: 1 } });
  add('cabeza', 'cabeza', craneo, (x, y, tono) => {
    const px = x + 0.5 - Cx, py = y + 0.5 - Cy;
    const f = px * J.fwH[0] + py * J.fwH[1], u = px * J.upH[0] + py * J.upH[1];
    if (u > 4 && Math.abs(f - 0.5 - (u - 4) * 0.2) < 0.8) return pal.costura;
    if (u < -7.6 && f > -2) return pal.costura;
    return pal.mascara[tono];
  }, { opciones: { desenfoque: 3, luz: 0.4, sombra: 0.3 } });
  add('cabeza', 'cuernoA', cuerno(-5), pal.cuerno, { opciones: { desenfoque: 1 } });
  partes.push({ slot: 'cabeza', nombre: 'cara', cara: pose.face, mask: null });
  return craneo;
}

// ------------------------------------------------------------------ poses propias
// Postura pesada: piernas abiertas y flexionadas, brazos separados del cuerpo, hombros por delante.
const GUARDIA = { tor: 14, hd: 2, uaA: 30, faA: 116, uaB: -28, faB: 62, thA: 38, shA: 4, thB: -32, shB: -8 };

const propias = {
  idle: {
    fps: 6, loop: true, frames: 4, claves: [
      { f: 0, ...GUARDIA },
      { f: 1, ...GUARDIA, tor: 16, hd: 3, uaA: 33, faA: 112, uaB: -32, faB: 58, thA: 42, shA: 2, thB: -35, shB: -10 },
      { f: 2, ...GUARDIA, tor: 18, hd: 5, uaA: 36, faA: 108, uaB: -35, faB: 55, thA: 46, shA: 0, thB: -38, shB: -12 },
      { f: 3, ...GUARDIA, tor: 16, hd: 3, uaA: 33, faA: 112, uaB: -32, faB: 58, thA: 42, shA: 2, thB: -35, shB: -10 },
    ],
  },
  // caminar "de oso": balanceo del torso, pasos cortos, brazos colgando en contrafase
  walk: {
    fps: 9, loop: true, frames: 6, claves: [
      { f: 0, ...GUARDIA, tor: 22, hd: 6, hx: 2, uaA: -12, faA: 40, uaB: 24, faB: 96, thA: 46, shA: 14, thB: -36, shB: -26, fpB: 26 },
      { f: 1, apoyo: 'A', ...GUARDIA, tor: 17, hx: 1, uaA: 6, faA: 66, uaB: 4, faB: 80, thA: 30, shA: 0, thB: -18, shB: -40, fpB: 36 },
      { f: 2, apoyo: 'A', ...GUARDIA, tor: 7, hd: -2, hx: -1, uaA: 32, faA: 104, uaB: -28, faB: 56, thA: 8, shA: -4, thB: 36, shB: -22 },
      { f: 3, ...GUARDIA, tor: 22, hd: 6, hx: -2, uaA: 46, faA: 122, uaB: -48, faB: 30, thA: -34, shA: -24, thB: 44, shB: 12, fpA: 26 },
      { f: 4, apoyo: 'B', ...GUARDIA, tor: 17, hx: -1, uaA: 26, faA: 98, uaB: -22, faB: 62, thA: -14, shA: -40, thB: 26, shB: -2, fpA: 36 },
      { f: 5, apoyo: 'B', ...GUARDIA, tor: 7, hd: -2, hx: 1, uaA: 4, faA: 66, uaB: 6, faB: 84, thA: 34, shA: -22, thB: 6, shB: -4 },
    ],
  },
  // PISOTON: levanta la rodilla y clava el pie; la onda va como efecto aparte (fx-tolo-onda)
  special: {
    fps: 10, loop: false, frames: 6, claves: [
      { f: 0, ...GUARDIA, tor: 6, uaA: 60, faA: 150, uaB: -60, faB: -20, thA: 40, shA: -10, face: 'foco' },
      { f: 1, apoyo: 'B', tor: -6, hd: -4, hx: -3, uaA: 112, faA: 168, uaB: -124, faB: -170, thA: 134, shA: 34, thB: -12, shB: -4, face: 'grito' },
      { f: 2, tor: 30, hd: 10, hx: 2, uaA: 30, faA: 70, uaB: -56, faB: -20, thA: 66, shA: 6, thB: -46, shB: -18, face: 'grito', hit: 'pieA', activo: true, fx: { id: 'tolo-onda', frame: 0, en: 'pieA' } },
      { f: 3, tor: 32, hd: 12, hx: 2, uaA: 32, faA: 68, uaB: -54, faB: -22, thA: 66, shA: 6, thB: -46, shB: -18, face: 'grito', hit: 'pieA', activo: true, fx: { id: 'tolo-onda', frame: 1, en: 'pieA' } },
      { f: 4, ...GUARDIA, tor: 24, face: 'foco', thA: 52, fx: { id: 'tolo-onda', frame: 2, en: 'pieA' } },
      { f: 5, ...GUARDIA },
    ],
  },
  // EMBESTIDA: baja el hombro y carga con todo el cuerpo (golpea torso y cabeza)
  special2: {
    fps: 11, loop: false, frames: 6, claves: [
      { f: 0, ...GUARDIA, tor: -4, hx: -8, uaA: -30, faA: 40, uaB: -60, faB: 0, thA: 48, shA: -12, thB: -20, shB: -36, face: 'foco' },
      { f: 1, tor: 36, hd: 16, hx: -6, uaA: -40, faA: 30, uaB: -70, faB: -20, thA: 62, shA: -20, thB: -20, shB: -46, fpB: 30, face: 'foco' },
      { f: 2, tor: 56, hd: 24, hx: 6, uaA: -8, faA: 80, uaB: -76, faB: -48, thA: 62, shA: 8, thB: -44, shB: -60, fpB: 45, face: 'grito', hit: ['torso', 'cabeza'], activo: true },
      { f: 3, apoyo: 'A', tor: 60, hd: 26, hx: 8, uaA: -6, faA: 78, uaB: -80, faB: -52, thA: 26, shA: -30, thB: 48, shB: -18, face: 'grito', hit: ['torso', 'cabeza'], activo: true },
      { f: 4, tor: 26, hd: 8, hx: 4, uaA: 30, faA: 80, uaB: -40, faB: 20, thA: 52, shA: 26, thB: -30, shB: -20, face: 'foco' },
      { f: 5, ...GUARDIA },
    ],
  },
  // victoria: brazo lejano en alto por detras, el cercano flexiona el biceps a la altura del pecho
  win: {
    fps: 5, loop: false, frames: 4, claves: [
      { f: 0, ...GUARDIA, tor: 8, face: 'foco' },
      { f: 1, tor: -2, hd: -4, uaA: 48, faA: 128, uaB: -110, faB: -150, thA: 40, shA: 4, thB: -34, shB: -6, face: 'feliz' },
      { f: 2, tor: -6, hd: -8, uaA: 66, faA: 160, uaB: -128, faB: -170, thA: 42, shA: 4, thB: -36, shB: -6, face: 'feliz' },
      { f: 3, tor: -3, hd: -5, uaA: 58, faA: 146, uaB: -132, faB: -174, thA: 40, shA: 4, thB: -34, shB: -6, face: 'feliz' },
    ],
  },
};

// patada de bota: brazos recogidos atras para que se vea la pierna, rodilla alta y pie por delante
propias.kick = {
  fps: 14, loop: false, frames: 5, claves: [
    { f: 0, apoyo: 'B', ...GUARDIA, tor: -6, hx: -8, uaA: -20, faA: 60, uaB: -70, faB: -20, thA: 104, shA: -20, thB: -8, shB: -4, face: 'foco' },
    { f: 1, apoyo: 'B', tor: -30, hd: 8, hx: 1, uaA: -40, faA: 10, uaB: -90, faB: -60, thA: 104, shA: 102, thB: -4, shB: -4, fpA: 30, face: 'grito', hit: 'pieA', activo: true },
    { f: 2, apoyo: 'B', tor: -32, hd: 10, hx: 1, uaA: -44, faA: 6, uaB: -94, faB: -64, thA: 106, shA: 106, thB: -4, shB: -4, fpA: 30, face: 'grito', hit: 'pieA', activo: true },
    { f: 3, apoyo: 'B', tor: -10, hx: -8, uaA: -10, faA: 60, uaB: -60, faB: -10, thA: 90, shA: -10, thB: -8, shB: -4, face: 'foco' },
    { f: 4, ...GUARDIA },
  ],
};

// el resto parte de las poses base, con las piernas mas abiertas y el torso mas inclinado
const pesado = (p) => ({ tor: p.tor + 5, thA: p.thA + 7, thB: p.thB - 7 });
const derivadas = {};
for (const n of ['punch', 'block', 'highPunch']) derivadas[n] = ajustar(ANIMACIONES[n], pesado);

export default {
  id: 'tolo',
  nombre: 'TOLO MAZA',
  dims: {
    thigh: 17, shin: 17, torso: 37, neck: -5, headV: 6, head: { rx: 9.5, ry: 10 },
    upperArm: 18, foreArm: 16, fistOff: 4, fistR: 6.4,
    hombroA: [3, -8], hombroB: [-9, -7], caderaA: 3, caderaB: -6, pushAncho: 36,
    legR: [8.6, 7.2, 5.4], armR: [7.6, 6.4, 4.8], hitPad: 3, punta: 12,
  },
  paleta,
  coloresCara: { V: hex('#e2a02c'), L: hex('#c98a70') },
  caras,
  torso: {
    poli: [[-9, -2], [-11, 7], [-10, 14], [-15, 24], [-18, 32], [-13, 39], [-3, 41], [7, 37], [15, 31], [16.5, 23], [13, 15], [13.5, 8], [10, -2]],
    cuelloR: [6.5, 5.5],
    color(u, v, tono, pal) {
      if (u < 4.5) return pal.pantalon[tono];
      if (u < 10) return (v > 6 && v < 12.5 && u > 4.8) ? pal.hebilla[tono] : pal.cinto[tono];
      if (u < 18) return pal.pantalon[tono];
      // tirante diagonal unico sobre el pecho desnudo
      const d = v - (u - 28) * 0.75;
      if (d > -7 && d < -0.5) return pal.pantalon[tono];
      if (d >= -0.5 && d < 0.8) return pal.dobladillo[tono];
      if (u > 22.6 && u < 23.8 && v > 2 && v < 15) return pal.piel[0]; // linea del pectoral
      return pal.piel[tono];
    },
  },
  pierna: { pantalon: 0.62 },
  pie: { poli: [[-6, -7], [4.5, -7], [6, -3], [11, -1.5], [12.5, 1.5], [12, 4.5], [-6.5, 4.5]], suela: 2.4 },
  brazo: { venda: 0.6 },
  partes: { cabeza },
  animaciones: { ...ANIMACIONES, ...derivadas, ...propias },
};
