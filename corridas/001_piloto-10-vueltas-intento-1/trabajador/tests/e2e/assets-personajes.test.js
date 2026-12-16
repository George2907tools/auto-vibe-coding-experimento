import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, dirCapturas, raiz } from './helpers.js';
import { decodePNG } from '../../scripts/gen/png.js';

const opacos = (png, x0, y0, w, h) => {
  let n = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (png.data[(y * png.width + x) * 4 + 3] > 0) n++;
  return n;
};
const leerPng = (rel) => decodePNG(fs.readFileSync(path.join(raiz, 'assets', rel)));

test('elenco: el navegador carga los 8 personajes y sus efectos sin errores de consola ni de red', async () => {
  const srv = await iniciarServidor();
  try {
    fs.mkdirSync(dirCapturas, { recursive: true });
    const captura = path.join(dirCapturas, 't03b-elenco-navegador.png');
    const r = await ejecutarPy('assets_personajes.py', [srv.url, captura]);
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));
    const manifest = JSON.parse(fs.readFileSync(path.join(raiz, 'assets', 'manifest.json'), 'utf8'));
    assert.deepEqual(Object.keys(r.elenco.personajes), ['kaira', 'tolo', 'teo', 'ofira', 'ceiba', 'ascua', 'tuerca', 'obsidio']);
    for (const [id, p] of Object.entries(r.elenco.personajes)) {
      const c = manifest.characters[id], png = leerPng(c.sheet);
      assert.deepEqual(p.hoja, c.size, id);
      const esperado = p.opacos.map((_, i) => opacos(png, i * 160, c.animations.idle.row * 128, 160, 128));
      assert.deepEqual(p.opacos, esperado, id);
      assert.ok(p.opacos.every((n) => n > 1000), id);
    }
    assert.deepEqual(Object.keys(r.elenco.efectos).sort(), Object.keys(manifest.fx).sort());
    for (const [id, e] of Object.entries(r.elenco.efectos)) {
      const f = manifest.fx[id], png = leerPng(f.file);
      assert.deepEqual(e.tira, f.size, id);
      assert.equal(e.opacos, opacos(png, 0, 0, f.size[0] / f.frames, f.size[1]), id);
    }
    assert.ok(fs.statSync(captura).size > 1000, 'captura creada');
  } finally {
    await srv.cerrar();
  }
});
