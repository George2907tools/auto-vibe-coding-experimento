// Lector/escritor WAV y primitivas del sintetizador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeWAV, decodeWAV } from '../scripts/gen/wav.js';
import { SR, tono, mezclar, limitar } from '../scripts/gen/synth.js';
import { compas, midi } from '../scripts/gen/music.js';

test('cabecera y duracion de un WAV sintetico conocido (0,5 s, 440 Hz, 22050 Hz, 16 bit mono)', () => {
  const x = Float64Array.from({ length: 11025 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / 22050));
  const b = encodeWAV({ sampleRate: 22050, channels: [x] });
  assert.equal(b.length, 44 + 22050);
  assert.equal(b.toString('latin1', 0, 4), 'RIFF');
  assert.equal(b.toString('latin1', 8, 16), 'WAVEfmt ');
  assert.equal(b.readUInt16LE(20), 1); // PCM
  assert.equal(b.readUInt32LE(24), 22050);
  assert.equal(b.readUInt32LE(28), 44100); // bytes por segundo
  assert.equal(b.readUInt16LE(34), 16);
  const w = decodeWAV(b);
  assert.deepEqual([w.sampleRate, w.numChannels, w.bits, w.duracion], [22050, 1, 16, 0.5]);
  x.forEach((v, i) => assert.ok(Math.abs(w.channels[0][i] - v) <= 1 / 32767, `muestra ${i}`));
});

test('estereo entrelazado y recorte a fondo de escala', () => {
  const w = decodeWAV(encodeWAV({ sampleRate: 32000, channels: [Float64Array.of(2, 0), Float64Array.of(-2, 0.5)] }));
  assert.equal(w.numChannels, 2);
  assert.equal(w.channels[0][0], 1);
  assert.ok(w.channels[1][0] <= -1);
  assert.ok(Math.abs(w.channels[1][1] - 0.5) < 1e-4);
});

test('decodeWAV rechaza archivos invalidos', () => {
  const bueno = encodeWAV({ sampleRate: SR, channels: [new Float64Array(100)] });
  assert.throws(() => decodeWAV(Buffer.from('<html></html>')), /no es RIFF/);
  assert.throws(() => decodeWAV(bueno.subarray(0, 100)), /incoherente|truncado/);
  const f = Buffer.from(bueno);
  f.writeUInt16LE(3, 20); // coma flotante
  assert.throws(() => decodeWAV(f), /solo PCM 16 bit/);
  const g = Buffer.from(bueno);
  g.write('xxxx', 36, 'latin1');
  assert.throws(() => decodeWAV(g), /falta el bloque/);
});

test('mezcla circular: la cola continua al principio; sin circular se recorta', () => {
  const s = Float64Array.of(1, 2, 3, 4);
  assert.deepEqual([...mezclar(new Float64Array(4), s, 2, 1, true)], [3, 4, 1, 2]);
  assert.deepEqual([...mezclar(new Float64Array(4), s, 2)], [0, 0, 1, 2]);
});

test('el tono empieza y termina en cero (sin clics) y el limitador respeta el techo', () => {
  const t = tono({ dur: 0.1, frec: 300, onda: 'cuadrada' });
  assert.equal(Math.abs(t[0]), 0);
  assert.equal(Math.abs(t[t.length - 1]), 0);
  assert.ok(Math.max(...limitar(Float64Array.of(5, -5, 0.1), 0.7).map(Math.abs)) <= 0.7);
});

test('notacion musical: compas de 16 pasos; uno mal sumado falla', () => {
  assert.equal(midi('A4'), 69);
  assert.equal(midi('C#5'), 73);
  assert.equal(midi('Bb2'), 46);
  assert.deepEqual(compas('A4:6 -:2 C5:8').map((n) => [n.paso, n.dur]), [[0, 6], [8, 8]]);
  assert.throws(() => compas('A4:6'), /deben ser 16/);
});
