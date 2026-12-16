import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLoop } from '../src/core/loop.js';

/** Bucle con reloj falso: `avanzar(dtMs)` entrega un frame de rAF. */
function montar(extra = {}) {
  let t = 1000;
  const cuenta = { update: 0, render: 0, alphas: [], medidas: [] };
  const cola = [];
  const loop = createLoop({
    update: () => { cuenta.update++; },
    render: (a) => { cuenta.render++; cuenta.alphas.push(a); },
    now: () => t,
    requestFrame: (cb) => cola.push(cb),
    cancelFrame: () => {},
    alMedir: (m) => cuenta.medidas.push(m),
    ...extra,
  });
  const avanzar = (dtMs) => { t += dtMs; cola.shift()(t); };
  loop.start();
  avanzar(0);
  return { loop, cuenta, cola, avanzar };
}

for (const hz of [30, 60, 144]) {
  test(`60 pasos logicos por segundo con render a ${hz} Hz`, () => {
    const { cuenta, avanzar } = montar();
    for (let i = 0; i < hz; i++) avanzar(1000 / hz);
    assert.equal(cuenta.update, 60);
    assert.equal(cuenta.render, hz + 1);
    for (let i = 0; i < hz * 9; i++) avanzar(1000 / hz);
    assert.equal(cuenta.update, 600, 'sin deriva tras 10 s');
    assert.ok(cuenta.alphas.every((a) => a >= 0 && a < 1));
  });
}

test('a 60 Hz con reloj ruidoso (+-2 ms) cada frame hace exactamente un paso', () => {
  const { cuenta, avanzar } = montar();
  for (let i = 0; i < 600; i++) avanzar(1000 / 60 + (i % 2 ? 2 : -2));
  assert.deepEqual([...new Set(cuenta.medidas.map((m) => m.pasos))], [1]);
});

test('maximo 5 pasos por frame y el sobrante se descarta', () => {
  const { cuenta, avanzar } = montar();
  avanzar(200);
  assert.equal(cuenta.update, 5);
  avanzar(1000 / 60);
  assert.equal(cuenta.update, 6, 'lo descartado no se recupera despues');
});

test('volver de una pestana oculta (hueco enorme) no provoca salto', () => {
  const { cuenta, avanzar } = montar();
  avanzar(60000);
  assert.equal(cuenta.update, 1);
  avanzar(1000 / 60);
  assert.equal(cuenta.update, 2);
});

test('reiniciar() olvida el tiempo pasado (visibilitychange)', () => {
  const { loop, cuenta, avanzar } = montar();
  loop.reiniciar();
  avanzar(100);
  assert.equal(cuenta.update, 0, 'el primer frame tras reiniciar solo toma la hora');
  avanzar(1000 / 60);
  assert.equal(cuenta.update, 1);
});

test('las medidas llevan dt, pasos y tiempos de update y render; stop() deja de pedir frames', () => {
  let t = 0;
  const cola = [];
  const medidas = [];
  const loop = createLoop({
    update: () => { t += 1; }, render: () => { t += 3; }, now: () => t,
    requestFrame: (cb) => cola.push(cb), alMedir: (m) => medidas.push(m),
  });
  loop.start();
  cola.shift()(0);
  cola.shift()(20);
  assert.deepEqual(medidas, [{ dtMs: 20, pasos: 1, updateMs: 1, renderMs: 3 }]);
  assert.equal(loop.pasos, 1);
  loop.stop();
  cola.shift()(40);
  assert.equal(cola.length, 0);
  assert.equal(loop.pasos, 1);
});
