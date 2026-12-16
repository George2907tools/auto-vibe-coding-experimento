// Dos pistas originales (CC0): "menu" (tranquila, intriga) y "pelea" (rapida). Secuenciador de compases 4/4 en
// semicorcheas. Se renderizan en forma circular: las colas de las ultimas notas suenan al principio del bucle.
import { SR, hz, tono, soplo, pasaBajos, pasaAltos, mezclar, muestras, normalizarRMS, lineal } from './synth.js';

export const RMS_MUSICA_DB = -20;
export const PICO_MUSICA_DB = -3;

const NOTAS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  if (!m) throw new Error(`nota invalida: ${n}`);
  return 12 * (Number(m[3]) + 1) + NOTAS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

/** "D5:4 -:2 F5:10" -> [{paso, nota, dur}] (16 pasos por compas). */
export function compas(texto) {
  let paso = 0;
  const out = [];
  for (const parte of texto.trim().split(/\s+/)) {
    const [n, d] = parte.split(':');
    if (n !== '-') out.push({ paso, nota: midi(n), dur: Number(d) });
    paso += Number(d);
  }
  if (paso !== 16) throw new Error(`compas de ${paso} pasos (deben ser 16): ${texto}`);
  return out;
}

const ACORDES = {
  Dm: ['D3', 'F3', 'A3'], Bb: ['Bb2', 'D3', 'F3'], Gm: ['G2', 'Bb2', 'D3'], A: ['A2', 'C#3', 'E3'],
  F: ['F3', 'A3', 'C4'], C: ['C3', 'E3', 'G3'], A7: ['A2', 'C#3', 'G3'], Asus: ['A2', 'D3', 'E3'],
  Em: ['E3', 'G3', 'B3'], D: ['D3', 'F#3', 'A3'], Am: ['A2', 'C3', 'E3'], B7: ['B2', 'D#3', 'A3'], G: ['G2', 'B2', 'D3'],
};

// ---------------------------------------------------------------- instrumentos
const voz = {
  campanita(nota, dur) {
    const a = tono({ dur: dur + 0.5, frec: hz(nota), a: 0.012, r: 0.45, tau: 0.9, vib: 0.006 });
    const b = tono({ dur: dur + 0.5, frec: hz(nota) * 3.003, a: 0.004, r: 0.2, tau: 0.16, vol: 0.22 });
    const c = tono({ dur: dur + 0.5, frec: hz(nota) * 2, a: 0.02, r: 0.4, tau: 0.5, vol: 0.18 });
    return a.map((v, i) => v + b[i] + c[i]);
  },
  colchon(nota, dur) {
    const a = tono({ dur: dur + 0.35, frec: hz(nota) * 0.997, onda: 'triangulo', a: 0.45, r: 0.6 });
    const b = tono({ dur: dur + 0.35, frec: hz(nota) * 1.004, onda: 'sierra', a: 0.6, r: 0.6, vol: 0.35 });
    return pasaBajos(a.map((v, i) => v + b[i]), 1100);
  },
  pizz: (nota) => pasaBajos(tono({ dur: 0.34, frec: hz(nota), onda: 'triangulo', tau: 0.11, a: 0.003 }), 2600),
  bajoSuave: (nota, dur) => tono({ dur: dur + 0.08, frec: hz(nota), onda: 'triangulo', a: 0.02, r: 0.1, tau: 1.4 }),
  bajo(nota, dur) {
    const a = tono({ dur, frec: hz(nota), onda: 'cuadrada', a: 0.003, r: 0.015, tau: 0.25, vol: 0.55 });
    const b = tono({ dur, frec: hz(nota), onda: 'triangulo', a: 0.003, r: 0.015 });
    return pasaBajos(a.map((v, i) => v + b[i]), 900);
  },
  solista: (nota, dur) => pasaBajos(tono({ dur: dur + 0.03, frec: hz(nota), onda: 'pulso', a: 0.006, r: 0.04, tau: 0.9, vib: 0.008 }), 4200),
  sierraLead(nota, dur) {
    const a = tono({ dur: dur + 0.04, frec: hz(nota), onda: 'sierra', a: 0.008, r: 0.05, vib: 0.01 });
    const b = tono({ dur: dur + 0.04, frec: hz(nota) * 1.006, onda: 'cuadrada', a: 0.008, r: 0.05, vol: 0.45 });
    return pasaBajos(a.map((v, i) => v + b[i]), 3200);
  },
  puas: (nota) => pasaBajos(tono({ dur: 0.09, frec: hz(nota), onda: 'cuadrada', a: 0.002, r: 0.02, tau: 0.05 }), 3000),
};

const bateria = {
  bombo: () => tono({ dur: 0.16, frec: (t) => 48 + 110 * Math.exp(-t / 0.022), tau: 0.07, a: 0.001, r: 0.03 }),
  caja: () => {
    const n = pasaAltos(soplo({ dur: 0.14, semilla: 101, tau: 0.04 }), 900);
    const c = tono({ dur: 0.14, frec: 190, tau: 0.035, a: 0.001 });
    return n.map((v, i) => v * 0.8 + c[i] * 0.6);
  },
  plato: () => pasaAltos(soplo({ dur: 0.04, semilla: 103, tau: 0.01 }), 6000),
  abierto: () => pasaAltos(soplo({ dur: 0.2, semilla: 107, tau: 0.07 }), 5000),
  tom: () => tono({ dur: 0.18, frec: (t) => 95 + 70 * Math.exp(-t / 0.04), tau: 0.08, a: 0.001 }),
  choque: () => pasaAltos(soplo({ dur: 0.9, semilla: 109, tau: 0.25, r: 0.1 }), 3500),
  escobilla: () => pasaAltos(pasaBajos(soplo({ dur: 0.18, semilla: 113, a: 0.03, tau: 0.06 }), 5000), 1800),
  aro: () => tono({ dur: 0.05, frec: 1320, tau: 0.012, a: 0.001 }),
};

// ---------------------------------------------------------------- pistas
// Cada seccion: acordes (uno por compas) y melodia (un string por compas).
const MENU = {
  bpm: 84, tonalidad: 'Re menor', estructura: "A-B-A'-C",
  secciones: [
    { nombre: 'A', acordes: ['Dm', 'Bb', 'Gm', 'A'], melodia: [
      'A4:6 D5:2 -:2 F5:4 E5:2', 'D5:8 -:4 A4:2 C5:2', 'Bb4:6 D5:2 G5:4 -:4', 'E5:10 -:2 C#5:4'] },
    { nombre: 'B', acordes: ['F', 'C', 'Gm', 'A7'], melodia: [
      'C5:3 F5:3 A5:6 G5:4', 'E5:6 G5:2 C5:8', 'D5:3 G5:3 Bb5:4 A5:2 G5:4', 'A5:4 G5:4 E5:4 -:4'] },
    { nombre: "A'", acordes: ['Dm', 'Bb', 'Gm', 'Asus'], melodia: [
      'A4:4 C5:2 D5:2 E5:2 F5:4 A5:2', 'F5:6 D5:2 -:4 Bb4:2 D5:2', 'G5:4 D5:2 Bb4:2 C5:4 D5:4', 'D5:8 E5:8'] },
    { nombre: 'C', acordes: ['Bb', 'C', 'Dm', 'A'], melodia: [
      'F5:12 -:4', 'G5:8 E5:8', '-:4 D5:2 F5:2 E5:2 C5:2 D5:4', 'C#5:8 -:8'] },
  ],
};

const PELEA = {
  bpm: 150, tonalidad: 'Mi menor', estructura: "A-B-A'-C",
  secciones: [
    { nombre: 'A', acordes: ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'Am', 'B7'], melodia: [
      'E5:2 E5:2 -:2 B4:2 G5:4 F#5:2 E5:2', 'D5:2 E5:4 -:2 B4:2 D5:2 E5:4', 'G5:3 E5:3 C5:2 E5:2 G5:2 A5:4', 'A5:3 F#5:3 D5:2 -:2 F#5:2 A5:4',
      'B5:4 G5:2 E5:2 -:2 G5:2 B5:4', 'A5:2 G5:2 E5:4 D5:2 E5:2 G5:4', 'A5:6 E5:2 C5:2 E5:2 A5:4', 'F#5:4 D#5:4 A5:4 B5:4'] },
    { nombre: 'B', acordes: ['Am', 'Am', 'Em', 'Em', 'C', 'D', 'B7', 'B7'], melodia: [
      'C6:8 B5:4 A5:4', 'E5:12 -:2 A5:2', 'B5:8 G5:4 E5:4', 'G5:6 F#5:2 E5:8',
      'E5:4 G5:4 C6:8', 'D6:6 C6:2 A5:4 F#5:4', 'D#5:4 F#5:4 B5:8', 'A5:4 F#5:4 D#5:2 -:2 B4:2 D#5:2'] },
    { nombre: "A'", acordes: ['Em', 'G', 'C', 'D', 'Em', 'G', 'Am', 'B7'], melodia: [
      'E5:1 F#5:1 G5:2 B5:2 -:2 G5:2 B5:2 E6:4', 'D6:2 B5:2 G5:2 -:2 D5:2 G5:2 B5:4', 'C6:3 B5:3 G5:2 E5:2 G5:2 C6:4', 'D6:2 A5:2 F#5:4 A5:2 D6:2 F#6:4',
      'E6:4 B5:4 -:2 E5:2 G5:2 B5:2', 'D6:6 B5:2 G5:4 B5:4', 'C6:2 A5:2 E5:2 A5:2 C6:2 A5:2 E6:4', 'D#6:4 B5:4 F#5:4 D#5:4'] },
    { nombre: 'C', acordes: ['C', 'C', 'D', 'D', 'Em', 'Am', 'B7', 'B7'], melodia: [
      '-:16', '-:8 G4:2 C5:2 E5:4', 'F#5:16', '-:8 A4:2 D5:2 F#5:4',
      'G5:4 -:4 E5:4 -:4', 'A5:4 -:4 C6:4 -:4', 'B5:2 -:2 B5:2 -:2 B5:2 -:2 D#6:4', 'F#6:8 -:2 B4:2 D#5:2 F#5:2'] },
  ],
};

export const PISTAS = { menu: MENU, pelea: PELEA };

/** Compas del menu: colchon, pizzicato en arpegio, bajo y percusion discreta. */
function compasMenu(poner, sec, k, ac, paso) {
  const [f, t, q] = ac.map(midi);
  const s = sec.nombre;
  for (const n of [f, t, q]) poner(voz.colchon(n + 12, 16 * paso), 0, 0.11);
  const figuras = {
    A: [[2, f], [6, q], [10, t], [14, q]],
    B: [[0, f], [3, t], [6, q], [8, f + 12], [11, q], [14, t]],
    "A'": [[2, q], [5, t], [8, f], [10, t], [13, q], [15, t + 12]],
    C: [[4, q], [12, f + 12]],
  };
  for (const [p, n] of figuras[s]) poner(voz.pizz(n + 12), p, 0.3);
  if (s === 'C') poner(voz.bajoSuave(f - 12, 16 * paso), 0, 0.55);
  else {
    poner(voz.bajoSuave(f - 12, 7 * paso), 0, 0.55);
    poner(voz.bajoSuave(f - 12, 3 * paso), 8, 0.4);
    poner(voz.bajoSuave((s === 'B' ? t : q) - 12, 4 * paso), 11, 0.4);
  }
  poner(bateria.bombo(), 0, 0.28);
  if (s !== 'C') { poner(bateria.aro(), 8, 0.1); for (const p of [4, 12]) poner(bateria.escobilla(), p, 0.22); }
  if (s === 'B' || s === "A'") for (const p of [2, 6, 10, 14]) poner(bateria.plato(), p, 0.07);
  if (s === 'B') poner(bateria.bombo(), 10, 0.18);
  if (s === 'C') {
    poner(bateria.escobilla(), 8, 0.18);
    if (k === 3) [10, 12, 13, 14, 15].forEach((p, i) => poner(bateria.tom(), p, 0.08 + i * 0.03));
  }
}

/** Compas de pelea: bajo en corcheas, arpegio o golpes de acorde y bateria. */
function compasPelea(poner, sec, k, ac, paso) {
  const [f, t, q] = ac.map(midi);
  const s = sec.nombre, raiz = f >= 48 ? f - 12 : f;
  const bajos = {
    A: [0, 0, 12, 0, 0, 7, 12, 7], B: [0, null, 0, 12, null, 0, 7, 10], "A'": [0, 12, 0, 12, 7, 12, 10, 12],
    C: k < 4 ? [0, null, null, 0, null, null, 0, null] : [0, 0, 0, 0, 12, 12, 7, 7],
  };
  bajos[s].forEach((d, i) => { if (d !== null) poner(voz.bajo(raiz + d, 2 * paso * 0.92), i * 2, 0.4); });
  if (s === 'B') {
    for (const p of [0, 6, 10]) for (const n of [f, t, q]) poner(voz.solista(n + 12, 2 * paso), p, 0.07);
  } else if (s !== 'C' || k >= 4) {
    const orden = s === 'A' ? [f, t, q, t] : [q, f + 12, t + 12, f + 12];
    for (let p = 0; p < 16; p += s === 'A' ? 2 : 1) poner(voz.puas(orden[(s === 'A' ? p / 2 : p) % 4] + 12), p, s === 'A' ? 0.13 : 0.09);
  } else for (const n of [f, t, q]) poner(voz.colchon(n + 12, 16 * paso), 0, 0.14);

  const medio = s === 'C' && k < 4;
  for (const p of medio ? [0, 10] : s === 'B' ? [0, 6, 8] : [0, 8, 11]) poner(bateria.bombo(), p, 0.65);
  for (const p of medio ? [8] : [4, 12]) poner(bateria.caja(), p, 0.36);
  if (!medio) for (let p = 0; p < 16; p += s === 'A' ? 2 : 1) poner(bateria.plato(), p, p % 4 === 2 ? 0.2 : 0.11);
  if (s === 'B') for (const p of [2, 14]) poner(bateria.abierto(), p, 0.12);
  if (k === 0) poner(bateria.choque(), 0, 0.2);
  if (k === sec.acordes.length - 1) [10, 11, 12, 13, 14, 15].forEach((p, i) => poner(i % 2 ? bateria.caja() : bateria.tom(), p, 0.2 + i * 0.04));
}

/** Renderiza una pista. Devuelve { sampleRate, channels, bpm, tonalidad, estructura, secciones:[{nombre,inicio,fin}] }. */
export function renderPista(id) {
  const def = PISTAS[id];
  const paso = 60 / def.bpm / 4; // segundos por semicorchea
  const compases = def.secciones.reduce((n, s) => n + s.acordes.length, 0);
  let buf = new Float64Array(muestras(compases * 16 * paso));
  const secciones = [];
  let c0 = 0;
  for (const sec of def.secciones) {
    if (sec.melodia.length !== sec.acordes.length) throw new Error(`${id}/${sec.nombre}: melodia y acordes de distinta longitud`);
    secciones.push({ nombre: sec.nombre, inicio: c0 * 16 * paso, fin: (c0 + sec.acordes.length) * 16 * paso });
    sec.acordes.forEach((ac, k) => {
      const base = (c0 + k) * 16;
      const poner = (senal, p, gan) => mezclar(buf, senal, muestras((base + p) * paso), gan, true);
      (id === 'menu' ? compasMenu : compasPelea)(poner, sec, k, ACORDES[ac], paso);
      for (const n of compas(sec.melodia[k])) {
        if (id === 'menu') poner(voz.campanita(n.nota, n.dur * paso), n.paso, 0.3);
        else poner((sec.nombre === 'B' ? voz.sierraLead : voz.solista)(n.nota, n.dur * paso * 0.95), n.paso, sec.nombre === 'B' ? 0.24 : 0.26);
      }
    });
    c0 += sec.acordes.length;
  }
  if (id === 'menu') {
    // eco circular (corchea con puntillo y blanca con puntillo): tambien envuelve el bucle
    const eco = pasaBajos(buf.slice(), 1800);
    mezclar(buf, eco, muestras(6 * paso), 0.22, true);
    mezclar(buf, eco, muestras(12 * paso), 0.09, true);
  }
  buf = normalizarRMS(buf, lineal(RMS_MUSICA_DB), lineal(PICO_MUSICA_DB));
  return { sampleRate: SR, channels: [buf], bpm: def.bpm, tonalidad: def.tonalidad, estructura: def.estructura, secciones };
}
