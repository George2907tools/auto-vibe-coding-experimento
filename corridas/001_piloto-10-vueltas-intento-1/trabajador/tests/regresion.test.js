// Prueba el propio script de regresion con suites inyectadas y salida en un directorio temporal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(raiz, 'scripts', 'regresion.js');
// Guard anti-recursion: el script incrementa REGRESION_NIVEL en sus hijos.
const omitir = parseInt(process.env.REGRESION_NIVEL || '0', 10) >= 2;

function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'regresion-')); }
function escribir(d, nombre, txt) { const f = path.join(d, nombre); fs.writeFileSync(f, txt); return f; }
const TRIVIAL = "import {test} from 'node:test'; test('ok', () => {});";

function correr(env, args = ['--vuelta', '7']) {
  const salida = tmp();
  // NODE_TEST_CONTEXT se elimina: si no, el `node --test` hijo cree estar anidado y no ejecuta archivos.
  const base = { ...process.env, REGRESION_DIR: salida, ...env };
  delete base.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [script, ...args], { cwd: raiz, encoding: 'utf8', env: base });
  const archivos = fs.readdirSync(salida);
  const texto = archivos.length ? fs.readFileSync(path.join(salida, archivos[0]), 'utf8') : '';
  return { r, archivos, texto, salida };
}

test('regresion: ambas suites pasan => PASA con subtotales', { skip: omitir }, () => {
  const d = tmp();
  const a = escribir(d, 'a.test.js', TRIVIAL);
  const b = escribir(d, 'b.test.js', TRIVIAL);
  const { r, archivos, texto } = correr({ REGRESION_NODE_GLOB: a, REGRESION_E2E_GLOB: b });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(archivos, ['vuelta-007.txt']);
  assert.match(texto, /SUBTOTAL node: total=1 aprobadas=1 fallidas=0/);
  assert.match(texto, /SUBTOTAL navegador: total=1 aprobadas=1 fallidas=0/);
  assert.match(texto, /RESUMEN: total=2 aprobadas=2 fallidas=0 RESULTADO=PASA/);
});

test('regresion: navegador con 0 pruebas => FALLA y exit != 0', { skip: omitir }, () => {
  const d = tmp();
  const a = escribir(d, 'a.test.js', TRIVIAL);
  const vacio = tmp();
  const { r, texto } = correr({ REGRESION_NODE_GLOB: a, REGRESION_E2E_GLOB: path.join(vacio, '*.test.js') });
  assert.notEqual(r.status, 0);
  assert.match(texto, /SUBTOTAL navegador: total=0 .*RESULTADO=FALLA/);
  assert.match(texto, /RESUMEN: .*RESULTADO=FALLA/);
});

test('regresion: navegador no ejecutable (canal inexistente) => FALLA y exit != 0', { skip: omitir }, () => {
  const d = tmp();
  const a = escribir(d, 'a.test.js', TRIVIAL);
  const helpers = pathToFileURL(path.join(raiz, 'tests', 'e2e', 'helpers.js')).href;
  const e = escribir(d, 'e.test.js', `import {test} from 'node:test';
import {ejecutarPy} from '${helpers}';
test('lanza navegador', async () => { await ejecutarPy('detector.py'); });`);
  const { r, texto } = correr({ REGRESION_NODE_GLOB: a, REGRESION_E2E_GLOB: e, BROWSER_CHANNEL: 'canal-que-no-existe' });
  assert.notEqual(r.status, 0);
  assert.match(texto, /SUBTOTAL navegador: .*fallidas=[1-9].*RESULTADO=FALLA/);
  assert.match(texto, /RESUMEN: .*RESULTADO=FALLA/);
});

test('regresion: la salida va a REGRESION_DIR y no a evidencia/regresion', { skip: omitir }, () => {
  const antes = fs.readdirSync(path.join(raiz, 'evidencia', 'regresion')).sort();
  const d = tmp();
  const a = escribir(d, 'a.test.js', TRIVIAL);
  correr({ REGRESION_NODE_GLOB: a, REGRESION_E2E_GLOB: a }, ['--vuelta', '99']);
  assert.deepEqual(fs.readdirSync(path.join(raiz, 'evidencia', 'regresion')).sort(), antes);
});

test('regresion: los archivos de navegador no se ejecutan en paralelo (la prueba de fps va sola)', { skip: omitir }, () => {
  const d = tmp();
  const candado = JSON.stringify(path.join(d, 'candado'));
  const exclusiva = `import {test} from 'node:test'; import fs from 'node:fs';
test('exclusiva', async () => { fs.writeFileSync(${candado}, '', { flag: 'wx' }); await new Promise((r) => setTimeout(r, 1500)); fs.unlinkSync(${candado}); });`;
  const a = escribir(d, 'a.test.js', TRIVIAL);
  escribir(d, 'x.e2e.mjs', exclusiva);
  escribir(d, 'y.e2e.mjs', exclusiva);
  const { r, texto } = correr({ REGRESION_NODE_GLOB: a, REGRESION_E2E_GLOB: path.join(d, '*.e2e.mjs') });
  assert.match(texto, /SUBTOTAL navegador: total=2 aprobadas=2 fallidas=0/);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
