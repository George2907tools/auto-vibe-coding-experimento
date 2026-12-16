// BUG-015, pausa y opciones, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABAJO, DER, GOLPE, INICIO } from '../src/core/constantes.js';
import { SIS_ENTER, SIS_ESCAPE } from '../src/data/controles.js';
import { crearOpciones, CLAVE_OPCIONES } from '../src/data/opciones.js';
import { crearTeclado } from '../src/input/teclado.js';
import { crearEntradaMenu } from '../src/ui/entrada.js';
import { secuenciaTexto } from '../src/ui/escenas/seleccion.js';
import { crearEscenaPelea } from '../src/ui/escenas/pelea.js';
import { crearEscenaOpciones } from '../src/ui/escenas/opciones.js';
import { crearEscenaEscalera } from '../src/ui/escenas/escalera.js';
import { crearArcade, nivelActual } from '../src/core/arcade.js';

const almacenFalso = (datos = {}) => ({
  getItem: (k) => datos[k] ?? null,
  setItem: (k, v) => { datos[k] = String(v); },
});

function teclado() {
  const oyentes = {};
  const objetivo = {
    addEventListener: (tipo, fn) => { oyentes[tipo] = fn; },
    removeEventListener() {},
  };
  const t = crearTeclado({ objetivo, almacen: almacenFalso() });
  const bajar = (code) => oyentes.keydown({ code, preventDefault() {} });
  return { t, bajar };
}

function montar() {
  const registro = { atenuar: [], ir: [], volumen: { musica: 0.6, efectos: 0.8 } };
  const { t, bajar } = teclado();
  const servicios = {
    teclado: t,
    mapa: () => t.mapa(),
    opciones: crearOpciones(almacenFalso()),
    ir: (nombre) => registro.ir.push(nombre),
    audio: {
      atenuarMusica: (si) => registro.atenuar.push(si),
      leerVolumen: (bus) => registro.volumen[bus],
      volumen: (bus, v) => { registro.volumen[bus] = v; },
    },
  };
  return { registro, servicios, bajar };
}

/** Suelta un tick y pulsa. */
const pulsar = (escena, p1 = 0, p2 = 0, sistema = 0) => {
  escena.paso({ p1: 0, p2: 0 });
  return escena.paso({ p1, p2, sistema });
};

const VERSUS = {
  modo: 'versus', p1: 'brasa', p2: 'tundra', escenario: 'mercado', ia: [null, null], semilla: 1,
};

test('BUG-015: las secuencias muestran la tecla real de cada jugador y siguen la reasignación', () => {
  const { servicios } = montar();
  const secuencia = ['abajo', 'adelante', 'golpe'];
  assert.equal(secuenciaTexto(secuencia, servicios, 0), '↓ → [F]');
  assert.equal(secuenciaTexto(secuencia, servicios, 1), '↓ → [K]');
  assert.equal(secuenciaTexto(['abajo', 'patada'], servicios, 0), '↓ [G]');
  servicios.teclado.reasignar('p1', 'golpe', 'KeyZ');
  assert.equal(secuenciaTexto(secuencia, servicios, 0), '↓ → [Z]');
});

test('pausa: el core no avanza y al continuar lo sostenido no ataca', () => {
  const { servicios, registro } = montar();
  const escena = crearEscenaPelea(servicios, VERSUS);
  for (let i = 0; i < 200; i++) escena.paso({ p1: 0, p2: 0 });
  escena.paso({ p1: 0, p2: INICIO });
  assert.ok(escena.ui().pausa);
  const tick = escena.estado.tick;
  const antes = JSON.stringify(escena.estado);
  pulsar(escena, ABAJO);
  pulsar(escena, ABAJO);
  pulsar(escena, ABAJO); // vuelta a "Continuar"
  pulsar(escena, 0, GOLPE);
  assert.equal(JSON.stringify(escena.estado), antes);
  assert.equal(escena.ui().pausa, null);
  for (let i = 0; i < 20; i++) escena.paso({ p1: 0, p2: GOLPE });
  assert.equal(escena.estado.tick, tick + 20);
  assert.equal(escena.estado.luchadores[1].ataque, null);
  assert.deepEqual(registro.atenuar, [true, false]);
  escena.paso({ p1: 0, p2: 0 });
  escena.paso({ p1: 0, p2: GOLPE });
  assert.ok(escena.estado.luchadores[1].ataque, 'tras soltar, el botón vuelve a atacar');
});

test('pausa: Escape abre y cierra, opciones conserva la pelea y salir va al menú', () => {
  const { servicios, registro } = montar();
  const escena = crearEscenaPelea(servicios, VERSUS);
  escena.paso({ p1: 0, p2: 0 });
  pulsar(escena, 0, 0, SIS_ESCAPE);
  const antes = JSON.stringify(escena.estado);
  pulsar(escena, ABAJO);
  pulsar(escena, 0, 0, SIS_ENTER);
  assert.equal(escena.ui().pausa.opciones.fila, 'musica');
  pulsar(escena, 0, 0, SIS_ESCAPE);
  assert.equal(escena.ui().pausa.opciones, null);
  assert.equal(JSON.stringify(escena.estado), antes);
  pulsar(escena, ABAJO);
  pulsar(escena, GOLPE);
  assert.deepEqual(registro.ir, ['menu']);
  assert.deepEqual(registro.atenuar, [true, false]);
});

test('opciones: volumen con muestra, dificultad guardada y reasignación con motivo', () => {
  const { servicios, registro, bajar } = montar();
  const escena = crearEscenaOpciones(servicios, {});
  escena.paso({ p1: 0, p2: 0 });
  pulsar(escena, DER);
  assert.equal(registro.volumen.musica, 0.7);
  pulsar(escena, ABAJO);
  assert.deepEqual(pulsar(escena, DER), [{ tipo: 'golpe' }]);
  assert.equal(registro.volumen.efectos, 0.9);
  pulsar(escena, ABAJO);
  pulsar(escena, DER);
  assert.equal(servicios.opciones.dificultad(), 'dificil');
  pulsar(escena, ABAJO);
  pulsar(escena, GOLPE); // controles P1
  const reasignar = (codigo) => {
    pulsar(escena, 0, 0, SIS_ENTER); // fila 'arriba'
    assert.equal(escena.ui().esperando, 'arriba');
    bajar(codigo);
    return escena.ui().mensaje;
  };
  assert.match(reasignar('Escape'), /cancelado/);
  assert.match(reasignar('KeyF'), /ya usada/);
  assert.match(reasignar('F5'), /reservada/);
  assert.match(reasignar('KeyT'), /ahora es T/);
  assert.deepEqual(servicios.teclado.mapa().p1.arriba, ['KeyT']);
});

test('dificultad: persiste y tolera datos corruptos', () => {
  const datos = {};
  crearOpciones(almacenFalso(datos)).fijarDificultad('facil');
  assert.equal(crearOpciones(almacenFalso(datos), 'dificil').dificultad(), 'facil');
  for (const malo of ['{', 'null', '{"dificultad":"x"}']) {
    assert.equal(crearOpciones(almacenFalso({ [CLAVE_OPCIONES]: malo })).dificultad(), 'normal');
  }
  assert.equal(crearOpciones(undefined).dificultad(), 'normal');
});

test('Enter y Escape funcionan en los menús con cualquier mapa', () => {
  const { t, bajar } = teclado();
  t.reasignar('p1', 'inicio', 'KeyI');
  t.reasignar('p1', 'patada', 'Enter');
  const entrada = crearEntradaMenu();
  entrada.leer(t.leer());
  bajar('Enter');
  const [p1, p2] = entrada.leer(t.leer());
  assert.deepEqual([p1.confirmar, p1.volver, p2.confirmar], [true, false, false]);
  bajar('Escape');
  assert.equal(entrada.leer(t.leer())[0].volver, true);
});

test('dificultad cambiada durante un Arcade: la pelea en curso no cambia y la siguiente sí', () => {
  const { servicios } = montar();
  const arcade = crearArcade({ jugador: 'brasa', dificultad: 'normal', semilla: 1 });
  const pelea = crearEscenaPelea(servicios, {
    ...VERSUS, modo: 'arcade', ia: [null, 'normal'], arcade,
  });
  servicios.opciones.fijarDificultad('dificil');
  assert.equal(pelea.ia.p2, 'normal');
  const siguiente = crearEscenaEscalera(servicios, { arcade: { ...arcade, indice: 1 } });
  assert.equal(siguiente.arcade.dificultad, 'dificil');
  assert.equal(nivelActual(siguiente.arcade), nivelActual({ ...arcade, indice: 1, dificultad: 'dificil' }));
});
