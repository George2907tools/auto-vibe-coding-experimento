// Determinismo de combate y rounds: miles de ticks con entradas pseudoaleatorias con semilla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPelea, pasoPelea } from '../src/core/pelea.js';
import { crearRng, enteroAleatorio } from '../src/core/rng.js';
import { ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA } from '../src/core/constantes.js';

const TICKS = 30000;

/** Secuencia fija de entradas: cada jugador tiende a avanzar, atacar o retroceder. */
function entradas(semilla) {
  const rng = crearRng(semilla);
  const azar = () => enteroAleatorio(rng, 100);
  const sostenidas = [0, 0];
  return Array.from({ length: TICKS }, () => {
    const [p1, p2] = [0, 1].map((i) => {
      if (azar() < 8) {
        const [avanzar, retroceder] = i === 0 ? [DER, IZQ] : [IZQ, DER];
        const d = azar();
        sostenidas[i] = d < 60 ? avanzar : d < 75 ? retroceder : d < 90 ? ABAJO | retroceder
          : d < 95 ? ABAJO : ARRIBA | avanzar;
      }
      const a = azar();
      return sostenidas[i] | (a < (i === 0 ? 12 : 3) ? GOLPE : a < (i === 0 ? 22 : 5) ? PATADA : 0);
    });
    return { p1, p2 };
  });
}

const nueva = () => crearPelea({ p1: 'granito', p2: 'voltio', semilla: 11, rounds: true });

function correr(estado, lista) {
  return lista.flatMap((e) => pasoPelea(estado, e));
}

test('combate y rounds: dos ejecuciones idénticas, con golpes, bloqueos, KO y final', () => {
  const lista = entradas(16);
  const a = nueva();
  const b = nueva();
  const eventosA = correr(a, lista);
  const eventosB = correr(b, lista);
  assert.deepEqual(eventosA, eventosB);
  assert.deepEqual(a, b);
  for (const tipo of ['golpe', 'bloqueo', 'ko', 'finRound', 'finCombate']) {
    assert.ok(eventosA.some((v) => v.tipo === tipo), `no ocurrió ${tipo}`);
  }
});

test('el estado sobrevive a JSON en plena pelea y continúa igual', () => {
  const lista = entradas(16);
  const original = nueva();
  let copia = nueva();
  correr(copia, lista.slice(0, 1));
  correr(original, lista.slice(0, 1));
  let cortes = 0;
  for (let t = 1; t < TICKS; t++) {
    const eventos = pasoPelea(original, lista[t]);
    assert.deepEqual(pasoPelea(copia, lista[t]), eventos, `tick ${t}`);
    // Se serializa a mitad de la partida y también en momentos con ataques o aturdimiento.
    const enAccion = original.luchadores.some((l) => l.ataque !== null || l.aturdimiento > 0);
    if (t === TICKS / 2 || (enAccion && t % 7 === 0)) {
      copia = JSON.parse(JSON.stringify(copia));
      assert.deepEqual(copia, original, `tick ${t}`);
      cortes++;
    }
  }
  assert.ok(cortes > 10, `solo ${cortes} cortes`);
  assert.deepEqual(copia, original);
});
