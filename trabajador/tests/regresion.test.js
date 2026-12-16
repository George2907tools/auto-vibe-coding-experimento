import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nombreVuelta, siguienteNumero, totalesNode, totalesUnittest, unidadesNavegador, totalesVarios } from '../tools/regresion.js';

test('el número de vuelta es el siguiente libre', () => {
  const carpeta = mkdtempSync(fileURLToPath(new URL('./.tmp-', import.meta.url)));
  try {
    assert.equal(siguienteNumero(carpeta), 1);
    writeFileSync(`${carpeta}/${nombreVuelta(1)}`, '');
    writeFileSync(`${carpeta}/${nombreVuelta(4)}`, '');
    assert.equal(siguienteNumero(carpeta), 5);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
});

test('interpreta los totales de node --test y de unittest', () => {
  assert.deepEqual(totalesNode('ℹ tests 5\nℹ pass 3\nℹ fail 1\nℹ cancelled 0\nℹ skipped 1\nℹ todo 0\n'),
    { total: 5, pasan: 3, fallan: 1, omitidas: 1 });
  assert.deepEqual(totalesUnittest('Ran 4 tests in 1.2s\n\nFAILED (failures=1, errors=1, skipped=1)\n'),
    { total: 4, pasan: 1, fallan: 2, omitidas: 1 });
  assert.equal(totalesUnittest('Ran 0 tests in 0.0s\n\nNO TESTS RAN\n').total, 0);
});

test('navegador en paralelo: cada prueba lenta es una unidad y una sin resumen cuenta como fallo', () => {
  const unidades = unidadesNavegador('tests/browser');
  assert.ok(unidades.includes('test_fps'));
  assert.ok(unidades.includes('test_pantallas.PruebaPantallas.test_navegacion_y_versus_completo'));
  assert.ok(!unidades.includes('test_pantallas') && !unidades.includes('test_opciones'));
  assert.deepEqual(totalesVarios(['Ran 2 tests in 1s\n\nOK\n', 'Traceback']),
    { total: 2, pasan: 2, fallan: 1, omitidas: 0 });
});
