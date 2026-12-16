import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRng } from '../src/logica/rng.js';

const tomar = (rng, n) => Array.from({ length: n }, () => rng());

test('misma semilla, misma secuencia en [0,1)', () => {
  const a = tomar(crearRng(1234), 1000);
  assert.deepEqual(a, tomar(crearRng(1234), 1000));
  assert.ok(a.every((x) => x >= 0 && x < 1));
  assert.notDeepEqual(a, tomar(crearRng(1235), 1000));
});

test('estado() permite reanudar la secuencia', () => {
  const rng = crearRng(99);
  tomar(rng, 17);
  const copia = crearRng(rng.estado());
  assert.deepEqual(tomar(copia, 20), tomar(rng, 20));
});
