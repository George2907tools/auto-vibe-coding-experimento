// ASCUA: muay de brasas. Cabellera naranja en forma de llama, top carbon, calzon rojo muy ancho con ribete
// dorado, piernas al aire con tobilleras y brazos vendados. Guardia alta de rodillas y codos.
import { hex, elipse, poligono, cadena, unir, filtrar } from '../raster.js';
import { ANIMACIONES, ajustar } from '../poses.js';
import { rampa, RAD } from './comun.js';

const paleta = {
  piel: rampa('#7c4632', '#b8744e', '#e6a476'),
  pelo: rampa('#a82c0c', '#e85a12', '#ff9a24'),
  brasa: rampa('#e85a12', '#ffb01e', '#ffe866'),
  top: rampa('#17121a', '#2b2430', '#473c50'),
  calzon: rampa('#6c0c18', '#b81a26', '#e8423c'),
  oro: rampa('#9a6c10', '#e0aa2a', '#ffe27a'),
  pantalon: rampa('#6c0c18', '#b81a26', '#e8423c'),
  dobladillo: rampa('#9a6c10', '#e0aa2a', '#ffe27a'),
  venda: rampa('#8c8272', '#d4cab2', '#fbf4e0'),
  zapato: rampa('#7c4632', '#b8744e', '#e6a476'),
  puntera: rampa('#7c4632', '#b8744e', '#e6a476'),
  suela: rampa('#5c3224', '#7c4632', '#9a5c42'),
  lazo: rampa('#9a6c10', '#e0aa2a', '#ffe27a'),
  ojo: hex('#1a0c0a'), blanco: hex('#f8f4ee'), ceja: hex('#7a1c08'), boca: hex('#6a1a1e'),
  interiorBoca: hex('#d64a50'), rubor: hex('#d87c5c'),
  contorno: hex('#180c10'), contornoPelo: hex('#6a1406'), contornoPiel: hex('#4a2418'),
};

/** Llama: lenguas que suben y se van hacia atras desde la coronilla; parpadean con `fase`. */
function llama({ J, pose, char, fase = 0 }) {
  const pal = char.paleta;
  const [Cx, Cy] = J.C;
  const P = (f, u) => [Cx + J.fwH[0] * f + J.upH[0] * u, Cy + J.fwH[1] * f + J.upH[1] * u];
  const atras = pose.llama ?? 0; // 0 = hacia arriba; mayor = mas echada hacia atras
  const f1 = Math.sin(fase) * 2, f2 = Math.cos(fase * 1.3) * 2;
  const rot = (f, u) => {
    const a = atras * RAD * Math.min(1, Math.max(0, (u - 2) / 14));
    return P(f * Math.cos(a) - u * Math.sin(a), f * Math.sin(a) + u * Math.cos(a));
  };
  const exterior = poligono([P(7.5, 5), rot(8 + f2, 14), rot(3, 11), rot(1 + f1, 22), rot(-4, 13), rot(-10 + f2, 19), rot(-10, 9),
    rot(-19 + f1, 11), rot(-13, 3), rot(-18 + f2, -5), P(-9, -3), P(-7, -8), P(-4, 2), P(1, 7)]);
  const interior = poligono([P(5, 6.5), rot(4.5 + f2 * 0.6, 11), rot(0, 9), rot(-1.5 + f1 * 0.6, 16), rot(-5, 9), rot(-10, 13), rot(-8, 6), rot(-13, 4), P(-6, 3), P(-2, 6)]);
  return [
    { slot: 'postCabeza', nombre: 'llama', mask: filtrar(exterior, (_x, y) => y < 119), color: pal.pelo, contorno: pal.contornoPelo, noApoya: true, opciones: { desenfoque: 2 } },
    { slot: 'postCabeza', nombre: 'brasa', mask: filtrar(interior, (_x, y) => y < 119), color: pal.brasa, contorno: null, noApoya: true, opciones: { desenfoque: 2 } },
  ];
}

/** Calzon muay muy ancho sobre los muslos. */
function calzon({ J, char }) {
  const pal = char.paleta;
  const pierna = (leg, ancho) => {
    const dx = leg.K[0] - leg.H[0], dy = leg.K[1] - leg.H[1], l = Math.hypot(dx, dy) || 1;
    const u = [dx / l, dy / l], n = [-u[1], u[0]];
    const M = (a, b) => [leg.H[0] + u[0] * a + n[0] * b, leg.H[1] + u[1] * a + n[1] * b];
    return { m: poligono([M(-3, -6), M(15, -ancho), M(17, ancho), M(-3, 6)]), M, u, ancho };
  };
  const out = [];
  for (const [lado, leg, slot] of [['B', J.legB, 'piernaB'], ['A', J.legA, 'piernaA']]) {
    const p = pierna(leg, 9);
    const osc = lado === 'B' ? 1 : 0;
    out.push({
      slot, nombre: 'calzon' + lado, mask: p.m, noApoya: true, opciones: { desenfoque: 2 },
      color: (x, y, tono) => {
        const a = (x + 0.5 - leg.H[0]) * p.u[0] + (y + 0.5 - leg.H[1]) * p.u[1];
        const t = Math.max(0, tono - osc);
        if (a > 13) return pal.oro[t];
        return pal.calzon[t];
      },
    });
  }
  const cinto = poligono([J.P(-7, 0), J.P(7, 0), J.P(6.6, 5), J.P(-6.6, 5)]);
  out.push({ slot: 'piernaA', nombre: 'cinto', mask: cinto, color: pal.oro, noApoya: true, opciones: { desenfoque: 1 } });
  // tira del cinto que cuelga al frente
  const raiz = J.P(4, 1);
  const tira = cadena([raiz, [raiz[0] + 3, raiz[1] + 7], [raiz[0] + 2, raiz[1] + 14]], [2.2, 2.0, 1.4]);
  out.push({ slot: 'piernaA', nombre: 'tira', mask: tira, color: pal.oro, noApoya: true, opciones: { desenfoque: 1 } });
  return out;
}

/** Brazaletes de tela en el brazo (con cola que ondea). */
function brazaletes({ J, fase = 0, char, pose }) {
  const pal = char.paleta;
  const arm = J.armA;
  const c = [(arm.S[0] + arm.E[0]) / 2, (arm.S[1] + arm.E[1]) / 2];
  const aro = elipse(c[0], c[1], 4.2, 3.0, pose.uaA * -RAD);
  const cola = cadena([c, [c[0] - 6, c[1] + 2 + Math.sin(fase) * 2], [c[0] - 11, c[1] + 6 + Math.sin(fase - 1) * 2]], [1.6, 1.3, 0.8]);
  return [{ slot: pose.zA === 'front' ? 'brazoA' : 'brazoAtrasA', nombre: 'brazalete', mask: unir(aro, cola), color: pal.oro, noApoya: true, opciones: { desenfoque: 1 } }];
}

// ------------------------------------------------------------------ poses propias
// Muay: torso erguido, codos fuera y manos altas adelantadas, pierna delantera ligera sobre la punta.
const G = { tor: 2, hd: 4, uaA: 68, faA: 140, uaB: 44, faB: 150, thA: 34, shA: 6, thB: -12, shB: -14, fpA: 22 };

const propias = {
  // tanteo ritmico con la pierna delantera
  idle: {
    fps: 8, loop: true, frames: 6, claves: [
      { f: 0, ...G },
      { f: 1, ...G, thA: 40, shA: 4, uaA: 70, faA: 136, hx: -1, fpA: 26 },
      { f: 2, ...G, thA: 48, shA: 2, uaA: 74, faA: 134, hx: -2, fpA: 34, tor: 0 },
      { f: 3, ...G, thA: 52, shA: 2, uaA: 74, faA: 134, hx: -2, fpA: 40, tor: 0, llama: 6 },
      { f: 4, ...G, thA: 44, shA: 4, uaA: 70, faA: 138, hx: -1, fpA: 30 },
      { f: 5, ...G, thA: 38, shA: 6 },
    ],
  },
  // marcha de rodillas altas
  walk: {
    fps: 10, loop: true, frames: 6, claves: [
      { f: 0, ...G, thA: 30, shA: 20, thB: -24, shB: -26, fpA: 0, llama: 18 },
      { f: 1, ...G, thA: 16, shA: 6, thB: 40, shB: -50, apoyo: 'A', fpA: 0, llama: 16 },
      { f: 2, ...G, thA: -6, shA: -8, thB: 80, shB: -14, apoyo: 'A', fpA: 0, llama: 14 },
      { f: 3, ...G, thA: -24, shA: -28, thB: 30, shB: 22, fpA: 0, llama: 18 },
      { f: 4, ...G, thA: 40, shA: -50, thB: 16, shB: 6, apoyo: 'B', fpA: 20, llama: 16 },
      { f: 5, ...G, thA: 80, shA: -12, thB: -6, shB: -8, apoyo: 'B', fpA: 20, llama: 14 },
    ],
  },
  // RODILLA CANDENTE: despega y clava la rodilla en el aire, con estela de fuego
  special: {
    fps: 12, loop: false, frames: 6, claves: [
      { f: 0, ...G, tor: 18, hd: 10, hx: -10, thA: 60, shA: -22, thB: 20, shB: -48, fpA: 0, face: 'foco' },
      { f: 1, ...G, tor: 8, hx: -6, uaA: 100, faA: 150, thA: 44, shA: -6, thB: -30, shB: -40, fpA: 0, fpB: 30, face: 'foco', llama: 30 },
      { f: 2, tor: -10, hd: 6, hx: 0, lift: 8, uaA: 86, faA: 150, uaB: -40, faB: 10, thA: 104, shA: -12, thB: -16, shB: -56, fpB: 40, face: 'grito', llama: 56, hit: 'rodillaA', activo: true, fx: { id: 'ascua-estela', frame: 0, en: 'rodillaA' } },
      { f: 3, tor: -16, hd: 8, hx: 6, lift: 10, uaA: 70, faA: 140, uaB: -60, faB: -20, thA: 112, shA: -18, thB: -28, shB: -66, fpB: 40, face: 'grito', llama: 70, hit: 'rodillaA', activo: true, fx: { id: 'ascua-estela', frame: 1, en: 'rodillaA' } },
      { f: 4, tor: 4, hd: 4, hx: 4, lift: 4, uaA: 70, faA: 138, uaB: 20, faB: 140, thA: 66, shA: -20, thB: -20, shB: -40, face: 'foco', llama: 30, fx: { id: 'ascua-estela', frame: 2, en: 'rodillaA' } },
      { f: 5, ...G },
    ],
  },
  // LLAMARADA: junta las manos, carga y lanza la bola de fuego (fx-ascua-bola)
  special2: {
    fps: 11, loop: false, frames: 7, claves: [
      { f: 0, ...G, face: 'foco' },
      { f: 1, ...G, tor: -8, hx: -6, uaA: -36, faA: 100, uaB: -50, faB: 90, thA: 40, shA: 8, thB: -30, shB: -24, fpA: 0, face: 'foco', llama: -10 },
      { f: 2, ...G, tor: -10, hx: -8, uaA: -44, faA: 90, uaB: -58, faB: 80, thA: 44, shA: 8, thB: -34, shB: -28, fpA: 0, face: 'foco', llama: -16, fx: { id: 'ascua-bola', frame: 0, en: 'punoA' } },
      { f: 3, ...G, tor: 20, hx: 4, uaA: 84, faA: 92, uaB: 78, faB: 94, zB: 'front', thA: 46, shA: 10, thB: -34, shB: -30, fpA: 0, face: 'grito', llama: 50, hit: ['puñoA', 'puñoB'], activo: true, fx: { id: 'ascua-bola', frame: 1, en: 'punoA' } },
      { f: 4, ...G, tor: 22, hx: 4, uaA: 86, faA: 90, uaB: 80, faB: 92, zB: 'front', thA: 46, shA: 10, thB: -34, shB: -30, fpA: 0, face: 'grito', llama: 56, hit: ['puñoA', 'puñoB'], activo: true, fx: { id: 'ascua-bola', frame: 2, en: 'punoA' } },
      { f: 5, ...G, tor: 14, uaA: 70, faA: 110, thA: 40, shA: 8, fpA: 0, face: 'foco', llama: 20 },
      { f: 6, ...G },
    ],
  },
  // victoria: puno en la cadera y el otro en alto por detras, la llama crece
  win: {
    fps: 6, loop: false, frames: 4, claves: [
      { f: 0, ...G, face: 'foco' },
      // saludo: puno lejano a la cadera y el cercano en alto por delante, lejos de la cara
      { f: 1, tor: -2, hd: -2, uaA: 84, faA: 130, uaB: -60, faB: 30, thA: 22, shA: 4, thB: -18, shB: -6, face: 'feliz' },
      { f: 2, tor: -6, hd: -6, uaA: 112, faA: 160, uaB: -66, faB: 40, thA: 20, shA: 4, thB: -18, shB: -6, face: 'feliz', llama: -8 },
      { f: 3, tor: -5, hd: -5, uaA: 108, faA: 154, uaB: -64, faB: 36, thA: 20, shA: 4, thB: -18, shB: -6, face: 'feliz' },
    ],
  },
};

// resto: base erguida con codos fuera
const muay = (p) => (p.tor < -50 ? { llama: 80 } : { tor: p.tor - 4, uaB: p.hit ? p.uaB : p.uaB + 12 });
const derivadas = {};
for (const n of ['punch', 'kick', 'crouchPunch', 'block', 'highPunch', 'fall', 'getup']) derivadas[n] = ajustar(ANIMACIONES[n], muay);
derivadas.punch = ajustar(derivadas.punch, (p) => (p.hit ? { uaA: p.uaA - 12 } : {}));
derivadas.highPunch = ajustar(derivadas.highPunch, (p) => (p.f < 2 ? { llama: 20 } : {}));
derivadas.jump = ajustar(ANIMACIONES.jump, () => ({ llama: 30 }));

export default {
  id: 'ascua',
  nombre: 'ASCUA',
  dims: {
    thigh: 24, shin: 23, torso: 27, neck: 3, head: { rx: 9, ry: 10 },
    upperArm: 15, foreArm: 13, fistOff: 2.4, fistR: 3.8, pushAncho: 26,
    legR: [5.6, 4.4, 2.9], armR: [3.8, 3.2, 2.6], hitPad: 3,
  },
  paleta,
  torso: {
    poli: [[-5, 0], [-5.4, 8], [-7.8, 19], [-8.6, 25], [-4, 28.5], [3, 28.5], [7.6, 25], [8.6, 19.5], [4.6, 13], [4.6, 7], [5.4, 0]],
    color(u, v, tono, pal) {
      if (u < 8) return pal.piel[tono];
      if (u < 15) return Math.abs(v - 1) < 0.7 && u > 9 && u < 14 ? pal.piel[0] : pal.piel[tono];
      if (u < 16.6) return pal.oro[tono];
      if (u > 26 && v > -4 && v < 4) return pal.piel[tono];
      return pal.top[tono];
    },
  },
  pierna: { pantalon: 0.3 },
  pie: { poli: [[-3, -3.2], [2.4, -3.4], [9, -0.4], [10.4, 2], [10, 4], [-3.2, 4]], suela: 2.8, punteraDesde: 6 },
  brazo: { venda: 0.5 },
  peloRegion: (f, u) => u >= 5.6 - 0.3 * f || (f < -2 && u > -6),
  oreja: { f: 0.2, u: -1.6, rx: 1.6, ry: 2.2 },
  accesorios: [llama, calzon, brazaletes],
  animaciones: { ...ANIMACIONES, ...derivadas, ...propias },
};
