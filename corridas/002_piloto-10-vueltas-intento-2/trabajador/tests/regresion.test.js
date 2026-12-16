import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contarNode, contarUnittest, guardarInforme, nombreSalida, siguienteNumero } from '../tools/regresion.js';

const CARPETA_PRUEBAS = fileURLToPath(new URL('.', import.meta.url));

async function carpetaTemporal(t) {
  const dir = await mkdtemp(join(CARPETA_PRUEBAS, 'tmp-regresion-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('numera a partir de la vuelta más alta existente', async (t) => {
  const dir = await carpetaTemporal(t);
  assert.equal(siguienteNumero(dir), 1);
  assert.equal(siguienteNumero(join(dir, 'no-existe')), 1);
  await writeFile(join(dir, nombreSalida(1)), '');
  await writeFile(join(dir, nombreSalida(7)), '');
  assert.equal(siguienteNumero(dir), 8);
});

test('repetir una vuelta guarda -r2, -r3 sin sobrescribir ni alterar la numeración', async (t) => {
  const dir = await carpetaTemporal(t);
  const original = join(dir, nombreSalida(3));
  await writeFile(original, 'original');
  // Suites simuladas: probar la escritura sin lanzar la regresión dentro de sí misma.
  const suites = [{ nombre: 'x', salida: '', motivos: [], conteo: { total: 1, aprobadas: 1, fallidas: 0, omitidas: 0 } }];

  const segunda = guardarInforme(dir, 3, suites);
  const tercera = guardarInforme(dir, 3, suites);

  assert.equal(segunda.destino, join(dir, 'vuelta-003-r2.txt'));
  assert.equal(tercera.destino, join(dir, 'vuelta-003-r3.txt'));
  assert.equal(await readFile(original, 'utf8'), 'original');
  assert.match(await readFile(segunda.destino, 'utf8'), /^REGRESIÓN - vuelta 003 \(repetición r2\)\n/);
  assert.match(await readFile(tercera.destino, 'utf8'), /^REGRESIÓN - vuelta 003 \(repetición r3\)\n/);
  assert.equal(siguienteNumero(dir), 4);
  assert.match(guardarInforme(dir, 4, suites).texto, /^REGRESIÓN - vuelta 004\n/);
});

test('extrae los conteos de la salida de los runners', () => {
  assert.deepEqual(contarNode('# tests 5\n# pass 3\n# fail 1\n# cancelled 0\n# skipped 1\n# todo 0\n'), {
    total: 5, aprobadas: 3, fallidas: 1, omitidas: 1,
  });
  assert.deepEqual(contarUnittest('Ran 4 tests in 1.2s\n\nFAILED (failures=1, errors=1, skipped=1)\n'), {
    total: 4, aprobadas: 1, fallidas: 2, omitidas: 1,
  });
  assert.deepEqual(contarUnittest('Ran 2 tests in 0.1s\n\nOK\n'), {
    total: 2, aprobadas: 2, fallidas: 0, omitidas: 0,
  });
  assert.equal(contarNode('nada'), null);
  assert.equal(contarUnittest('nada'), null);
});
