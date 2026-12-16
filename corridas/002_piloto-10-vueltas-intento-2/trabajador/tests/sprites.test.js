// Elección de cuadro de animación e identificadores de la URL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cuadroDe } from '../src/render/sprites.js';
import { elegirPelea, POR_DEFECTO } from '../src/escenas/pelea.js';

const { animaciones } = JSON.parse(readFileSync(new URL('../assets/sprites/cobalto.json', import.meta.url), 'utf8'));
const indice = (cambios) => cuadroDe({ estado: 'caminar', tickEstado: 0, vx: 1, vy: 0, orientacion: 1, ...cambios }, animaciones).indice;

test('caminar hacia delante avanza y hacia atrás retrocede, en ambas orientaciones', () => {
  const ticks = [0, 6, 12, 18, 24, 30, 36];
  for (const orientacion of [1, -1]) {
    assert.deepEqual(ticks.map((t) => indice({ tickEstado: t, vx: orientacion, orientacion })), [0, 1, 2, 3, 4, 5, 0]);
    assert.deepEqual(ticks.map((t) => indice({ tickEstado: t, vx: -orientacion, orientacion })), [5, 4, 3, 2, 1, 0, 5]);
  }
});

test('saltar elige despegue, subida, cima y bajada; agacharse se queda en el último', () => {
  const salto = (tickEstado, vy) => indice({ estado: 'saltar', tickEstado, vy });
  assert.deepEqual([salto(0, -9), salto(8, -6), salto(17, 0), salto(30, 6)], [0, 1, 2, 3]);
  assert.equal(indice({ estado: 'agacharse', tickEstado: 0 }), 0);
  assert.equal(indice({ estado: 'agacharse', tickEstado: 500 }), 1);
});

test('identificadores inválidos caen al valor por defecto', () => {
  for (const malo of [null, undefined, '', '__proto__', 'constructor', 'toString', 'COBALTO', 'nadie']) {
    assert.deepEqual(elegirPelea({ p1: malo, p2: malo, escenario: malo }), { ...POR_DEFECTO }, String(malo));
  }
  assert.deepEqual(elegirPelea({ p1: 'ocote', p2: 'ferro', escenario: 'volcan' }), { p1: 'ocote', p2: 'ferro', escenario: 'volcan' });
});

test('el cuadro de un ataque sigue su fase', () => {
  const ataque = { id: 'patada', arranque: 7, activo: 4, recuperacion: 14 };
  const de = (tickEstado) => cuadroDe({ estado: 'patada', ataque, tickEstado }, animaciones).indice;
  assert.deepEqual([0, 6, 7, 8, 9, 10, 11, 24].map(de), [0, 0, 1, 1, 2, 2, 3, 3]);
});
