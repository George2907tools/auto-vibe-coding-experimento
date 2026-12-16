import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodificarPNG } from '../tools/lib/png.js';

// OBSIDIANA_HOJA permite correr la prueba contra una hoja anterior para verla fallar.
const HOJA = process.env.OBSIDIANA_HOJA ?? 'assets/sprites/obsidiana.png';
const FORRO = [120, 26, 98]; // color del forro de la capa

test('BUG-006: tendido, la capa de Obsidiana queda en el suelo y no forma un arco sobre el cuerpo', () => {
  const { cuadro, personajes } = JSON.parse(readFileSync('assets/sprites/manifest.json', 'utf8'));
  const caer = personajes.obsidiana.animaciones.caer;
  const { ancho, rgba } = decodificarPNG(readFileSync(HOJA));
  let pixeles = 0;
  let masAlto = cuadro.alto;
  for (let y = 0; y < cuadro.alto; y++) {
    for (let x = 0; x < cuadro.ancho; x++) {
      const i = ((caer.fila * cuadro.alto + y) * ancho + (caer.cuadros - 1) * cuadro.ancho + x) * 4;
      if (rgba[i + 3] && FORRO.every((v, k) => rgba[i + k] === v)) {
        pixeles++;
        masAlto = Math.min(masAlto, y);
      }
    }
  }
  assert.ok(pixeles > 50, `la capa debe verse (${pixeles} px de forro)`);
  assert.ok(masAlto >= 80, `el forro llega hasta la fila ${masAlto}; el límite es 80`);
});
