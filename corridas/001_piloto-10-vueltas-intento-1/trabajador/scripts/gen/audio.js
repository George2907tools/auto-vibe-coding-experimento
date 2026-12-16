// Genera todos los WAV y la seccion `audio` del manifest.
import { encodeWAV } from './wav.js';
import { SFX, renderSFX } from './sfx.js';
import { PISTAS, renderPista } from './music.js';

export const MIN_DUR_MUSICA = { menu: 30, pelea: 45 };
const r3 = (v) => Math.round(v * 1000) / 1000;

export function generarAudio() {
  const archivos = [], audio = { sfx: {}, music: {} };
  for (const [id, d] of Object.entries(SFX)) {
    const rel = `sfx/${id}.wav`;
    archivos.push([rel, encodeWAV(renderSFX(id))]);
    audio.sfx[id] = { file: rel, minDur: d.minDur };
  }
  for (const id of Object.keys(PISTAS)) {
    const rel = `music/${id}.wav`, p = renderPista(id);
    archivos.push([rel, encodeWAV(p)]);
    audio.music[id] = {
      file: rel, minDur: MIN_DUR_MUSICA[id], loop: true, bpm: p.bpm, tonalidad: p.tonalidad, estructura: p.estructura,
      secciones: p.secciones.map((s) => ({ nombre: s.nombre, inicio: r3(s.inicio), fin: r3(s.fin) })),
    };
  }
  return { archivos, audio };
}
