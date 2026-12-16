// Regla 7 y reglas de audio (M0.3, M0.4): WAV valido, presencia, duracion, silencio, saturacion, niveles de mezcla,
// costura del bucle, efectos obligatorios distintos entre si y secciones distintas en cada pista. Niveles en D-028.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { decodeWAV } from './gen/wav.js';
import { espectro } from './gen/fft.js';
import { db, rms, pico } from './gen/synth.js';

export const SFX_OBLIGATORIOS = { golpe: 0.08, bloqueo: 0.08, especial: 0.4, ko: 1, menu: 0.04 };
export const MUSICA_OBLIGATORIA = { menu: 30, pelea: 45 };
export const LIMITES_AUDIO = {
  frecuenciaMinima: 22050,
  silencioDb: -40, // RMS de todo el archivo por debajo = silencio
  picoSfxDb: -0.5,
  picoMusicaDb: -2.5,
  paridadMusicaDb: 2, // diferencia maxima de RMS entre pistas
  sfxSobreMusicaDb: 5, // RMS de la mejor ventana de 50 ms de cada SFX sobre el RMS de la pista mas fuerte
  bordeDb: -45, // RMS de los primeros y ultimos 100 ms de una pista
  huecoMaxSeg: 0.4, // silencio interno maximo en una pista
  percentilSalto: 0.999,
  distanciaSfx: 0.2,
  distanciaSecciones: 0.12, // secciones con letra distinta
  distanciaVariacion: 0.03, // A frente a A'
  distanciaPeriodo: 0.08, // ningun desfase (entre 2 s y media pista) puede repetir la pista
};

// ---------------------------------------------------------------- medidas
/** RMS de la ventana de 50 ms mas fuerte. */
export function rmsMaxVentana(x, sr, seg = 0.05) {
  const n = Math.min(x.length, Math.round(seg * sr)), paso = Math.max(1, n >> 2);
  let m = 0;
  for (let i = 0; i + n <= x.length; i += paso) m = Math.max(m, rms(x, i, i + n));
  return m;
}

/** Salto entre la ultima y la primera muestra frente al percentil alto de los saltos normales de la pista. */
export function medirBucle(x, sr) {
  const difs = new Float64Array(x.length - 1);
  for (let i = 1; i < x.length; i++) difs[i - 1] = Math.abs(x[i] - x[i - 1]);
  difs.sort();
  const percentil = difs[Math.floor(LIMITES_AUDIO.percentilSalto * (difs.length - 1))];
  const n = Math.round(0.1 * sr), bloque = Math.round(0.05 * sr);
  let hueco = 0, max = 0;
  // silencio mas largo recorriendo el bucle dos veces (un hueco puede cruzar la costura)
  for (let i = 0; i < 2 * x.length; i += bloque) {
    let s = 0;
    for (let k = 0; k < bloque; k++) { const v = x[(i + k) % x.length]; s += v * v; }
    hueco = db(Math.sqrt(s / bloque)) < LIMITES_AUDIO.bordeDb ? hueco + bloque / sr : 0;
    max = Math.max(max, hueco);
  }
  return { salto: Math.abs(x[0] - x[x.length - 1]), percentil, inicioDb: db(rms(x, 0, n)), finDb: db(rms(x, x.length - n)), huecoSeg: max };
}

const BANDAS = 20;
const bandaDe = (f) => Math.max(0, Math.min(BANDAS - 1, Math.floor((Math.log2(f / 40) / Math.log2(11025 / 40)) * BANDAS)));

/** Huella de un efecto: reparto de energia por bandas, reparto de energia en el tiempo (20 ms) y duracion. */
export function huellaSfx(x, sr) {
  const N = 1024, bandas = new Array(BANDAS).fill(0), tiempo = new Array(100).fill(0);
  for (let ini = -N / 2; ini < x.length; ini += N / 2) {
    const p = espectro(x, ini, N);
    for (let i = 1; i < N / 2; i++) bandas[bandaDe((i * sr) / N)] += p[i];
  }
  const paso = Math.round(0.02 * sr);
  for (let i = 0; i < x.length; i++) tiempo[Math.min(99, Math.floor(i / paso))] += x[i] * x[i];
  const unidad = (v) => { const s = v.reduce((a, b) => a + b, 0) || 1; return v.map((e) => e / s); };
  return { bandas: unidad(bandas), tiempo: unidad(tiempo), dur: x.length / sr };
}

const variacionTotal = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / 2;

/** 0 = mismo sonido (aunque cambie el volumen). 60 % espectro, 25 % envolvente, 15 % duracion. */
export function distanciaSfx(a, b) {
  return 0.6 * variacionTotal(a.bandas, b.bandas) + 0.25 * variacionTotal(a.tiempo, b.tiempo)
    + 0.15 * Math.min(1, Math.abs(Math.log2(a.dur / b.dur)) / 3);
}

/** Cromagrama + bandas por ventana de 4096 muestras (salto 2048), normalizados. Circular. */
export function rasgosPista(x, sr) {
  const N = 4096, H = 2048, out = [];
  const seg = new Float64Array(N);
  for (let ini = 0; ini < x.length; ini += H) {
    for (let i = 0; i < N; i++) seg[i] = x[(ini + i) % x.length];
    const p = espectro(seg, 0, N);
    const croma = new Array(12).fill(0), bandas = new Array(8).fill(0);
    for (let i = 1; i < N / 2; i++) {
      const f = (i * sr) / N, a = Math.sqrt(p[i]);
      if (f >= 80 && f <= 2000) croma[((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12] += a;
      if (f >= 40) bandas[Math.min(7, Math.floor((Math.log2(f / 40) / Math.log2(11025 / 40)) * 8))] += a;
    }
    const norma = (v) => { const s = Math.hypot(...v) || 1; return v.map((e) => e / s / Math.SQRT2); };
    out.push([...norma(croma), ...norma(bandas)]);
  }
  return { rasgos: out, salto: H / sr };
}

const distCoseno = (a, b) => 1 - a.reduce((s, v, i) => s + v * b[i], 0);

/** Distancia media ventana a ventana entre dos tramos {inicio, fin} (segundos) alineados desde su comienzo. */
export function distanciaTramos({ rasgos, salto }, a, b) {
  const i = Math.round(a.inicio / salto), j = Math.round(b.inicio / salto);
  const n = Math.floor(Math.min(a.fin - a.inicio, b.fin - b.inicio) / salto) - 1;
  let s = 0;
  for (let k = 0; k < n; k++) s += distCoseno(rasgos[i + k], rasgos[j + k]);
  return s / Math.max(1, n);
}

/** Desfase (entre `minSeg` y media pista) en el que la pista mas se parece a si misma. */
export function periodoMasParecido({ rasgos, salto }, minSeg = 2) {
  const n = rasgos.length;
  let mejor = { distancia: Infinity, seg: 0 };
  for (let l = Math.ceil(minSeg / salto); l <= n / 2; l++) {
    let s = 0;
    for (let k = 0; k < n; k++) s += distCoseno(rasgos[k], rasgos[(k + l) % n]);
    if (s / n < mejor.distancia) mejor = { distancia: s / n, seg: l * salto };
  }
  return mejor;
}

// ---------------------------------------------------------------- analisis con cache por contenido
const cache = new Map();
export function analizar(buf, tipo) {
  const clave = `${tipo}:${crypto.createHash('sha1').update(buf).digest('base64')}`;
  let a = cache.get(clave);
  if (a) return a;
  const w = decodeWAV(buf);
  // mezcla a mono para las medidas; el pico y los recortes se miden por canal
  const x = w.numChannels === 1 ? w.channels[0] : w.channels[0].map((v, i) => (v + w.channels[1][i]) / 2);
  let recorte = 0;
  for (const c of w.channels) {
    let n = 0;
    for (const v of c) { n = Math.abs(v) >= 0.9999 ? n + 1 : 0; recorte = Math.max(recorte, n); }
  }
  a = {
    sampleRate: w.sampleRate, canales: w.numChannels, dur: w.duracion,
    picoDb: db(Math.max(...w.channels.map(pico))), rmsDb: db(rms(x)), rms50Db: db(rmsMaxVentana(x, w.sampleRate)), recorte,
  };
  if (tipo === 'sfx') a.huella = huellaSfx(x, w.sampleRate);
  else if (x.length >= w.sampleRate * 4) {
    a.bucle = medirBucle(x, w.sampleRate);
    a.rasgos = rasgosPista(x, w.sampleRate);
    a.periodo = periodoMasParecido(a.rasgos);
  }
  cache.set(clave, a);
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  return a;
}

// ---------------------------------------------------------------- reglas
export function validarAudio({ dirAssets, manifest, err, info }) {
  const L = LIMITES_AUDIO;
  const audio = manifest.audio || {};
  const res = { sfx: {}, music: {}, distancias: [], secciones: {} };
  const faltanS = Object.keys(SFX_OBLIGATORIOS).filter((id) => !audio.sfx?.[id]);
  const faltanM = Object.keys(MUSICA_OBLIGATORIA).filter((id) => !audio.music?.[id]);
  if (faltanS.length) err(1, `faltan SFX obligatorios: ${faltanS.join(', ')}`);
  if (faltanM.length) err(1, `falta musica obligatoria: ${faltanM.join(', ')}`);

  for (const [tipo, grupo, minimos] of [['sfx', audio.sfx, SFX_OBLIGATORIOS], ['music', audio.music, MUSICA_OBLIGATORIA]]) {
    for (const [id, def] of Object.entries(grupo || {})) {
      const donde = `${tipo}/${id}`, ruta = path.join(dirAssets, def.file || '');
      if (!def.file || !fs.existsSync(ruta)) { err(7, `${donde}: no existe el archivo ${def.file}`); continue; }
      let a;
      try { a = analizar(fs.readFileSync(ruta), tipo); } catch (e) { err(7, `${donde}: ${e.message}`); continue; }
      res[tipo][id] = a;
      const min = Math.max(minimos[id] || 0, def.minDur || 0);
      if (a.sampleRate < L.frecuenciaMinima) err(7, `${donde}: frecuencia de muestreo ${a.sampleRate} Hz < ${L.frecuenciaMinima}`);
      if (a.dur < min) err(7, `${donde}: dura ${a.dur.toFixed(2)} s (minimo ${min} s)`);
      if (a.rmsDb < L.silencioDb) err(7, `${donde}: silencio (RMS ${a.rmsDb.toFixed(1)} dBFS)`);
      const techo = tipo === 'sfx' ? L.picoSfxDb : L.picoMusicaDb;
      if (a.recorte >= 3 || a.picoDb > techo) err('saturacion', `${donde}: pico ${a.picoDb.toFixed(2)} dBFS (maximo ${techo}), ${a.recorte} muestras seguidas a fondo de escala`);
    }
  }

  // ---- mezcla: pistas parejas y efectos por encima de la musica
  const pistas = Object.entries(res.music);
  if (pistas.length) {
    const niveles = pistas.map(([, a]) => a.rmsDb), fuerte = Math.max(...niveles);
    if (fuerte - Math.min(...niveles) > L.paridadMusicaDb) err('mezcla', `las pistas difieren ${(fuerte - Math.min(...niveles)).toFixed(1)} dB de RMS (maximo ${L.paridadMusicaDb})`);
    for (const [id, a] of Object.entries(res.sfx)) {
      if (a.rms50Db < fuerte + L.sfxSobreMusicaDb) err('mezcla', `sfx/${id}: no sobresale de la musica (${a.rms50Db.toFixed(1)} dBFS, se necesitan ${(fuerte + L.sfxSobreMusicaDb).toFixed(1)})`);
    }
  }

  // ---- efectos obligatorios distintos entre si
  const ids = Object.keys(SFX_OBLIGATORIOS).filter((id) => res.sfx[id]);
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const d = distanciaSfx(res.sfx[ids[i]].huella, res.sfx[ids[j]].huella);
      res.distancias.push([ids[i], ids[j], d]);
      if (d < L.distanciaSfx) err('distincion', `sfx ${ids[i]} y ${ids[j]} suenan casi igual (distancia ${d.toFixed(3)}, minimo ${L.distanciaSfx})`);
    }
  }
  if (res.distancias.length) info.push(`audio: ${res.distancias.length} pares de SFX obligatorios; distancia minima ${Math.min(...res.distancias.map((d) => d[2])).toFixed(3)} (umbral ${L.distanciaSfx})`);

  // ---- bucle y secciones de cada pista
  for (const [id, a] of pistas) {
    if (!a.bucle) continue;
    const b = a.bucle;
    if (b.salto > b.percentil) err('bucle', `music/${id}: salto de ${b.salto.toFixed(4)} entre la ultima y la primera muestra (percentil ${L.percentilSalto * 100} de la pista: ${b.percentil.toFixed(4)})`);
    if (b.inicioDb < L.bordeDb || b.finDb < L.bordeDb) err('bucle', `music/${id}: silencio en el borde del bucle (inicio ${b.inicioDb.toFixed(1)}, fin ${b.finDb.toFixed(1)} dBFS)`);
    if (b.huecoSeg > L.huecoMaxSeg) err('bucle', `music/${id}: hueco de silencio de ${b.huecoSeg.toFixed(2)} s`);

    const secs = audio.music[id].secciones || [];
    if (new Set(secs.map((s) => s.nombre)).size < 2) err('secciones', `music/${id}: el manifest declara menos de 2 secciones distintas`);
    else if (secs.some((s) => !(s.fin > s.inicio) || s.fin > a.dur + 0.01)) err('secciones', `music/${id}: limites de seccion fuera de la pista`);
    else {
      const pares = (res.secciones[id] = []);
      for (let i = 0; i < secs.length; i++) {
        for (let j = i + 1; j < secs.length; j++) {
          const d = distanciaTramos(a.rasgos, secs[i], secs[j]);
          const variacion = secs[i].nombre.replace(/'/g, '') === secs[j].nombre.replace(/'/g, '');
          const min = variacion ? L.distanciaVariacion : L.distanciaSecciones;
          pares.push([secs[i].nombre, secs[j].nombre, d, min]);
          if (d < min) err('secciones', `music/${id}: las secciones ${secs[i].nombre} y ${secs[j].nombre} son casi iguales (${d.toFixed(3)} < ${min})`);
        }
      }
      info.push(`audio: ${id}: distancias entre secciones ${pares.map(([x, y, d]) => `${x}-${y} ${d.toFixed(3)}`).join(', ')}`);
    }
    if (a.periodo.distancia < L.distanciaPeriodo) err('secciones', `music/${id}: patron que se repite cada ${a.periodo.seg.toFixed(1)} s (distancia ${a.periodo.distancia.toFixed(3)} < ${L.distanciaPeriodo})`);
    info.push(`audio: ${id}: ${a.dur.toFixed(2)} s, salto de bucle ${b.salto.toFixed(4)} (limite ${b.percentil.toFixed(4)}); desfase mas parecido ${a.periodo.seg.toFixed(1)} s (${a.periodo.distancia.toFixed(3)})`);
  }
  return res;
}
