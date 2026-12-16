// Integración de combate, rounds y energía (M2.5 y M2.7).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ESCENARIOS } from '../src/datos/escenarios.js';
import { PERSONAJES } from '../src/datos/personajes.js';
import { crearPartida, pasoPartida } from '../src/logica/partida.js';
import { DURACION, SEGUNDOS_ROUND } from '../src/logica/rounds.js';
import { dibujarHud } from '../src/render/hud.js';

const dp = (id) => ({ id, ...JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url))).cuerpo });
const e = (t = {}, pulsar = []) => ({
  arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false,
  ...t, pulsado: Object.fromEntries(pulsar.map((k) => [k, true])),
});
const GOLPE = () => e({ golpe: true }, ['golpe']);
const INICIO = DURACION.anuncio + DURACION.fight;

const nueva = (i = 'cobalto', j = 'tonelada') => crearPartida({ semilla: 3, escenario: 'mercado', luchadores: [dp(i), dp(j)] });

function correr(p, n, e1 = e(), e2 = e()) {
  const eventos = [];
  for (let t = 0; t < n; t++) eventos.push(...pasoPartida(p, e1, e2));
  return eventos;
}
function hasta(p, condicion, e1 = () => e(), e2 = () => e()) {
  const eventos = [];
  for (let t = 0; !condicion(); t++) {
    assert.ok(t < 3000, `no se cumplió en ${t} ticks (fase ${p.rounds.fase})`);
    eventos.push(...pasoPartida(p, e1(t), e2(t)));
  }
  return eventos;
}
const aCombate = (p) => hasta(p, () => p.rounds.fase === 'combate');
function acercar(p, x1 = 480, x2 = 545) {
  p.pelea.luchadores[0].x = x1;
  p.pelea.luchadores[1].x = x2;
}
/** J(k) pega repetidas veces hasta dejar sin vida al rival. */
function ko(p, k = 0) {
  acercar(p);
  p.pelea.luchadores[1 - k].vida = 1;
  const boton = (t) => (t % 30 === 0 ? GOLPE() : e());
  const quieto = () => e();
  return hasta(p, () => p.rounds.fase === 'resultado', k === 0 ? boton : quieto, k === 1 ? boton : quieto);
}

test('nadie actúa durante "ROUND 1" y "FIGHT"; el cronómetro no corre', () => {
  const p = nueva();
  correr(p, INICIO - 1, e({ der: true }), e({ arriba: true, golpe: true }, ['golpe']));
  const [a, b] = p.pelea.luchadores;
  assert.deepEqual([a.x, b.x], ESCENARIOS.mercado.inicio);
  assert.deepEqual([a.estado, b.estado, b.y], ['reposo', 'reposo', 0]);
  assert.equal(p.rounds.segundos, SEGUNDOS_ROUND);
  assert.equal(p.rounds.puedenActuar, false);
});

test('golpe mantenido desde el anuncio no ataca; dirección mantenida sí camina y al soltar para', () => {
  const p = nueva();
  pasoPartida(p, GOLPE(), e({ izq: true }));
  correr(p, INICIO - 1, e({ golpe: true }), e({ izq: true }));
  const [a, b] = p.pelea.luchadores;
  const xb = b.x;
  correr(p, 20, e({ golpe: true }), e({ izq: true }));
  assert.equal(a.estado, 'reposo');
  assert.equal(a.ataque, null);
  assert.equal(b.estado, 'caminar');
  assert.ok(b.x < xb);
  correr(p, 2);
  const parado = b.x;
  correr(p, 5);
  assert.equal(b.estado, 'reposo');
  assert.equal(b.x, parado);
});

test('energía: pegar, recibir y bloquear durante la pelea', () => {
  const p = nueva('tonelada', 'cobalto');
  aCombate(p);
  acercar(p);
  const [a, b] = p.pelea.luchadores;
  pasoPartida(p, GOLPE(), e());
  correr(p, 40);
  const mov = PERSONAJES.tonelada.movimientos.golpe.energia;
  assert.equal(a.energia, mov.pegar * PERSONAJES.tonelada.energia);
  assert.equal(b.energia, mov.recibir);
  acercar(p);
  pasoPartida(p, GOLPE(), e());
  // Retrocede justo antes de la fase activa: antes se saldría del alcance.
  correr(p, PERSONAJES.tonelada.movimientos.golpe.arranque - 2);
  correr(p, 40, e(), e({ der: true }));
  assert.equal(b.energia, mov.recibir + mov.bloquear);
  assert.equal(a.energia, mov.pegar * PERSONAJES.tonelada.energia);
});

test('round completo por KO, pose de victoria y reinicio con la energía conservada', () => {
  const p = nueva();
  aCombate(p);
  const [a, b] = p.pelea.luchadores;
  a.energia = 40;
  const eventos = ko(p);
  assert.ok(eventos.some((v) => v.tipo === 'ko' && v.jugador === 1));
  assert.ok(eventos.some((v) => v.tipo === 'ko' && v.ganador === 0));
  assert.deepEqual(p.rounds.victorias, [1, 0]);
  assert.equal(p.rounds.anuncio, 'KO');
  const energia = [a.energia, b.energia];
  assert.ok(energia[0] > 40 && energia[1] > 0);

  hasta(p, () => p.rounds.fase === 'pose', () => GOLPE(), () => GOLPE());
  assert.equal(a.estado, 'victoria');
  assert.deepEqual([b.estado, b.y, b.vida], ['caer', 0, 0]);
  const tick = a.tickEstado;
  correr(p, 30, GOLPE(), GOLPE());
  assert.equal(a.estado, 'victoria');
  assert.equal(a.tickEstado, tick + 30);

  hasta(p, () => p.rounds.fase === 'anuncio');
  assert.equal(p.rounds.numero, 2);
  assert.equal(p.rounds.segundos, SEGUNDOS_ROUND);
  assert.deepEqual([a.x, b.x], ESCENARIOS.mercado.inicio);
  assert.deepEqual([a.energia, b.energia], energia);
  for (const l of [a, b]) {
    assert.equal(l.vida, l.vidaMax);
    assert.deepEqual([l.estado, l.y, l.vy, l.aturdido, l.empujeX, l.ataque, l.pendiente],
      ['reposo', 0, 0, 0, 0, null, null]);
  }
  assert.equal(p.pelea.hitstop, 0);
});

test('KO en el aire: cae al suelo durante el resultado y allí se queda', () => {
  for (const k of [0, 1]) {
    const p = nueva('cobalto', 'cobalto');
    aCombate(p);
    acercar(p);
    const atk = p.pelea.luchadores[k];
    const def = p.pelea.luchadores[1 - k];
    Object.assign(def, { vida: 1, estado: 'saltar', y: -40, vy: -2, vx: 0 });
    pasoPartida(p, ...(k === 0 ? [GOLPE(), e()] : [e(), GOLPE()]));
    hasta(p, () => p.rounds.fase === 'resultado');
    assert.equal(atk.id, 'cobalto');
    assert.ok(def.y < 0, 'el KO ocurre en el aire');
    hasta(p, () => def.y === 0);
    assert.equal(p.rounds.fase, 'resultado');
    hasta(p, () => p.rounds.fase === 'pose');
    assert.deepEqual([def.estado, def.y, atk.estado], ['caer', 0, 'victoria']);
  }
});

test('tiempo agotado: un ataque a medias ya no cambia el round decidido', () => {
  const p = nueva('cobalto', 'cobalto');
  aCombate(p);
  acercar(p);
  p.rounds.ticksCombate = SEGUNDOS_ROUND * 60 - 2;
  const [a, b] = p.pelea.luchadores;
  a.vida -= 10;
  pasoPartida(p, GOLPE(), e());
  pasoPartida(p, e(), e());
  assert.equal(p.rounds.anuncio, 'TIEMPO');
  const antes = [a.vida, b.vida, a.energia, b.energia];
  const eventos = correr(p, 40);
  assert.deepEqual([a.vida, b.vida, a.energia, b.energia], antes);
  assert.ok(!eventos.some((v) => v.tipo === 'golpe'));
});

test('2-0: la pelea termina, se muestra al ganador y nada más cambia', () => {
  for (const k of [0, 1]) {
    const p = nueva();
    aCombate(p);
    ko(p, k);
    aCombate(p);
    ko(p, k);
    const eventos = hasta(p, () => p.rounds.terminada);
    assert.ok(eventos.some((v) => v.tipo === 'fin_pelea' && v.ganador === k));
    assert.equal(p.rounds.fase, 'fin');
    assert.equal(p.rounds.ganador, k);
    assert.equal(p.rounds.numero, 2);
    const ganador = p.pelea.luchadores[k];
    const x = ganador.x;
    correr(p, 300, e({ der: true, golpe: true }, ['golpe']), e({ izq: true, arriba: true }));
    assert.equal(ganador.estado, 'victoria');
    assert.equal(ganador.x, x);
    assert.equal(p.rounds.fase, 'fin');

    // El HUD dibuja el estado final sin errores.
    let rectangulos = 0;
    dibujarHud({ fillRect: () => { rectangulos += 1; } }, p.pelea.luchadores, p.rounds);
    assert.ok(rectangulos > 100);
  }
});
