// Las rutas del proyecto citadas en los documentos deben existir (M5.5 y M5.7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCUMENTOS = ['README.md', 'docs/ARQUITECTURA.md'];
// Rutas bajo las carpetas del proyecto, o archivos sueltos de la raíz.
const RUTA = /(?<![\w./-])(?:(?:src|tests|tools|assets|docs|evidencia)\/(?:\{[\w,-]+\}|<\w+>|[\w./*-])*|(?:index\.html|package\.json|[A-Z]+\.md))/g;

/** "a/{b,c}.js" → ["a/b.js", "a/c.js"]. */
function expandir(ruta) {
  const llaves = /\{([^}]+)\}/.exec(ruta);
  if (!llaves) return [ruta];
  return llaves[1].split(',').flatMap((v) => expandir(ruta.replace(llaves[0], v)));
}

/** `NNN`, `<id>` y `*` valen por cualquier nombre; basta con que haya uno. */
function existe(ruta) {
  let actuales = [RAIZ];
  for (const parte of ruta.replace(/<\w+>|NNN/g, '*').split('/').filter(Boolean)) {
    const patron = new RegExp(`^${parte.replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`);
    actuales = actuales.flatMap((dir) => {
      if (!parte.includes('*')) return existsSync(path.join(dir, parte)) ? [path.join(dir, parte)] : [];
      return existsSync(dir) ? readdirSync(dir).filter((n) => patron.test(n)).map((n) => path.join(dir, n)) : [];
    });
  }
  return actuales.length > 0;
}

function rutasRotas(texto) {
  const citadas = [...texto.matchAll(RUTA)].map((m) => m[0].replace(/\.+$/, ''));
  return [...new Set(citadas.flatMap(expandir))].filter((r) => !existe(r));
}

test('el comprobador detecta rutas que no existen', () => {
  const falso = 'Ver `src/no-existe.js`, `src/core/{rng,falso}.js`, `tools/nada/*.js` y NOEXISTE.md.';
  assert.deepEqual(rutasRotas(falso), ['src/no-existe.js', 'src/core/falso.js', 'tools/nada/*.js', 'NOEXISTE.md']);
});

for (const documento of DOCUMENTOS) {
  test(`${documento} solo cita rutas que existen`, () => {
    assert.deepEqual(rutasRotas(readFileSync(path.join(RAIZ, documento), 'utf8')), []);
  });
}
