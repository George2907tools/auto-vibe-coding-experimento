// M0.5: cada archivo de assets/ con URL, autor y licencia; sin entradas huerfanas. Y rotulos sin marcas (B-010).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validarCreditos, listarArchivos, leerCreditos } from '../scripts/validar-creditos.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const real = fs.readFileSync(path.join(raiz, 'CREDITS.md'), 'utf8');
let tmp;
before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rudos-creditos-'));
  fs.cpSync(path.join(raiz, 'assets'), path.join(tmp, 'assets'), { recursive: true });
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function validar(texto) {
  fs.writeFileSync(path.join(tmp, 'CREDITS.md'), texto);
  const errores = [];
  validarCreditos({ raiz: tmp, err: (r, t) => errores.push(t), info: [] });
  return errores;
}
const cambiar = (archivo, fn) => real.split('\n').map((l) => (l.startsWith(`| ${archivo} |`) ? fn(l) : l)).join('\n');
const sinCampo = (i) => (l) => { const c = l.split('|'); c[i] = '  '; return c.join('|'); };

test('el repositorio: una entrada completa por cada archivo de assets/ (fondos, efectos, audio y manifest)', () => {
  const archivos = listarArchivos(path.join(raiz, 'assets'));
  assert.equal(archivos.length, 74);
  assert.equal(leerCreditos(real).length, archivos.length);
  assert.ok(!archivos.some((a) => a.endsWith('.gitkeep')));
  assert.deepEqual(validar(real), []);
  assert.match(fs.readFileSync(path.join(raiz, 'LICENSE-ASSETS.md'), 'utf8'), /CC0-1\.0/);
});

test('negativa: archivo sin entrada', () => {
  assert.deepEqual(validar(cambiar('assets/sfx/ko.wav', () => '')), ['assets/sfx/ko.wav no aparece en CREDITS.md']);
  const extra = path.join(tmp, 'assets/sfx/.gitkeep');
  fs.writeFileSync(extra, '');
  assert.deepEqual(validar(real), ['assets/sfx/.gitkeep no aparece en CREDITS.md']);
  fs.rmSync(extra);
});

test('negativa: entrada que apunta a un archivo inexistente, y entrada duplicada', () => {
  const fila = '| assets/sfx/fantasma.wav | x.js | alguien | CC0-1.0 | - |';
  assert.deepEqual(validar(`${real}\n${fila}\n`), ['CREDITS.md apunta a un archivo inexistente: assets/sfx/fantasma.wav']);
  const doble = cambiar('assets/sfx/ko.wav', (l) => `${l}\n${l}`);
  assert.deepEqual(validar(doble), ['assets/sfx/ko.wav: entrada duplicada en CREDITS.md']);
});

test('negativa: entrada sin URL, sin autor o sin licencia', () => {
  for (const [i, campo] of [[2, 'url'], [3, 'autor'], [4, 'licencia']]) {
    assert.deepEqual(validar(cambiar('assets/music/menu.wav', sinCampo(i))), [`assets/music/menu.wav: falta ${campo} en CREDITS.md`]);
  }
});

test('el validador completo sale con codigo 1 si falta una entrada', () => {
  validar(cambiar('assets/sfx/golpe.wav', () => ''));
  const p = spawnSync(process.execPath, [path.join(raiz, 'scripts/validar-assets.js'), '--raiz', tmp], { encoding: 'utf8' });
  assert.equal(p.status, 1, p.stdout);
  assert.match(p.stdout, /assets\/sfx\/golpe\.wav no aparece[\s\S]*RESULTADO: FALLA/);
});

test('regresion B-010: los rotulos de la Azotea son genericos, sin nombres que coincidan con marcas', () => {
  const t = fs.readFileSync(path.join(raiz, 'scripts/gen/stages/azotea.js'), 'utf8');
  const rotulos = [...t.matchAll(/letrero\(t, \d+, \d+, '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(rotulos, ['FIDEOS', 'TALLER', 'HOTEL', 'FARMACIA', 'JUGOS', 'AZOTEA 7']);
  assert.doesNotMatch(t, /LUMA|NOCTA|BRUMA|GRILLO|QUILLA/);
});
