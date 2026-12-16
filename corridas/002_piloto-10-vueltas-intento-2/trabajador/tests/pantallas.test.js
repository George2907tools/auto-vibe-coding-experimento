import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDEN, FICHAS, BARRAS } from '../src/datos/fichas.js';
import { crearGestorEscenas } from '../src/motor/escenas.js';
import { crearTitulo } from '../src/escenas/titulo.js';
import { crearMenu } from '../src/escenas/menu.js';
import { crearSeleccionPersonaje } from '../src/escenas/seleccionPersonaje.js';
import { crearSeleccionEscenario } from '../src/escenas/seleccionEscenario.js';
import { crearFinPelea, ESPERA_FIN } from '../src/escenas/finPelea.js';
import { medirTexto, dibujarTexto } from '../src/render/texto.js';
import { dibujarHud } from '../src/render/hud.js';
import { COLOR } from '../src/escenas/comun.js';

const ACCIONES = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada'];

/** Entradas de un tick. `nuevas` y `mantenidas`: 'j1.golpe', 's.enter'... */
function tick(nuevas = [], mantenidas = []) {
  const grupo = (prefijo, claves) => {
    const tiene = (lista, c) => lista.includes(`${prefijo}.${c}`);
    return {
      ...Object.fromEntries(claves.map((c) => [c, tiene(nuevas, c) || tiene(mantenidas, c)])),
      pulsado: Object.fromEntries(claves.map((c) => [c, tiene(nuevas, c)])),
    };
  };
  return { j1: grupo('j1', ACCIONES), j2: grupo('j2', ACCIONES), sistema: grupo('s', ['enter', 'escape', 'pausa', 'cualquiera']) };
}

function espia(extra = {}) {
  const llamadas = [];
  const nombres = ['irAPelea', 'irASeleccionPersonaje', 'irASeleccionEscenario', 'irAMenu', 'irATitulo', 'abrirOpciones'];
  const deps = Object.fromEntries(nombres.map((n) => [n, (arg) => llamadas.push([n, arg])]));
  deps.recursos = { cargarPelea: async () => ({ personajes: {}, fondo: { width: 1024, height: 360 } }) };
  return { llamadas, deps: { ...deps, ...extra } };
}

const pulsar = (escena, ...teclas) => teclas.forEach((t) => escena.paso(tick([t])));

test('título: cualquier tecla lleva al menú, pero no una arrastrada', () => {
  const { llamadas, deps } = espia();
  const escena = crearTitulo(deps);
  escena.entrar();
  escena.paso(tick([], ['s.escape']));
  assert.equal(llamadas.length, 0);
  escena.paso(tick());
  escena.paso(tick(['s.cualquiera']));
  assert.deepEqual(llamadas, [['irAMenu', undefined]]);
});

test('menú: recorre las tres opciones, vuelve al título y tolera no tener audio', () => {
  const sonidos = [];
  const { llamadas, deps } = espia({ audio: { efecto: (n) => sonidos.push(n) } });
  const menu = crearMenu(deps);
  menu.entrar();
  pulsar(menu, 'j1.golpe');
  pulsar(menu, 'j1.abajo', 's.enter');
  pulsar(menu, 'j2.abajo', 'j2.golpe', 'j1.patada');
  assert.deepEqual(llamadas, [
    ['irASeleccionPersonaje', 'arcade'], ['irASeleccionPersonaje', 'versus'],
    ['abrirOpciones', undefined], ['irATitulo', undefined],
  ]);
  assert.ok(sonidos.length > 0 && sonidos.every((s) => s === 'menu'));
  const mudo = crearMenu({ ...deps, audio: undefined });
  mudo.entrar();
  pulsar(mudo, 'j1.abajo');
  assert.equal(mudo.estado().opcion, 'versus');
});

test('una tecla mantenida al entrar hay que soltarla antes de confirmar', () => {
  const { llamadas, deps } = espia();
  const menu = crearMenu(deps);
  menu.entrar();
  menu.paso(tick([], ['j1.golpe']));
  menu.paso(tick(['s.enter'], ['j1.golpe']));
  assert.equal(llamadas.length, 0);
  menu.paso(tick());
  pulsar(menu, 'j1.golpe');
  assert.equal(llamadas.length, 1);
});

test('versus: cada jugador elige con sus teclas, cancela y puede repetir', () => {
  const { llamadas, deps } = espia();
  const escena = crearSeleccionPersonaje(deps);
  escena.entrar({ modo: 'versus' });
  pulsar(escena, 'j2.izq', 'j1.golpe', 'j1.der');
  assert.deepEqual(escena.estado().cursores, ['cobalto', 'cobalto']);
  assert.deepEqual(escena.estado().confirmados, [true, false]);
  pulsar(escena, 'j1.patada');
  assert.deepEqual(escena.estado().confirmados, [false, false]);
  pulsar(escena, 's.enter', 's.escape');
  assert.deepEqual(escena.estado().confirmados, [false, false]);
  pulsar(escena, 'j1.golpe', 'j2.golpe');
  assert.deepEqual(llamadas, [['irASeleccionEscenario',
    { modo: 'versus', p1: 'cobalto', p2: 'cobalto', escenario: null, cpu: null }]]);
  escena.entrar({ modo: 'versus' });
  pulsar(escena, 'j2.patada');
  assert.equal(llamadas.at(-1)[0], 'irAMenu');
});

test('arcade: solo elige J1 y empieza la escalera sin selección de escenario', () => {
  const elegidos = [];
  const { llamadas, deps } = espia();
  const escena = crearSeleccionPersonaje({ ...deps, irAArcade: (id) => elegidos.push(id) });
  escena.entrar({ modo: 'arcade' });
  pulsar(escena, 'j2.der', 'j2.golpe');
  assert.equal(elegidos.length, 0);
  pulsar(escena, 'j1.abajo', 'j1.golpe');
  assert.deepEqual(elegidos, ['ocote']);
  assert.equal(llamadas.length, 0);
});

test('escenario: elige entre 4, completa la config y permite volver', async () => {
  const { llamadas, deps } = espia();
  const escena = crearSeleccionEscenario(deps);
  const config = { modo: 'versus', p1: 'ferro', p2: 'chispa', escenario: null, cpu: null };
  escena.entrar(config);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(escena.estado().listo, true);
  pulsar(escena, 'j1.der', 'j2.abajo', 'j1.golpe', 's.escape');
  assert.deepEqual(llamadas, [['irAPelea', { ...config, escenario: 'eclipse' }], ['irASeleccionPersonaje', 'versus']]);
});

test('fin de pelea: espera, revancha y menú', () => {
  const { deps } = espia();
  const hechas = [];
  const escena = crearFinPelea(deps);
  const params = { ganador: 1, nombre: 'Ferro', alRevancha: () => hechas.push('revancha'), alMenu: () => hechas.push('menu') };
  escena.entrar(params);
  pulsar(escena, 'j1.golpe', 's.escape');
  assert.deepEqual(hechas, []);
  for (let i = 0; i < ESPERA_FIN; i += 1) escena.paso(tick());
  pulsar(escena, 'j2.golpe', 'j1.abajo', 's.enter');
  assert.deepEqual(hechas, ['revancha', 'menu']);
});

test('el gestor llama salir() al quitar y al cambiar', () => {
  const salidas = [];
  const escena = (nombre) => ({ nombre, salir: () => salidas.push(nombre) });
  const gestor = crearGestorEscenas();
  gestor.cambiar(escena('a'));
  gestor.apilar(escena('b'));
  gestor.quitar();
  gestor.apilar(escena('c'));
  gestor.cambiar(escena('d'));
  assert.deepEqual(salidas, ['b', 'c', 'a']);
});

test('fichas: 8 personajes con estilo y cifras dentro de la escala', () => {
  assert.equal(ORDEN.length, 8);
  for (const id of ORDEN) {
    assert.ok(FICHAS[id].nombre && FICHAS[id].estilo);
    for (const [clave, , min, max] of BARRAS) {
      assert.ok(FICHAS[id].stats[clave] >= min && FICHAS[id].stats[clave] <= max, `${id}.${clave}`);
    }
  }
});

test('texto: tildes, diéresis, eñe y signos de apertura visibles', () => {
  const dibujo = (letra) => {
    const rects = [];
    dibujarTexto({ fillRect: (...r) => rects.push(r) }, letra, 0, 10);
    return JSON.stringify(rects);
  };
  for (const [con, sin] of ['ÁA', 'ÉE', 'ÍI', 'ÓO', 'ÚU', 'ÜU', 'ÑN', '¿?', '¡!']) {
    assert.notEqual(dibujo(con), dibujo(sin), con);
    assert.notEqual(dibujo(con), dibujo('€'), con);
    assert.equal(medirTexto(con), 5);
  }
  assert.equal(dibujo('á'), dibujo('Á'));
});

// BUG-010: ningún nombre puede salirse de su sitio. Se mide sobre los rectángulos que
// pinta el código real (HUD, anuncio de victoria, fin de pelea y selección).
function lienzoEspia() {
  const rects = [];
  const ctx = {
    fillStyle: '',
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: this.fillStyle }); },
    drawImage() {}, save() {}, restore() {},
  };
  return { ctx, rects };
}

const CON_JEFE = [...ORDEN.map((id) => [id, undefined]), ['obsidiano', 'sombra']];
const nombreDe = (id, variante) => (variante === 'sombra' ? 'Obsidiano Sombra' : FICHAS[id].nombre);

test('BUG-010: el título de fin de pelea cabe en su panel con los 8 nombres', () => {
  for (const [id, variante] of CON_JEFE) {
    const escena = crearFinPelea(espia().deps);
    escena.entrar({ ganador: 0, nombre: nombreDe(id, variante) });
    const { ctx, rects } = lienzoEspia();
    escena.render(ctx);
    const panel = rects.find((r) => r.color === COLOR.panel);
    for (const r of rects.filter((q) => q.w < panel.w && q.h !== panel.h)) {
      assert.ok(r.x >= panel.x + 2 && r.x + r.w <= panel.x + panel.w - 2,
        `${nombreDe(id, variante)}: ${r.x}..${r.x + r.w} se sale del panel ${panel.x}..${panel.x + panel.w}`);
    }
  }
});

test('BUG-010: nombres en HUD (1P y CPU) y anuncio de victoria', () => {
  for (const [id, variante] of CON_JEFE) {
    for (const cpu of [false, true]) {
      const l = { id, variante, vida: 1, vidaMax: 1, energia: 0 };
      const { ctx, rects } = lienzoEspia();
      dibujarHud(ctx, [l, l], { victorias: [0, 0], segundos: 99, numero: 1, fase: 'fin', ganador: 1 }, { cpu });
      const marcas = rects.filter((r) => r.color === '#3a3a4a');
      const fila = rects.filter((r) => r.y >= 9 && r.y < 23 && r.h === 2 && r.color === '#ffffff');
      const [izq, der] = [fila.filter((r) => r.x < 320), fila.filter((r) => r.x >= 320)];
      const limiteIzq = Math.min(...marcas.filter((r) => r.x < 320).map((r) => r.x)) - 2;
      const limiteDer = Math.max(...marcas.filter((r) => r.x >= 320).map((r) => r.x + r.w)) + 2;
      assert.ok(Math.max(...izq.map((r) => r.x + r.w)) <= limiteIzq, `HUD J1 ${id} ${cpu}`);
      assert.ok(Math.min(...der.map((r) => r.x)) >= limiteDer, `HUD J2 ${id} ${cpu}`);
      for (const r of rects) assert.ok(r.x >= 0 && r.x + r.w <= 640, `anuncio ${id}`);
    }
  }
});

test('BUG-010: nombres en la tarjeta y la ficha de selección', async () => {
  const { deps } = espia();
  for (let i = 0; i < ORDEN.length; i += 1) {
    const escena = crearSeleccionPersonaje(deps);
    escena.entrar({ modo: 'versus' });
    for (let k = 0; k < i % 4; k += 1) pulsar(escena, 'j1.der');
    if (i >= 4) pulsar(escena, 'j1.abajo');
    pulsar(escena, 'j1.golpe');
    const { ctx, rects } = lienzoEspia();
    escena.render(ctx);
    const enFicha = rects.filter((r) => r.y >= 283 && r.y < 299 && r.x < 316 && r.h === 2);
    const nombre = enFicha.filter((r) => r.color === COLOR.j1);
    const listo = enFicha.filter((r) => r.color === COLOR.realce);
    assert.ok(Math.max(...nombre.map((r) => r.x + r.w)) < Math.min(...listo.map((r) => r.x)), ORDEN[i]);
    const ancho = medirTexto(FICHAS[ORDEN[i]].nombre);
    assert.ok(ancho + 2 <= 148, `tarjeta ${ORDEN[i]}`);
  }
});

/** Lienzo falso que anota cada rectángulo con su color. */
function lienzoFalso() {
  const rects = [];
  return {
    rects,
    fillStyle: '',
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: this.fillStyle }); },
    drawImage() {},
  };
}

test('BUG-011: el rótulo CPU no se pega a "OBSIDIANO SOMBRA" ni el nombre pisa los rounds', () => {
  const ctx = lienzoFalso();
  const luchador = (variante) => ({ id: 'obsidiano', variante, vida: 1, vidaMax: 1, energia: 0 });
  dibujarHud(ctx, [luchador(null), luchador('sombra')], { victorias: [0, 0], segundos: 99, numero: 1, fase: 'combate' }, { cpu: true });
  const letras = (color) => ctx.rects.filter((r) => r.color === color && r.x > 320 && r.y >= 9 && r.y < 23 && r.h === 2);
  const nombre = letras('#ffffff');
  const cpu = letras('#4da6ff').filter((r) => r.w < 30);
  const hueco = Math.min(...cpu.map((r) => r.x)) - Math.max(...nombre.map((r) => r.x + r.w));
  assert.ok(hueco >= 8, `hueco nombre-CPU: ${hueco}px`);
  const rounds = ctx.rects.filter((r) => r.color === '#3a3a4a' && r.x > 320);
  assert.ok(Math.min(...nombre.map((r) => r.x)) - 1 >= Math.max(...rounds.map((r) => r.x + r.w)) + 2);
});

test('BUG-012: el marco del cursor de J2 no tapa el nombre de la carta', () => {
  const { deps } = espia();
  const escena = crearSeleccionPersonaje(deps);
  escena.entrar({ modo: 'versus' });
  const ctx = lienzoFalso();
  escena.render(ctx);
  // J2 empieza en la segunda carta; el nombre ocupa las filas 139..145 (y = 28, +111).
  const barras = ctx.rects.filter((r) => r.color === COLOR.j2 && r.w > 100 && r.h === 3 && r.y > 90 && r.y < 160);
  assert.equal(barras.length, 1); // el borde inferior (el superior queda en y = 31)
  for (const b of barras) assert.ok(b.y + b.h <= 139 || b.y >= 147, `barra en y=${b.y}`);
});
