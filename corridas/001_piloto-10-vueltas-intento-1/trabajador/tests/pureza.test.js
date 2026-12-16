// Los modulos puros (PLAN seccion 2) corren en Node: no tocan DOM, canvas ni audio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARPETAS = ['src/engine', 'src/ai', 'src/data'];
// Los que aun no existen se revisaran en cuanto se creen.
const SUELTOS = ['src/core/loop.js', 'src/core/perf.js', 'src/core/rng.js', 'src/core/events.js', 'src/input/bindings.js'];
const PROHIBIDO = /\b(document|window|navigator|localStorage|AudioContext|getContext|requestAnimationFrame|cancelAnimationFrame|HTMLElement|Image|Audio|createImageBitmap|fetch)\b/;

const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');

function modulos() {
  const lista = SUELTOS.filter((f) => fs.existsSync(path.join(raiz, f)));
  for (const c of CARPETAS) {
    for (const f of fs.readdirSync(path.join(raiz, c), { recursive: true })) {
      if (String(f).endsWith('.js')) lista.push(`${c}/${String(f).replace(/\\/g, '/')}`);
    }
  }
  return lista;
}

test('los modulos puros no referencian DOM, canvas ni audio y se importan en Node', async () => {
  const lista = modulos();
  for (const f of ['src/core/loop.js', 'src/core/perf.js', 'src/data/stages.js', 'src/data/characters.js', 'src/data/defaults.js',
    'src/input/bindings.js', 'src/engine/fighter.js', 'src/engine/physics.js', 'src/engine/match.js', 'src/engine/camera.js',
    'src/engine/inputBuffer.js']) assert.ok(lista.includes(f), f);
  for (const f of lista) {
    const m = PROHIBIDO.exec(sinComentarios(fs.readFileSync(path.join(raiz, f), 'utf8')));
    assert.equal(m, null, `${f} usa ${m?.[0]}`);
    await import(pathToFileURL(path.join(raiz, f)).href);
  }
});

test('el detector de pureza detecta usos prohibidos e ignora comentarios', () => {
  assert.match(sinComentarios('const x = window.innerWidth;'), PROHIBIDO);
  assert.match(sinComentarios("c.getContext('2d')"), PROHIBIDO);
  assert.doesNotMatch(sinComentarios('// document\n/* window */\nconst a = 1; // canvas getContext'), PROHIBIDO);
});
