// Poses por datos: cada animacion = lista de claves (frame f + campos que difieren de BASE) interpoladas a N frames.
// Angulos absolutos en grados desde "abajo" (+ = hacia adelante). A = lado cercano, B = lado lejano.
export const BASE = {
  hx: 0, tor: 8, hd: 4, lift: 0, ine: 1,
  uaA: 45, faA: 150, uaB: 20, faB: 150,
  thA: 22, shA: 4, thB: -18, shB: -6, fpA: 0, fpB: 0,
  face: 'neutral', zA: 'front', zB: 'back',
  scA: 6, scAmp: 20, scDroop: 14, brA: 10, brAmp: 8,
  hit: null, activo: false, apoyo: 'AB',
  extA: 0, vista: null, espejo: false, disolver: 0, iman: 0, fx: null,
};

/** Deriva una animacion compartida aplicando `f(poseCompleta)` (campos a cambiar) a cada clave. */
export const ajustar = (anim, f, extra = {}) => ({
  ...anim, ...extra, claves: anim.claves.map((k) => ({ ...k, ...f({ ...BASE, ...k }) })),
});

const espejoPiernas = (p) => {
  const q = { ...p };
  for (const [a, b] of [['thA', 'thB'], ['shA', 'shB'], ['fpA', 'fpB']]) {
    if (p[a] !== undefined || p[b] !== undefined) { q[a] = p[b] ?? BASE[b]; q[b] = p[a] ?? BASE[a]; }
  }
  return q;
};

const W0 = { f: 0, thA: 32, shA: 26, thB: -20, shB: -40, fpB: 35, tor: 10, uaA: 42, faA: 150, uaB: 24, faB: 146 };
const W1 = { f: 1, apoyo: 'A', thA: 20, shA: 8, thB: -6, shB: -34, fpB: 40, tor: 9, uaA: 46, faA: 152, uaB: 22, faB: 148 };
const W2 = { f: 2, apoyo: 'A', thA: 4, shA: 2, thB: 36, shB: -2, tor: 8, uaA: 48, faA: 154, uaB: 18, faB: 150 };
const CAMBIO = { A: 'B', B: 'A' };
const mir = (k, f) => ({ ...espejoPiernas(k), f, apoyo: CAMBIO[k.apoyo] ?? 'AB', uaA: k.uaA, faA: k.faA, uaB: k.uaB, faB: k.faB });

const CROUCH = { hx: -10, tor: 22, hd: 10, thA: 88, shA: -28, thB: 76, shB: -48, uaA: 55, faA: 148, uaB: 30, faB: 150 };

export const ANIMACIONES = {
  idle: {
    fps: 8, loop: true, frames: 4, claves: [
      { f: 0 },
      { f: 1, tor: 9, hd: 5, uaA: 47, faA: 152, thA: 24, shA: 3, thB: -19, shB: -7, scA: 10 },
      { f: 2, tor: 10, hd: 6, uaA: 49, faA: 154, uaB: 23, thA: 26, shA: 2, thB: -20, shB: -8, scA: 14 },
      { f: 3, tor: 9, hd: 5, uaA: 47, faA: 152, thA: 24, shA: 3, thB: -19, shB: -7, scA: 10 },
    ],
  },
  walk: {
    fps: 12, loop: true, frames: 6, claves: [W0, W1, W2, mir(W0, 3), mir(W1, 4), mir(W2, 5)],
  },
  jump: {
    fps: 10, loop: false, frames: 4, claves: [
      { f: 0, ...CROUCH, hx: -6, face: 'foco' },
      { f: 1, apoyo: '', tor: 4, hd: 0, uaA: 100, faA: 160, uaB: 80, faB: 150, thA: 46, shA: -30, thB: 16, shB: -50, scA: 20, face: 'foco' },
      { f: 2, apoyo: '', tor: 6, hd: 2, uaA: 120, faA: 150, uaB: 70, faB: 140, thA: 70, shA: -34, thB: 54, shB: -44, scA: 40, scDroop: 24 },
      { f: 3, apoyo: '', tor: 8, hd: 4, uaA: 70, faA: 120, uaB: 40, faB: 120, thA: 30, shA: 14, thB: -14, shB: -8, scA: -10, scDroop: 10 },
    ],
  },
  crouch: {
    fps: 12, loop: false, frames: 2, claves: [
      { f: 0, hx: -5, tor: 14, thA: 56, shA: -22, thB: 40, shB: -30 },
      { f: 1, ...CROUCH, face: 'foco' },
    ],
  },
  punch: {
    fps: 14, loop: false, frames: 4, claves: [
      { f: 0, tor: 2, hd: 2, hx: -3, uaA: -20, faA: 168, uaB: 30, faB: 150, thA: 20, shA: 6, thB: -20, shB: -8, face: 'foco' },
      { f: 1, tor: 22, hd: 6, hx: 8, uaA: 58, faA: 102, uaB: -10, faB: 130, thA: 32, shA: 10, thB: -24, shB: -16, face: 'grito', hit: 'puñoA', activo: true, scA: -4 },
      { f: 2, tor: 18, hd: 5, hx: 7, uaA: 58, faA: 106, uaB: 5, faB: 135, thA: 28, shA: 8, thB: -22, shB: -12, face: 'foco' },
      { f: 3, tor: 9, hd: 4, uaA: 52, faA: 140, uaB: 20, faB: 148, thA: 23, shA: 5, face: 'foco' },
    ],
  },
  kick: {
    fps: 14, loop: false, frames: 5, claves: [
      { f: 0, apoyo: 'B', tor: -2, hd: 0, hx: -4, uaA: 70, faA: 100, uaB: -50, faB: -90, thA: 78, shA: -40, thB: -8, shB: -4, face: 'foco' },
      { f: 1, apoyo: 'B', tor: -12, hd: -4, hx: -6, uaA: 60, faA: 80, uaB: -70, faB: -80, thA: 98, shA: 96, thB: -6, shB: -4, fpA: 40, face: 'grito', hit: 'pieA', activo: true, scA: 0 },
      { f: 2, apoyo: 'B', tor: -14, hd: -5, hx: -6, uaA: 62, faA: 82, uaB: -72, faB: -82, thA: 100, shA: 98, thB: -6, shB: -4, fpA: 40, face: 'grito', hit: 'pieA', activo: true },
      { f: 3, apoyo: 'B', tor: -4, hd: 0, hx: -4, uaA: 65, faA: 105, uaB: -40, faB: -80, thA: 78, shA: -30, thB: -8, shB: -4, face: 'foco' },
      { f: 4, tor: 6, hd: 4, uaA: 48, faA: 148, uaB: 15, faB: 148, thA: 24, shA: 4 },
    ],
  },
  special: {
    fps: 12, loop: false, frames: 5, claves: [
      { f: 0, tor: -2, hd: 0, hx: -2, uaA: 15, faA: 170, uaB: 10, faB: 165, thA: 30, shA: 10, thB: -26, shB: -12, face: 'foco' },
      { f: 1, tor: -10, hd: -4, hx: -3, uaA: -50, faA: -100, uaB: -60, faB: -110, thA: 32, shA: 12, thB: -28, shB: -14, face: 'foco', scA: -10 },
      { f: 2, tor: 18, hd: 8, hx: 5, uaA: 88, faA: 86, uaB: 82, faB: 84, thA: 42, shA: 14, thB: -32, shB: -24, face: 'grito', zB: 'front', hit: ['puñoA', 'puñoB'], activo: true, scA: -6 },
      { f: 3, tor: 14, hd: 6, hx: 4, uaA: 84, faA: 92, uaB: 78, faB: 90, thA: 40, shA: 12, thB: -30, shB: -22, face: 'foco', zB: 'front' },
      { f: 4, tor: 9, hd: 4, uaA: 55, faA: 130, uaB: 30, faB: 140, thA: 26, shA: 6 },
    ],
  },
  hit: {
    fps: 10, loop: false, frames: 2, claves: [
      { f: 0, tor: -14, hd: -4, hx: -4, uaA: 10, faA: 70, uaB: -20, faB: 40, thA: 14, shA: 10, thB: -22, shB: -10, face: 'dolor', scA: 140, scDroop: -10, brA: -20 },
      { f: 1, tor: -20, hd: -7, hx: -7, uaA: 0, faA: 50, uaB: -30, faB: 20, thA: 10, shA: 8, thB: -26, shB: -12, face: 'dolor', scA: 160, scDroop: -20, brA: -30 },
    ],
  },
  fall: {
    fps: 8, loop: false, frames: 5, claves: [
      { f: 0, apoyo: '', tor: -28, hd: -22, hx: -6, lift: 6, uaA: -10, faA: 60, uaB: -40, faB: 20, thA: 24, shA: 40, thB: 6, shB: 30, face: 'dolor', scA: 150, scDroop: -10, brA: -30 },
      { f: 1, apoyo: '', tor: -55, hd: -40, hx: -8, lift: 16, uaA: 20, faA: 80, uaB: -10, faB: 60, thA: 60, shA: 50, thB: 40, shB: 30, face: 'ko', scA: 160, scDroop: 0, brA: 30 },
      { ine: 0, f: 2, apoyo: '', tor: -78, hd: -62, hx: -6, lift: 8, uaA: 60, faA: 90, uaB: 40, faB: 80, thA: 80, shA: 60, thB: 70, shB: 80, face: 'ko', scA: 186, scDroop: 0, brA: 80 },
      { ine: 0, f: 3, apoyo: '', tor: -88, hd: -82, hx: -4, lift: 2, uaA: 90, faA: 100, uaB: 80, faB: 95, thA: 86, shA: 80, thB: 90, shB: 92, face: 'ko', scA: 186, scDroop: 0, brA: 93 },
      { ine: 0, f: 4, apoyo: '', tor: -90, hd: -86, hx: -4, lift: 0, uaA: 95, faA: 100, uaB: 88, faB: 95, thA: 88, shA: 90, thB: 94, shB: 96, face: 'ko', scA: 186, scDroop: 0, scAmp: 4, brA: 95, brAmp: 2 },
    ],
  },
  win: {
    fps: 6, loop: false, frames: 4, claves: [
      { f: 0, tor: 4, hd: 0, uaA: 30, faA: 120, uaB: -40, faB: -60, thA: 20, shA: 6, thB: -14, shB: -4, face: 'feliz' },
      { f: 1, tor: -4, hd: -4, uaA: 30, faA: 110, uaB: -112, faB: -150, thA: 26, shA: 0, thB: -16, shB: -4, face: 'feliz', scA: -20, scDroop: 4, scAmp: 8 },
      { f: 2, tor: -6, hd: -6, uaA: 14, faA: 100, uaB: -118, faB: -156, thA: 24, shA: 2, thB: -16, shB: -6, face: 'feliz', scA: -10, scAmp: 10 },
      { f: 3, tor: -6, hd: -6, uaA: 10, faA: 96, uaB: -120, faB: -160, thA: 24, shA: 2, thB: -16, shB: -6, face: 'feliz', scA: 0, scAmp: 14 },
    ],
  },
  highPunch: {
    fps: 10, loop: false, frames: 5, claves: [
      { f: 0, tor: -2, hd: 0, hx: -3, uaA: 150, faA: 200, uaB: 30, faB: 150, thA: 20, shA: 4, thB: -20, shB: -8, face: 'foco' },
      { f: 1, tor: 4, hd: 2, hx: -2, uaA: 165, faA: 175, uaB: 20, faB: 140, thA: 24, shA: 2, thB: -22, shB: -10, face: 'foco', scA: -20 },
      { f: 2, tor: 22, hd: 10, hx: 4, uaA: 120, faA: 100, uaB: 10, faB: 130, thA: 38, shA: 8, thB: -26, shB: -18, face: 'grito', hit: 'puñoA', activo: true },
      { f: 3, tor: 30, hd: 14, hx: 6, uaA: 62, faA: 48, uaB: 0, faB: 120, thA: 44, shA: 6, thB: -28, shB: -22, face: 'grito', hit: 'puñoA', activo: true },
      { f: 4, tor: 14, hd: 6, hx: 2, uaA: 50, faA: 120, uaB: 20, faB: 140, thA: 28, shA: 6, face: 'foco' },
    ],
  },
  block: {
    fps: 10, loop: false, frames: 2, claves: [
      { f: 0, tor: 6, hd: 4, uaA: 60, faA: 172, uaB: 50, faB: 176, zB: 'front', thA: 24, shA: 6, thB: -20, shB: -6, face: 'foco' },
      { f: 1, tor: 4, hd: 2, hx: -2, uaA: 56, faA: 176, uaB: 46, faB: 178, zB: 'front', thA: 26, shA: 6, thB: -22, shB: -8, face: 'foco' },
    ],
  },
  crouchBlock: {
    fps: 10, loop: false, frames: 2, claves: [
      { f: 0, ...CROUCH, uaA: 60, faA: 172, uaB: 48, faB: 176, zB: 'front', face: 'foco' },
      { f: 1, ...CROUCH, hx: -10, uaA: 56, faA: 176, uaB: 44, faB: 178, zB: 'front', face: 'foco' },
    ],
  },
  crouchPunch: {
    fps: 14, loop: false, frames: 3, claves: [
      { f: 0, ...CROUCH, uaA: 10, faA: 150, face: 'foco' },
      { f: 1, ...CROUCH, tor: 24, hd: 12, hx: -4, uaA: 80, faA: 82, uaB: 10, faB: 130, hit: 'puñoA', activo: true, face: 'grito' },
      { f: 2, ...CROUCH, uaA: 55, faA: 130, face: 'foco' },
    ],
  },
  crouchKick: {
    fps: 14, loop: false, frames: 5, claves: [
      { f: 0, hx: -8, tor: 22, hd: 10, uaA: 40, faA: 120, uaB: -30, faB: 100, thA: 60, shA: -30, thB: 70, shB: -40, face: 'foco' },
      { f: 1, apoyo: 'B', hx: -10, tor: 34, hd: 14, uaA: 70, faA: 100, uaB: -60, faB: -100, thA: 72, shA: 78, thB: 82, shB: -52, fpA: 50, hit: 'pieA', activo: true, face: 'grito', scA: -10 },
      { f: 2, apoyo: 'B', hx: -10, tor: 36, hd: 14, uaA: 72, faA: 102, uaB: -62, faB: -102, thA: 76, shA: 82, thB: 84, shB: -54, fpA: 50, hit: 'pieA', activo: true, face: 'grito' },
      { f: 3, hx: -8, tor: 24, hd: 10, uaA: 50, faA: 120, uaB: -20, faB: 100, thA: 62, shA: -20, thB: 70, shB: -40, face: 'foco' },
      { f: 4, ...CROUCH, face: 'foco' },
    ],
  },
  jumpKick: {
    fps: 12, loop: false, frames: 3, claves: [
      { f: 0, apoyo: '', tor: 6, hd: 2, uaA: 100, faA: 140, uaB: 60, faB: 120, thA: 62, shA: -20, thB: 50, shB: -50, face: 'foco' },
      { f: 1, apoyo: '', tor: -10, hd: -4, uaA: 90, faA: 60, uaB: -50, faB: -60, thA: 70, shA: 62, thB: 30, shB: -30, fpA: 40, hit: 'pieA', activo: true, face: 'grito', scA: -10 },
      { f: 2, apoyo: '', tor: -12, hd: -4, uaA: 92, faA: 62, uaB: -52, faB: -62, thA: 72, shA: 66, thB: 32, shB: -30, fpA: 40, hit: 'pieA', activo: true, face: 'grito' },
    ],
  },
  special2: {
    fps: 12, loop: false, frames: 6, claves: [
      { f: 0, ...CROUCH, tor: 22, uaA: -30, faA: -120, uaB: -40, faB: -130, face: 'foco' },
      // f1: giro - de espaldas y orientada al reves (se lee la vuelta)
      { f: 1, tor: 0, hd: -2, hx: 2, lift: 6, uaA: 60, faA: 110, uaB: -70, faB: -100, thA: 50, shA: -10, thB: -10, shB: -40, fpA: 30, vista: 'espalda', espejo: true, scA: -30 },
      { f: 2, tor: -20, hd: -14, hx: -6, lift: 16, uaA: 120, faA: 150, uaB: -40, faB: -80, thA: 118, shA: 124, thB: 46, shB: 20, fpA: 30, hit: 'pieA', activo: true, face: 'grito', scA: 20 },
      { f: 3, tor: -30, hd: -20, hx: -8, lift: 24, uaA: 80, faA: 110, uaB: -60, faB: -100, thA: 140, shA: 150, thB: 64, shB: 56, fpA: 30, hit: 'pieA', activo: true, face: 'grito', scA: 50 },
      { f: 4, tor: -4, hd: -2, hx: -2, lift: 10, uaA: 50, faA: 100, uaB: -40, faB: -90, thA: 56, shA: -20, thB: 30, shB: -40, vista: 'espalda', scA: 10 },
      { f: 5, tor: 12, hd: 6, hx: -2, uaA: 50, faA: 140, uaB: 20, faB: 150, thA: 34, shA: 6, thB: -20, shB: -8, face: 'foco' },
    ],
  },
  getup: {
    fps: 8, loop: false, frames: 4, claves: [
      { ine: 0, f: 0, apoyo: '', tor: -90, hd: -86, hx: -4, uaA: 95, faA: 100, uaB: 88, faB: 95, thA: 88, shA: 90, thB: 94, shB: 96, face: 'ko', scA: 186, scDroop: 0, scAmp: 4, brA: 95, brAmp: 2 },
      { f: 1, tor: -36, hd: -26, hx: -6, uaA: 80, faA: 70, uaB: 50, faB: 60, thA: 100, shA: -50, thB: 80, shB: -30, face: 'dolor', scA: 150, brA: 40 },
      { f: 2, ...CROUCH, tor: 24, face: 'foco' },
      { f: 3, tor: 10, hd: 5, face: 'foco' },
    ],
  },
};

export const ORDEN_FILAS = ['idle', 'walk', 'jump', 'crouch', 'punch', 'kick', 'special', 'hit', 'fall', 'win',
  'highPunch', 'block', 'crouchBlock', 'crouchPunch', 'crouchKick', 'jumpKick', 'special2', 'getup'];
export const OBLIGATORIAS = ['idle', 'walk', 'jump', 'crouch', 'punch', 'kick', 'special', 'hit', 'fall', 'win'];
export const EXTRAS = ['highPunch', 'block', 'crouchBlock', 'crouchPunch', 'crouchKick', 'jumpKick', 'special2', 'getup'];
export const MIN_FRAMES = { idle: 4, walk: 6, jump: 4, crouch: 2, punch: 3, kick: 4, special: 5, hit: 2, fall: 5, win: 4 };
export const ACTIVAS = ['punch', 'highPunch', 'kick', 'special', 'crouchPunch', 'crouchKick', 'jumpKick', 'special2'];

/** Interpola las claves de una animacion a `frames` poses completas. */
export function muestrear(anim) {
  const claves = [...anim.claves].sort((a, b) => a.f - b.f).map((k) => ({ ...BASE, ...k }));
  const N = anim.frames;
  const out = [];
  for (let i = 0; i < N; i++) {
    let k0 = null, k1 = null;
    for (const k of claves) if (k.f <= i) k0 = k;
    for (const k of claves) if (k.f > i) { k1 = k; break; }
    let f1;
    if (!k1) { if (anim.loop) { k1 = claves[0]; f1 = k1.f + N; } else { k1 = k0; f1 = k0.f + 1; } } else f1 = k1.f;
    if (!k0) k0 = claves[claves.length - 1];
    const t = f1 === k0.f ? 0 : (i - k0.f) / (f1 - k0.f);
    const p = { ...k0 };
    if (t > 0) {
      for (const clave of Object.keys(p)) {
        if (typeof p[clave] === 'number' && typeof k1[clave] === 'number') p[clave] = k0[clave] + (k1[clave] - k0[clave]) * t;
      }
      p.hit = k0.hit; p.activo = k0.activo;
    }
    out.push(p);
  }
  return out;
}
