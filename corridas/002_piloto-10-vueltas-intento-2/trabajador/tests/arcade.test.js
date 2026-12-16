import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDEN, FICHAS } from '../src/datos/fichas.js';
import { ESCENARIOS } from '../src/datos/escenarios.js';
import { CREDITOS, FINALES } from '../src/datos/finales.js';
import { crearArcade } from '../src/logica/arcade.js';
import { crearArcadeProgreso } from '../src/escenas/arcadeProgreso.js';
import { crearContinuar, ESPERA_CONTINUAR, TICKS_CONTINUAR } from '../src/escenas/continuar.js';
import { ANCHO_TEXTO, crearFinalArcade, ESPERA_FINAL, partirLineas } from '../src/escenas/finalArcade.js';
import { medirTexto } from '../src/render/texto.js';

const SEMILLAS = [0, 1, 2, 7, 99, 12345, 4294967295];
const ACCIONES = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada'];

function tick(nuevas = [], mantenidas = []) {
  const grupo = (prefijo, claves) => {
    const tiene = (lista, c) => lista.includes(`${prefijo}.${c}`);
    return {
      ...Object.fromEntries(claves.map((c) => [c, tiene(nuevas, c) || tiene(mantenidas, c)])),
      pulsado: Object.fromEntries(claves.map((c) => [c, tiene(nuevas, c)])),
    };
  };
  return { j1: grupo('j1', ACCIONES), j2: grupo('j2', ACCIONES), sistema: grupo('s', ['enter', 'escape']) };
}
const avanzar = (escena, n) => { for (let i = 0; i < n; i += 1) escena.paso(tick()); };

/** Contexto que anota los límites de cada rectángulo pintado. */
function lienzo() {
  const fuera = [];
  return {
    fuera,
    fillRect(x, y, w, h) { if (x < 0 || y < 0 || x + w > 640 || y + h > 360) fuera.push([x, y, w, h]); },
    drawImage() {},
  };
}

test('escalera: 8 personajes y varias semillas', () => {
  for (const jugador of ORDEN) {
    for (const semilla of SEMILLAS) {
      const escalera = crearArcade({ jugador, semilla }).escalera();
      assert.equal(escalera.length, 5);
      const rivales = escalera.slice(0, 4).map((p) => p.rival);
      assert.equal(new Set(rivales).size, 4);
      assert.ok(!rivales.includes(jugador) && !rivales.includes('obsidiano'));
      escalera.forEach((p) => assert.ok(ESCENARIOS[p.escenario]));
      assert.ok(escalera.slice(0, 4).every((p) => p.escenario !== 'eclipse' && !p.jefe && p.variante2 === null && p.vidaExtra2 === 1));
      const jefe = escalera[4];
      assert.equal(jefe.rival, 'obsidiano');
      assert.equal(jefe.escenario, 'eclipse');
      const sombra = jugador === 'obsidiano';
      assert.equal(jefe.nombre, sombra ? 'Obsidiano Sombra' : FICHAS.obsidiano.nombre);
      assert.equal(jefe.variante2, sombra ? 'sombra' : null);
      assert.equal(jefe.vidaExtra2, sombra ? 1.1 : 1);
      assert.deepEqual(crearArcade({ jugador, semilla }).escalera(), escalera);
    }
  }
});

test('la semilla cambia la escalera', () => {
  const vistas = new Set(SEMILLAS.map((semilla) => JSON.stringify(crearArcade({ jugador: 'cobalto', semilla }).escalera())));
  assert.ok(vistas.size > 3);
});

test('dificultad: la de opciones; el jefe como mínimo normal', () => {
  for (const [dificultad, jefe] of [['facil', 'normal'], ['normal', 'normal'], ['dificil', 'dificil']]) {
    const escalera = crearArcade({ jugador: 'ferro', dificultad }).escalera();
    assert.ok(escalera.slice(0, 4).every((p) => p.cpu === dificultad));
    assert.equal(escalera[4].cpu, jefe);
  }
});

test('derrota y empate repiten la pelea; continuar; completar', () => {
  const arcade = crearArcade({ jugador: 'obsidiano', semilla: 3 });
  for (let i = 0; i < 5; i += 1) {
    const config = arcade.configActual();
    assert.equal(config.indice, i);
    assert.deepEqual(Object.keys(config), ['modo', 'p1', 'p2', 'escenario', 'cpu', 'variante2', 'vidaExtra2', 'indice', 'total']);
    for (const ganador of [1, null]) {
      assert.equal(arcade.registrarResultado(ganador), 'continuar');
      assert.equal(arcade.registrarResultado(0), 'continuar', 'sin continuar no avanza');
      assert.equal(arcade.continuar(), 'pelea');
      assert.deepEqual(arcade.configActual(), config);
    }
    assert.equal(arcade.registrarResultado(0), i < 4 ? 'pelea' : 'completado');
  }
  assert.equal(arcade.configActual(), null);
  assert.equal(arcade.registrarResultado(1), 'completado');
});

test('escaleras independientes', () => {
  const a = crearArcade({ jugador: 'chispa', semilla: 5 });
  a.registrarResultado(0);
  a.registrarResultado(1);
  a.escalera()[0].rival = 'x';
  const b = crearArcade({ jugador: 'chispa', semilla: 5 });
  assert.deepEqual(b.estado(), { jugador: 'chispa', indice: 0, total: 5, fase: 'pelea' });
  assert.notEqual(b.escalera()[0].rival, 'x');
  assert.equal(a.estado().indice, 1);
});

test('finales: uno propio por personaje y todo cabe a 640x360', () => {
  assert.deepEqual(Object.keys(FINALES).sort(), [...ORDEN].sort());
  assert.equal(new Set(Object.values(FINALES)).size, 8);
  for (const id of ORDEN) {
    // Solo signos que la fuente sabe dibujar.
    assert.match(FINALES[id], /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .,:!¡?¿-]+$/);
    const lineas = partirLineas(FINALES[id]);
    assert.ok(lineas.length <= 5, `${id}: ${lineas.length} líneas`);
    assert.equal(lineas.join(' '), FINALES[id]);
    lineas.forEach((l) => assert.ok(medirTexto(l, 2) <= ANCHO_TEXTO, l));
    const escena = crearFinalArcade({ irAMenu() {} });
    escena.entrar({ personaje: id });
    const ctx = lienzo();
    escena.render(ctx);
    assert.deepEqual(ctx.fuera, []);
  }
  CREDITOS.forEach((l) => assert.ok(medirTexto(l) <= ANCHO_TEXTO));
});

test('final-arcade: no acepta teclas arrastradas y vuelve al menú', () => {
  let menu = 0;
  const escena = crearFinalArcade({ irAMenu: () => { menu += 1; } });
  escena.entrar({ personaje: 'ocote' });
  for (let i = 0; i <= ESPERA_FINAL; i += 1) escena.paso(tick([], ['j1.golpe']));
  assert.equal(menu, 0);
  avanzar(escena, 1);
  escena.paso(tick(['s.enter']));
  assert.equal(menu, 1);
});

test('continuar: cuenta 9 s, confirmar continúa, al agotarse va al menú', () => {
  const llamadas = [];
  const escena = crearContinuar({ irAMenu: () => llamadas.push('menu'), irAProgreso: () => llamadas.push('progreso') });
  const arcade = crearArcade({ jugador: 'cobalto' });
  arcade.registrarResultado(1);
  escena.entrar({ arcade });
  assert.equal(escena.estado().segundos, 9);
  avanzar(escena, TICKS_CONTINUAR - 1);
  assert.equal(escena.estado().segundos, 1);
  assert.deepEqual(llamadas, []);
  avanzar(escena, 5);
  assert.deepEqual(llamadas, ['menu']);

  escena.entrar({ arcade });
  avanzar(escena, ESPERA_CONTINUAR);
  escena.paso(tick(['j1.golpe']));
  assert.deepEqual(llamadas, ['menu', 'progreso']);
  assert.equal(arcade.estado().fase, 'pelea');
  const ctx = lienzo();
  escena.render(ctx);
  assert.deepEqual(ctx.fuera, []);
});

test('arcade-progreso: confirmar pelea, volver abandona, nada fuera de pantalla', async () => {
  const llamadas = [];
  const variantes = [];
  const datos = { cuadro: { w: 96, h: 112 }, ancla: { x: 48, y: 104 }, animaciones: { reposo: { cuadros: [{ x: 0, y: 0, dur: 8 }] } } };
  const escena = crearArcadeProgreso({
    recursos: { cargarPelea: async ({ personajes }) => ({ personajes: { [personajes[0]]: { atlas: {}, datos } } }) },
    irAPelea: (config, a) => llamadas.push(['pelea', config, a]),
    irAMenu: () => llamadas.push(['menu']),
    crearVariante: (imagen, tipo) => { variantes.push(tipo); return imagen; },
  });
  const arcade = crearArcade({ jugador: 'obsidiano' });
  for (let i = 0; i < 5; i += 1) {
    escena.entrar({ arcade });
    await new Promise((r) => setImmediate(r));
    const ctx = lienzo();
    escena.render(ctx);
    escena.render(ctx);
    assert.deepEqual(ctx.fuera, []);
    assert.equal(escena.estado().numero, i + 1);
    assert.equal(escena.estado().listo, true);
    avanzar(escena, 1);
    escena.paso(tick(['s.enter']));
    assert.deepEqual(llamadas.at(-1), ['pelea', arcade.configActual(), arcade]);
    if (i < 4) arcade.registrarResultado(0);
  }
  assert.deepEqual(variantes, ['sombra']);
  escena.paso(tick(['s.escape']));
  assert.deepEqual(llamadas.at(-1), ['menu']);
});
