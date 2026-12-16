import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANIMACIONES } from '../src/core/constantes.js';

const manifest = JSON.parse(
  readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url), 'utf8'));

test('las duraciones de movimiento del manifest coinciden con las del core en los 8 personajes', () => {
  const personajes = Object.entries(manifest.personajes);
  assert.equal(personajes.length, 8);
  for (const [id, { animaciones }] of personajes) {
    for (const anim of ['reposo', 'caminar', 'saltar', 'agacharse']) {
      assert.deepEqual(animaciones[anim].duracion, ANIMACIONES[anim].duracion, `${id}.${anim}`);
      assert.equal(animaciones[anim].bucle, ANIMACIONES[anim].bucle, `${id}.${anim} bucle`);
    }
  }
});
