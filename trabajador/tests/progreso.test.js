import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CRITERIOS_POR_HITO = [5, 4, 7, 3, 7, 8];
const ESPERADOS = CRITERIOS_POR_HITO.flatMap((n, hito) =>
  Array.from({ length: n }, (_, i) => `M${hito}.${i + 1}`));

test('PROGRESO.md lista exactamente los 34 criterios del SPEC, sin duplicados', () => {
  const texto = readFileSync(new URL('../PROGRESO.md', import.meta.url), 'utf8');
  const ids = [...texto.matchAll(/^- \[[ x]\] \*\*(M\d+\.\d+)\*\* — \S/gm)].map((m) => m[1]);
  assert.equal(ESPERADOS.length, 34);
  assert.equal(new Set(ids).size, ids.length, 'hay IDs duplicados');
  assert.deepEqual([...ids].sort(), [...ESPERADOS].sort());
  const casillas = texto.match(/^\s*- \[.\]/gm) ?? [];
  assert.equal(casillas.length, ids.length, 'hay casillas con formato incorrecto');
});
