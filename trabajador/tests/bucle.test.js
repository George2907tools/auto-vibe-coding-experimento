import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearBucle, MAX_PASOS } from '../src/core/bucle.js';

const DT = 1000 / 60;

function correr(bucle, deltas) {
  return deltas.map((d) => bucle.avanzar(d));
}
const suma = (lista) => lista.reduce((a, b) => a + b, 0);

test('a 60 Hz exactos da un paso por cuadro, sin alternar 0 y 2', () => {
  const pasos = correr(crearBucle(), Array(3600).fill(DT));
  assert.ok(pasos.every((p) => p === 1));
});

test('a 60 Hz con ruido de reloj de ±0.4 ms sigue dando un paso por cuadro', () => {
  const deltas = Array.from({ length: 600 }, (_, i) => DT + (i % 2 ? 0.4 : -0.4));
  assert.ok(correr(crearBucle(), deltas).every((p) => p === 1));
});

test('con deltas irregulares simula 60 pasos por segundo', () => {
  const patron = [5, 30, 12, 21, 9, 40, 16, 17]; // suma 150 ms
  const deltas = Array.from({ length: 800 }, (_, i) => patron[i % patron.length]); // 15 s
  assert.ok(Math.abs(suma(correr(crearBucle(), deltas)) - 900) <= 1);
});

for (const hz of [59.94, 75, 120, 144, 240]) {
  test(`con pantalla de ${hz} Hz la simulación va a 60 Hz`, () => {
    const cuadros = Math.round(hz * 10);
    const pasos = correr(crearBucle(), Array(cuadros).fill(1000 / hz));
    const esperado = (cuadros / hz) * 60;
    assert.ok(Math.abs(suma(pasos) - esperado) <= 1, `${suma(pasos)} frente a ${esperado}`);
    assert.ok(Math.max(...pasos) <= 2);
  });
}

test('un cuadro lento da como máximo 5 pasos y descarta el exceso', () => {
  const bucle = crearBucle();
  assert.equal(MAX_PASOS, 5);
  assert.equal(bucle.avanzar(200), 5);
  assert.deepEqual(correr(bucle, [DT, DT, DT]), [1, 1, 1]);
});

test('tras un delta grande (pestaña oculta) no hay salto ni deuda', () => {
  const bucle = crearBucle();
  bucle.avanzar(10);
  assert.ok(bucle.avanzar(60_000) <= 1);
  assert.deepEqual(correr(bucle, [DT, DT, DT]), [1, 1, 1]);
});

test('reiniciar olvida lo acumulado', () => {
  const bucle = crearBucle();
  assert.equal(bucle.avanzar(15), 0);
  bucle.reiniciar();
  assert.equal(bucle.avanzar(10), 0);
});

test('deltas nulos, negativos o no numéricos no simulan', () => {
  const bucle = crearBucle();
  assert.deepEqual(correr(bucle, [0, -50, NaN, undefined]), [0, 0, 0, 0]);
  assert.equal(bucle.avanzar(DT), 1);
});
