import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAPACIDAD, crearBuffer, recientes, registrar } from '../src/engine/inputBuffer.js';
import { inputVacio } from '../src/input/bindings.js';

const entrada = (...a) => ({ ...inputVacio(), ...Object.fromEntries(a.map((k) => [k, true])) });

test('direcciones relativas a hacia donde mira', () => {
  const b = crearBuffer();
  assert.deepEqual([registrar(b, entrada('right'), 1, 1).x, registrar(b, entrada('right'), -1, 2).x], [1, -1]);
  assert.deepEqual([registrar(b, entrada('left'), 1, 3).x, registrar(b, entrada('left'), -1, 4).x], [-1, 1]);
  const d = registrar(b, entrada('down', 'right'), 1, 5);
  assert.deepEqual([d.x, d.y], [1, -1]);
  assert.equal(registrar(b, entrada('up'), 1, 6).y, 1);
  assert.equal(registrar(b, entrada(), -1, 7).x, 0);
});

test('flancos: pulso solo en el paso en que se pulsa', () => {
  const b = crearBuffer();
  const pulsos = [['punch'], ['punch'], [], ['punch', 'kick']].map((t, i) => {
    const e = registrar(b, entrada(...t), 1, i);
    return [e.pulsoPunch, e.pulsoKick];
  });
  assert.deepEqual(pulsos, [[true, false], [false, false], [false, false], [true, true]]);
});

test('historial acotado y ventana de entradas recientes', () => {
  const b = crearBuffer();
  for (let i = 1; i <= 100; i++) registrar(b, entrada(), 1, i);
  assert.equal(b.length, CAPACIDAD);
  assert.deepEqual(recientes(b, 3).map((e) => e.paso), [98, 99, 100]);
  assert.equal(recientes(b).length, CAPACIDAD);
});
