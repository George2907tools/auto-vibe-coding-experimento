import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { arrancar } from '../tools/servidor.js';

const CARPETA_PRUEBAS = fileURLToPath(new URL('.', import.meta.url));

// Petición cruda: fetch normaliza "../" y ocultaría el ataque.
function pedir(puerto, path, method = 'GET') {
  return new Promise((resolver, rechazar) => {
    const req = request({ host: '127.0.0.1', port: puerto, path, method, agent: false }, (res) => {
      const trozos = [];
      res.on('data', (t) => trozos.push(t));
      res.on('end', () =>
        resolver({
          codigo: res.statusCode,
          tipo: res.headers['content-type'],
          cuerpo: Buffer.concat(trozos).toString(),
        }),
      );
    });
    req.on('error', rechazar);
    req.end();
  });
}

const MIME = {
  'a.html': 'text/html; charset=utf-8',
  'a.js': 'text/javascript; charset=utf-8',
  'a.mjs': 'text/javascript; charset=utf-8',
  'a.css': 'text/css; charset=utf-8',
  'a.json': 'application/json; charset=utf-8',
  'a.png': 'image/png',
  'a.wav': 'audio/wav',
  'a.ogg': 'audio/ogg',
  'a.mp3': 'audio/mpeg',
};

describe('servidor estático', () => {
  let base;
  let servidor;

  before(async () => {
    base = await mkdtemp(join(CARPETA_PRUEBAS, 'tmp-servidor-'));
    const raiz = join(base, 'raiz con espacios');
    await mkdir(join(raiz, '.git'), { recursive: true });
    await mkdir(join(raiz, '.venv'));
    await mkdir(join(raiz, '.claude'));
    await mkdir(join(base, 'fuera'));
    for (const nombre of Object.keys(MIME)) await writeFile(join(raiz, nombre), 'x');
    await writeFile(join(raiz, 'index.html'), 'INICIO');
    for (const oculto of ['.git/config', '.venv/secreto', '.claude/secreto', '.env']) {
      await writeFile(join(raiz, oculto), 'SECRETO');
    }
    await writeFile(join(base, 'fuera', 'secreto.txt'), 'SECRETO');
    // Uniones de directorio: no requieren permisos de administrador en Windows.
    await symlink(join(base, 'fuera'), join(raiz, 'enlace'), 'junction');
    await symlink(join(raiz, '.git'), join(raiz, 'visible'), 'junction');
    servidor = await arrancar({ raiz, puerto: 0 });
  });

  after(async () => {
    await servidor?.cerrar();
    await rm(base, { recursive: true, force: true });
  });

  test('entrega cada tipo con su MIME', async () => {
    for (const [nombre, mime] of Object.entries(MIME)) {
      const r = await pedir(servidor.puerto, `/${nombre}`);
      assert.equal(r.codigo, 200, nombre);
      assert.equal(r.tipo, mime, nombre);
    }
  });

  test('la raíz sirve index.html y HEAD no envía cuerpo', async () => {
    assert.equal((await pedir(servidor.puerto, '/?v=1')).cuerpo, 'INICIO');
    const r = await pedir(servidor.puerto, '/', 'HEAD');
    assert.equal(r.codigo, 200);
    assert.equal(r.cuerpo, '');
  });

  test('rechaza rutas fuera de la raíz, ocultos y URL inválidas', async () => {
    const rutas = [
      '/../fuera/secreto.txt',
      '/%2e%2e/fuera/secreto.txt',
      '/%2E%2E%2Ffuera%2Fsecreto.txt',
      '/..%5cfuera%5csecreto.txt',
      '/..\\fuera\\secreto.txt',
      '/C:/Windows/win.ini',
      '/%43%3a%5cWindows%5cwin.ini',
      '//127.0.0.1/c$/Windows/win.ini',
      '/a.js%00.png',
      '/%',
      '/%zz',
      '/%c0%ae%c0%ae/fuera/secreto.txt',
      '/.git/config',
      '/%2egit/config',
      '/.venv/secreto',
      '/.claude/secreto',
      '/.env',
      '/.git./config',
      '/enlace/secreto.txt',
      '/visible/config',
      '/GIT~1/config',
      '/a.js::$DATA',
    ];
    for (const ruta of rutas) {
      const r = await pedir(servidor.puerto, ruta);
      assert.ok([400, 403, 404].includes(r.codigo), `${ruta} -> ${r.codigo}`);
      assert.ok(!r.cuerpo.includes('SECRETO'), `${ruta} filtró contenido`);
    }
  });

  test('sigue vivo tras las peticiones inválidas y solo admite GET y HEAD', async () => {
    assert.equal((await pedir(servidor.puerto, '/no-existe')).codigo, 404);
    assert.equal((await pedir(servidor.puerto, '/a.js', 'POST')).codigo, 405);
    assert.equal((await pedir(servidor.puerto, '/a.js')).codigo, 200);
  });
});
