import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ANCHO_ESCENARIO, ANCHO_PANTALLA, CAMARA_MAX, DISTANCIA_MAXIMA, MARGEN_CAMARA, ARRIBA, IZQ, DER,
} from '../src/core/constantes.js';
import { crearPelea, pasoPelea } from '../src/core/pelea.js';
import { calcularCamara } from '../src/core/camara.js';

const nueva = () => crearPelea({ p1: 'voltio', p2: 'marea', escenario: 'puerto', semilla: 2 });

function avanzar(e, p1, p2, ticks, revisar) {
  for (let i = 0; i < ticks; i++) {
    pasoPelea(e, { p1, p2 });
    revisar?.(e);
  }
}

function visibles(e) {
  for (const l of e.luchadores) {
    const enPantalla = l.x - e.camara.x;
    assert.ok(enPantalla > 0 && enPantalla < ANCHO_PANTALLA, `fuera de pantalla: ${enPantalla}`);
  }
  const [a, b] = e.luchadores;
  assert.ok(Math.abs(a.x - b.x) <= DISTANCIA_MAXIMA + 1e-9);
  assert.ok(e.camara.x >= 0 && e.camara.x <= CAMARA_MAX);
}

test('cámara acotada a [0, 320] y centrada entre ambos', () => {
  assert.equal(CAMARA_MAX, ANCHO_ESCENARIO - ANCHO_PANTALLA);
  assert.equal(CAMARA_MAX, 320);
  assert.equal(calcularCamara({ x: 400 }, { x: 560 }).x, 160);
  assert.equal(calcularCamara({ x: 500 }, { x: 600 }).x, 230);
  assert.equal(calcularCamara({ x: 20 }, { x: 100 }).x, 0);
  assert.equal(calcularCamara({ x: 860 }, { x: 940 }).x, 320);
  assert.equal(nueva().camara.x, 160);
});

test('la cámara sigue a los luchadores', () => {
  const e = nueva();
  avanzar(e, DER, DER, 40, visibles);
  const [a, b] = e.luchadores;
  assert.ok(e.camara.x > 160);
  assert.equal(e.camara.x, Math.min(CAMARA_MAX, (a.x + b.x) / 2 - ANCHO_PANTALLA / 2));
});

test('al alejarse se detienen en la distancia máxima, con margen a ambos lados', () => {
  const e = nueva();
  avanzar(e, IZQ, DER, 400, visibles);
  const [a, b] = e.luchadores;
  assert.ok(Math.abs(b.x - a.x - DISTANCIA_MAXIMA) < 1e-9);
  assert.ok(a.x - e.camara.x >= MARGEN_CAMARA - 1e-9);
  assert.ok(b.x - e.camara.x <= ANCHO_PANTALLA - MARGEN_CAMARA + 1e-9);
});

test('quien no se mueve no es arrastrado por el que huye', () => {
  const e = nueva();
  const x = e.luchadores[1].x;
  avanzar(e, IZQ, 0, 400, visibles);
  assert.equal(e.luchadores[1].x, x);
});

test('saltando hacia atrás y en las esquinas siguen visibles', () => {
  const e = nueva();
  avanzar(e, ARRIBA | IZQ, ARRIBA | DER, 600, visibles);
  avanzar(e, IZQ, IZQ, 500, visibles);
  assert.equal(e.camara.x, 0);
  avanzar(e, IZQ, ARRIBA | DER, 600, visibles);
  avanzar(e, DER, DER, 800, visibles);
  assert.equal(e.camara.x, CAMARA_MAX);
  avanzar(e, ARRIBA | IZQ, DER, 600, visibles);
});
