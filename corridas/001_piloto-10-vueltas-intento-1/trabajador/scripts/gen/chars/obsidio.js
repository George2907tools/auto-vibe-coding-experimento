// OBSIDIO, jefe final: el mas alto y ancho del elenco. Armadura negra facetada con filos violeta (se lee sobre
// fondos oscuros), corona de cristales, ojos encendidos y capa larga.
import { hex, elipse, poligono, cadena, unir, filtrar } from '../raster.js';
import { ANIMACIONES, ajustar } from '../poses.js';
import { rampa, dirAbajo, RAD } from './comun.js';

const paleta = {
  negro: rampa('#141022', '#282040', '#54448c'),
  pielCuello: rampa('#141022', '#282040', '#54448c'),
  filo: rampa('#6a48c0', '#9a72f0', '#d8c2ff'),
  cristal: rampa('#6a22c0', '#a84cf8', '#ecc4ff'),
  capa: rampa('#20083a', '#3a1060', '#62249a'),
  forro: rampa('#4a0c3c', '#80186a', '#b83898'),
  ojo: hex('#f4dcff'), blanco: hex('#ffffff'),
  contorno: hex('#0a0712'),
};
const NEGRO_FILO = hex('#0a0712');

// visor: G resplandor, W nucleo, K ranura
const cara = (filas) => ({ f0: 0, u0: 3, filas });
const caras = {
  neutral: cara(['.KKKKKKKKKK', '.KGGGGKGGGG', '.KKGWWKKGWW', '.KKKKKKKKKK']),
  foco: cara(['.KKKKKKKKKK', '.KGGGKKKGGG', '.KKGWWKKWWK', '.KKKKKKKKKK']),
  grito: cara(['.KKGGKKKGGK', '.KGWWGKGWWG', '.KKGWWKGWWK', '.KKKGGKKGGK', '...........', '....KGWGWK.']),
  dolor: cara(['.KKKKKKKKKK', '.KKGKGKGKGK', '.KKKGKKKGKK', '.KKGKGKGKGK']),
  feliz: cara(['.KKKKKKKKKK', '.KKGWWKKGWW', '.KGKKKGGKKG', '.KKKKKKKKKK']),
  ko: cara(['.KKKKKKKKKK', '.KKKKKKKKKK', '.KKGGGKKGGG', '.KKKKKKKKKK']),
};

/** Facetas de obsidiana: pocos planos grandes (sombreado de la pieza) partidos por una arista violeta. */
const faceta = (ramp, J, filo, tinte = (r) => r) => (x, y, tono) => {
  const rx = x - Math.round(J.H[0]) + 200, ry = y - Math.round(J.H[1]) + 200;
  const d = (rx * 2 + ry) % 34;
  if (d < 2 && tono > 0) return tinte(filo)[tono === 2 ? 1 : 0];
  return tinte(ramp)[tono];
};

function piernas({ char, J, add, lejos }) {
  const d = char.dims, pal = char.paleta;
  const masks = {};
  for (const [lado, leg, tinte] of [['B', J.legB, lejos], ['A', J.legA, (r) => r]]) {
    const slot = lado === 'A' ? 'piernaA' : 'piernaB';
    const m = cadena([leg.H, leg.K, leg.A], d.legR);
    masks[lado] = m;
    add(slot, 'pierna' + lado, m, faceta(pal.negro, J, pal.filo, tinte));
    const rod = poligono([[leg.K[0] - 5, leg.K[1]], [leg.K[0], leg.K[1] - 6], [leg.K[0] + 9, leg.K[1] - 1], [leg.K[0] + 1, leg.K[1] + 7]]);
    add(slot, 'rodillera' + lado, rod, tinte(pal.cristal), { opciones: { desenfoque: 1 } });
    const c = Math.cos(leg.phi * RAD), s = Math.sin(leg.phi * RAD);
    const P = (f, dd) => [leg.A[0] + c * f - s * dd, leg.A[1] + s * f + c * dd];
    const pie = poligono([P(-7, -6), P(4, -7), P(7, -2), P(14, 2), P(13, 5), P(-8, 5)]);
    add(slot, 'pie' + lado, pie, (x, y, tono) => {
      const dd = -(x + 0.5 - leg.A[0]) * s + (y + 0.5 - leg.A[1]) * c;
      return tinte(dd > 2.6 ? pal.filo : pal.negro)[dd > 2.6 ? 0 : tono];
    });
    leg.pieMask = pie;
  }
  return masks;
}

function brazos({ char, J, pose, add, lejos }) {
  const d = char.dims, pal = char.paleta;
  for (const [lado, arm, tinte, z] of [['B', J.armB, lejos, pose.zB], ['A', J.armA, (r) => r, pose.zA]]) {
    const slot = z === 'front' ? 'brazo' + lado : 'brazoAtras' + lado;
    const m = cadena([arm.S, arm.E, arm.W], d.armR);
    add(slot, 'brazo' + lado, m, faceta(pal.negro, J, pal.filo, tinte));
    const u = dirAbajo(arm.fa), n = [u[1], -u[0]];
    const M = (a, b) => [arm.W[0] + u[0] * a + n[0] * b, arm.W[1] + u[1] * a + n[1] * b];
    const guantelete = poligono([M(-6, -6), M(3, -6.5), M(9, -3), M(9, 3.5), M(3, 6.5), M(-6, 5.5)]);
    add(slot, 'guantelete' + lado, guantelete, faceta(pal.negro, J, pal.filo, tinte), { opciones: { desenfoque: 1 } });
    const banda = cadena([M(-5, -5.6), M(-5, 5.4)], [1.6, 1.6]);
    add(slot, 'banda' + lado, banda, tinte(pal.filo), { contorno: null, opciones: { desenfoque: 1 } });
    // hombrera en punta
    const S = arm.S;
    const hombrera = poligono([[S[0] - 10, S[1] + 4], [S[0] - 11, S[1] - 4], [S[0] - 4, S[1] - 7], [S[0] - 7, S[1] - 14], [S[0] + 3, S[1] - 8], [S[0] + 10, S[1] - 2], [S[0] + 7, S[1] + 6]]);
    add(slot, 'hombrera' + lado, hombrera, (x, y, tono) => (y < S[1] - 7 ? tinte(pal.cristal)[0] : tinte(pal.negro)[tono === 0 ? 0 : 2 - (y > S[1] - 2 ? 1 : 0)]), { opciones: { desenfoque: 2 } });
    arm.masc = unir(m, guantelete);
  }
}

function cabeza({ char, J, pose, add, partes, pal }) {
  const hr = char.dims.head;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const yelmo = poligono([P(-10, -8), P(-10.5, 4), P(-5, 9), P(6, 9), P(12, 4), P(12, -4), P(8, -11), P(-2, -11)]);
  add('cabeza', 'cabeza', yelmo, (x, y, tono) => {
    const px = x + 0.5 - Cx, py = y + 0.5 - Cy;
    const f = px * J.fwH[0] + py * J.fwH[1], u = px * J.upH[0] + py * J.upH[1];
    if (u > 4.2 && u < 6.2) return pal.filo[tono];
    if (u < -5 && f > 2) return pal.negro[Math.floor(f) % 3 === 0 ? 0 : 2];
    return pal.negro[tono];
  }, { opciones: { desenfoque: 2, luz: 0.35, sombra: 0.3 } });
  // corona de cristales
  const punta = (f, alto, ancho, inc) => poligono([P(f - ancho, 7.5), P(f + inc, 7.5 + alto), P(f + ancho, 7.5)]);
  const corona = unir(punta(-7.5, 8, 3, -4), punta(-2.5, 10, 3.2, -1.5), punta(3.5, 11, 3.4, 0.5), punta(9, 7, 2.6, 2.5));
  add('cabeza', 'corona', unir(corona, cadena([P(-9.5, 8), P(10.5, 8)], [1.6, 1.6])), pal.cristal, { opciones: { desenfoque: 1, luz: 0.3 }, contorno: NEGRO_FILO, noApoya: true });
  if (pose.vista !== 'espalda') partes.push({ slot: 'cabeza', nombre: 'cara', cara: pose.face, mask: null });
  return yelmo;
}

/** Capa larga de los hombros a los tobillos, con forro claro en el borde; nunca cruza el suelo. */
function capa({ J, pose, char, fase = 0, vel = [0, 0] }) {
  const pal = char.paleta, d = char.dims;
  const suelo = 118.4;
  const lim = (p) => [Math.max(4, p[0]), Math.min(suelo, p[1])];
  const top = J.P(2, d.torso), atras = J.P(-12, d.torso - 2);
  const onda = Math.sin(fase) * 3;
  const vuelo = (pose.capa ?? 0) + onda - vel[0] * 1.6;
  const bajo = Math.min(suelo - 1, Math.max(top[1], J.H[1]) + 46);
  const x0 = J.H[0];
  const pts = [top, [x0 + 3, J.H[1] - 8], [x0 - 2, bajo - 2]];
  const n = 5;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    pts.push([x0 - 2 - (36 + vuelo) * t, bajo - (i % 2 ? 6 : 0) - vuelo * 0.35 * t + Math.sin(fase - i) * 1.5]);
  }
  pts.push([x0 - 30 - vuelo * 0.6, (bajo + atras[1]) / 2], [atras[0] - 9, atras[1] - 1], [atras[0] - 5, atras[1] - 7], atras);
  const m = poligono(pts.map(lim));
  return [{
    slot: 'fondo', nombre: 'capa', mask: m, opciones: { desenfoque: 3, luz: 0.3 },
    color: (x, y, tono) => {
      if (y > bajo - 9) return pal.forro[tono];
      const pliegue = Math.floor((x - Math.round(x0) + 200 + Math.floor((y - Math.round(top[1])) / 4)) / 6) % 3;
      return pal.capa[Math.max(0, Math.min(2, tono + (pliegue === 0 ? -1 : pliegue === 1 ? 0 : 1)))];
    },
  }];
}

// ------------------------------------------------------------------ poses propias
// Erguido y abierto: brazos separados del cuerpo, piernas firmes. Nada de inclinarse.
const G = { tor: 4, hd: 4, uaA: 34, faA: 84, uaB: -40, faB: -6, thA: 24, shA: 6, thB: -20, shB: -8 };

const propias = {
  // respiracion pesada, el puno se abre y se cierra
  idle: {
    fps: 5, loop: true, frames: 6, claves: [
      { f: 0, ...G },
      { f: 1, ...G, tor: 5, hd: 5, uaA: 37, faA: 86, uaB: -43, thA: 26, shA: 4 },
      { f: 2, ...G, tor: 7, hd: 7, uaA: 40, faA: 90, uaB: -46, thA: 29, shA: 3, shB: -12 },
      { f: 3, ...G, tor: 7, hd: 7, uaA: 40, faA: 92, uaB: -46, thA: 29, shA: 3, shB: -12, capa: 3 },
      { f: 4, ...G, tor: 5, hd: 5, uaA: 37, faA: 88, uaB: -43, thA: 26, shA: 4, capa: 2 },
      { f: 5, ...G, capa: 1 },
    ],
  },
  // zancada lenta y pesada
  walk: {
    fps: 8, loop: true, frames: 6, claves: [
      { f: 0, ...G, tor: 8, thA: 36, shA: 20, thB: -30, shB: -24, uaA: 16, faA: 60, uaB: -16, faB: 30, capa: 8 },
      { f: 1, ...G, tor: 9, thA: 22, shA: 6, thB: 0, shB: -44, apoyo: 'A', capa: 10 },
      { f: 2, ...G, tor: 8, thA: 4, shA: -2, thB: 40, shB: -20, apoyo: 'A', uaA: 34, faA: 84, capa: 9 },
      { f: 3, ...G, tor: 8, thA: -30, shA: -24, thB: 36, shB: 20, uaA: 50, faA: 104, uaB: -56, faB: -34, capa: 8 },
      { f: 4, ...G, tor: 9, thA: 0, shA: -44, thB: 22, shB: 6, apoyo: 'B', capa: 10 },
      { f: 5, ...G, tor: 8, thA: 40, shA: -20, thB: 4, shB: -2, apoyo: 'B', uaA: 30, faA: 80, capa: 9 },
    ],
  },
  // LANZA DE VIDRIO: forma la lanza atras y la arroja (fx-obsidio-lanza)
  special: {
    fps: 11, loop: false, frames: 6, claves: [
      { f: 0, ...G, tor: -6, hx: -4, uaA: -40, faA: 40, face: 'foco' },
      { f: 1, ...G, tor: -12, hd: 0, hx: -6, uaA: -80, faA: -100, uaB: 40, faB: 90, thA: 36, shA: 10, thB: -30, shB: -18, face: 'foco', capa: -6, fx: { id: 'obsidio-lanza', frame: 0, en: 'punoA' } },
      { f: 2, tor: 18, hd: 8, hx: 2, uaA: 88, faA: 90, uaB: -60, faB: -30, thA: 46, shA: 10, thB: -36, shB: -30, face: 'grito', capa: 14, hit: 'puñoA', activo: true, fx: { id: 'obsidio-lanza', frame: 1, en: 'punoA' } },
      { f: 3, tor: 20, hd: 10, hx: 3, uaA: 86, faA: 88, uaB: -64, faB: -34, thA: 48, shA: 10, thB: -36, shB: -30, face: 'grito', capa: 16, hit: 'puñoA', activo: true, fx: { id: 'obsidio-lanza', frame: 2, en: 'punoA' } },
      { f: 4, tor: 14, hd: 6, hx: 2, uaA: 70, faA: 90, uaB: -50, faB: -20, thA: 40, shA: 10, thB: -30, shB: -22, face: 'foco', capa: 8 },
      { f: 5, ...G },
    ],
  },
  // CUPULA PRISMA: se agacha concentrando y estalla en cristales (fx-obsidio-cupula)
  special2: {
    fps: 10, loop: false, frames: 7, claves: [
      { f: 0, ...G, face: 'foco' },
      { f: 1, ...G, tor: 24, hd: 16, hx: -4, uaA: 50, faA: 150, uaB: 36, faB: 150, thA: 62, shA: -22, thB: 20, shB: -52, face: 'foco' },
      { f: 2, ...G, tor: 30, hd: 20, hx: -4, uaA: 40, faA: 160, uaB: 30, faB: 160, thA: 72, shA: -26, thB: 30, shB: -58, face: 'ko' },
      { f: 3, tor: -6, hd: -10, uaA: 100, faA: 110, uaB: -100, faB: -110, thA: 40, shA: 8, thB: -36, shB: -12, face: 'grito', capa: 20, hit: ['puñoA', 'puñoB'], activo: true, fx: { id: 'obsidio-cupula', frame: 0, en: 'ancla' } },
      { f: 4, tor: -8, hd: -12, uaA: 108, faA: 118, uaB: -108, faB: -118, thA: 42, shA: 8, thB: -38, shB: -12, face: 'grito', capa: 24, hit: ['puñoA', 'puñoB'], activo: true, fx: { id: 'obsidio-cupula', frame: 1, en: 'ancla' } },
      { f: 5, tor: -4, hd: -6, uaA: 86, faA: 100, uaB: -86, faB: -90, thA: 34, shA: 8, thB: -30, shB: -10, face: 'foco', capa: 12, fx: { id: 'obsidio-cupula', frame: 2, en: 'ancla' } },
      { f: 6, ...G },
    ],
  },
  // victoria: capa al viento, extiende la mano como quien reclama la arena
  win: {
    fps: 5, loop: false, frames: 5, claves: [
      { f: 0, ...G, face: 'foco' },
      { f: 1, ...G, tor: -2, hd: -4, uaA: 60, faA: 100, uaB: -60, faB: -40, capa: 10, face: 'foco' },
      { f: 2, ...G, tor: -6, hd: -10, uaA: 82, faA: 104, uaB: -76, faB: -60, capa: 20, face: 'feliz' },
      { f: 3, ...G, tor: -8, hd: -10, uaA: 88, faA: 112, uaB: -80, faB: -66, capa: 26, face: 'feliz' },
      { f: 4, ...G, tor: -6, hd: -8, uaA: 86, faA: 108, uaB: -78, faB: -62, capa: 22, face: 'feliz' },
    ],
  },
};

// resto: base erguida; los brazos no suben por encima de la corona
const coloso = (p) => (p.tor < -50 ? {} : { tor: p.tor - 3, thA: p.thA + 3, thB: p.thB - 3 });
const derivadas = {};
for (const n of ['punch', 'kick', 'crouchPunch', 'block']) derivadas[n] = ajustar(ANIMACIONES[n], coloso);
// el coloso golpea hacia abajo: tambien alcanza a un rival agachado
derivadas.punch = ajustar(derivadas.punch, (p) => (p.hit ? { uaA: p.uaA - 22 } : {}));
derivadas.highPunch = ajustar(ANIMACIONES.highPunch, (p) => [
  { uaA: 100, faA: 186 }, { uaA: 112, faA: 172 }, { uaA: 104, faA: 96 }, {}, {},
][p.f]);
derivadas.jump = ajustar(ANIMACIONES.jump, (p) => (p.f === 2 ? { uaA: 90, faA: 130 } : p.f === 1 ? { uaA: 80, faA: 140 } : {}));

export default {
  id: 'obsidio',
  nombre: 'OBSIDIO',
  dims: {
    thigh: 25, shin: 23, torso: 35, neck: 1, headV: 2, head: { rx: 10, ry: 10 },
    upperArm: 17, foreArm: 15, fistOff: 4, fistR: 6, hombroA: [6, -7], hombroB: [-9, -7], caderaA: 4, caderaB: -5, pushAncho: 36,
    legR: [7.8, 6.6, 5], armR: [6, 5.4, 4.6], hitPad: 3, punta: 13,
  },
  paleta,
  bordeExterior: hex('#9672ee'), // solo la silueta exterior: se lee sobre fondos oscuros
  coloresCara: { G: hex('#c470ff'), W: hex('#ffffff'), K: NEGRO_FILO },
  caras,
  torso: {
    poli: [[-10, -3], [-9, 8], [-13, 17], [-19, 28], [-15, 37], [-4, 39], [9, 37], [18, 30], [17, 21], [10, 12], [9.5, 5], [11, -3]],
    cuelloR: [6, 5],
    color(u, v, tono, pal) {
      if (u < 3) return pal.negro[tono];
      if (u < 7) return pal.filo[tono === 2 ? 1 : 0];
      // gema central y aristas en V del peto
      if (Math.abs(v - 6) + Math.abs(u - 21) < 4) return pal.cristal[tono === 2 ? 1 : 0];
      if (Math.abs(u - 14 - Math.abs(v - 4) * 0.8) < 0.9) return pal.filo[0];
      if (Math.abs(u - 31 + Math.abs(v - 4) * 0.35) < 0.9) return pal.filo[1];
      return pal.negro[Math.min(2, tono + (v > 5 && u > 15 ? 1 : 0))];
    },
  },
  partes: { piernas, brazos, cabeza },
  accesorios: [capa],
  animaciones: { ...ANIMACIONES, ...derivadas, ...propias },
};
