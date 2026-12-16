// T-07: escena provisional en los 4 escenarios, API de pruebas, escalado y error de carga visible.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, dirCapturas } from './helpers.js';

test('motor en el navegador: escenas, reflejo, escala entera, API solo con ?test=1 y error de carga', async () => {
  const srv = await iniciarServidor();
  try {
    fs.mkdirSync(dirCapturas, { recursive: true });
    const r = await ejecutarPy('motor.py', [srv.url, dirCapturas], { timeoutMs: 240000 });
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));

    assert.deepEqual(Object.keys(r.escenas), ['mercado', 'azotea', 'cantera', 'ciudadela']);
    for (const [id, e] of Object.entries(r.escenas)) {
      assert.equal(e.nombre, 'prueba', id);
      assert.equal(e.estado.escenario, id);
      assert.ok(e.despues > e.antes, `${id}: la logica avanza`);
      assert.ok(e.perf.frames > 0, `${id}: hay metricas`);
      assert.deepEqual(e.estado.luchadores.map((l) => l.mirando), [1, -1], id);
      assert.ok(fs.statSync(path.join(dirCapturas, `t07-escena-${id}.png`)).size > 5000);
    }
    assert.deepEqual(r.escenas.cantera.estado.luchadores.map((l) => [l.id, l.anim]), [['ceiba', 'idle'], ['ascua', 'kick']]);

    assert.ok(r.reflejo.opacos > 1000);
    assert.equal(r.reflejo.distintos, 0, 'el sprite reflejado debe ser el espejo exacto respecto del ancla');

    const escalas = Object.fromEntries(Object.entries(r.escalas).map(([k, v]) => [k, [v.w, v.h]]));
    assert.deepEqual(escalas, { '1000x600': [960, 540], '1920x1080': [1920, 1080], '500x400': [480, 270], '960x540': [960, 540] });
    for (const v of Object.values(r.escalas)) assert.deepEqual([v.interno, v.suavizado], [[480, 270], 'pixelated']);
    assert.deepEqual([r.zoom.w, r.zoom.h], [1280, 720], 'con zoom 150 % la escala es entera en pixeles fisicos (x4)');

    assert.equal(r.apiSinTest, 'undefined');

    assert.equal(r.fallo.escena, 'error');
    assert.equal(r.fallo.error.archivo, 'assets/sprites/tolo.png');
    assert.match(r.fallo.error.motivo, /404/);
    assert.equal(r.fallo.pasos, 0);
    assert.deepEqual(r.fallo.pixel, [48, 12, 20, 255], 'la pantalla de error sigue visible');
    // Solo se admite el error provocado.
    const ajenos = r.fallo.errores.filter((e) => !(e.includes('assets/sprites/tolo.png') && e.includes('404')));
    assert.deepEqual(ajenos, []);
    assert.ok(r.fallo.errores.length > 0);
    assert.ok(fs.statSync(path.join(dirCapturas, 't07-error-carga.png')).size > 2000);
  } finally {
    await srv.cerrar();
  }
});
