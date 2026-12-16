import test from 'node:test';
import assert from 'node:assert/strict';
import { CLAVE, crearControles, mapaValido, POR_DEFECTO } from '../src/motor/controles.js';
import { instalarPrueba } from '../src/motor/prueba.js';

function almacenFalso(inicial) {
  const datos = new Map(inicial === undefined ? [] : [[CLAVE, inicial]]);
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
}

test('valores por defecto válidos', () => {
  assert.ok(mapaValido(POR_DEFECTO));
  assert.deepEqual(crearControles(almacenFalso()).leer(), POR_DEFECTO);
});

test('reasignar persiste y se recupera al recargar', () => {
  const almacen = almacenFalso();
  assert.deepEqual(crearControles(almacen).reasignar('j1', 'der', 'KeyE'), { ok: true });
  assert.equal(crearControles(almacen).leer().j1.der, 'KeyE');
});

test('rechaza conflictos, teclas de sistema y datos erróneos', () => {
  const c = crearControles(almacenFalso());
  assert.deepEqual(c.reasignar('j1', 'golpe', 'KeyK'), {
    ok: false, motivo: 'conflicto', con: { jugador: 'j2', accion: 'golpe' },
  });
  assert.equal(c.reasignar('j1', 'golpe', 'KeyG').motivo, 'conflicto');
  for (const code of ['Escape', 'KeyP', 'Enter']) assert.equal(c.reasignar('j2', 'golpe', code).motivo, 'sistema');
  assert.equal(c.reasignar('j3', 'golpe', 'KeyE').motivo, 'jugador');
  assert.equal(c.reasignar('j1', 'volar', 'KeyE').motivo, 'accion');
  assert.equal(c.reasignar('j1', 'golpe', '').motivo, 'codigo');
  assert.deepEqual(c.leer(), POR_DEFECTO);
  assert.equal(c.reasignar('j1', 'golpe', 'KeyF').ok, true);
});

test('restaurar vuelve a los valores por defecto y persiste', () => {
  const almacen = almacenFalso();
  const c = crearControles(almacen);
  c.reasignar('j2', 'patada', 'Numpad2');
  c.restaurar();
  assert.deepEqual(crearControles(almacen).leer(), POR_DEFECTO);
});

test('datos guardados inválidos dan los valores por defecto', () => {
  const conflicto = structuredClone(POR_DEFECTO);
  conflicto.j2.golpe = 'KeyF';
  const sistema = structuredClone(POR_DEFECTO);
  sistema.j1.golpe = 'Escape';
  for (const texto of ['{mal', 'null', '{}', '5', JSON.stringify(conflicto), JSON.stringify(sistema)]) {
    assert.deepEqual(crearControles(almacenFalso(texto)).leer(), POR_DEFECTO, texto);
  }
});

test('un almacén que falla no rompe el juego', () => {
  const roto = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('lleno'); } };
  const c = crearControles(roto);
  assert.equal(c.reasignar('j1', 'der', 'KeyE').ok, true);
  assert.equal(c.leer().j1.der, 'KeyE');
});

test('el gancho de pruebas solo existe con ?prueba=1 y reasigna de verdad', () => {
  const almacen = almacenFalso();
  const deps = { semilla: 7, gestor: {}, bucle: {}, controles: crearControles(almacen) };
  const sin = {};
  instalarPrueba({ ...deps, ventana: sin, parametros: new URLSearchParams('') });
  assert.equal(sin.__rudos, undefined);
  const con = {};
  instalarPrueba({ ...deps, ventana: con, parametros: new URLSearchParams('prueba=1') });
  assert.equal(con.__rudos.semilla, 7);
  con.__rudos.controles.reasignar('j1', 'der', 'KeyE');
  assert.equal(crearControles(almacen).leer().j1.der, 'KeyE');
});
