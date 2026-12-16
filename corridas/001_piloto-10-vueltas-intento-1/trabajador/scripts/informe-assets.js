// Informes de evidencia: evidencia/t05-audio.txt y evidencia/t06-creditos.txt. Uso: node scripts/informe-assets.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarAudio, LIMITES_AUDIO } from './validar-audio.js';
import { validarCreditos } from './validar-creditos.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dirAssets = path.join(raiz, 'assets');
const manifest = JSON.parse(fs.readFileSync(path.join(dirAssets, 'manifest.json'), 'utf8'));
const f = (v, n = 1) => v.toFixed(n);
const guardar = (nombre, lineas) => {
  fs.writeFileSync(path.join(raiz, 'evidencia', nombre), lineas.join('\n') + '\n');
  console.log('escrito evidencia/' + nombre);
};

const errores = [];
const err = (r, t) => errores.push(`[regla ${r}] ${t}`);
const res = validarAudio({ dirAssets, manifest, err, info: [] });
const out = ['AUDIO (T-05): PCM 16 bit mono 22050 Hz. rms50 = RMS de la ventana de 50 ms mas fuerte. dBFS.', ''];
for (const [tipo, grupo] of [['sfx', res.sfx], ['music', res.music]]) {
  for (const [id, a] of Object.entries(grupo)) {
    out.push(`${tipo}/${id}.wav: ${f(a.dur, 2)} s, ${a.sampleRate} Hz, pico ${f(a.picoDb)}, rms ${f(a.rmsDb)}, rms50 ${f(a.rms50Db)}, `
      + `${fs.statSync(path.join(dirAssets, manifest.audio[tipo][id].file)).size} bytes`);
  }
}
out.push('', `DISTANCIA ENTRE SFX OBLIGATORIOS (0 = mismo sonido; umbral ${LIMITES_AUDIO.distanciaSfx})`);
for (const [a, b, d] of res.distancias) out.push(`  ${a} vs ${b}: ${f(d, 3)}`);
for (const [id, a] of Object.entries(res.music)) {
  const m = manifest.audio.music[id], b = a.bucle;
  out.push('', `PISTA ${id}: ${m.bpm} bpm, ${m.tonalidad}, estructura ${m.estructura}`);
  for (const s of m.secciones) out.push(`  seccion ${s.nombre}: ${f(s.inicio, 2)} - ${f(s.fin, 2)} s`);
  out.push(`  bucle: salto ultima->primera ${f(b.salto, 4)} (percentil 99.9 de la pista ${f(b.percentil, 4)}); rms primeros 100 ms ${f(b.inicioDb)}, ultimos ${f(b.finDb)}; hueco mas largo ${f(b.huecoSeg, 2)} s`);
  out.push(`  distancia entre secciones (minimo): ${res.secciones[id].map(([x, y, d, min]) => `${x}-${y} ${f(d, 3)} (${min})`).join(', ')}`);
  out.push(`  desfase en que mas se parece a si misma: ${f(a.periodo.seg)} s, distancia ${f(a.periodo.distancia, 3)} (umbral ${LIMITES_AUDIO.distanciaPeriodo})`);
}
out.push('', `errores: ${errores.length}`, ...errores);
guardar('t05-audio.txt', out);

const errC = [];
const lista = validarCreditos({ raiz, err: (r, t) => errC.push(t), info: [] });
guardar('t06-creditos.txt', [
  'CREDITOS (T-06): archivo de assets/ -> entrada de CREDITS.md (URL | autor | licencia)', '',
  ...lista.map(({ archivo, fila }) => (fila ? `OK    ${archivo} -> ${fila.url} | ${fila.autor} | ${fila.licencia}` : `FALTA ${archivo}`)),
  '', `archivos: ${lista.length}; errores: ${errC.length}`, ...errC,
]);
process.exit(errores.length || errC.length ? 1 : 0);
