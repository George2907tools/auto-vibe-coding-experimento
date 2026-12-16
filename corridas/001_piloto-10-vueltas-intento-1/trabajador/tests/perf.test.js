import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPerf, percentil } from '../src/core/perf.js';

const m = (dtMs, extra = {}) => ({ dtMs, pasos: 1, updateMs: 1, renderMs: 2, ...extra });

test('percentil por rango mas cercano', () => {
  const v = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.equal(percentil(v, 95), 95);
  assert.equal(percentil(v, 99), 99);
  assert.equal(percentil([7], 99), 7);
  assert.equal(percentil([], 99), 0);
});

test('stats: fps medio, p95, frames lentos, p99 de trabajo y pasos por segundo', () => {
  const perf = createPerf();
  for (let i = 0; i < 98; i++) perf.add(m(1000 / 60));
  perf.add(m(50, { pasos: 3 }));
  perf.add(m(50, { pasos: 3, renderMs: 20 }));
  const s = perf.stats();
  assert.equal(s.frames, 100);
  assert.ok(Math.abs(s.segundos - (98 / 60 + 0.1)) < 1e-9);
  assert.ok(Math.abs(s.fps - 100 / s.segundos) < 1e-9);
  assert.ok(Math.abs(s.p95DtMs - 1000 / 60) < 1e-9);
  assert.equal(s.maxDtMs, 50);
  assert.equal(s.pctFramesLentos, 2);
  assert.equal(s.p99TrabajoMs, 3);
  assert.ok(Math.abs(s.pasosPorSegundo - 104 / s.segundos) < 1e-9);
});

test('el anillo conserva las ultimas muestras y reset lo vacia', () => {
  const perf = createPerf(3);
  [100, 10, 10, 10].forEach((d) => perf.add(m(d)));
  assert.equal(perf.stats().maxDtMs, 10);
  assert.equal(perf.stats().frames, 3);
  perf.reset();
  assert.deepEqual([perf.stats().frames, perf.stats().fps, perf.stats().pasosPorSegundo], [0, 0, 0]);
});
