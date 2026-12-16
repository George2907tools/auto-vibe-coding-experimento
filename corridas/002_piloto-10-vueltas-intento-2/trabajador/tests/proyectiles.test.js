import test from 'node:test';
import assert from 'node:assert/strict';
import { especialesDe } from '../src/datos/especiales.js';
import {
  crearProyectiles, puedeLanzar, lanzar, cajaDe, quitar, avanzar, chocar, encuentro, vaciar,
} from '../src/logica/proyectiles.js';

const cometa = especialesDe('cobalto')[0];
const quien = (x, orientacion) => ({ x, y: 0, orientacion });

test('lanza reflejado según la orientación, uno por jugador', () => {
  const lista = crearProyectiles();
  const a = lanzar(lista, 1, quien(200, 1), cometa);
  const b = lanzar(lista, 2, quien(600, -1), cometa);
  assert.deepEqual(cajaDe(a), { x: 222, y: -70, w: 32, h: 28 });
  assert.equal(b.x, 600 - 22 - 32);
  assert.equal(puedeLanzar(lista, 1), false);
  assert.equal(lanzar(lista, 1, quien(200, 1), cometa), null);
  quitar(lista, a);
  assert.equal(puedeLanzar(lista, 1), true);
  assert.equal(lanzar(lista, 1, quien(200, 1), especialesDe('cobalto')[1]), null);
});

test('avanza y sale por vida o por los bordes', () => {
  const lista = crearProyectiles();
  const a = lanzar(lista, 1, quien(200, 1), cometa);
  avanzar(lista);
  assert.equal(a.x, 227.5);
  for (let i = 0; i < 109; i += 1) avanzar(lista);
  assert.equal(lista.length, 0, 'vida');
  for (const l of [quien(960, 1), quien(60, -1)]) {
    lanzar(lista, 1, l, cometa);
    for (let i = 0; i < 20; i += 1) avanzar(lista);
    assert.equal(lista.length, 0, 'borde');
  }
});

test('dos proyectiles enemigos se anulan', () => {
  const lista = crearProyectiles();
  lanzar(lista, 1, quien(200, 1), cometa);
  lanzar(lista, 2, quien(500, -1), cometa);
  let eventos = [];
  for (let i = 0; i < 60 && !eventos.length; i += 1) {
    avanzar(lista);
    eventos = chocar(lista);
  }
  assert.equal(eventos.length, 1);
  assert.equal(eventos[0].x, 350);
  assert.equal(lista.length, 0);
});

test('encuentro con armadura y contraataque; vaciar', () => {
  assert.equal(encuentro(), 'impacto');
  assert.equal(encuentro({ armadura: 1 }), 'armadura');
  assert.equal(encuentro({ armadura: 1, contraActiva: true }), 'anulado');
  const lista = crearProyectiles();
  lanzar(lista, 1, quien(200, 1), cometa);
  vaciar(lista);
  assert.equal(lista.length, 0);
});
