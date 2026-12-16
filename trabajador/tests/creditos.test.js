import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esArchivo = (r) => existsSync(path.join(RAIZ, r)) && statSync(path.join(RAIZ, r)).isFile();

const assets = readdirSync(path.join(RAIZ, 'assets'), { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && d.name !== '.gitkeep')
  .map((d) => path.relative(RAIZ, path.join(d.parentPath, d.name)).replaceAll('\\', '/'));

/** Origen admitido: script existente en disco o URL https://. */
const origenValido = (origen) => origen.startsWith('https://') || (/\.(m?js|py)$/.test(origen) && esArchivo(origen));

// Filas de la tabla: | Archivo | Origen | Autor | Licencia |
const filas = readFileSync(path.join(RAIZ, 'CREDITS.md'), 'utf8').split(/\r?\n/)
  .filter((l) => l.startsWith('|'))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim().replaceAll('`', '')))
  .filter((c) => c[0] !== 'Archivo' && !/^-+$/.test(c[0]));

test('cada archivo de assets/ tiene una fila en CREDITS.md con origen, autor y licencia', () => {
  assert.ok(assets.length > 0, 'no hay assets');
  for (const archivo of assets) {
    const propias = filas.filter((f) => f[0] === archivo);
    assert.equal(propias.length, 1, `${archivo}: ${propias.length} filas en CREDITS.md`);
    const [, origen, autor, licencia] = propias[0];
    assert.ok(origen && origenValido(origen), `${archivo}: origen no válido "${origen}"`);
    assert.ok(autor, `${archivo}: sin autor`);
    assert.ok(licencia, `${archivo}: sin licencia`);
  }
});

test('CREDITS.md no lista archivos que no existen', () => {
  for (const [archivo] of filas) assert.ok(esArchivo(archivo), `listado pero no existe: ${archivo}`);
});

test('origen: acepta un script existente en disco y rechaza uno inexistente', () => {
  assert.ok(origenValido('tools/gen-sprites.js'));
  assert.ok(!origenValido('tools/no-existe.js'));
  assert.ok(!origenValido('CREDITS.md'));
});

test('origen: acepta una URL https:// y rechaza otros esquemas', () => {
  assert.ok(origenValido('https://opengameart.org/content/ejemplo'));
  assert.ok(!origenValido('http://example.org/a.png'));
  assert.ok(!origenValido('ftp://example.org/a.png'));
});
