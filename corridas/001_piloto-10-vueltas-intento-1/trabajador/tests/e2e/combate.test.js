// T-10: golpes, bloqueo, barrido y modo de cajas en el juego real, con teclas reales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, dirCapturas } from './helpers.js';

const de = (e, tipo) => e.eventos.filter((v) => v.tipo === tipo);

test('combate con teclado: golpe, bloqueo de pie y agachado, barrido y cajas', async () => {
  const srv = await iniciarServidor();
  try {
    fs.mkdirSync(dirCapturas, { recursive: true });
    const r = await ejecutarPy('combate.py', [srv.url, dirCapturas], { timeoutMs: 240000 });
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));

    const [c1, c2] = r.contacto.luchadores;
    assert.ok(c2.x - c1.x >= c1.medio + c2.medio - 1e-6 && c2.x - c1.x <= c1.medio + c2.medio + 1, 'idle en contacto (B-013)');
    const [a, b] = r.golpe.luchadores;
    assert.deepEqual(de(r.golpe, 'hit').map((v) => [v.jugador, v.golpe]), [[0, 'punch']]);
    assert.ok(b.vida < b.vidaMax && a.vida === a.vidaMax);
    assert.ok(r.golpe.efectos.some((e) => e.id === 'hit-spark'));

    assert.deepEqual(de(r.bloqueoPie, 'block').map((v) => v.golpe), ['punch']);
    assert.deepEqual(de(r.bloqueoPie, 'hit'), []);
    assert.deepEqual([r.bloqueoPie.luchadores[1].anim, r.bloqueoPie.luchadores[1].vida], ['block', r.bloqueoPie.luchadores[1].vidaMax]);

    assert.deepEqual(de(r.bloqueoAgachado, 'block').map((v) => v.golpe), ['crouchPunch']);
    assert.deepEqual(de(r.bloqueoAgachado, 'hit'), []);
    assert.equal(r.bloqueoAgachado.luchadores[1].anim, 'crouchBlock');
    assert.equal(r.bloqueoAgachado.luchadores[1].vida, r.bloqueoAgachado.luchadores[1].vidaMax);

    assert.deepEqual(de(r.derribo, 'derribo').map((v) => v.golpe), ['crouchKick']);
    assert.equal(r.derribo.luchadores[1].estado, 'down');
    assert.ok(r.derribo.luchadores[1].vida < r.derribo.luchadores[1].vidaMax);
    assert.equal(r.levantado.luchadores[1].estado, 'idle');

    assert.deepEqual(de(r.cajas, 'hit').map((v) => v.golpe), ['highPunch']);
    assert.equal(r.cajas.luchadores[1].anim, 'crouch', 'el contacto se ve con el rival agachado');

    for (const n of ['contacto', 'golpe', 'bloqueo-pie', 'bloqueo-agachado', 'derribo', 'cajas']) {
      assert.ok(fs.statSync(path.join(dirCapturas, `t10-${n}.png`)).size > 5000, n);
    }
  } finally {
    await srv.cerrar();
  }
});
