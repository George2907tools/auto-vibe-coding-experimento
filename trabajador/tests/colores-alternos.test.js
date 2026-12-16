import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodificarPNG } from '../tools/lib/png.js';
import { material, oscurecer } from '../tools/lib/dibujo.js';
import { cargarPersonajes } from '../tools/gen-sprites.js';
import { colorAlterno } from '../src/render/sprites.js';

test('el color alterno conserva la piel de cada personaje y cambia la ropa', async () => {
  const personajes = Object.values(await cargarPersonajes());
  assert.equal(personajes.length, 8);
  for (const def of personajes) {
    const hoja = decodificarPNG(readFileSync(new URL(`../assets/sprites/${def.id}.png`, import.meta.url)));
    const presentes = new Set();
    for (let i = 0; i < hoja.rgba.length; i += 4) {
      if (hoja.rgba[i + 3]) presentes.add(String([...hoja.rgba.slice(i, i + 3)]));
    }
    const piel = material(def.paleta.piel);
    const tonos = [...piel, ...oscurecer(piel)].filter((c) => presentes.has(String(c)));
    assert.ok(tonos.length >= 3, `${def.id}: la hoja debe contener su piel`);
    for (const tono of tonos) assert.deepEqual(colorAlterno(...tono), tono, `${def.id} piel ${tono}`);
    const ropa = material(def.paleta.pantalon)[1];
    assert.notDeepEqual(colorAlterno(...ropa), ropa, `${def.id}: el pantalón debe cambiar`);
  }
});
