// DON CEIBA: maestro anciano, delgado y encorvado. Barba blanca hasta la cintura, sombrero de palma y baston de
// rama con hojas. Estilo raiz: pausado, con el baston como apoyo y como arma.
import { hex, elipse, poligono, cadena, unir, filtrar } from '../raster.js';
import { ANIMACIONES, ajustar } from '../poses.js';
import { rampa, dirAbajo, RAD } from './comun.js';

const paleta = {
  piel: rampa('#6e3e2a', '#a86a48', '#d8986e'),
  pelo: rampa('#a8a4ac', '#dcd9e0', '#ffffff'),
  tunica: rampa('#4a5a34', '#6e864a', '#9cb46a'),
  ribete: rampa('#8a6a34', '#c49c52', '#ecc87c'),
  faja: rampa('#6c2a1c', '#a84428', '#d86c44'),
  pantalon: rampa('#5a4432', '#82644a', '#aa8a68'),
  dobladillo: rampa('#3c2c20', '#5a4432', '#7a6048'),
  venda: rampa('#6e3e2a', '#a86a48', '#d8986e'),
  zapato: rampa('#5a3a1a', '#8a5c2c', '#b88444'),
  puntera: rampa('#6e3e2a', '#a86a48', '#d8986e'),
  suela: rampa('#24160a', '#3c2812', '#52381c'),
  paja: rampa('#9a7a2c', '#d8b44e', '#fae488'),
  madera: rampa('#3a2414', '#66422a', '#8e6440'),
  hoja: rampa('#1c6a26', '#36a83c', '#7ee066'),
  lazo: rampa('#a84428', '#d86c44', '#ff9a6c'),
  ojo: hex('#1a100c'), blanco: hex('#f8f4ee'), ceja: hex('#f4f2f8'), boca: hex('#5a1a1a'),
  interiorBoca: hex('#b04850'), rubor: hex('#c07058'),
  contorno: hex('#17100c'), contornoPelo: hex('#5c5868'), contornoPiel: hex('#4a2418'),
};

// Sin boca: la cubre la barba. Cejas blancas pobladas.
const cara = (filas) => ({ f0: 1, u0: 3, filas });
const caras = {
  neutral: cara(['..BBBBBB..', '......K...', '....WKK...', '....CC....', '.........N', '........NN']),
  foco: cara(['..BBB.....', '...BBBBBB.', '....WKKK..', '....CC....', '.........N', '........NN']),
  grito: cara(['..BBB.....', '...BBBBBB.', '....WKWK..', '.....KKK..', '.........N', '........NN']),
  dolor: cara(['.....BBBB.', '..BBB.....', '.....K.K..', '......K...', '.....K.K.N', '........NN']),
  feliz: cara(['..BBBBBB..', '..........', '.....KKK..', '....K...K.', '....CC....']),
  ko: cara(['...BBBBB..', '.....K.K..', '......K...', '.....K.K..', '.........N', '........NN'])
};

const libre = (m) => filtrar(m, (_x, y) => y < 119); // nada cruza el suelo

/** Barba que cuelga del menton hasta la cintura (cae con la gravedad) y bigote. */
function barba({ J, pose, char, fase = 0 }) {
  if (pose.vista === 'espalda') return [];
  const pal = char.paleta;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const ment = P(6, -7);
  const tumbado = pose.tor < -50;
  const vec = tumbado ? [-J.up[0], -J.up[1]] : [0.04 + Math.sin(fase) * 0.06, 1];
  const q = (t, lado) => [ment[0] + vec[0] * t + vec[1] * lado, ment[1] + vec[1] * t - vec[0] * lado];
  const m = unir(poligono([P(-1, -6), P(4, -7), P(10.5, -6), q(6, 6), q(14, 3.5), q(22, 3), q(27, 0.5), q(19, -0.5), q(12, -5), q(3, -7)]),
    elipse(...P(8, -6.2), 4.2, 1.9, J.hd));
  return [{
    slot: 'postCabeza', nombre: 'barba', mask: libre(m), noApoya: true, contorno: pal.contornoPelo, opciones: { desenfoque: 2, luz: 0.3 },
    color: (x, y, tono) => (((x * 2 + Math.floor(y / 3)) % 7 === 0 && y > ment[1] + 4) ? pal.pelo[0] : pal.pelo[tono]),
  }];
}

/** Sombrero de palma: ala ancha y copa baja con cinta. */
function sombrero({ J, pose, char }) {
  const pal = char.paleta;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const ala = poligono([P(-18, 6.4), P(-9, 10.6), P(10, 10.8), P(19, 7.8), P(10, 8.6), P(-9, 8)]);
  const copa = poligono([P(-9.5, 8), P(-6, 14.5), P(0, 16.5), P(6, 14.5), P(9.5, 8)]);
  const trama = (x, y, tono) => ((x + y * 2) % 5 === 0 ? pal.paja[Math.max(0, tono - 1)] : pal.paja[tono]);
  const cinta = cadena([P(-8.6, 10), P(0, 10.6), P(8.6, 10)], [1.2, 1.2, 1.2]);
  return [
    { slot: 'postCabeza', nombre: 'copa', mask: libre(copa), color: trama, noApoya: true, opciones: { desenfoque: 2 } },
    { slot: 'postCabeza', nombre: 'cinta', mask: libre(cinta), color: pal.faja, contorno: null, noApoya: true, opciones: { desenfoque: 1 } },
    { slot: 'postCabeza', nombre: 'ala', mask: libre(ala), color: trama, noApoya: true, opciones: { desenfoque: 1 } },
  ];
}

/** Baston de rama sostenido en la mano cercana. `pose.baston` = angulo hacia la punta (180 = vertical). */
function baston({ J, pose, char }) {
  const pal = char.paleta;
  const tumbado = pose.tor < -50;
  const ang = tumbado ? 92 : (pose.baston ?? 176);
  const u = dirAbajo(ang), n = [u[1], -u[0]];
  const F = J.armA.F;
  const M = (a, b = 0) => [F[0] + u[0] * a + n[0] * b, F[1] + u[1] * a + n[1] * b];
  const largo = pose.largoB ?? 24;
  // el regaton llega hasta el suelo cuando esta vertical
  const abajo = Math.abs(u[1]) > 0.9 && u[1] < 0 ? Math.max(8, Math.min(70, (118 - F[1]) / -u[1])) : (tumbado ? 16 : 22);
  const vara = cadena([M(-abajo), M(-abajo * 0.45, 1.2), M(6, -0.6), M(largo * 0.7, 0.8), M(largo)], [1.7, 1.9, 2.0, 2.1, 2.4]);
  const nudo = unir(elipse(...M(largo + 1), 3.2, 3.2), cadena([M(largo), M(largo + 5, 4)], [1.8, 1.0]));
  const hoja = (a, b, rot) => { const c = M(a, b); return elipse(c[0], c[1], 3.8, 2.0, rot * RAD); };
  const hojas = unir(hoja(largo + 1, -6, -35), hoja(largo + 6, 4.5, 30), hoja(largo - 6, 5, 50));
  J.arma = { masc: unir(vara, nudo), punta: M(largo + 2) };
  return [
    { slot: 'postCabeza', nombre: 'baston', mask: libre(unir(vara, nudo)), color: pal.madera, noApoya: true, opciones: { desenfoque: 1 } },
    { slot: 'postCabeza', nombre: 'hojas', mask: libre(hojas), color: pal.hoja, noApoya: true, opciones: { desenfoque: 1 } },
  ];
}

// ------------------------------------------------------------------ poses propias
// Encorvado: torso muy inclinado, cabeza erguida, mano cercana apoyada en el baston vertical.
const G = { tor: 30, hd: 8, uaA: 58, faA: 100, uaB: -34, faB: 20, thA: 24, shA: -4, thB: -8, shB: -24, baston: 178 };

const propias = {
  // respiracion lenta; la mano lejana queda a la espalda
  idle: {
    fps: 5, loop: true, frames: 4, claves: [
      { f: 0, ...G },
      { f: 1, ...G, tor: 32, hd: 9, thA: 27, shA: -7, thB: -5, shB: -27 },
      { f: 2, ...G, tor: 34, hd: 11, thA: 29, shA: -9, thB: -3, shB: -29, uaA: 62 },
      { f: 3, ...G, tor: 32, hd: 9, thA: 27, shA: -7, thB: -5, shB: -27 },
    ],
  },
  // pasos cortos arrastrados, el baston marca el ritmo
  walk: {
    fps: 8, loop: true, frames: 6, claves: [
      { f: 0, ...G, thA: 34, shA: 12, thB: -24, shB: -30, baston: 170, uaA: 70 },
      { f: 1, ...G, tor: 32, thA: 24, shA: -4, thB: 0, shB: -46, baston: 174, uaA: 66, apoyo: 'A', fpB: 26 },
      { f: 2, ...G, tor: 33, thA: 6, shA: -6, thB: 30, shB: -30, baston: 184, uaA: 54, apoyo: 'A' },
      { f: 3, ...G, thA: -16, shA: -30, thB: 32, shB: 8, baston: 186, uaA: 50 },
      { f: 4, ...G, tor: 32, thA: 4, shA: -50, thB: 18, shB: -6, baston: 180, uaA: 56, apoyo: 'B', fpA: 26 },
      { f: 5, ...G, tor: 33, thA: 32, shA: -12, thB: -6, shB: -16, baston: 174, uaA: 64, apoyo: 'B' },
    ],
  },
  // RAIZ PROFUNDA: alza el baston y lo clava; las raices surgen lejos (fx-ceiba-raiz)
  special: {
    fps: 10, loop: false, frames: 7, claves: [
      { f: 0, ...G, face: 'foco' },
      { f: 1, ...G, tor: 8, hd: -4, uaA: 96, faA: 146, uaB: -50, faB: -30, baston: 190, largoB: 16, face: 'foco' },
      { f: 2, ...G, tor: 2, hd: -8, uaA: 112, faA: 150, uaB: -60, faB: -40, baston: 196, largoB: 14, face: 'foco' },
      { f: 3, tor: 40, hd: 8, hx: 4, uaA: 60, faA: 76, uaB: -60, faB: -20, thA: 52, shA: -4, thB: -30, shB: -34, baston: 156, face: 'grito', hit: 'arma', activo: true, fx: { id: 'ceiba-raiz', frame: 0, en: 'ancla' } },
      { f: 4, tor: 42, hd: 8, hx: 4, uaA: 60, faA: 74, uaB: -62, faB: -22, thA: 54, shA: -6, thB: -30, shB: -36, baston: 156, face: 'grito', hit: 'arma', activo: true, fx: { id: 'ceiba-raiz', frame: 1, en: 'ancla' } },
      { f: 5, tor: 40, hd: 8, hx: 4, uaA: 58, faA: 78, uaB: -56, faB: -16, thA: 50, shA: -6, thB: -28, shB: -36, baston: 160, face: 'foco', fx: { id: 'ceiba-raiz', frame: 2, en: 'ancla' } },
      { f: 6, ...G },
    ],
  },
  // SAVIA ANTIGUA: se arrodilla sobre el baston y la savia le sube (cura; no golpea)
  special2: {
    fps: 8, loop: false, frames: 6, claves: [
      { f: 0, ...G, face: 'foco' },
      { f: 1, ...G, tor: 30, hd: 16, hx: -6, uaA: 72, faA: 112, uaB: 44, faB: 130, thA: 66, shA: -26, thB: 30, shB: -66, face: 'ko', fx: { id: 'ceiba-savia', frame: 0, en: 'ancla' } },
      { f: 2, ...G, tor: 26, hd: 18, hx: -6, uaA: 74, faA: 118, uaB: 50, faB: 136, thA: 74, shA: -30, thB: 36, shB: -70, face: 'ko', fx: { id: 'ceiba-savia', frame: 1, en: 'ancla' } },
      { f: 3, ...G, tor: 18, hd: 6, hx: -6, uaA: 74, faA: 122, uaB: 56, faB: 142, thA: 70, shA: -26, thB: 30, shB: -66, face: 'feliz', fx: { id: 'ceiba-savia', frame: 2, en: 'ancla' } },
      { f: 4, ...G, tor: 16, hd: -2, uaA: 62, faA: 106, uaB: -90, faB: -130, face: 'feliz', fx: { id: 'ceiba-savia', frame: 3, en: 'ancla' } },
      { f: 5, ...G },
    ],
  },
  // victoria: se rie, mano atras en la espalda y baston en alto
  win: {
    fps: 5, loop: false, frames: 4, claves: [
      { f: 0, ...G, face: 'foco' },
      { f: 1, ...G, tor: 16, hd: -2, uaA: 80, faA: 112, uaB: -44, faB: 0, baston: 172, face: 'feliz' },
      { f: 2, ...G, tor: 6, hd: -10, uaA: 92, faA: 124, uaB: -100, faB: -140, baston: 176, largoB: 18, face: 'feliz' },
      { f: 3, ...G, tor: 10, hd: -6, uaA: 90, faA: 118, uaB: -106, faB: -150, baston: 172, largoB: 18, face: 'feliz' },
    ],
  },
};

// resto: base encorvada
const viejo = (p) => (p.tor < -50 ? {} : { tor: p.tor + 14, thA: p.thA + 4, shB: p.shB - 8 });
const derivadas = {};
for (const n of ['punch', 'kick', 'crouchPunch', 'block', 'crouchBlock', 'jump', 'jumpKick']) derivadas[n] = ajustar(ANIMACIONES[n], viejo);
derivadas.punch = ajustar(derivadas.punch, (p) => (p.f === 1 || p.f === 2
  // el baston baja con la mano adelantada: sin esto se sale de la celda
  ? { baston: 30, hx: p.hx + 2, uaA: p.uaA - 6 } : { baston: 160 }));
derivadas.kick = ajustar(derivadas.kick, () => ({ baston: 196 }));
derivadas.jumpKick = ajustar(derivadas.jumpKick, () => ({ baston: 210, largoB: 18 }));
derivadas.jump = ajustar(derivadas.jump, () => ({ baston: 190, largoB: 14 }));
// el golpe alto es un bastonazo descendente
derivadas.highPunch = ajustar(ANIMACIONES.highPunch, (p) => [
  { uaA: 120, faA: 180, baston: 232, largoB: 20 }, { uaA: 122, faA: 158, baston: 250, largoB: 16 },
  { uaA: 118, faA: 108, baston: 122, hit: 'arma' }, { uaA: 70, faA: 62, baston: 110, largoB: 14, hit: 'arma' }, { baston: 150 },
][p.f]);

export default {
  id: 'ceiba',
  nombre: 'DON CEIBA',
  sinAtaque: ['special2'], // Savia Antigua cura: no tiene frames activos
  dims: {
    thigh: 23, shin: 22, torso: 27, neck: 1, headV: 4, head: { rx: 9, ry: 9.5 },
    upperArm: 15, foreArm: 14, fistOff: 2.6, fistR: 3.2, pushAncho: 24,
    legR: [4.4, 3.4, 2.4], armR: [3.4, 2.8, 2.2], hitPad: 3,
  },
  paleta,
  caras,
  torso: {
    poli: [[-6, -4], [-7, 8], [-9.6, 17], [-9.4, 24], [-4, 28.5], [2.4, 28], [5.4, 23], [5, 14], [4.6, 6], [6.4, -4]],
    color(u, v, tono, pal) {
      if (u < -1.6) return pal.ribete[tono];
      if (u > 7 && u < 11) return pal.faja[tono];
      if (u > 24 && v > -2) return pal.ribete[tono];
      if (Math.abs(v - 2.5) < 0.8) return pal.ribete[tono];
      return pal.tunica[tono];
    },
  },
  pierna: { pantalon: 0.82 },
  pie: { poli: [[-3.4, -3], [2, -3.4], [8.6, -0.6], [9.8, 1.6], [9.6, 4], [-3.6, 4]], suela: 2.0, punteraDesde: 4.6 },
  brazo: { venda: 2 },
  peloRegion: (f, u) => f < -2.2 && u > -7 && u < 6,
  oreja: { f: 0, u: -1.6, rx: 1.8, ry: 2.6 },
  accesorios: [barba, sombrero, baston],
  animaciones: { ...ANIMACIONES, ...derivadas, ...propias },
};
