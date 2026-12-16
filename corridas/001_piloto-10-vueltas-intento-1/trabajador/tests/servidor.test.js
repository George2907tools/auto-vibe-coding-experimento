import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../server/server.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let srv, port, srvFix, portFix, tmp, symlinkOk = false;

function pedir(p, prt, { method = 'GET' } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: prt, path: p, method }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}
const get = (p, o) => pedir(p, port, o);
const getFix = (p, o) => pedir(p, portFix, o);

before(async () => {
  srv = await startServer({ port: 0, root: raiz });
  port = srv.address().port;
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rudos-fix-'));
  const raizFix = path.join(tmp, 'raiz');
  fs.mkdirSync(raizFix);
  fs.writeFileSync(path.join(tmp, 'secreto.txt'), 'SECRETO-FUERA');
  fs.writeFileSync(path.join(raizFix, 'index.html'), '<canvas>');
  for (const e of ['png', 'json', 'wav', 'mp3', 'ogg', 'xyz']) {
    fs.writeFileSync(path.join(raizFix, `a.${e}`), e === 'json' ? '{}' : 'datos');
  }
  try {
    fs.symlinkSync(path.join(tmp, 'secreto.txt'), path.join(raizFix, 'enlace.txt'), 'file');
    symlinkOk = true;
  } catch { symlinkOk = false; }
  srvFix = await startServer({ port: 0, root: raizFix });
  portFix = srvFix.address().port;
});

after(async () => {
  await new Promise((r) => srv.close(r));
  await new Promise((r) => srvFix.close(r));
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('GET / e /index.html devuelven el HTML con canvas', async () => {
  for (const p of ['/', '/index.html']) {
    const r = await get(p);
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-type'], 'text/html; charset=utf-8');
    assert.match(r.body.toString(), /<canvas/);
    assert.equal(r.headers['cache-control'], 'no-store');
  }
});

test('GET /src/main.js es text/javascript', async () => {
  const r = await get('/src/main.js');
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'text/javascript; charset=utf-8');
});

test('HEAD no devuelve cuerpo', async () => {
  const r = await get('/index.html', { method: 'HEAD' });
  assert.equal(r.status, 200);
  assert.equal(r.body.length, 0);
});

test('tipos MIME por extension', async () => {
  const esperado = { png: 'image/png', json: 'application/json', wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', xyz: 'application/octet-stream' };
  for (const [e, mime] of Object.entries(esperado)) {
    const r = await getFix(`/a.${e}`);
    assert.equal(r.status, 200, e);
    assert.equal(r.headers['content-type'], mime, e);
  }
});

test('404 para archivos inexistentes', async () => {
  assert.equal((await get('/no-existe.js')).status, 404);
  assert.equal((await get('/src/')).status, 404);
});

test('intentos de salir de la raiz no devuelven contenido', async () => {
  const spec = fs.readFileSync(path.join(raiz, 'SPEC.md'), 'utf8').slice(0, 40);
  const rutas = ['/../SPEC.md', '/%2e%2e/SPEC.md', '/..%2fSPEC.md', '/%2e%2e%5cSPEC.md', '/src/../../x', '/a%00.js', '/src/..%5c..%5cSPEC.md', '/C:/Windows/win.ini', '/%2e%2e%2fSPEC.md'];
  for (const p of rutas) {
    const r = await get(p);
    assert.notEqual(r.status, 200, p);
    assert.ok(!r.body.toString().includes(spec), p);
  }
});

test('.git, node_modules, server y dotfiles no se sirven', async () => {
  for (const p of ['/.git/config', '/.gitignore', '/node_modules/', '/node_modules/x.js', '/server/server.js', '/.claude/settings.json']) {
    const r = await get(p);
    assert.ok([403, 404].includes(r.status), `${p} -> ${r.status}`);
    assert.ok(!r.body.toString().includes('createServer'), p);
  }
});

test('metodos distintos de GET/HEAD dan 405', async () => {
  for (const m of ['POST', 'PUT', 'DELETE']) {
    assert.equal((await get('/', { method: m })).status, 405, m);
  }
});

test('symlink hacia fuera de la raiz no se sirve', async (t) => {
  if (!symlinkOk) return t.skip('no se pudieron crear symlinks (permisos en Windows)');
  const r = await getFix('/enlace.txt');
  assert.notEqual(r.status, 200);
  assert.ok(!r.body.toString().includes('SECRETO-FUERA'));
});
