import test from 'node:test';
import assert from 'node:assert/strict';

import { crearTeclado } from '../src/input/teclado.js';
import { ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, INICIO } from '../src/core/constantes.js';
import {
  ACCIONES, CLAVE_CONTROLES, CONTROLES_PREDETERMINADOS, TECLAS_RESERVADAS,
} from '../src/data/controles.js';

const BITS = [ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, INICIO];

function crearAlmacen(inicial) {
  const datos = new Map(inicial === undefined ? [] : [[CLAVE_CONTROLES, inicial]]);
  return {
    datos,
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
  };
}

function montar(almacen = crearAlmacen()) {
  const objetivo = new EventTarget();
  const teclado = crearTeclado({ objetivo, almacen });
  const emitir = (tipo, code, extra = {}) => {
    const evento = new Event(tipo, { cancelable: true });
    Object.assign(evento, { code, ...extra });
    objetivo.dispatchEvent(evento);
    return evento;
  };
  return {
    objetivo, teclado, almacen, emitir,
    bajar: (code, extra) => emitir('keydown', code, extra),
    subir: (code, extra) => emitir('keyup', code, extra),
  };
}

const predeterminados = () => structuredClone(CONTROLES_PREDETERMINADOS);

test('los predeterminados no repiten teclas ni usan reservadas', () => {
  const todas = Object.values(CONTROLES_PREDETERMINADOS).flatMap((m) => Object.values(m).flat());
  assert.equal(new Set(todas).size, todas.length);
  assert.ok(todas.every((c) => !TECLAS_RESERVADAS.includes(c)));
  assert.deepEqual(montar().teclado.mapa(), predeterminados());
});

test('cada tecla predeterminada produce el bit de su acción y su jugador', () => {
  const { teclado, bajar, subir } = montar();
  for (const [jugador, acciones] of Object.entries(CONTROLES_PREDETERMINADOS)) {
    ACCIONES.forEach((accion, i) => {
      for (const code of acciones[accion]) {
        bajar(code);
        const { sistema, ...bits } = teclado.leer(); // Enter añade además su bit fijo
        assert.deepEqual(bits, { p1: 0, p2: 0, [jugador]: BITS[i] }, code);
        assert.equal(Boolean(sistema), code === 'Enter', code);
        subir(code);
        assert.deepEqual(teclado.leer(), { p1: 0, p2: 0 }, code);
      }
    });
  }
});

test('ambos jugadores pulsan varias teclas a la vez', () => {
  const { teclado, bajar, subir } = montar();
  for (const c of ['KeyD', 'KeyW', 'KeyF', 'ArrowLeft', 'ArrowDown', 'KeyL']) bajar(c);
  assert.deepEqual(teclado.leer(), { p1: DER | ARRIBA | GOLPE, p2: IZQ | ABAJO | PATADA });
  subir('KeyW');
  subir('ArrowDown');
  assert.deepEqual(teclado.leer(), { p1: DER | GOLPE, p2: IZQ | PATADA });
});

test('dos teclas de una acción: soltar una no libera la otra', () => {
  const { teclado, bajar, subir } = montar();
  bajar('ArrowLeft');
  bajar('Numpad4');
  subir('ArrowLeft');
  teclado.leer();
  assert.equal(teclado.leer().p2, IZQ);
  subir('Numpad4');
  assert.equal(teclado.leer().p2, 0);
});

test('una pulsación corta se ve en exactamente una lectura', () => {
  const { teclado, bajar, subir } = montar();
  bajar('KeyF');
  subir('KeyF');
  assert.equal(teclado.leer().p1, GOLPE);
  assert.equal(teclado.leer().p1, 0);
});

test('blur, liberarTodo y visibilitychange liberan todo', (t) => {
  globalThis.document = new EventTarget();
  t.after(() => { delete globalThis.document; });
  const { teclado, objetivo, bajar } = montar();
  const liberadores = [
    () => objetivo.dispatchEvent(new Event('blur')),
    () => teclado.liberarTodo(),
    () => globalThis.document.dispatchEvent(new Event('visibilitychange')),
  ];
  for (const liberar of liberadores) {
    bajar('KeyD');
    bajar('ArrowUp');
    liberar();
    assert.deepEqual(teclado.leer(), { p1: 0, p2: 0 });
    bajar('KeyD', { repeat: true });
    assert.equal(teclado.leer().p1, 0);
  }
});

test('preventDefault solo en teclas asignadas y sin modificadores', () => {
  const { bajar, subir } = montar();
  assert.equal(bajar('ArrowDown').defaultPrevented, true);
  assert.equal(subir('ArrowDown').defaultPrevented, true);
  assert.equal(bajar('ArrowDown', { repeat: true }).defaultPrevented, true);
  assert.equal(bajar('Space').defaultPrevented, false);
  assert.equal(bajar('F5').defaultPrevented, false);
  for (const mod of ['ctrlKey', 'metaKey', 'altKey']) {
    assert.equal(bajar('KeyF', { [mod]: true }).defaultPrevented, false, mod);
  }
});

test('reasignar sustituye las teclas, libera estados y persiste', () => {
  const { teclado, almacen, bajar, subir } = montar();
  bajar('ArrowUp');
  assert.deepEqual(teclado.reasignar('p2', 'arriba', 'KeyI'), { ok: true });
  assert.deepEqual(teclado.leer(), { p1: 0, p2: 0 });
  assert.deepEqual(teclado.mapa().p2.arriba, ['KeyI']);
  for (const vieja of ['ArrowUp', 'Numpad8']) {
    assert.equal(bajar(vieja).defaultPrevented, false);
    assert.equal(teclado.leer().p2, 0);
    subir(vieja);
  }
  bajar('KeyI');
  assert.equal(teclado.leer().p2, ARRIBA);

  const guardado = JSON.parse(almacen.datos.get(CLAVE_CONTROLES));
  assert.equal(guardado.version, 1);
  assert.deepEqual(guardado.p2.arriba, ['KeyI']);
  assert.deepEqual(montar(almacen).teclado.mapa(), teclado.mapa());
});

test('reasignar a una tecla propia de la acción es válido', () => {
  const { teclado } = montar();
  assert.equal(teclado.reasignar('p1', 'golpe', 'KeyF').ok, true);
  assert.equal(teclado.reasignar('p2', 'golpe', 'Numpad1').ok, true);
  assert.deepEqual(teclado.mapa().p2.golpe, ['Numpad1']);
});

test('reasignar rechaza duplicados, reservadas y argumentos inválidos sin cambiar nada', () => {
  const { teclado, almacen } = montar();
  const casos = [
    ['p1', 'golpe', 'KeyG'],
    ['p1', 'golpe', 'ArrowUp'],
    ['p2', 'inicio', 'Enter'],
    ['p3', 'golpe', 'KeyZ'],
    ['toString', 'golpe', 'KeyZ'],
    ['p1', 'volar', 'KeyZ'],
    ['p1', 'golpe', ''],
    ['p1', 'golpe', '  '],
    ['p1', 'golpe', undefined],
    ['p1', 'golpe', 'Unidentified'],
    ...TECLAS_RESERVADAS.map((c) => ['p1', 'golpe', c]),
  ];
  for (const caso of casos) {
    const r = teclado.reasignar(...caso);
    assert.equal(r.ok, false, String(caso));
    assert.ok(r.motivo, String(caso));
  }
  assert.deepEqual(teclado.mapa(), predeterminados());
  assert.equal(almacen.datos.size, 0);
});

test('mapa() devuelve una copia profunda', () => {
  const { teclado } = montar();
  const copia = teclado.mapa();
  copia.p1.golpe.push('KeyZ');
  copia.p2 = null;
  assert.deepEqual(teclado.mapa(), predeterminados());
});

test('restaurar vuelve a predeterminados y persiste', () => {
  const { teclado, almacen, bajar } = montar();
  teclado.reasignar('p1', 'golpe', 'KeyZ');
  bajar('KeyZ');
  teclado.restaurar();
  assert.deepEqual(teclado.leer(), { p1: 0, p2: 0 });
  assert.deepEqual(teclado.mapa(), predeterminados());
  assert.deepEqual(montar(almacen).teclado.mapa(), predeterminados());
});

test('datos guardados corruptos dan los predeterminados', () => {
  const variante = (cambio) => {
    const datos = { version: 1, ...predeterminados() };
    cambio(datos);
    return JSON.stringify(datos);
  };
  const casos = [
    '{no es json', 'null', '7', '"texto"', '[]', '{}',
    variante((d) => { d.version = 2; }),
    variante((d) => { delete d.p2; }),
    variante((d) => { delete d.p1.golpe; }),
    variante((d) => { d.p1.golpe = 'KeyF'; }),
    variante((d) => { d.p1.golpe = []; }),
    variante((d) => { d.p1.golpe = [5]; }),
    variante((d) => { d.p1.golpe = ['']; }),
    variante((d) => { d.p1.golpe = ['Escape']; }),
    variante((d) => { d.p1.golpe = ['ArrowUp']; }),
    variante((d) => { d.p1.golpe = ['KeyZ', 'KeyZ']; }),
  ];
  for (const caso of casos) {
    assert.deepEqual(montar(crearAlmacen(caso)).teclado.mapa(), predeterminados(), caso);
  }
});

test('un almacén que lanza, o ausente, no rompe', () => {
  const falla = () => { throw new Error('bloqueado'); };
  for (const almacen of [{ getItem: falla, setItem: falla }, null]) {
    const { teclado } = montar(almacen);
    assert.equal(teclado.reasignar('p1', 'golpe', 'KeyZ').ok, true);
    assert.deepEqual(teclado.mapa().p1.golpe, ['KeyZ']);
    teclado.restaurar();
    assert.deepEqual(teclado.mapa(), predeterminados());
  }
});

test('si acceder a window.localStorage lanza, se crea igualmente', (t) => {
  globalThis.window = Object.defineProperty(new EventTarget(), 'localStorage', {
    get() { throw new Error('SecurityError'); },
  });
  t.after(() => { delete globalThis.window; });
  const teclado = crearTeclado();
  assert.equal(teclado.reasignar('p1', 'golpe', 'KeyZ').ok, true);
  teclado.destruir();
});

test('destruir quita las escuchas y libera todo', () => {
  const { teclado, bajar } = montar();
  bajar('KeyD');
  teclado.destruir();
  assert.deepEqual(teclado.leer(), { p1: 0, p2: 0 });
  assert.equal(bajar('KeyD').defaultPrevented, false);
  assert.equal(teclado.leer().p1, 0);
});
