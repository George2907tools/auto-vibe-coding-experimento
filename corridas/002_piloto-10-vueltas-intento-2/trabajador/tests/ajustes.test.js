import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAjustes, CLAVE, POR_DEFECTO } from '../src/motor/ajustes.js';
import { crearControles } from '../src/motor/controles.js';
import { crearGestorEscenas } from '../src/motor/escenas.js';
import { crearPausa } from '../src/escenas/pausa.js';
import { crearOpciones } from '../src/escenas/opciones.js';

const almacen = (inicial) => {
  const datos = new Map(inicial === undefined ? [] : [[CLAVE, inicial]]);
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
};

test('ajustes: por defecto ante datos inválidos', () => {
  for (const malo of [undefined, 'x{', '5', 'null', '{"musica":7,"efectos":"1","dificultad":"otra"}']) {
    assert.deepEqual(crearAjustes(almacen(malo)).leer(), POR_DEFECTO, String(malo));
  }
  assert.deepEqual(crearAjustes(null).leer(), POR_DEFECTO);
});

test('ajustes: cambiar acota, persiste y avisa', () => {
  const a = almacen();
  const ajustes = crearAjustes(a);
  let avisos = 0;
  ajustes.alCambiar(() => { avisos += 1; });
  ajustes.cambiar({ musica: -3, efectos: 2, dificultad: 'dificil' });
  ajustes.cambiar({ dificultad: 'imposible' });
  assert.deepEqual(crearAjustes(a).leer(), { musica: 0, efectos: 1, dificultad: 'dificil' });
  assert.equal(avisos, 2);
});

// --- Escenas ---
const NADA = {};
function entradas(j1 = [], sistema = [], flanco = true) {
  const de = (acciones) => ({
    ...Object.fromEntries(acciones.map((a) => [a, true])),
    pulsado: flanco ? Object.fromEntries(acciones.map((a) => [a, true])) : NADA,
  });
  return { j1: de(j1), j2: de([]), sistema: de(sistema) };
}
function pulsar(gestor, accion, sistema = false) {
  gestor.paso(entradas());
  gestor.paso(sistema ? entradas([], [accion]) : entradas([accion]));
}

function montar() {
  const gestor = crearGestorEscenas();
  const ventana = new EventTarget();
  const controles = crearControles(null);
  const ajustes = crearAjustes(almacen());
  const pelea = { nombre: 'pelea', pasos: 0, paso() { this.pasos += 1; }, render() {} };
  const opciones = crearOpciones({ gestor, ajustes, controles, enPausa: true, ventana });
  const salidas = [];
  const pausa = crearPausa({ gestor, abrirOpciones: () => gestor.apilar(opciones), irAMenu: () => salidas.push('menu') });
  gestor.cambiar(pelea);
  gestor.apilar(pausa);
  const tecla = (code) => ventana.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { code }));
  return { gestor, controles, ajustes, pelea, salidas, tecla };
}

test('pausa: la tecla mantenida no confirma; continuar y Escape no avanzan la pelea', () => {
  const { gestor, pelea, salidas } = montar();
  gestor.paso(entradas(['golpe']));
  gestor.paso(entradas(['golpe'], [], false));
  assert.equal(gestor.nombre(), 'pausa');
  pulsar(gestor, 'golpe');
  assert.equal(gestor.nombre(), 'pelea');
  assert.equal(pelea.pasos, 0);

  const otra = montar();
  pulsar(otra.gestor, 'escape', true);
  assert.equal(otra.gestor.nombre(), 'pelea');
  assert.deepEqual(salidas, []);
});

test('pausa: salir al menú', () => {
  const { gestor, salidas } = montar();
  pulsar(gestor, 'arriba');
  pulsar(gestor, 'golpe');
  assert.deepEqual(salidas, ['menu']);
});

test('opciones: volumen, dificultad y volver a la pausa', () => {
  const { gestor, ajustes } = montar();
  pulsar(gestor, 'abajo');
  pulsar(gestor, 'golpe');
  assert.equal(gestor.nombre(), 'opciones');
  pulsar(gestor, 'izq');
  assert.equal(ajustes.leer().musica, 0.5);
  pulsar(gestor, 'abajo');
  pulsar(gestor, 'abajo');
  pulsar(gestor, 'der');
  assert.equal(ajustes.leer().dificultad, 'dificil');
  pulsar(gestor, 'escape', true);
  assert.equal(gestor.nombre(), 'pausa');
  gestor.paso(entradas([], ['escape'], false));
  assert.equal(gestor.nombre(), 'pausa');
});

test('opciones: reasignar, conflicto, cancelar y restaurar', () => {
  const { gestor, controles, tecla } = montar();
  pulsar(gestor, 'abajo');
  pulsar(gestor, 'golpe');
  for (let i = 0; i < 3; i += 1) pulsar(gestor, 'abajo');
  pulsar(gestor, 'golpe');
  assert.deepEqual(gestor.estado().capturando, { jugador: 'j1', accion: 'arriba' });
  tecla('KeyS');
  assert.match(gestor.estado().aviso, /ya la usa Jugador 1/);
  tecla('KeyP');
  assert.match(gestor.estado().aviso, /reservada/);
  tecla('Escape');
  assert.equal(gestor.estado().capturando, null);
  gestor.paso(entradas([], ['escape']));
  assert.equal(gestor.nombre(), 'opciones', 'el Escape de cancelar no cierra la escena');

  pulsar(gestor, 'golpe');
  tecla('KeyT');
  assert.equal(controles.leer().j1.arriba, 'KeyT');
  gestor.paso(entradas(['golpe']));
  assert.equal(gestor.estado().capturando, null, 'la tecla capturada no actúa en el menú');

  for (let i = 0; i < 6; i += 1) pulsar(gestor, 'abajo');
  pulsar(gestor, 'golpe');
  assert.equal(controles.leer().j1.arriba, 'KeyW');
});
