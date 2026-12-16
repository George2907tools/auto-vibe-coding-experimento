import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, dirCapturas, raiz } from './helpers.js';
import { decodePNG } from '../../scripts/gen/png.js';
import { componer } from '../../scripts/gen/pintura.js';
import { ESCENARIOS } from '../../src/data/stages.js';

test('fondos: el navegador importa stages.js y carga los 4 fondos sin errores de consola ni de red', async () => {
  const srv = await iniciarServidor();
  try {
    fs.mkdirSync(dirCapturas, { recursive: true });
    const captura = path.join(dirCapturas, 't04-fondos-navegador.png');
    const r = await ejecutarPy('assets_fondos.py', [srv.url, captura]);
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));
    assert.deepEqual(Object.keys(r.fondos), ESCENARIOS.map((e) => e.id));
    for (const e of ESCENARIOS) {
      const f = r.fondos[e.id];
      assert.deepEqual(f.capas, e.capas.map((c) => [c.id, 960, 270]), e.id);
      assert.equal(f.noOpacos, 0, e.id);
      const capas = e.capas.map((c) => ({ ...decodePNG(fs.readFileSync(path.join(raiz, 'assets', c.archivo))), parallax: c.parallax }));
      const v = componer(capas, 240), k = (260 * 480 + 100) * 4;
      // el canvas puede redondear +-2 al mezclar capas semitransparentes
      f.muestra.forEach((x, i) => assert.ok(Math.abs(x - v.data[k + i]) <= 2, `${e.id}: ${f.muestra} vs ${[...v.data.subarray(k, k + 4)]}`));
    }
    assert.ok(fs.statSync(captura).size > 1000, 'captura creada');
  } finally {
    await srv.cerrar();
  }
});
