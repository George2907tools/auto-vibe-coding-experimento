import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { crearLuchador } from '../src/logica/luchador.js';
import { dibujarPelea } from '../src/render/dibujarPelea.js';

/** Orden en que se dibujan los atlas de los luchadores (sin contar el fondo). */
function ordenDeDibujo(atacante) {
  const ids = ['cobalto', 'ventisca'];
  const luchadores = ids.map((id, i) => crearLuchador({ id, alto: 96, ancho: 40, altoAgachado: 60 }, 300 + i * 60, i ? -1 : 1));
  if (atacante !== null) {
    const l = luchadores[atacante];
    l.estado = 'patada';
    l.ataque = { id: 'patada', arranque: 7, activo: 4, recuperacion: 14, conectado: false };
  }
  const personajes = Object.fromEntries(ids.map((id) => [id, {
    atlas: id,
    datos: JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url), 'utf8')),
  }]));
  const dibujados = [];
  const ctx = { drawImage: (img) => dibujados.push(img), save() {}, restore() {}, translate() {}, scale() {} };
  dibujarPelea(ctx, { camara: { x: 0 }, luchadores }, { fondo: 'fondo', personajes });
  return dibujados.slice(1);
}

test('BUG-007: quien ataca se dibuja por delante del rival, sea J1 o J2', () => {
  assert.deepEqual(ordenDeDibujo(0), ['ventisca', 'cobalto']);
  assert.deepEqual(ordenDeDibujo(1), ['cobalto', 'ventisca']);
  assert.deepEqual(ordenDeDibujo(null), ['cobalto', 'ventisca']);
});
