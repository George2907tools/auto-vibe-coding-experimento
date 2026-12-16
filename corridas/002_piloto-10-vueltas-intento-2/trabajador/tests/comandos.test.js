import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESPECIALES, especialesDe } from '../src/datos/especiales.js';
import {
  crearBuffer, registrar, vaciar, detectarEspecial, puedeCancelarSalto,
} from '../src/logica/comandos.js';

const tecla = (d, o) => ({ adelante: o === 1 ? 'der' : 'izq', atras: o === 1 ? 'izq' : 'der' })[d] ?? d;

/** pasos: [[pulsaciones, ticks vacíos previos]] */
function pulsar(buffer, o, nombres, hueco = 1) {
  for (let i = 1; i < hueco; i += 1) registrar(buffer, { pulsado: {} }, o);
  registrar(buffer, { pulsado: Object.fromEntries(nombres.map((n) => [tecla(n, o), true])) }, o);
}

function hacer(secuencia, boton, o = 1, entre = 4, alBoton = 3) {
  const b = crearBuffer();
  secuencia.forEach((d, i) => pulsar(b, o, [d], i ? entre : 1));
  if (alBoton === 0) {
    const ultimo = b.datos[b.tick % 30];
    ultimo[boton] = true;
  } else pulsar(b, o, [boton], alBoton);
  return b;
}

test('16 especiales: 2 por personaje, costos, proyectiles y animaciones válidas', () => {
  assert.equal(ESPECIALES.length, 16);
  assert.equal(new Set(ESPECIALES.map((e) => e.id)).size, 16);
  const efectos = JSON.parse(readFileSync(new URL('../assets/efectos/efectos.json', import.meta.url)));
  for (const e of ESPECIALES) {
    assert.deepEqual(especialesDe(e.personaje).map((x) => x.costo), [0, 50]);
    if (e.proyectil) assert.ok(efectos.animaciones[e.proyectil.sprite], e.id);
    else assert.ok(e.impactos.length || e.contra, e.id);
    for (const i of e.impactos) assert.ok(i.desde <= i.hasta && i.hasta < e.activo, e.id);
  }
});

for (const e of ESPECIALES) {
  test(`secuencia y límites: ${e.id} en ambas orientaciones`, () => {
    for (const o of [1, -1]) {
      const d = (...a) => detectarEspecial(hacer(e.secuencia, e.boton, o, ...a), e.personaje, 100, e.boton)?.id;
      assert.equal(d(), e.id);
      // Con 3 pasos, 12 + 12 + 10 no cabe en el búfer de 30: cada límite se prueba aparte.
      const corto = e.secuencia.length < 3;
      assert.equal(d(12, corto ? 10 : 4), e.id, 'paso justo dentro');
      assert.equal(d(corto ? 12 : 9, 10), e.id, 'botón justo dentro');
      assert.equal(d(4, 0), e.id, 'botón simultáneo');
      assert.notEqual(d(13, 3), e.id, 'paso fuera de ventana');
      assert.notEqual(d(4, 11), e.id, 'botón fuera de ventana');
    }
  });
}

const detectar = (sec, boton, id, energia, o = 1) =>
  detectarEspecial(hacer(sec.split(' '), boton, o), id, energia, boton)?.id ?? null;

test('sufijo de Obsidiano con energía 49 y 50', () => {
  for (const o of [1, -1]) {
    const s = 'adelante abajo adelante';
    assert.equal(detectar(s, 'golpe', 'obsidiano', 49, o), 'esfera_eclipse');
    assert.equal(detectar(s, 'golpe', 'obsidiano', 50, o), 'noche_total');
    assert.equal(detectar('abajo adelante', 'golpe', 'obsidiano', 100, o), 'esfera_eclipse');
  }
});

test('sin energía y casos que no son sufijo', () => {
  assert.equal(detectar('adelante abajo adelante', 'patada', 'cobalto', 49), null);
  assert.equal(detectar('abajo atras adelante', 'patada', 'ventisca', 49), null);
  assert.equal(detectar('adelante abajo', 'golpe', 'cobalto', 100), null);
});

test('una dirección posterior anula la secuencia; entre pasos anteriores se tolera', () => {
  assert.equal(detectar('abajo adelante arriba', 'golpe', 'cobalto', 0), null);
  assert.equal(detectar('abajo atras adelante', 'golpe', 'cobalto', 0), 'cometa_azul');
});

test('la orientación es la del tick de la pulsación', () => {
  const b = crearBuffer();
  pulsar(b, 1, ['abajo']);
  registrar(b, { pulsado: { der: true } }, 1);
  registrar(b, { pulsado: { golpe: true } }, -1);
  assert.equal(detectarEspecial(b, 'cobalto', 0, 'golpe').id, 'cometa_azul');
});

test('botón durante el hitstop, búfer circular y vaciar', () => {
  const b = hacer(['abajo', 'adelante'], 'golpe');
  for (let i = 0; i < 6; i += 1) registrar(b, {}, 1);
  assert.ok(detectarEspecial(b, 'cobalto', 0, 'golpe'));
  registrar(b, {}, 1);
  assert.equal(detectarEspecial(b, 'cobalto', 0, 'golpe'), null);
  for (let i = 0; i < 100; i += 1) registrar(b, {}, 1);
  pulsar(b, 1, ['abajo']);
  pulsar(b, 1, ['adelante']);
  pulsar(b, 1, ['golpe']);
  assert.ok(detectarEspecial(b, 'cobalto', 0, 'golpe'));
  vaciar(b);
  assert.equal(detectarEspecial(b, 'cobalto', 0, 'golpe'), null);
});

test('Salto Felino: ventana de despegue, energía y sin Ab', () => {
  for (const o of [1, -1]) {
    for (const t of [1, 10, 11]) {
      const b = hacer(['abajo', 'arriba'], 'golpe', o, 4, t);
      const e = detectarEspecial(b, 'jaguara', 50, 'golpe');
      assert.equal(puedeCancelarSalto(e, t), t <= 10);
      assert.equal(detectarEspecial(b, 'jaguara', 49, 'golpe'), null);
    }
    assert.equal(detectar('arriba', 'golpe', 'jaguara', 100, o), null);
  }
  assert.equal(puedeCancelarSalto(ESPECIALES[0], 1), false);
});

test('búfer: caben las ventanas máximas del plan en una secuencia de 3 pasos', () => {
  const s = ['adelante', 'abajo', 'adelante'];
  const d = (paso, alBoton) => detectarEspecial(hacer(s, 'golpe', 1, paso, alBoton), 'obsidiano', 100, 'golpe')?.id;
  assert.equal(d(12, 10), 'noche_total'); // 12 + 12 + 10 = 34 ticks
  assert.notEqual(d(13, 10), 'noche_total');
  assert.notEqual(d(12, 11), 'noche_total');
});
