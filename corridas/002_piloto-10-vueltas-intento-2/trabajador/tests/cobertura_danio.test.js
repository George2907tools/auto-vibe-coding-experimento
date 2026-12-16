// Casos de daño sin cubrir en otros archivos: lo que resta un ataque bloqueado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ESPECIALES } from '../src/datos/especiales.js';
import { PERSONAJES } from '../src/datos/personajes.js';
import { crearPelea, pasoPelea } from '../src/logica/pelea.js';

const dp = (id) => ({ id, ...JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url))).cuerpo });
const entrada = (t = {}, pulsar = []) => ({
  arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false,
  ...t, pulsado: Object.fromEntries(pulsar.map((k) => [k, true])),
});

/** J1 pulsa `pulsar[t]` en el tick t y J2 se cubre (atrás) desde el tick `desde`. */
function bloqueado(pulsar, { vida, desde = 0, distancia = 60 } = {}) {
  const p = crearPelea({ semilla: 3, escenario: 'mercado', luchadores: [dp('cobalto'), dp('cobalto')] });
  const [a, b] = p.luchadores;
  Object.assign(a, { x: 400, orientacion: 1 });
  Object.assign(b, { x: 400 + distancia, orientacion: -1, vida: vida ?? b.vida });
  const eventos = [];
  for (let t = 0; t < 120; t++) {
    eventos.push(...pasoPelea(p, entrada({}, pulsar[t] ?? []), entrada({ der: t >= desde })));
  }
  return { b, eventos };
}

const danios = (eventos) => eventos.filter((e) => e.tipo === 'bloqueo').map((e) => e.danio);
const { patada } = PERSONAJES.cobalto.movimientos;
const cometa = ESPECIALES.find((e) => e.id === 'cometa_azul');
const PROYECTIL = [['abajo'], ['der'], ['golpe']];

test('un ataque normal bloqueado no resta vida', () => {
  const { b, eventos } = bloqueado([['patada']], { desde: patada.arranque - 1 });
  assert.deepEqual(danios(eventos), [0]);
  assert.equal(b.vida, b.vidaMax);
});

test('un especial bloqueado resta solo su daño de bloqueo', () => {
  const { b, eventos } = bloqueado(PROYECTIL, { distancia: 150 });
  assert.ok(cometa.danioBloqueo > 0);
  assert.deepEqual(danios(eventos), [cometa.danioBloqueo]);
  assert.equal(b.vida, b.vidaMax - cometa.danioBloqueo);
});

test('el daño de bloqueo puede dejar KO, sin vida negativa', () => {
  const { b, eventos } = bloqueado(PROYECTIL, { distancia: 150, vida: 1 });
  assert.equal(b.vida, 0);
  assert.deepEqual(danios(eventos), [1]);
  assert.deepEqual(eventos.filter((e) => e.tipo === 'ko').map((e) => e.jugador), [1]);
});
