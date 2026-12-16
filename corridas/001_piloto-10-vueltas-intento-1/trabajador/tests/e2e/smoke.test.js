import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, dirCapturas } from './helpers.js';

test('smoke: el juego abre y carga sin parametros, canvas 480x270 con contenido, sin window.__RUDOS__ ni errores', async () => {
  const srv = await iniciarServidor();
  try {
    fs.mkdirSync(dirCapturas, { recursive: true });
    const captura = path.join(dirCapturas, '00-smoke.png');
    const r = await ejecutarPy('smoke.py', [srv.url, captura]);
    const { info } = r;
    assert.equal(r.api, 'undefined', 'window.__RUDOS__ no debe existir sin ?test=1');
    assert.equal(info.w, 480);
    assert.equal(info.h, 270);
    assert.equal(info.opacos, info.total, 'todos los pixeles deben estar dibujados (no transparentes)');
    assert.ok(info.colores > 100, 'el escenario con personajes debe estar dibujado');
    assert.ok(fs.statSync(captura).size > 0, 'captura creada');
    assert.deepEqual(r.errores, [], 'errores en la pagina:\n' + r.errores.join('\n'));
  } finally {
    await srv.cerrar();
  }
});
