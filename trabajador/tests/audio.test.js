import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { decodificarWAV } from '../tools/lib/wav.js';
import { generarAudio } from '../tools/gen-audio.js';

const DIR = new URL('../assets/audio/', import.meta.url);
const EFECTOS = ['golpe', 'bloqueo', 'especial', 'ko', 'menu'];
const MUSICA = ['musica_menu', 'musica_pelea'];
const TODOS = [...EFECTOS, ...MUSICA];
const bytes = Object.fromEntries(TODOS.map((n) => [n, readFileSync(new URL(`${n}.wav`, DIR))]));
const wav = Object.fromEntries(TODOS.map((n) => [n, decodificarWAV(bytes[n])]));

function medir(w) {
  let pico = 0, suma = 0;
  for (const v of w.muestras) {
    const x = Math.abs(v) / 32767;
    pico = Math.max(pico, x);
    suma += x * x;
  }
  return { duracion: w.muestras.length / w.frecuencia, pico, rms: Math.sqrt(suma / w.muestras.length) };
}

for (const n of TODOS) {
  test(`${n}: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz`, () => {
    const b = bytes[n];
    assert.equal(b.toString('ascii', 0, 4), 'RIFF');
    assert.equal(b.toString('ascii', 8, 16), 'WAVEfmt ');
    assert.equal(b.toString('ascii', 36, 40), 'data');
    assert.equal(b.readUInt32LE(4), b.length - 8);
    assert.equal(b.readUInt32LE(40), b.length - 44);
    const { formato, canales, frecuencia, bits } = wav[n];
    assert.deepEqual({ formato, canales, frecuencia, bits }, { formato: 1, canales: 1, frecuencia: 22050, bits: 16 });
  });

  test(`${n}: duración, sin silencio ni saturación`, () => {
    const { duracion, pico, rms } = medir(wav[n]);
    if (MUSICA.includes(n)) assert.ok(duracion >= 15 && duracion <= 30, `duración ${duracion}`);
    else assert.ok(duracion >= 0.08 && duracion <= 2, `duración ${duracion}`);
    assert.ok(rms > 0.05, `RMS ${rms}`);
    assert.ok(pico <= 0.95, `pico ${pico}`);
    assert.ok(pico >= 0.5, `pico demasiado bajo ${pico}`);
  });
}

for (const n of MUSICA) {
  test(`${n}: bucle sin chasquido ni hueco`, () => {
    const m = wav[n].muestras;
    const salto = Math.abs(m[0] - m[m.length - 1]) / 32767;
    assert.ok(salto < 0.08, `salto en el punto de bucle ${salto}`);
    for (const tramo of [m.subarray(0, 4410), m.subarray(m.length - 4410)]) {
      assert.ok(medir({ muestras: tramo, frecuencia: 22050 }).rms > 0.02, 'silencio junto al punto de bucle');
    }
  });
}

test('los siete archivos son distintos entre sí', () => {
  const huellas = TODOS.map((n) => createHash('sha1').update(bytes[n]).digest('hex'));
  assert.equal(new Set(huellas).size, TODOS.length);
});

test('el generador es determinista y coincide con los archivos', () => {
  for (const [nombre, datos] of Object.entries(generarAudio())) {
    assert.ok(datos.equals(bytes[nombre.replace('.wav', '')]), `${nombre} difiere`);
  }
});
