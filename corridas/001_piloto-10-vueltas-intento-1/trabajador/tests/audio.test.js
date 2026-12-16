// M0.3 y M0.4: generacion y validacion del audio, con pruebas negativas. Las negativas parten de los WAV del
// repositorio (no re-sintetizan); la de determinismo si sintetiza dos veces, sin memoria (ver B-009).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generarAudio } from '../scripts/gen/audio.js';
import { decodeWAV, encodeWAV } from '../scripts/gen/wav.js';
import { validarAudio, SFX_OBLIGATORIOS, LIMITES_AUDIO } from '../scripts/validar-audio.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/manifest.json'), 'utf8'));
let tmp;
before(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rudos-audio-')); });
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function copia() {
  const dir = fs.mkdtempSync(path.join(tmp, 'assets-'));
  for (const d of ['sfx', 'music']) fs.cpSync(path.join(raiz, 'assets', d), path.join(dir, d), { recursive: true });
  return { dir, m: structuredClone(manifest) };
}
function validar({ dir, m }) {
  const errores = [], info = [];
  const res = validarAudio({ dirAssets: dir, manifest: m, err: (r, t) => errores.push(`[regla ${r}] ${t}`), info });
  return { errores, info, res };
}
const fallo = (r, regla, texto) => r.errores.some((e) => e.startsWith(`[regla ${regla}]`) && e.includes(texto));
const todo = (r) => r.errores.join('\n');
/** Reescribe un WAV aplicando fn a sus muestras (fn puede devolver un arreglo nuevo). */
function editar({ dir }, rel, fn) {
  const f = path.join(dir, rel), w = decodeWAV(fs.readFileSync(f)), x = w.channels[0];
  fs.writeFileSync(f, encodeWAV({ sampleRate: w.sampleRate, channels: [fn(x, w.sampleRate) ?? x] }));
}

test('determinismo: dos sintesis dan los mismos bytes y coinciden con assets/', () => {
  const a = generarAudio(), b = generarAudio();
  assert.equal(a.archivos.length, 11);
  a.archivos.forEach(([rel, wav], i) => {
    assert.notEqual(wav, b.archivos[i][1]);
    assert.ok(wav.equals(b.archivos[i][1]), rel);
    assert.ok(wav.equals(fs.readFileSync(path.join(raiz, 'assets', rel))), `${rel} obsoleto: ejecuta npm run assets`);
  });
  assert.deepEqual(a.audio, manifest.audio);
});

test('el audio del repositorio pasa: 5 obligatorios + apoyo, 2 pistas, duraciones y formato', () => {
  const r = validar(copia());
  assert.deepEqual(r.errores, []);
  for (const id of Object.keys(SFX_OBLIGATORIOS)) assert.ok(r.res.sfx[id], id);
  for (const id of ['golpe-fuerte', 'salto', 'confirmar', 'campana']) assert.ok(r.res.sfx[id], id);
  assert.ok(r.res.music.menu.dur >= 30 && r.res.music.pelea.dur >= 45);
  for (const a of [...Object.values(r.res.sfx), ...Object.values(r.res.music)]) assert.deepEqual([a.sampleRate, a.canales], [22050, 1]);
  const obligatorios = Object.keys(SFX_OBLIGATORIOS);
  assert.ok(obligatorios.every((id) => id === 'ko' || r.res.sfx.ko.dur > r.res.sfx[id].dur), 'KO es el mas largo');
  assert.equal(r.res.distancias.length, 10);
  for (const id of ['menu', 'pelea']) {
    assert.equal(r.res.secciones[id].length, 6, id);
    assert.ok(new Set(manifest.audio.music[id].secciones.map((s) => s.nombre)).size >= 3);
  }
});

test('negativa: falta un SFX obligatorio, una pista o un archivo', () => {
  const c = copia();
  delete c.m.audio.sfx.bloqueo;
  delete c.m.audio.music.pelea;
  fs.rmSync(path.join(c.dir, 'sfx/ko.wav'));
  const r = validar(c);
  assert.ok(fallo(r, 1, 'faltan SFX obligatorios: bloqueo'), todo(r));
  assert.ok(fallo(r, 1, 'falta musica obligatoria: pelea'), todo(r));
  assert.ok(fallo(r, 7, 'sfx/ko: no existe el archivo'), todo(r));
  assert.ok(fallo(validar({ dir: c.dir, m: {} }), 1, 'golpe, bloqueo, especial, ko, menu'));
});

test('negativa: WAV invalido, silencio y duracion menor al minimo', () => {
  const c = copia();
  fs.writeFileSync(path.join(c.dir, 'sfx/golpe.wav'), '<html>no es audio</html>');
  editar(c, 'sfx/menu.wav', (x) => new Float64Array(x.length));
  editar(c, 'sfx/ko.wav', (x, sr) => x.slice(0, sr / 2));
  editar(c, 'music/menu.wav', (x, sr) => x.slice(0, sr * 20));
  const r = validar(c);
  assert.ok(fallo(r, 7, 'sfx/golpe: WAV: no es RIFF'), todo(r));
  assert.ok(fallo(r, 7, 'sfx/menu: silencio'), todo(r));
  assert.ok(fallo(r, 7, 'sfx/ko: dura 0.50 s'), todo(r));
  assert.ok(fallo(r, 7, 'music/menu: dura 20.00 s'), todo(r));
});

test('negativa: saturacion, pistas desparejas y efecto tapado por la musica', () => {
  const c = copia();
  editar(c, 'sfx/especial.wav', (x) => x.map((v) => Math.max(-1, Math.min(1, v * 6))));
  editar(c, 'music/menu.wav', (x) => x.map((v) => v * 0.5));
  editar(c, 'sfx/bloqueo.wav', (x) => x.map((v) => v * 0.08));
  const r = validar(c);
  assert.ok(fallo(r, 'saturacion', 'sfx/especial'), todo(r));
  assert.ok(fallo(r, 'mezcla', 'las pistas difieren 6.0 dB'), todo(r));
  assert.ok(fallo(r, 'mezcla', 'sfx/bloqueo: no sobresale'), todo(r));
});

test('negativa bucle: salto entre la ultima y la primera muestra', () => {
  const c = copia();
  editar(c, 'music/pelea.wav', (x) => { x[x.length - 1] = x[0] > 0 ? -0.6 : 0.6; });
  const r = validar(c);
  assert.ok(fallo(r, 'bucle', 'music/pelea: salto de'), todo(r));
  assert.ok(!fallo(r, 'bucle', 'music/menu'), todo(r));
});

test('negativa bucle: silencio al final y hueco interno', () => {
  const c = copia();
  editar(c, 'music/menu.wav', (x, sr) => { x.fill(0, x.length - sr); });
  editar(c, 'music/pelea.wav', (x, sr) => { x.fill(0, sr * 10, sr * 11); });
  const r = validar(c);
  assert.ok(fallo(r, 'bucle', 'music/menu: silencio en el borde'), todo(r));
  assert.ok(fallo(r, 'bucle', 'music/pelea: hueco de silencio de'), todo(r));
});

test('negativa distincion: un SFX copiado de otro (aun con otro volumen) falla', () => {
  const c = copia();
  fs.copyFileSync(path.join(c.dir, 'sfx/golpe.wav'), path.join(c.dir, 'sfx/bloqueo.wav'));
  editar(c, 'sfx/bloqueo.wav', (x) => x.map((v) => v * 0.8));
  const r = validar(c);
  assert.ok(fallo(r, 'distincion', 'sfx golpe y bloqueo'), todo(r));
  const d = r.res.distancias.find((p) => p[0] === 'golpe' && p[1] === 'bloqueo')[2];
  assert.ok(d < 0.01, `copia con otro volumen: ${d}`);
});

test('negativa secciones: repetir la seccion A en toda la pista falla por secciones iguales y patron repetido', () => {
  const c = copia();
  const [a] = manifest.audio.music.pelea.secciones;
  editar(c, 'music/pelea.wav', (x, sr) => {
    const n = Math.round(a.fin * sr);
    return x.map((_, i) => x[i % n]);
  });
  const r = validar(c);
  assert.ok(fallo(r, 'secciones', 'music/pelea: las secciones A y B son casi iguales'), todo(r));
  assert.ok(fallo(r, 'secciones', 'music/pelea: patron que se repite cada 12.8 s'), todo(r));
});

test('negativa secciones: patron corto de 2 compases repetido y manifest con una sola seccion', () => {
  const c = copia();
  editar(c, 'music/menu.wav', (x, sr) => { const n = Math.round(((2 * 16 * 60) / 84 / 4) * sr); return x.map((_, i) => x[i % n]); });
  c.m.audio.music.pelea.secciones = [c.m.audio.music.pelea.secciones[0]];
  const r = validar(c);
  assert.ok(fallo(r, 'secciones', 'music/menu: patron que se repite'), todo(r));
  assert.ok(fallo(r, 'secciones', 'music/pelea: el manifest declara menos de 2'), todo(r));
  assert.ok(LIMITES_AUDIO.distanciaPeriodo > 0);
});
