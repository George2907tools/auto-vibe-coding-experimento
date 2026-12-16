// T-08/T-09: entrada de 2 jugadores y movimiento en el juego real, con teclas reales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, dirCapturas } from './helpers.js';
import { controlesPorDefecto } from '../../src/input/bindings.js';

const campos = (e, k) => e.luchadores.map((f) => f[k]);

test('juego con teclado: dos jugadores, salto, agachado, volteo, limites, foco y teclas reasignables', async () => {
  const srv = await iniciarServidor();
  try {
    fs.mkdirSync(dirCapturas, { recursive: true });
    const r = await ejecutarPy('movimiento.py', [srv.url, dirCapturas], { timeoutMs: 240000 });
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));

    assert.equal(r.inicio.modo, 'juego');
    assert.deepEqual(campos(r.inicio, 'x'), [390, 570]);
    assert.deepEqual(campos(r.pulsacionBreve, 'estado'), ['air', 'air']);
    assert.deepEqual(campos(r.caminar, 'estado'), ['walk', 'walk']);
    assert.ok(r.caminar.luchadores[0].x < 390 && r.caminar.luchadores[1].x > 570, 'ambos a la vez');
    assert.deepEqual(campos(r.salto, 'anim'), ['jump', 'jump']);
    assert.deepEqual(campos(r.agachado, 'anim'), ['crouch', 'crouch']);

    assert.ok(r.antesCruce.luchadores[0].x < r.antesCruce.luchadores[1].x);
    assert.equal(r.enElAire.luchadores[0].mirando, 1, 'en el aire conserva orientacion');
    assert.ok(r.volteo.luchadores[0].x > r.volteo.luchadores[1].x, 'cruzaron');
    assert.deepEqual(campos(r.volteo, 'mirando'), [-1, 1]);

    const borde = (e) => e.luchadores.map((f) => [f.x - f.medio, f.x + f.medio]).flat();
    assert.deepEqual([r.bordeIzquierdo.camara, Math.min(...borde(r.bordeIzquierdo))], [0, 24]);
    assert.deepEqual([r.bordeDerecho.camara, Math.max(...borde(r.bordeDerecho))], [480, 936]);
    const [x1, x2] = campos(r.pantalla, 'x');
    assert.ok(Math.abs(Math.abs(x1 - x2) - 400) < 1e-6, `separacion ${x1 - x2}`);
    for (const x of [x1, x2]) assert.ok(x - r.pantalla.camara >= 24 && x - r.pantalla.camara <= 456);

    assert.deepEqual(r.prevenidas, [['ArrowDown', false, true], ['ArrowDown', true, false]]);
    assert.equal(r.blur.luchadores[0].estado, 'idle', 'al perder el foco se sueltan las teclas');
    assert.equal(r.blur.entrada.p1.left, false);

    assert.equal(r.conflicto.ok, false);
    assert.deepEqual(r.conflicto.conflicto, { grupo: 'p2', accion: 'up' });
    assert.deepEqual(r.reasignado, { ok: true, guardado: true });
    assert.equal(r.trasRecarga.p1.right, 'KeyV');
    assert.equal(r.teclaVieja, 0);
    assert.ok(r.teclaNueva > 20);
    assert.deepEqual(r.trasDano, controlesPorDefecto());

    for (const n of ['caminar', 'salto', 'agachado', 'volteo', 'borde-izquierdo', 'borde-derecho']) {
      assert.ok(fs.statSync(path.join(dirCapturas, `t09-${n}.png`)).size > 5000, n);
    }
  } finally {
    await srv.cerrar();
  }
});
