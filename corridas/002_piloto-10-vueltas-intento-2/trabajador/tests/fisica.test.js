import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESCENARIOS } from '../src/datos/escenarios.js';
import { MOVIMIENTO } from '../src/datos/reglas.js';
import { PERSONAJES } from '../src/datos/personajes.js';
import { crearPelea, pasoPelea } from '../src/logica/pelea.js';

const CUERPO = { alto: 96, ancho: 34, altoAgachado: 61 };
const dp = (id, extra = {}) => ({ id, ...CUERPO, ...MOVIMIENTO[id], ...extra });
const nueva = (j1 = dp('cobalto'), j2 = dp('cobalto')) =>
  crearPelea({ semilla: 1, escenario: 'mercado', luchadores: [j1, j2] });
const e = (teclas = {}) => ({
  arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false,
  pulsado: {}, ...teclas,
});
function correr(estado, ticks, t1 = {}, t2 = {}) {
  for (let i = 0; i < ticks; i++) pasoPelea(estado, e(t1), e(t2));
  return estado.luchadores;
}
function colocar(estado, x1, x2) {
  estado.luchadores[0].x = x1;
  estado.luchadores[1].x = x2;
  pasoPelea(estado, e(), e());
}
// Separación de dos cobaltos: su ancho de empuje (antes, el ancho de daño: 34).
const CUERPOS = PERSONAJES.cobalto.anchoEmpuje;
const { limiteIzq: IZQ, limiteDer: DER } = ESCENARIOS.mercado;
const cerca = (real, esperado) => assert.ok(Math.abs(real - esperado) < 1e-9, `${real} != ${esperado}`);

test('la tabla de movimiento cubre a los 8 personajes', () => {
  assert.equal(Object.keys(MOVIMIENTO).length, 8);
});

test('caminar avanza a la velocidad del personaje y vuelve a reposo', () => {
  const p = nueva();
  const [a] = correr(p, 10, { izq: true });
  cerca(a.x, 412 - 24);
  assert.equal(a.estado, 'caminar');
  assert.equal(a.tickEstado, 9);
  correr(p, 1);
  assert.equal(a.estado, 'reposo');
  assert.equal(a.tickEstado, 0);
});

test('izquierda y derecha a la vez no mueven', () => {
  const [a] = correr(nueva(), 5, { izq: true, der: true });
  assert.equal(a.x, 412);
  assert.equal(a.estado, 'reposo');
});

test('salto vertical: sube, no se desplaza y aterriza', () => {
  const p = nueva();
  const [a] = p.luchadores;
  assert.deepEqual(pasoPelea(p, e({ arriba: true }), e()), [{ tipo: 'salto', jugador: 0 }]);
  let minima = a.y;
  let ticks = 1;
  const eventos = [];
  while (a.estado === 'saltar') {
    eventos.push(...pasoPelea(p, e(), e()));
    minima = Math.min(minima, a.y);
    assert.ok(++ticks < 100);
  }
  assert.ok(minima < -70 && minima > -95, `altura ${minima}`);
  assert.deepEqual([a.x, a.y, a.vy, a.estado], [412, 0, 0, 'reposo']);
  assert.deepEqual(eventos, [{ tipo: 'aterrizaje', jugador: 0 }]);
});

test('salto diagonal: la dirección se fija al despegar', () => {
  const p = nueva();
  const [a] = correr(p, 1, { arriba: true, izq: true });
  correr(p, 10, { der: true, abajo: true });
  cerca(a.vx, -2.4);
  cerca(a.x, 412 - 11 * 2.4);
  assert.equal(a.estado, 'saltar');
  assert.equal(a.altoActual, 96);
});

test('agacharse reduce la altura y bloquea el desplazamiento', () => {
  const p = nueva();
  const [a] = correr(p, 5, { abajo: true, der: true });
  assert.deepEqual([a.estado, a.altoActual, a.x], ['agacharse', 61, 412]);
  correr(p, 1);
  assert.equal(a.altoActual, 96);
});

test('empuje: caminar contra el rival no encima los cuerpos', () => {
  const p = nueva();
  const [a, b] = correr(p, 100, { der: true });
  cerca(b.x - a.x, CUERPOS);
  assert.ok(b.x > 612, 'el rival quieto es empujado');
  correr(p, 50, { der: true }, { izq: true });
  cerca(b.x - a.x, CUERPOS);
});

test('límites: nadie sale de los límites del escenario y un cuerpo ancho no sale del mundo', () => {
  const p = nueva();
  colocar(p, 40, 200);
  const [a] = correr(p, 60, { izq: true });
  assert.equal(a.x, ESCENARIOS.mercado.limiteIzq);
  colocar(p, 800, DER - 10);
  const [, b] = correr(p, 60, {}, { der: true });
  assert.equal(b.x, ESCENARIOS.mercado.limiteDer);

  const ancho = 2 * IZQ + 4; // medio cuerpo mayor que el margen
  const gordo = nueva(dp('tonelada', { ancho }));
  colocar(gordo, IZQ + 16, 200);
  assert.equal(correr(gordo, 60, { izq: true })[0].x, ancho / 2);
});

for (const [borde, pared, hacia, desde] of [['izquierdo', IZQ, 'izq', 1], ['derecho', DER, 'der', -1]]) {
  test(`esquina ${borde}: empujar al arrinconado no encima los cuerpos`, () => {
    const p = nueva();
    colocar(p, pared + desde * 150, pared);
    const [a, b] = correr(p, 200, { [hacia]: true });
    assert.equal(b.x, pared);
    cerca(Math.abs(a.x - b.x), CUERPOS);
  });

  test(`esquina ${borde}: caer encima del arrinconado separa al aterrizar`, () => {
    for (let distancia = 34; distancia <= 120; distancia += 2) {
      const p = nueva(dp('ocote'), dp('tonelada', { ancho: 52 }));
      const x2 = pared; // el margen supera medio cuerpo de 52
      colocar(p, x2 + desde * Math.max(distancia, 42), x2);
      const [a, b] = correr(p, 1, { arriba: true, [hacia]: true });
      correr(p, 60, { [hacia]: true });
      assert.equal(a.y, 0);
      assert.ok(Math.abs(a.x - b.x) >= (a.anchoEmpuje + b.anchoEmpuje) / 2 - 1e-9, `encimados a ${a.x - b.x} (dist ${distancia})`);
      assert.ok(a.x >= IZQ && a.x <= DER && b.x >= IZQ && b.x <= DER);
    }
  });
}

test('saltar por encima: el de tierra gira al cruzar, el del aire al aterrizar', () => {
  const p = nueva(dp('ocote'), dp('cobalto', { alto: 75 }));
  colocar(p, 480, 530);
  const [a, b] = correr(p, 1, { arriba: true, der: true });
  let giroB = false;
  while (a.estado === 'saltar') {
    assert.equal(a.orientacion, 1, 'no gira en el aire');
    pasoPelea(p, e(), e());
    if (a.x > b.x) giroB ||= b.orientacion === 1;
  }
  assert.ok(a.x > b.x, 'cruzó al otro lado');
  assert.ok(giroB);
  assert.deepEqual([a.orientacion, b.orientacion], [-1, 1]);
  assert.ok(a.x - b.x >= (a.anchoEmpuje + b.anchoEmpuje) / 2 - 1e-9);
});

test('mantener golpe o patada sin flanco de pulsación no ataca', () => {
  const p = nueva();
  const [a] = correr(p, 5, { golpe: true, patada: true });
  assert.deepEqual([a.estado, a.x, a.y], ['reposo', 412, 0]);
});
