import test from 'node:test';
import assert from 'node:assert/strict';
import { crearControles } from '../src/motor/controles.js';
import { crearEntrada } from '../src/motor/entrada.js';

function preparar() {
  const objetivo = new EventTarget();
  const documento = new EventTarget();
  documento.visibilityState = 'visible';
  const controles = crearControles(null);
  const entrada = crearEntrada({ controles, objetivo, documento });
  const tecla = (tipo, code, extra = {}) => {
    const e = new Event(tipo, { cancelable: true });
    Object.assign(e, { code, repeat: false }, extra);
    objetivo.dispatchEvent(e);
    return e;
  };
  return {
    objetivo, documento, controles, entrada,
    bajar: (code, extra) => tecla('keydown', code, extra),
    subir: (code) => tecla('keyup', code),
  };
}

test('forma exacta del estado por jugador', () => {
  const claves = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada'];
  const { j1, j2 } = preparar().entrada.muestrear();
  for (const j of [j1, j2]) {
    assert.deepEqual(Object.keys(j), [...claves, 'pulsado']);
    assert.deepEqual(Object.keys(j.pulsado), claves);
  }
});

test('mantenido y flanco, independientes por jugador', () => {
  const t = preparar();
  t.bajar('KeyD');
  t.bajar('ArrowLeft');
  let e = t.entrada.muestrear();
  assert.ok(e.j1.der && e.j1.pulsado.der && e.j2.izq && e.j2.pulsado.izq);
  assert.ok(!e.j1.izq && !e.j2.der);
  e = t.entrada.muestrear();
  assert.ok(e.j1.der && !e.j1.pulsado.der);
  t.subir('KeyD');
  assert.equal(t.entrada.muestrear().j1.der, false);
});

test('pulsación más corta que un tick no se pierde', () => {
  const t = preparar();
  t.bajar('KeyF');
  t.subir('KeyF');
  const e = t.entrada.muestrear();
  assert.ok(e.j1.golpe && e.j1.pulsado.golpe);
  const siguiente = t.entrada.muestrear();
  assert.ok(!siguiente.j1.golpe && !siguiente.j1.pulsado.golpe);
});

test('soltar y volver a pulsar entre dos ticks cuenta como nueva pulsación', () => {
  const t = preparar();
  t.bajar('KeyF');
  t.entrada.muestrear();
  t.subir('KeyF');
  t.bajar('KeyF');
  assert.equal(t.entrada.muestrear().j1.pulsado.golpe, true);
});

test('event.repeat no genera flancos ni revive teclas soltadas', () => {
  const t = preparar();
  t.bajar('KeyF');
  t.entrada.muestrear();
  t.bajar('KeyF', { repeat: true });
  assert.equal(t.entrada.muestrear().j1.pulsado.golpe, false);
  t.entrada.soltarTodo();
  t.bajar('KeyF', { repeat: true });
  assert.equal(t.entrada.muestrear().j1.golpe, false);
});

test('direcciones opuestas dan neutro y al soltar una vuelve la otra', () => {
  for (const [a, b, uno, otro] of [['KeyA', 'KeyD', 'izq', 'der'], ['KeyW', 'KeyS', 'arriba', 'abajo']]) {
    const t = preparar();
    t.bajar(a);
    t.entrada.muestrear();
    t.bajar(b);
    let { j1 } = t.entrada.muestrear();
    assert.ok(!j1[uno] && !j1[otro] && !j1.pulsado[uno] && !j1.pulsado[otro]);
    t.subir(b);
    ({ j1 } = t.entrada.muestrear());
    assert.ok(j1[uno] && j1.pulsado[uno] && !j1[otro]);
  }
});

test('blur y pestaña oculta sueltan todo', () => {
  const t = preparar();
  t.bajar('KeyD');
  t.objetivo.dispatchEvent(new Event('blur'));
  assert.equal(t.entrada.muestrear().j1.der, false);
  t.bajar('KeyD');
  t.documento.visibilityState = 'hidden';
  t.documento.dispatchEvent(new Event('visibilitychange'));
  assert.equal(t.entrada.muestrear().j1.der, false);
});

test('preventDefault solo en teclas asignadas', () => {
  const t = preparar();
  assert.equal(t.bajar('ArrowUp').defaultPrevented, true);
  assert.equal(t.bajar('F5').defaultPrevented, false);
  assert.equal(t.bajar('Escape').defaultPrevented, false);
  assert.equal(t.subir('F5').defaultPrevented, false);
});

test('reasignar cambia la tecla que responde', () => {
  const t = preparar();
  t.bajar('KeyD');
  t.controles.reasignar('j1', 'der', 'KeyE');
  assert.equal(t.entrada.muestrear().j1.der, false);
  t.bajar('KeyE');
  assert.equal(t.entrada.muestrear().j1.der, true);
});

test('destruir deja de escuchar', () => {
  const t = preparar();
  t.entrada.destruir();
  t.bajar('KeyD');
  assert.equal(t.entrada.muestrear().j1.der, false);
});

test('sistema: Enter, Escape y pausa con flanco; otras teclas solo como "cualquiera"', () => {
  const t = preparar();
  assert.equal(t.bajar('Enter').defaultPrevented, false);
  let e = t.entrada.muestrear();
  assert.ok(e.sistema.enter && e.sistema.pulsado.enter && !e.sistema.pulsado.cualquiera);
  e = t.entrada.muestrear();
  assert.ok(e.sistema.enter && !e.sistema.pulsado.enter);
  t.subir('Enter');
  t.bajar('Escape');
  e = t.entrada.muestrear();
  assert.ok(e.sistema.pulsado.escape && e.sistema.pulsado.pausa && !e.sistema.enter);
  t.subir('Escape');
  t.bajar('KeyP');
  e = t.entrada.muestrear();
  assert.ok(e.sistema.pulsado.pausa && !e.sistema.escape);
  t.subir('KeyP');
  assert.equal(t.bajar('Space').defaultPrevented, false);
  assert.equal(t.entrada.muestrear().sistema.pulsado.cualquiera, true);
  assert.equal(t.entrada.muestrear().sistema.pulsado.cualquiera, false);
});
