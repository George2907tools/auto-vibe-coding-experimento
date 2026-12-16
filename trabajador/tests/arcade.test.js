import test from 'node:test';
import assert from 'node:assert/strict';
import {
  crearArcade, rivalActual, nivelActual, escenarioActual, avanzar, esUltima, TABLA_DIFICULTAD,
} from '../src/core/arcade.js';
import { PERSONAJES } from '../src/data/personajes.js';
import { GOLPE, PATADA, ABAJO, INICIO } from '../src/core/constantes.js';
import { crearEscenaPelea } from '../src/ui/escenas/pelea.js';
import { crearEscenaEscalera } from '../src/ui/escenas/escalera.js';
import { crearEscenaResultado, ESPERA_PANTALLA } from '../src/ui/escenas/resultado.js';
import { crearEscenaFinal, partirLineas } from '../src/ui/escenas/final.js';
import { colorAlterno } from '../src/render/sprites.js';

const ELEGIBLES = PERSONAJES.filter((p) => !p.jefe).map((p) => p.id);

test('escalera: 6 rivales sin el jugador y el jefe al final en la azotea', () => {
  const ordenes = new Set();
  for (const jugador of ELEGIBLES) {
    for (let semilla = 1; semilla <= 20; semilla++) {
      let a = crearArcade({ jugador, semilla });
      assert.equal(a.rivales.length, 7);
      assert.equal(a.rivales[6], 'obsidiana');
      assert.deepEqual(a.rivales.slice(0, 6).sort(), ELEGIBLES.filter((id) => id !== jugador).sort());
      assert.deepEqual(a, crearArcade({ jugador, semilla }));
      ordenes.add(`${jugador}:${a.rivales}`);
      for (let i = 0; i < 6; i++, a = avanzar(a)) assert.notEqual(escenarioActual(a), 'azotea');
      assert.ok(esUltima(a));
      assert.equal(rivalActual(a), 'obsidiana');
      assert.equal(escenarioActual(a), 'azotea');
      assert.equal(avanzar(a).indice, 6);
    }
  }
  assert.ok(ordenes.size > 100, `poco variado: ${ordenes.size}`);
  assert.throws(() => crearArcade({ jugador: 'obsidiana' }));
});

test('tabla de dificultad completa', () => {
  const esperado = {
    facil: ['facil', 'facil', 'facil', 'facil', 'facil', 'facil', 'normal'],
    normal: ['facil', 'facil', 'normal', 'normal', 'normal', 'normal', 'normal'],
    dificil: ['normal', 'normal', 'dificil', 'dificil', 'dificil', 'dificil', 'dificil'],
  };
  assert.deepEqual(Object.keys(TABLA_DIFICULTAD), Object.keys(esperado));
  for (const [dificultad, niveles] of Object.entries(esperado)) {
    niveles.forEach((nivel, indice) => {
      assert.equal(nivelActual(crearArcade({ jugador: 'brasa', dificultad, indice })), nivel);
    });
  }
  assert.equal(crearArcade({ jugador: 'brasa' }).dificultad, 'normal');
});

function servicios() {
  const idas = [];
  return { idas, recursos: {}, ir: (nombre, datos) => idas.push([nombre, datos]) };
}

const paso = (escena, p1 = 0, p2 = 0) => escena.paso({ p1, p2 });

/** Espera, pulsa y suelta. */
function pulsar(escena, p1, p2 = 0) {
  for (let t = 0; t <= ESPERA_PANTALLA; t++) paso(escena);
  paso(escena, p1, p2);
  paso(escena);
}

/** Lleva la pelea al final dejando al rival con 1 de vida y ganando `ganador`. */
function terminar(escena, ganador) {
  for (let t = 0; t < 2000 && escena.estado.round.fase !== 'terminado'; t++) {
    const { round, luchadores } = escena.estado;
    if (round.fase === 'pelea') {
      for (const i of [0, 1]) if (ganador === 'empate' || i !== ganador) luchadores[i].vida = 0;
    }
    paso(escena);
  }
  assert.equal(escena.estado.round.fase, 'terminado');
}

test('flujo: escalera, pelea, resultado, escalera siguiente y final', () => {
  const s = servicios();
  let datos = { arcade: crearArcade({ jugador: 'lince', semilla: 3 }) };
  for (let i = 0; i < 7; i++) {
    pulsar(crearEscenaEscalera(s, datos), GOLPE);
    const [nombre, pelea] = s.idas.at(-1);
    assert.equal(nombre, 'pelea');
    assert.deepEqual([pelea.modo, pelea.p1, pelea.p2], ['arcade', 'lince', rivalActual(datos.arcade)]);
    assert.deepEqual(pelea.ia, [null, nivelActual(datos.arcade)]);
    assert.equal(pelea.escenario, escenarioActual(datos.arcade));

    const escena = crearEscenaPelea(s, pelea);
    assert.equal(escena.ia.p2, pelea.ia[1]);
    const antes = s.idas.length;
    terminar(escena, 0);
    for (let t = 0; t < 400; t++) paso(escena);
    assert.equal(s.idas.length, antes + 1, 'pasa a resultado una sola vez');
    const [destino, resultado] = s.idas.at(-1);
    assert.equal(destino, 'resultado');
    assert.equal(resultado.ganador, 0);

    const pantalla = crearEscenaResultado(s, resultado);
    assert.deepEqual(pantalla.opciones, ['Continuar']);
    pulsar(pantalla, GOLPE);
    const [siguiente, nuevos] = s.idas.at(-1);
    if (i < 6) {
      assert.equal(siguiente, 'escalera');
      assert.equal(nuevos.arcade.indice, i + 1);
      datos = nuevos;
    } else {
      assert.equal(siguiente, 'final');
      assert.deepEqual(nuevos, { jugador: 'lince' });
      pulsar(crearEscenaFinal(s, nuevos), INICIO);
      assert.deepEqual(s.idas.at(-1), ['menu', {}]);
    }
  }
});

test('derrota o empate en Arcade: reintentar la misma pelea o volver al menú', () => {
  const arcade = crearArcade({ jugador: 'brasa', semilla: 2, indice: 3 });
  const datos = {
    modo: 'arcade', p1: 'brasa', p2: rivalActual(arcade), escenario: 'mercado', ia: [null, 'normal'], semilla: 8, arcade,
  };
  for (const ganador of [1, 'empate']) {
    const s = servicios();
    const reintento = crearEscenaResultado(s, { ...datos, ganador });
    assert.deepEqual(reintento.opciones, ['Reintentar', 'Menú']);
    pulsar(reintento, GOLPE);
    const [nombre, nuevos] = s.idas[0];
    assert.equal(nombre, 'pelea');
    assert.deepEqual([nuevos.p2, nuevos.arcade.indice, nuevos.ganador], [datos.p2, 3, undefined]);

    const menu = crearEscenaResultado(s, { ...datos, ganador });
    pulsar(menu, ABAJO);
    paso(menu, GOLPE);
    assert.equal(s.idas.at(-1)[0], 'menu');
  }
});

test('versus: cualquiera de los dos elige revancha, personajes o menú', () => {
  const datos = { modo: 'versus', p1: 'brasa', p2: 'brasa', escenario: 'puerto', ia: [null, null], semilla: 1, ganador: 1 };
  const destinos = ['pelea', 'seleccion', 'menu'];
  for (const jugador of [0, 1]) {
    destinos.forEach((destino, n) => {
      const s = servicios();
      const escena = crearEscenaResultado(s, datos);
      const tecla = (bits) => (jugador === 0 ? [bits, 0] : [0, bits]);
      for (let t = 0; t <= ESPERA_PANTALLA; t++) paso(escena);
      for (let k = 0; k < n; k++) { paso(escena, ...tecla(ABAJO)); paso(escena); }
      paso(escena, ...tecla(GOLPE));
      assert.equal(s.idas[0][0], destino);
    });
  }
});

test('las teclas sostenidas o aporreadas no saltan la pantalla de resultado', () => {
  const s = servicios();
  const escena = crearEscenaPelea(s, {
    modo: 'versus', p1: 'brasa', p2: 'tundra', escenario: 'mercado', ia: [null, null], semilla: 1,
  });
  terminar(escena, 1);
  for (let t = 0; t < 200; t++) paso(escena, GOLPE | PATADA);
  assert.equal(s.idas.length, 0, 'golpe sostenido');
  paso(escena);
  paso(escena, GOLPE);
  assert.equal(s.idas[0][0], 'resultado');
  assert.equal(s.idas[0][1].ganador, 1);

  const pantalla = crearEscenaResultado(s, s.idas[0][1]);
  for (let t = 0; t < 120; t++) paso(pantalla, GOLPE);
  assert.equal(s.idas.length, 1);
});

test('modo directo no cambia de escena y reinicia con Inicio', () => {
  const s = servicios();
  const escena = crearEscenaPelea(s, { modo: 'directo', p1: 'brasa', p2: 'tundra', escenario: 'mercado', ia: [null, null], semilla: 1 });
  terminar(escena, 0);
  for (let t = 0; t < 600; t++) paso(escena);
  const final = escena.estado;
  paso(escena, INICIO);
  assert.notEqual(escena.estado, final);
  assert.equal(s.idas.length, 0);
});

test('color alterno distinto y contornos intactos; texto partido en líneas', () => {
  for (const color of [[220, 60, 40], [40, 90, 200], [150, 150, 150], [230, 180, 140]]) {
    const otro = colorAlterno(...color);
    assert.ok(otro.reduce((t, v, i) => t + Math.abs(v - color[i]), 0) > 60, `${color} -> ${otro}`);
  }
  assert.deepEqual(colorAlterno(10, 8, 12), [10, 8, 12]);
  assert.ok(partirLineas('uno dos tres cuatro cinco', 9).every((l) => l.length <= 9));
});
