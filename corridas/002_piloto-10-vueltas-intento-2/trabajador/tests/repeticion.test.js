import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { MOVIMIENTO } from '../src/datos/reglas.js';
import { crearPelea, pasoPelea } from '../src/logica/pelea.js';
import { crearRng } from '../src/logica/rng.js';

const dp = (id) => ({ id, alto: 96, ancho: 34, altoAgachado: 61, ...MOVIMIENTO[id] });

function simular(semilla, semillaEntradas, ticks = 3000) {
  const p = crearPelea({ semilla, escenario: 'azotea', luchadores: [dp('cobalto'), dp('jaguara')] });
  const azar = crearRng(semillaEntradas);
  const eventos = [];
  const entrada = () => ({
    arriba: azar() < 0.1, abajo: azar() < 0.1, izq: azar() < 0.4, der: azar() < 0.4,
    golpe: azar() < 0.1, patada: azar() < 0.1,
    pulsado: { golpe: azar() < 0.08, patada: azar() < 0.08 },
  });
  for (let t = 0; t < ticks; t++) eventos.push(...pasoPelea(p, entrada(), entrada()));
  const texto = JSON.stringify({ ...p, rng: p.rng.estado(), eventos });
  return createHash('sha256').update(texto).digest('hex');
}

test('misma semilla y mismas entradas dan el mismo estado', () => {
  assert.equal(simular(42, 5), simular(42, 5));
});

test('entradas distintas dan estado distinto', () => {
  assert.notEqual(simular(42, 5), simular(42, 6));
});

test('la semilla forma parte del estado', () => {
  assert.notEqual(simular(42, 5), simular(43, 5));
});
