import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');

test('existen las carpetas clave', () => {
  const dirs = ['src', 'src/core', 'src/engine', 'src/render', 'src/audio', 'src/input', 'src/ui', 'src/ai', 'src/data',
    'assets/sprites', 'assets/backgrounds', 'assets/sfx', 'assets/music', 'tests', 'scripts', 'server', 'docs',
    'evidencia', 'evidencia/regresion', 'evidencia/capturas', 'tests/e2e', 'tests/e2e/fixtures', 'scripts/gen', 'scripts/gen/stages', 'evidencia/assets', 'evidencia/perf'];
  for (const d of dirs) assert.ok(fs.statSync(path.join(raiz, d)).isDirectory(), d);
});

test('package.json es modulo y tiene los scripts', () => {
  const pkg = JSON.parse(leer('package.json'));
  assert.equal(pkg.name, 'rudos-pixel-arena');
  assert.equal(pkg.type, 'module');
  for (const s of ['start', 'test', 'e2e', 'regresion', 'assets', 'validar-assets']) assert.ok(pkg.scripts[s], s);
});

test('.gitignore excluye node_modules y no evidencia', () => {
  const gi = leer('.gitignore');
  assert.match(gi, /node_modules\//);
  assert.ok(!gi.includes('evidencia'));
});

test('index.html: canvas 480x270 interno y favicon explicito (evita 404 de /favicon.ico)', () => {
  const html = leer('index.html');
  assert.match(html, /<canvas id="game" width="480" height="270">/);
  assert.match(html, /<link rel="icon" href="data:,">/);
});

test('.gitignore excluye .venv/ pero no evidencia/', () => {
  const lineas = leer('.gitignore').split(/\r?\n/).map((l) => l.trim());
  assert.ok(lineas.includes('.venv/'));
  assert.ok(!lineas.some((l) => /^\/?evidencia/.test(l)));
});

test('helpers e2e: pythonDelEntorno elige ruta por plataforma y da ayuda si falta el venv', async () => {
  const { pythonDelEntorno, MENSAJE_VENV } = await import('./e2e/helpers.js');
  const si = () => true;
  assert.match(pythonDelEntorno({ base: 'X', plataforma: 'win32', existe: si }), /\.venv[\\/]Scripts[\\/]python\.exe$/);
  assert.match(pythonDelEntorno({ base: 'X', plataforma: 'linux', existe: si }), /\.venv[\\/]bin[\\/]python$/);
  assert.throws(() => pythonDelEntorno({ base: 'X', plataforma: 'win32', existe: () => false }),
    (e) => e.message.includes('py -3.12 -m venv .venv') && e.message.includes('pip install -r tests/e2e/py/requirements.txt'));
  assert.ok(MENSAJE_VENV.includes('.venv'));
});
