// Teclas configurables, persistencia y teclado (M1.2). El teclado se prueba con EventTarget, sin navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACCIONES, asignar, controlesPorDefecto, resolver, teclaAsignable, validarControles } from '../src/input/bindings.js';
import { crearTeclado } from '../src/input/keyboard.js';
import { CLAVE, crearAjustes } from '../src/ui/settings.js';

const teclas = (...c) => new Set(c);

test('defaults: P1 WASD + F/G, P2 flechas + K/L, Esc y Enter', () => {
  const d = controlesPorDefecto();
  assert.deepEqual(d.p1, { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', punch: 'KeyF', kick: 'KeyG' });
  assert.deepEqual(d.p2, { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', punch: 'KeyK', kick: 'KeyL' });
  assert.deepEqual(d.global, { pause: 'Escape', confirm: 'Enter' });
  assert.deepEqual(validarControles(d), d);
});

test('resolver: ambos jugadores a la vez, sin mezclarse', () => {
  const r = resolver(teclas('KeyD', 'KeyF', 'ArrowLeft', 'ArrowUp', 'KeyL', 'Enter'), controlesPorDefecto());
  assert.deepEqual(ACCIONES.filter((a) => r.p1[a]), ['right', 'punch']);
  assert.deepEqual(ACCIONES.filter((a) => r.p2[a]), ['up', 'left', 'kick']);
  assert.equal(r.confirm, true);
  assert.equal(r.pause, false);
});

test('resolver: izquierda+derecha y arriba+abajo son neutro', () => {
  const r = resolver(teclas('KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowDown'), controlesPorDefecto());
  assert.deepEqual(ACCIONES.filter((a) => r.p1[a]), []);
  assert.deepEqual(ACCIONES.filter((a) => r.p2[a]), ['down']);
});

test('asignar: cualquier accion de ambos jugadores, sin modificar el original', () => {
  const d = controlesPorDefecto();
  for (const grupo of ['p1', 'p2']) {
    for (const accion of ACCIONES) {
      const r = asignar(d, grupo, accion, 'KeyP');
      assert.ok(r.ok, `${grupo}.${accion}`);
      assert.equal(r.controles[grupo][accion], 'KeyP');
    }
  }
  assert.deepEqual(d, controlesPorDefecto());
});

test('asignar: detecta conflictos (mismo jugador, el otro y las globales) e intercambia si se pide', () => {
  const d = controlesPorDefecto();
  for (const [code, grupo, accion] of [['KeyG', 'p1', 'kick'], ['KeyK', 'p2', 'punch'], ['Escape', 'global', 'pause']]) {
    const r = asignar(d, 'p1', 'punch', code);
    assert.deepEqual([r.ok, r.motivo, r.conflicto], [false, 'conflicto', { grupo, accion }]);
    assert.equal(r.controles, d);
  }
  const r = asignar(d, 'p1', 'punch', 'KeyK', { intercambiar: true });
  assert.equal(r.controles.p1.punch, 'KeyK');
  assert.equal(r.controles.p2.punch, 'KeyF');
  assert.ok(validarControles(r.controles));
  assert.ok(asignar(d, 'p1', 'punch', 'KeyF').ok, 'reasignar la misma tecla no es conflicto');
});

test('asignar: rechaza teclas reservadas y acciones inexistentes', () => {
  const d = controlesPorDefecto();
  for (const code of ['ControlLeft', 'AltRight', 'MetaLeft', 'F5', 'Tab', '', null, 'a b']) {
    assert.equal(teclaAsignable(code), false, String(code));
    assert.equal(asignar(d, 'p1', 'up', code).motivo, 'tecla');
  }
  assert.ok(teclaAsignable('ShiftLeft') && teclaAsignable('Numpad8') && teclaAsignable('Space'));
  assert.equal(asignar(d, 'p3', 'up', 'KeyP').motivo, 'accion');
  assert.equal(asignar(d, 'p1', 'pause', 'KeyP').motivo, 'accion');
});

function almacenFalso(inicial) {
  const m = new Map(inicial === undefined ? [] : [[CLAVE, inicial]]);
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m };
}

test('ajustes: la reasignacion persiste, conserva otros campos y restaurar vuelve a los defaults', () => {
  const almacen = almacenFalso(JSON.stringify({ volumen: 40 }));
  const a = crearAjustes({ obtenerAlmacen: () => almacen });
  assert.deepEqual(a.reasignar('p2', 'punch', 'Numpad1'), { ok: true, guardado: true });
  assert.equal(crearAjustes({ obtenerAlmacen: () => almacen }).controles().p2.punch, 'Numpad1');
  assert.equal(JSON.parse(almacen.m.get(CLAVE)).volumen, 40);
  assert.equal(a.reasignar('p1', 'up', 'Numpad1').motivo, 'conflicto');
  a.restaurar();
  assert.deepEqual(crearAjustes({ obtenerAlmacen: () => almacen }).controles(), controlesPorDefecto());
});

test('ajustes: datos danados => defaults sin fallar', () => {
  const repetido = controlesPorDefecto();
  repetido.p2.up = 'KeyW';
  const incompleto = controlesPorDefecto();
  delete incompleto.p1.kick;
  const malos = ['{no es json', 'null', '42', '"x"', '[]', '{}', '{"controles":null}', '{"controles":{"p1":7}}',
    JSON.stringify({ controles: repetido }), JSON.stringify({ controles: incompleto })];
  for (const texto of malos) {
    const a = crearAjustes({ obtenerAlmacen: () => almacenFalso(texto) });
    assert.deepEqual(a.controles(), controlesPorDefecto(), texto);
  }
});

test('ajustes: sin acceso al almacen (lanza al acceder, leer o escribir) sigue funcionando en memoria', () => {
  const lanza = () => { throw new Error('SecurityError'); };
  for (const obtenerAlmacen of [lanza, () => null, () => ({ getItem: lanza, setItem: lanza })]) {
    const a = crearAjustes({ obtenerAlmacen });
    assert.deepEqual(a.controles(), controlesPorDefecto());
    assert.deepEqual(a.reasignar('p1', 'up', 'KeyI'), { ok: true, guardado: false });
    assert.equal(a.controles().p1.up, 'KeyI');
    assert.equal(a.restaurar().guardado, false);
  }
});

function montarTeclado() {
  const ventana = new EventTarget();
  const documento = Object.assign(new EventTarget(), { hidden: false });
  let controles = controlesPorDefecto();
  const teclado = crearTeclado({ ventana, documento, controles: () => controles });
  const evento = (tipo, code, extra = {}) => {
    const e = Object.assign(new Event(tipo, { cancelable: true }), { code, ...extra });
    ventana.dispatchEvent(e);
    return e;
  };
  return {
    ventana,
    documento,
    teclado,
    cambiar: (c) => { controles = c; },
    pulsar: (code, extra) => evento('keydown', code, extra),
    soltar: (code, extra) => evento('keyup', code, extra),
  };
}

test('teclado: una pulsacion entre dos pasos no se pierde y dura un solo paso', () => {
  const t = montarTeclado();
  t.pulsar('KeyF');
  t.soltar('KeyF');
  assert.equal(t.teclado.muestrear().p1.punch, true);
  assert.equal(t.teclado.muestrear().p1.punch, false);
  t.pulsar('ArrowUp');
  assert.equal(t.teclado.muestrear().p2.up, true);
  assert.equal(t.teclado.muestrear().p2.up, true, 'mantenida');
  t.soltar('ArrowUp');
  assert.equal(t.teclado.muestrear().p2.up, false);
});

test('teclado: blur y pestana oculta sueltan todas las teclas', () => {
  const t = montarTeclado();
  const provocaciones = [
    () => t.ventana.dispatchEvent(new Event('blur')),
    () => { t.documento.hidden = true; t.documento.dispatchEvent(new Event('visibilitychange')); },
  ];
  for (const provocar of provocaciones) {
    t.pulsar('KeyD');
    t.pulsar('KeyL');
    provocar();
    const r = t.teclado.muestrear();
    assert.deepEqual([r.p1.right, r.p2.kick], [false, false]);
  }
});

test('teclado: preventDefault solo en teclas del juego y nunca con Ctrl, Alt o Meta', () => {
  const t = montarTeclado();
  for (const code of ['ArrowDown', 'KeyW', 'Escape', 'Enter']) assert.equal(t.pulsar(code).defaultPrevented, true, code);
  assert.equal(t.pulsar('KeyR').defaultPrevented, false);
  assert.equal(t.pulsar('F5').defaultPrevented, false);
  t.teclado.soltarTodo();
  for (const mod of ['ctrlKey', 'altKey', 'metaKey']) {
    assert.equal(t.pulsar('KeyF', { [mod]: true }).defaultPrevented, false, mod);
    assert.equal(t.teclado.muestrear().p1.punch, false, mod);
  }
  assert.equal(t.pulsar('ArrowDown', { shiftKey: true }).defaultPrevented, true);
});

test('teclado: usa las teclas vigentes tras reasignar', () => {
  const t = montarTeclado();
  t.cambiar(asignar(controlesPorDefecto(), 'p1', 'punch', 'KeyV').controles);
  t.pulsar('KeyF');
  assert.equal(t.teclado.muestrear().p1.punch, false);
  t.pulsar('KeyV');
  assert.equal(t.teclado.muestrear().p1.punch, true);
});
