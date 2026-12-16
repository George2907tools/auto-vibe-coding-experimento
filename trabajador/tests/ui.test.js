// Gestor, entrada por flanco y navegación de los menús, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, INICIO } from '../src/core/constantes.js';
import { crearEntradaMenu } from '../src/ui/entrada.js';
import { crearGestor } from '../src/ui/gestor.js';
import { crearEscenaTitulo } from '../src/ui/escenas/titulo.js';
import { crearEscenaMenu } from '../src/ui/escenas/menu.js';
import { crearEscenaSeleccion, secuenciaTexto } from '../src/ui/escenas/seleccion.js';
import { crearEscenaEscenarios } from '../src/ui/escenas/escenarios.js';
import { DATOS_ESCENARIOS } from '../src/data/escenarios.js';
import { ESCENARIOS } from '../src/render/cargador.js';

/** Gestor con las escenas de menú reales y destinos finales simulados. */
function montar(parametros = 'semilla=7') {
  const registro = { musica: [], eventos: [] };
  const falsa = (nombre) => () => ({ nombre, paso: () => [], dibujar() {} });
  const gestor = crearGestor({
    escenas: {
      titulo: crearEscenaTitulo,
      menu: crearEscenaMenu,
      seleccion: crearEscenaSeleccion,
      escenarios: crearEscenaEscenarios,
      escalera: falsa('escalera'),
      pelea: falsa('pelea'),
    },
    servicios: { parametros: new URLSearchParams(parametros) },
    audio: {
      eventos: (lista) => registro.eventos.push(...lista),
      musica: (pista) => registro.musica.push(pista),
    },
  });
  gestor.ir('titulo');
  /** Suelta todo un tick y luego pulsa. */
  const pulsar = (p1 = 0, p2 = 0) => {
    gestor.paso({ p1: 0, p2: 0 });
    gestor.paso({ p1, p2 });
  };
  return { gestor, pulsar, registro, ui: () => gestor.escena.ui() };
}

test('la entrada de menú solo marca flancos e ignora lo que ya estaba abajo', () => {
  const entrada = crearEntradaMenu();
  assert.equal(entrada.leer({ p1: GOLPE, p2: 0 })[0].confirmar, false);
  assert.equal(entrada.leer({ p1: GOLPE, p2: 0 })[0].confirmar, false);
  entrada.leer({ p1: 0, p2: 0 });
  const [p1, p2] = entrada.leer({ p1: INICIO | ARRIBA, p2: PATADA });
  assert.deepEqual([p1.confirmar, p1.arriba, p1.volver, p2.volver, p2.confirmar],
    [true, true, false, true, false]);
  assert.equal(entrada.leer({ p1: INICIO | ARRIBA, p2: PATADA })[1].volver, false);
});

test('gestor: el cambio se aplica al terminar el tick y rechaza escenas desconocidas', () => {
  const orden = [];
  const gestor = crearGestor({
    escenas: {
      a: (servicios) => ({
        nombre: 'a',
        paso() {
          servicios.ir('b', { x: 1 });
          orden.push('sigue en a');
          return [];
        },
        salir: () => orden.push('salir a'),
      }),
      b: (_, datos) => ({ nombre: 'b', entrar: () => orden.push(`entrar b ${datos.x}`), paso: () => [] }),
    },
  });
  gestor.ir('a');
  gestor.paso({ p1: 0, p2: 0 });
  assert.deepEqual(orden, ['sigue en a', 'salir a', 'entrar b 1']);
  assert.equal(gestor.nombre, 'b');
  assert.throws(() => gestor.ir('nada'), /desconocida/);
});

test('una tecla sostenida no salta dos pantallas y patada vuelve atrás', () => {
  const { gestor, pulsar, registro } = montar();
  pulsar(GOLPE);
  for (let i = 0; i < 30; i++) gestor.paso({ p1: GOLPE, p2: 0 });
  assert.equal(gestor.nombre, 'menu');
  pulsar(PATADA);
  assert.equal(gestor.nombre, 'titulo');
  assert.deepEqual(registro.musica, ['menu', 'menu', 'menu']);
  assert.deepEqual(registro.eventos, [{ tipo: 'menu' }, { tipo: 'menu' }]);
});

test('Versus: cursores independientes, deshacer, escenario y datos de la pelea', () => {
  const { gestor, pulsar, ui } = montar();
  pulsar(GOLPE);
  pulsar(ABAJO);
  pulsar(GOLPE);
  assert.equal(gestor.nombre, 'seleccion');
  assert.equal(ui().personajes.length, 8);
  pulsar(IZQ, DER);
  assert.deepEqual(ui().cursores, [7, 2]);
  pulsar(GOLPE);
  pulsar(DER); // confirmado: el cursor no se mueve
  assert.deepEqual(ui().cursores, [7, 2]);
  pulsar(PATADA);
  assert.deepEqual(ui().confirmados, [false, false]);
  assert.equal(gestor.nombre, 'seleccion');
  pulsar(GOLPE, GOLPE);
  assert.equal(gestor.nombre, 'escenarios');
  pulsar(PATADA);
  assert.deepEqual(ui().elegidos, ['obsidiana', 'voltio']);
  pulsar(GOLPE, GOLPE);
  pulsar(DER);
  pulsar(0, ABAJO);
  assert.equal(ui().cursor, 3);
  pulsar(0, INICIO);
  assert.equal(gestor.nombre, 'pelea');
  assert.deepEqual(gestor.datos, {
    modo: 'versus', p1: 'obsidiana', p2: 'voltio', escenario: 'azotea', ia: [null, null], semilla: 7,
  });
});

test('Arcade: solo P1 elige entre 7 y pasa a la escalera con la dificultad pedida', () => {
  const { gestor, pulsar, ui } = montar('semilla=7&dificultad=dificil');
  pulsar(GOLPE);
  pulsar(GOLPE);
  assert.equal(ui().personajes.length, 7);
  assert.ok(!ui().personajes.includes('obsidiana'));
  pulsar(0, DER); // P2 no participa
  pulsar(IZQ);
  pulsar(GOLPE);
  assert.equal(gestor.nombre, 'escalera');
  const { arcade } = gestor.datos;
  assert.deepEqual([arcade.jugador, arcade.dificultad, arcade.indice, arcade.rivales.length],
    ['ceiba', 'dificil', 0, 7]);
});

test('hay 4 escenarios con nombre y las secuencias se muestran con flechas', () => {
  assert.deepEqual(DATOS_ESCENARIOS.map((e) => e.id), [...ESCENARIOS]);
  assert.equal(secuenciaTexto(['abajo', 'adelante', 'golpe']), '↓ → [F]');
});

test('BUG-017: el pie del título nombra Enter una sola vez y sigue el mapa actual', () => {
  /** Dibuja la escena con un lienzo falso y devuelve la línea de ayuda. */
  const pie = (servicios) => {
    const textos = [];
    const ctx = new Proxy({ fillText: (t) => textos.push(t) }, {
      get: (objeto, clave) => objeto[clave] ?? (() => {}),
    });
    crearEscenaTitulo(servicios).dibujar(ctx);
    return textos.find((t) => t.includes('Enter:') || t.startsWith('Enter'));
  };
  assert.equal(pie({}), 'Enter: empezar    P1: F    P2: K o P');
  const mapa = { p1: { golpe: ['KeyZ'], inicio: ['KeyI'] }, p2: { golpe: ['Enter'], inicio: ['NumpadEnter'] } };
  assert.equal(pie({ mapa: () => mapa }), 'Enter: empezar    P1: Z o I    P2: NumEnter');
  mapa.p2.inicio = ['Enter'];
  assert.equal(pie({ mapa: () => mapa }), 'Enter: empezar    P1: Z o I');
});
