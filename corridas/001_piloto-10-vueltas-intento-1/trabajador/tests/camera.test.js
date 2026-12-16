import { test } from 'node:test';
import assert from 'node:assert/strict';
import { objetivoCamara, seguirCamara } from '../src/engine/camera.js';
import { CAMARA, LIMITES, VISTA } from '../src/data/stages.js';
import { FISICA } from '../src/engine/physics.js';

test('objetivo: punto medio acotado a 0..480', () => {
  assert.equal(objetivoCamara(390, 570), 240);
  assert.equal(objetivoCamara(500, 600), 310);
  assert.equal(objetivoCamara(LIMITES.izquierda, 60), CAMARA.min);
  assert.equal(objetivoCamara(900, LIMITES.derecha), CAMARA.max);
});

test('sigue con suavidad y termina en el objetivo', () => {
  let c = 240;
  const pasos = [];
  for (let i = 0; i < 120; i++) { const n = seguirCamara(c, 500, 600); pasos.push(n - c); c = n; }
  assert.equal(c, 310);
  assert.ok(Math.max(...pasos) < 15, 'sin saltos');
  assert.ok(pasos.every((p) => p >= 0));
});

test('nunca deja a un luchador fuera de la pantalla aunque vaya retrasada', () => {
  for (const [x1, x2] of [[24, 424], [536, 936], [300, 700], [900, 936], [24, 60]]) {
    for (const inicial of [0, 240, 480]) {
      const c = seguirCamara(inicial, x1, x2);
      assert.ok(c >= CAMARA.min && c <= CAMARA.max);
      for (const x of [x1, x2]) assert.ok(x - c >= LIMITES.izquierda && x - c <= VISTA.ancho - LIMITES.izquierda, `${x1},${x2},${inicial}: ${x - c}`);
    }
  }
  assert.equal(FISICA.separacionMax, VISTA.ancho - 2 * FISICA.margenPantalla);
});
