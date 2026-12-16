// La lógica, la IA y los datos no tocan el navegador, el reloj ni el azar global.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const CARPETAS = ['src/logica', 'src/ia', 'src/datos'];
const PROHIBIDO = /\b(window|document|Image|Audio|performance|Date)\b|\bMath\s*\.\s*random\b/;

// Borra comentarios conservando las cadenas (una URL con // no es un comentario).
function sinComentarios(codigo) {
  return codigo.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/.*/g,
    (todo, cadena) => cadena ?? todo.replace(/[^\n]/g, ' '),
  );
}

function archivos(carpeta) {
  if (!existsSync(carpeta)) return [];
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(carpeta, e.name);
    if (e.isDirectory()) return archivos(ruta);
    return /\.[cm]?js$/.test(e.name) ? [ruta] : [];
  });
}

test('el detector ignora comentarios y encuentra usos reales', () => {
  assert.doesNotMatch(sinComentarios('// window\n/* Date\nMath.random */ const a = 1;'), PROHIBIDO);
  for (const malo of ['window.x', 'new Date()', 'Math . random()', "const u = 'http://x'; document.body"]) {
    assert.match(sinComentarios(malo), PROHIBIDO, malo);
  }
});

test('src/logica, src/ia y src/datos son puros', () => {
  const fallos = [];
  for (const archivo of CARPETAS.flatMap((c) => archivos(join(RAIZ, c)))) {
    sinComentarios(readFileSync(archivo, 'utf8')).split('\n').forEach((linea, i) => {
      if (PROHIBIDO.test(linea)) fallos.push(`${archivo}:${i + 1}: ${linea.trim()}`);
    });
  }
  assert.deepEqual(fallos, []);
});
