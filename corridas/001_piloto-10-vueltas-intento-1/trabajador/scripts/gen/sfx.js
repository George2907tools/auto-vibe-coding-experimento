// Efectos de sonido originales sintetizados (CC0). Obligatorios: golpe, bloqueo, especial, ko, menu.
import { SR, hz, tono, soplo, pasaBajos, pasaAltos, mezclar, muestras, normalizarPico, lineal } from './synth.js';

const lienzo = (dur) => new Float64Array(muestras(dur));
const poner = (buf, senal, seg = 0, gan = 1) => mezclar(buf, senal, muestras(seg), gan);
const saturar = (x, k) => x.map((v) => Math.tanh(v * k));
/** Frecuencia que cae de f0 a f1 con constante de tiempo tau. */
const caida = (f0, f1, tau) => (t) => f1 + (f0 - f1) * Math.exp(-t / tau);
const subida = (f0, f1, dur) => (t) => f0 * (f1 / f0) ** Math.min(1, t / dur);

/** Golpe seco y grave: caida de tono + chasquido de ruido muy corto. */
function golpe() {
  const b = lienzo(0.18);
  poner(b, tono({ dur: 0.18, frec: caida(190, 58, 0.025), tau: 0.05, a: 0.002, r: 0.04 }));
  poner(b, pasaBajos(soplo({ dur: 0.07, semilla: 11, tau: 0.012 }), 1100), 0, 1.3);
  return saturar(b, 1.8);
}

function golpeFuerte() {
  const b = lienzo(0.4);
  poner(b, tono({ dur: 0.4, frec: caida(150, 42, 0.05), tau: 0.12, a: 0.002, r: 0.06 }), 0, 1.2);
  poner(b, pasaBajos(soplo({ dur: 0.2, semilla: 23, tau: 0.04 }), 1600), 0, 1.4);
  poner(b, pasaBajos(soplo({ dur: 0.1, semilla: 29, tau: 0.02 }), 700), 0.075, 1.2);
  return saturar(b, 2.4);
}

/** Bloqueo: parciales inarmonicos agudos (metal) y corto. */
function bloqueo() {
  const b = lienzo(0.14);
  for (const [f, g, tau] of [[1870, 1, 0.035], [2793, 0.8, 0.028], [4187, 0.55, 0.018], [5450, 0.3, 0.012]]) {
    poner(b, tono({ dur: 0.14, frec: f, tau, a: 0.0008, r: 0.02 }), 0, g);
  }
  poner(b, pasaAltos(soplo({ dur: 0.02, semilla: 31, tau: 0.005 }), 3000), 0, 0.9);
  return b;
}

/** Especial: barrido ascendente con vibrato, destellos en arpegio y soplo creciente. */
function especial() {
  const b = lienzo(0.8);
  poner(b, pasaBajos(tono({ dur: 0.62, frec: subida(180, 1250, 0.55), onda: 'sierra', a: 0.03, r: 0.12, vib: 0.03, vibF: 14 }), 3200), 0, 0.8);
  poner(b, tono({ dur: 0.62, frec: subida(363, 2510, 0.55), onda: 'triangulo', a: 0.08, r: 0.1 }), 0, 0.35);
  [76, 81, 85, 88, 93].forEach((m, i) => poner(b, tono({ dur: 0.22, frec: hz(m), tau: 0.07 }), 0.3 + i * 0.07, 0.55));
  poner(b, pasaAltos(soplo({ dur: 0.6, semilla: 41, a: 0.45, r: 0.12 }), 1800), 0, 0.3);
  return b;
}

/** KO: el mas largo y contundente: impacto subgrave, estallido, dos ecos y una caida de tono. */
function ko() {
  const b = lienzo(1.6);
  const impacto = lienzo(0.55);
  poner(impacto, tono({ dur: 0.55, frec: caida(130, 36, 0.09), tau: 0.2, a: 0.002, r: 0.1 }), 0, 1.3);
  poner(impacto, pasaBajos(soplo({ dur: 0.35, semilla: 53, tau: 0.08 }), 2400), 0, 1.3);
  const seco = saturar(impacto, 2.2);
  poner(b, seco);
  poner(b, pasaBajos(seco, 1200), 0.27, 0.5);
  poner(b, pasaBajos(seco, 600), 0.54, 0.3);
  poner(b, pasaBajos(tono({ dur: 1.45, frec: subida(330, 82, 1.3), onda: 'cuadrada', a: 0.02, r: 0.4, vib: 0.02 }), 900), 0.12, 0.3);
  poner(b, tono({ dur: 1.5, frec: 49, a: 0.05, r: 0.5, tau: 0.8 }), 0.08, 0.5);
  return b;
}

const menu = () => tono({ dur: 0.07, frec: 988, onda: 'triangulo', a: 0.003, r: 0.025, tau: 0.035 });

function confirmar() {
  const b = lienzo(0.26);
  poner(b, tono({ dur: 0.1, frec: hz(76), onda: 'pulso', tau: 0.08 }), 0, 0.6);
  poner(b, tono({ dur: 0.18, frec: hz(83), onda: 'pulso', tau: 0.1, r: 0.05 }), 0.075, 0.7);
  return pasaBajos(b, 5000);
}

function salto() {
  const b = lienzo(0.2);
  poner(b, pasaBajos(tono({ dur: 0.2, frec: subida(230, 620, 0.17), onda: 'cuadrada', a: 0.01, r: 0.07 }), 2200));
  poner(b, pasaAltos(soplo({ dur: 0.1, semilla: 61, a: 0.02, r: 0.05 }), 2500), 0, 0.15);
  return b;
}

/** Campana de inicio de round: dos toques de parciales de campana. */
function campana() {
  const b = lienzo(1.2);
  for (const [seg, dur] of [[0, 0.3], [0.22, 0.98]]) {
    for (const [r, g, tau] of [[1, 1, 0.34], [2.76, 0.55, 0.22], [5.4, 0.3, 0.1], [1.004, 0.6, 0.4]]) {
      poner(b, tono({ dur, frec: 660 * r, tau, a: 0.001, r: 0.06 }), seg, g);
    }
  }
  return b;
}

/** id -> { fn, picoDb, minDur, obligatorio, desc } */
export const SFX = {
  golpe: { fn: golpe, picoDb: -1, minDur: 0.08, obligatorio: true, desc: 'golpe seco y grave' },
  bloqueo: { fn: bloqueo, picoDb: -1, minDur: 0.08, obligatorio: true, desc: 'bloqueo metalico y corto' },
  especial: { fn: especial, picoDb: -1, minDur: 0.4, obligatorio: true, desc: 'ataque especial (barrido ascendente)' },
  ko: { fn: ko, picoDb: -1, minDur: 1, obligatorio: true, desc: 'KO (impacto subgrave con ecos)' },
  menu: { fn: menu, picoDb: -3, minDur: 0.04, obligatorio: true, desc: 'mover el cursor del menu' },
  'golpe-fuerte': { fn: golpeFuerte, picoDb: -1, minDur: 0.2, obligatorio: false, desc: 'golpe fuerte' },
  salto: { fn: salto, picoDb: -8,minDur: 0.1, obligatorio: false, desc: 'salto' },
  confirmar: { fn: confirmar, picoDb: -3, minDur: 0.15, obligatorio: false, desc: 'confirmar en menu' },
  campana: { fn: campana, picoDb: -1.5, minDur: 0.7, obligatorio: false, desc: 'campana de inicio de round' },
};

export function renderSFX(id) {
  const d = SFX[id];
  return { sampleRate: SR, channels: [normalizarPico(d.fn(), lineal(d.picoDb))] };
}
