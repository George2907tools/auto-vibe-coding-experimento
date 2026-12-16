import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSONAJES } from '../src/data/personajes.js';
import { FINALES } from '../src/data/finales.js';

test('8 personajes con nombres únicos, estilo y frase', () => {
  assert.equal(PERSONAJES.length, 8);
  assert.equal(new Set(PERSONAJES.map((p) => p.nombre)).size, 8);
  assert.equal(PERSONAJES.filter((p) => p.jefe).length, 1);
  for (const p of PERSONAJES) {
    assert.ok(p.estilo.trim(), p.id);
    assert.ok(p.frase.trim(), p.id);
    console.log(`[personajes] ${p.nombre}: ${p.estilo} | ${JSON.stringify(p.estadisticas)} | ${p.frase}`);
  }
});

test('las estadísticas de los 8 son todas distintas', () => {
  const firmas = PERSONAJES.map((p) => JSON.stringify(p.estadisticas));
  assert.equal(new Set(firmas).size, 8, firmas.join('\n'));
});

test('7 textos finales distintos, uno por personaje elegible', () => {
  const elegibles = PERSONAJES.filter((p) => !p.jefe).map((p) => p.id);
  assert.deepEqual(Object.keys(FINALES).sort(), [...elegibles].sort());
  assert.equal(new Set(Object.values(FINALES)).size, 7);
  for (const id of elegibles) assert.ok(FINALES[id].length > 60, id);
});
