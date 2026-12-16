// BUG: el indicador P1/P2 se colocaba a la altura de pie aunque el luchador estuviera agachado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dibujarIndicador } from '../src/render/sprites.js';
import { PERSONAJES } from '../src/data/personajes.js';
import { SUELO } from '../src/core/constantes.js';

function alturaDibujada(id, estado) {
  let y = null;
  const ctx = { strokeText() {}, fillText: (_texto, _x, valor) => { y = valor; } };
  dibujarIndicador(ctx, { id, estado, x: 480, y: SUELO }, 0, 0);
  return SUELO - y;
}

test('el indicador baja con el luchador agachado y queda sobre su cabeza', () => {
  for (const { id, cuerpo } of PERSONAJES) {
    assert.equal(alturaDibujada(id, 'reposo'), cuerpo.alto + 14, `${id} de pie`);
    assert.equal(alturaDibujada(id, 'agacharse'), cuerpo.altoAgachado + 14, `${id} agachado`);
  }
});

test('el indicador también baja al atacar o bloquear agachado', () => {
  for (const { id, cuerpo } of PERSONAJES) {
    for (const estado of ['golpe_agachado', 'patada_agachada', 'bloqueo_agachado']) {
      assert.equal(alturaDibujada(id, estado), cuerpo.altoAgachado + 14, `${id} ${estado}`);
    }
  }
});

test('no hay indicador flotando sobre un luchador derribado', () => {
  for (const { id } of PERSONAJES) assert.equal(alturaDibujada(id, 'caer'), SUELO, id);
});
