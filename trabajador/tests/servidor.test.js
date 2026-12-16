import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { iniciarServidor } from '../tools/servidor.js';

let servidor;
let url;

before(async () => ({ servidor, url } = await iniciarServidor({ puerto: 0 })));
after(() => new Promise((resolve) => servidor.close(resolve)));

/** Petición sin normalizar la ruta (fetch eliminaría los ".."). */
function pedir(ruta) {
  const { hostname, port } = new URL(url);
  return new Promise((resolve, reject) => {
    request({ hostname, port, path: ruta }, (res) => {
      res.resume();
      res.on('end', () => resolve({ estado: res.statusCode, tipo: res.headers['content-type'] }));
    }).on('error', reject).end();
  });
}

test('el puerto 0 asigna un puerto libre', () => {
  assert.ok(Number(new URL(url).port) > 0);
});

test('sirve index.html y módulos JS con el MIME correcto', async () => {
  assert.deepEqual(await pedir('/'), { estado: 200, tipo: 'text/html; charset=utf-8' });
  assert.deepEqual(await pedir('/src/main.js?v=1'), { estado: 200, tipo: 'text/javascript; charset=utf-8' });
});

test('responde 404 a un recurso inexistente', async () => {
  assert.equal((await pedir('/no-existe.png')).estado, 404);
});

test('rechaza path traversal y archivos ocultos', async () => {
  const rutas = ['/../SPEC.md', '/..%2f..%2fSPEC.md', '/%2e%2e/%2e%2e/x', '/..%5c..%5cx',
    '/src/../../x', '/C:/Windows/win.ini', '/.git/config', '/.gitignore'];
  for (const ruta of rutas) assert.equal((await pedir(ruta)).estado, 403, ruta);
  assert.equal((await pedir('/%E0%A4%A')).estado, 400);
});
