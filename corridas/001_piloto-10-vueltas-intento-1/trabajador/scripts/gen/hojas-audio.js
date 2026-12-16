// Evidencia visual del audio: forma de onda y espectrograma de cada WAV (1600 px de ancho).
import fs from 'node:fs';
import path from 'node:path';
import { Lienzo } from './hojas.js';
import { decodeWAV } from './wav.js';
import { espectro } from './fft.js';
import { db, pico, rms } from './synth.js';

const ANCHO = 1600, MARGEN = 40, UTIL = ANCHO - MARGEN - 10;
const FONDO = [18, 20, 30], TEXTO = [255, 232, 140], GRIS = [120, 126, 150], ONDA = [90, 160, 235], FUERTE = [200, 240, 255];
const COLORES_SEC = { A: [42, 46, 74], B: [66, 44, 70], C: [40, 66, 56] };
const MAPA = [[0, 0, 0, 8], [0.3, 48, 14, 92], [0.55, 150, 34, 100], [0.78, 236, 100, 40], [1, 255, 248, 190]];

function color(v) {
  for (let i = 1; i < MAPA.length; i++) {
    if (v <= MAPA[i][0]) {
      const [a, ...ca] = MAPA[i - 1], [b, ...cb] = MAPA[i], t = Math.max(0, (v - a) / (b - a));
      return ca.map((c, k) => Math.round(c + (cb[k] - c) * t));
    }
  }
  return MAPA.at(-1).slice(1);
}

function cargar(dirAssets, audio) {
  const lista = [];
  for (const [tipo, grupo] of [['music', audio.music], ['sfx', audio.sfx]]) {
    for (const [id, def] of Object.entries(grupo)) {
      const w = decodeWAV(fs.readFileSync(path.join(dirAssets, def.file)));
      lista.push({ tipo, id, def, x: w.channels[0], sr: w.sampleRate, dur: w.duracion });
    }
  }
  return lista;
}

/** Pistas a todo lo ancho; efectos en rejilla de 3 columnas (misma escala de tiempo entre si). */
function disposicion(lista, altoPista, altoSfx) {
  const musica = lista.filter((e) => e.tipo === 'music'), sfx = lista.filter((e) => e.tipo === 'sfx');
  const celdas = musica.map((e, i) => ({ e, x: MARGEN, y: 24 + i * (altoPista + 34), w: UTIL, h: altoPista, seg: e.dur }));
  const y0 = 24 + musica.length * (altoPista + 34) + 8;
  const w = Math.floor((ANCHO - 3 * MARGEN - 10) / 3), segMax = Math.max(...sfx.map((e) => e.dur));
  sfx.forEach((e, i) => celdas.push({ e, x: MARGEN + (i % 3) * (w + MARGEN), y: y0 + Math.floor(i / 3) * (altoSfx + 34), w, h: altoSfx, seg: segMax }));
  return { celdas, alto: y0 + Math.ceil(sfx.length / 3) * (altoSfx + 34) };
}

const titulo = (e) => `${e.tipo}/${e.id}  ${e.dur.toFixed(2)} s  pico ${db(pico(e.x)).toFixed(1)} dB  rms ${db(rms(e.x)).toFixed(1)} dB`
  + (e.tipo === 'music' ? `  ${e.def.bpm} bpm  ${e.def.tonalidad}  ${e.def.estructura.replaceAll("'", '2')}  (A2 = VARIACION DE A)` : '');

function formas(lista) {
  const { celdas, alto } = disposicion(lista, 190, 120);
  const L = new Lienzo(ANCHO, alto, FONDO);
  for (const { e, x, y, w, h, seg } of celdas) {
    L.texto(x, y - 12, titulo(e), TEXTO);
    const medio = y + Math.floor(h / 2), px = (t) => x + Math.min(w - 1, Math.round((t / seg) * (w - 1)));
    L.rect(x, y, w, h, [28, 31, 46]);
    for (const s of e.def.secciones || []) L.rect(px(s.inicio), y, px(s.fin) - px(s.inicio), h, COLORES_SEC[s.nombre[0]]);
    for (const nivel of [1, -1]) L.rect(x, medio - nivel * Math.floor(h / 2 - 1), w, 1, [130, 70, 80]); // 0 dBFS
    L.rect(x, medio, w, 1, GRIS);
    const k = h / 2 - 1;
    for (let c = 0; c < w; c++) {
      const a = Math.floor((c / w) * seg * e.sr), b = Math.max(a + 1, Math.min(e.x.length, Math.floor(((c + 1) / w) * seg * e.sr)));
      if (a >= e.x.length) break;
      let min = 0, max = 0;
      for (let i = a; i < b; i++) { if (e.x[i] < min) min = e.x[i]; if (e.x[i] > max) max = e.x[i]; }
      L.rect(x + c, medio - Math.round(max * k), 1, Math.max(1, Math.round((max - min) * k)), ONDA);
      const r = rms(e.x, a, b);
      L.rect(x + c, medio - Math.round(r * k), 1, Math.max(1, Math.round(2 * r * k)), FUERTE);
    }
    for (const s of e.def.secciones || []) {
      L.rect(px(s.inicio), y, 1, h, TEXTO);
      L.texto(px(s.inicio) + 5, y + 4, s.nombre.replace("'", '2'), TEXTO, 2);
    }
    for (let t = 0; t <= seg + 1e-6; t += seg > 5 ? 5 : 0.25) L.texto(px(t) - 3, y + h + 3, seg > 5 ? String(Math.round(t)) : t.toFixed(2), GRIS);
  }
  return L;
}

function espectros(lista) {
  const { celdas, alto } = disposicion(lista, 220, 170);
  const L = new Lienzo(ANCHO, alto, FONDO);
  const N = 1024;
  for (const { e, x, y, w, h, seg } of celdas) {
    L.texto(x, y - 12, titulo(e), TEXTO);
    L.rect(x, y, w, h, [0, 0, 8]);
    for (let c = 0; c < w; c++) {
      const centro = Math.floor(((c + 0.5) / w) * seg * e.sr);
      if (centro >= e.x.length) break;
      const p = espectro(e.x, centro - N / 2, N);
      for (let j = 0; j < h; j++) {
        // frecuencia logaritmica de 40 Hz (abajo) a 11025 Hz (arriba); maximo de los bins de la fila
        const f = (k) => 40 * (11025 / 40) ** (k / h);
        const b0 = Math.floor((f(j) * N) / e.sr), b1 = Math.max(b0 + 1, Math.ceil((f(j + 1) * N) / e.sr));
        let m = 0;
        for (let b = b0; b < b1 && b < N / 2; b++) m = Math.max(m, p[b]);
        const d = 10 * Math.log10(m / (N / 4) ** 2 + 1e-12);
        L.px(x + c, y + h - 1 - j, color(Math.max(0, Math.min(1, (d + 75) / 70))));
      }
    }
    for (const s of e.def.secciones || []) {
      const px = x + Math.round((s.inicio / seg) * (w - 1));
      for (let j = 0; j < h; j += 4) L.rect(px, y + j, 1, 2, [255, 255, 255]);
      L.texto(px + 5, y + 4, s.nombre.replace("'", '2'), [255, 255, 255], 2);
    }
    for (const f of [100, 1000, 8000]) {
      const j = Math.round((h * Math.log(f / 40)) / Math.log(11025 / 40));
      L.rect(x - 4, y + h - 1 - j, 4, 1, GRIS);
      L.texto(x - 30, y + h - 4 - j, f >= 1000 ? `${f / 1000}K` : String(f), GRIS);
    }
    for (let t = 0; t <= seg + 1e-6; t += seg > 5 ? 5 : 0.25) {
      L.texto(x + Math.min(w - 1, Math.round((t / seg) * (w - 1))) - 3, y + h + 3, seg > 5 ? String(Math.round(t)) : t.toFixed(2), GRIS);
    }
  }
  return L;
}

export function generarEvidenciaAudio(dirAssets, audio, dir) {
  const lista = cargar(dirAssets, audio);
  fs.mkdirSync(dir, { recursive: true });
  return [['audio-formas.png', formas], ['audio-espectros.png', espectros]].map(([nombre, fn]) => {
    const ruta = path.join(dir, nombre);
    fs.writeFileSync(ruta, fn(lista).png());
    return ruta;
  });
}
