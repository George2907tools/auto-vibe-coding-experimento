// Energía (PLAN 5.6): ganancias por evento, multiplicador y límites.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PERSONAJES } from '../src/datos/personajes.js';
import { aplicarEnergia, ENERGIA_MAX, ganarEnergia } from '../src/logica/energia.js';

const par = (a = 'cobalto', b = 'cobalto') => [{ id: a, energia: 0 }, { id: b, energia: 0 }];
const ev = (tipo, atacante = 0) => ({ tipo, atacante, defensor: 1 - atacante, energia: { pegar: 8, recibir: 6, bloquear: 2 } });

test('golpe: el atacante gana pegar × multiplicador y el defensor gana recibir', () => {
  for (const id of Object.keys(PERSONAJES)) {
    for (const k of [0, 1]) {
      const l = par(id, id);
      aplicarEnergia(l, [ev('golpe', k)]);
      assert.ok(Math.abs(l[k].energia - 8 * PERSONAJES[id].energia) < 0.006, `${id} pegar`);
      assert.equal(l[1 - k].energia, 6, `${id} recibir`);
    }
  }
});

test('bloqueo: solo gana el que bloquea, sin multiplicador', () => {
  const l = par('tonelada', 'tonelada');
  aplicarEnergia(l, [ev('bloqueo', 1)]);
  assert.deepEqual([l[0].energia, l[1].energia], [2, 0]);
});

test('golpes mutuos suman a ambos y otros eventos no dan energía', () => {
  const l = par();
  aplicarEnergia(l, [ev('golpe', 0), ev('golpe', 1), { tipo: 'salto', jugador: 0 }, { tipo: 'ko', jugador: 1 }]);
  assert.deepEqual([l[0].energia, l[1].energia], [14, 14]);
});

test('la energía queda entre 0 y 100', () => {
  const l = { energia: 95 };
  ganarEnergia(l, 30);
  assert.equal(l.energia, ENERGIA_MAX);
  ganarEnergia(l, -500);
  assert.equal(l.energia, 0);
});
