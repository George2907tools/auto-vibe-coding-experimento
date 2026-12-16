import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, dirCapturas, raiz } from './helpers.js';
import { decodePNG } from '../../scripts/gen/png.js';

test('KAIRA: el navegador carga kaira.png + kaira.json y dibuja idle en un canvas 480x270 sin errores', async () => {
  const srv = await iniciarServidor();
  try {
    fs.mkdirSync(dirCapturas, { recursive: true });
    const captura = path.join(dirCapturas, 't02-kaira-navegador.png');
    const r = await ejecutarPy('assets_kaira.py', [srv.url, captura]);
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));
    assert.deepEqual(r.kaira.canvas, [480, 270]);
    assert.deepEqual(r.kaira.hoja, [1280, 2304], 'el navegador decodifica la hoja con el tamano declarado');
    assert.equal(r.kaira.frames, 4);
    // los pixeles opacos que ve el navegador por frame coinciden exactamente con los de nuestro decodificador PNG
    const png = decodePNG(fs.readFileSync(path.join(raiz, 'assets', 'sprites', 'kaira.png')));
    const esperado = [];
    for (let i = 0; i < 4; i++) {
      let n = 0;
      for (let y = 0; y < 128; y++) for (let x = 0; x < 160; x++) if (png.data[((y) * png.width + i * 160 + x) * 4 + 3] > 0) n++;
      esperado.push(n);
    }
    assert.deepEqual(r.kaira.opacos, esperado);
    for (const n of r.kaira.opacos) assert.ok(n > 1500, `frame con muy pocos pixeles (${n})`);
    assert.ok(r.pixeles.sprite > 4 * 1500, 'el canvas debe mostrar los 4 frames de idle');
    assert.ok(r.pixeles.colores > 20, 'KAIRA usa una paleta variada (sombreado, ropa, piel)');
    assert.ok(fs.statSync(captura).size > 1000, 'captura creada');
  } finally {
    await srv.cerrar();
  }
});
