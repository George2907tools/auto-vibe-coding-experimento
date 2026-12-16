// M2: rounds, cronómetro y secuencia Round / Fight / KO.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPelea } from '../src/core/pelea.js';
import { integrar } from '../src/core/fisica.js';
import { SUELO, INICIO } from '../src/core/constantes.js';
import { crearEscenaPelea } from '../src/ui/escenas/pelea.js';
import { crearRound, actualizarRound, TIEMPO_ROUND, DURACION_FASE } from '../src/core/round.js';

/** La secuencia se avanza directamente, sin pasar por pasoPelea. */
function nueva(p1 = 'tundra', p2 = 'voltio') {
  const e = crearPelea({ p1, p2 });
  e.round = crearRound();
  return e;
}

function tick(e, n = 1) {
  const eventos = [];
  for (let i = 0; i < n; i++) actualizarRound(e, eventos);
  return eventos;
}

function hasta(e, fase) {
  const eventos = [];
  for (let i = 0; e.round.fase !== fase; i++) {
    assert.ok(i < TIEMPO_ROUND + 1000, `no se llegó a ${fase}`);
    actualizarRound(e, eventos);
  }
  return eventos;
}

/** Juega un round: 0 o 1 = quién gana; 'doble' = doble KO; 'tiempo' = empate por tiempo. */
function jugar(e, resultado) {
  hasta(e, 'pelea');
  if (resultado === 'tiempo') e.round.tiempo = 1;
  else if (resultado === 'doble') e.luchadores.forEach((l) => { l.vida = 0; });
  else e.luchadores[1 - resultado].vida = 0;
  tick(e);
  assert.equal(e.round.fase, 'ko');
  hasta(e, 'resultado');
  while (e.round.fase === 'resultado') tick(e);
}

test('estado inicial serializable', () => {
  const r = crearRound();
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
  assert.equal(r.fase, 'anuncio');
  assert.equal(r.tiempo, 5940);
  assert.deepEqual(r.victorias, [0, 0]);
});

test('secuencia de fases, duraciones y eventos de un combate 2-0', () => {
  const e = nueva();
  const eventos = [];
  const fases = [e.round.fase];
  const duraciones = [];
  let cuenta = 0;
  while (e.round.fase !== 'terminado') {
    if (e.round.fase === 'pelea' && e.round.faseTick === 5) e.luchadores[1].vida = 0;
    actualizarRound(e, eventos);
    cuenta++;
    if (e.round.fase !== fases.at(-1)) {
      duraciones.push([fases.at(-1), cuenta]);
      fases.push(e.round.fase);
      cuenta = 0;
    }
  }
  const unRound = ['anuncio', 'fight', 'pelea', 'ko', 'resultado'];
  assert.deepEqual(fases, [...unRound, ...unRound, 'terminado']);
  for (const [fase, n] of duraciones) if (fase !== 'pelea') assert.equal(n, DURACION_FASE[fase], fase);
  assert.ok(DURACION_FASE.anuncio >= 60 && DURACION_FASE.anuncio <= 120);
  assert.ok(DURACION_FASE.fight < 60);
  assert.deepEqual(eventos.map((v) => v.tipo),
    ['round', 'fight', 'ko', 'finRound', 'round', 'fight', 'ko', 'finRound', 'finCombate']);
  assert.deepEqual(eventos[2], { tipo: 'ko', perdedores: [1] });
  assert.deepEqual(eventos[4], { tipo: 'round', numero: 2 });
  assert.deepEqual(eventos.at(-1), { tipo: 'finCombate', ganador: 0 });
  assert.equal(e.round.ganador, 0);
  assert.deepEqual(e.round.victorias, [2, 0]);
  assert.deepEqual(tick(e, 500), [], 'terminado no emite ni avanza');
  assert.equal(e.round.numero, 2);
});

test('mejor de 3 con 2-1', () => {
  const e = nueva();
  jugar(e, 0);
  jugar(e, 1);
  assert.equal(e.round.ganador, null);
  assert.equal(e.round.numero, 3);
  jugar(e, 1);
  assert.equal(e.round.fase, 'terminado');
  assert.deepEqual(e.round.victorias, [1, 2]);
  assert.equal(e.round.ganador, 1);
});

test('el cronómetro solo baja en la fase pelea y se reinicia cada round', () => {
  const e = nueva();
  tick(e, DURACION_FASE.anuncio + DURACION_FASE.fight);
  assert.equal(e.round.fase, 'pelea');
  assert.equal(e.round.tiempo, TIEMPO_ROUND);
  tick(e, 100);
  assert.equal(e.round.tiempo, TIEMPO_ROUND - 100);
  e.luchadores[0].vida = 0;
  tick(e);
  const restante = e.round.tiempo;
  hasta(e, 'resultado');
  assert.equal(e.round.tiempo, restante);
  hasta(e, 'anuncio');
  assert.equal(e.round.tiempo, TIEMPO_ROUND);
});

test('a los 99 s gana el mayor porcentaje de vida, no la mayor vida', () => {
  const e = nueva('tundra', 'voltio'); // vida máxima 1200 y 850
  hasta(e, 'pelea');
  e.luchadores[0].vida = 700; // 58 %
  e.luchadores[1].vida = 600; // 71 %
  const eventos = tick(e, TIEMPO_ROUND - 1);
  assert.equal(e.round.fase, 'pelea');
  eventos.push(...tick(e));
  assert.equal(e.round.fase, 'ko');
  assert.equal(e.round.motivo, 'tiempo');
  assert.equal(e.round.tiempo, 0);
  assert.deepEqual(e.round.victorias, [0, 1]);
  assert.deepEqual(eventos, [{ tipo: 'tiempo' }]);
  assert.equal(e.luchadores[0].estado, 'caer');
});

test('doble KO y tiempo con igual porcentaje dan un round a cada uno', () => {
  const e = nueva();
  hasta(e, 'pelea');
  e.luchadores.forEach((l) => { l.vida = 0; });
  assert.deepEqual(tick(e), [{ tipo: 'ko', perdedores: [0, 1] }]);
  assert.deepEqual(e.round.victorias, [1, 1]);
  assert.deepEqual(e.luchadores.map((l) => l.estado), ['caer', 'caer']);
  assert.deepEqual(hasta(e, 'resultado'), [{ tipo: 'finRound', ganadores: [0, 1] }]);

  const t = nueva();
  hasta(t, 'pelea');
  t.luchadores[0].vida = 600; // 50 % de 1200
  t.luchadores[1].vida = 425; // 50 % de 850
  t.round.tiempo = 1;
  tick(t);
  assert.deepEqual(t.round.victorias, [1, 1]);
  hasta(t, 'resultado');
  assert.deepEqual(t.luchadores.map((l) => l.estado), ['reposo', 'reposo']);
});

test('dos empates seguidos terminan en empate', () => {
  const e = nueva();
  jugar(e, 'doble');
  jugar(e, 'tiempo');
  assert.equal(e.round.fase, 'terminado');
  assert.equal(e.round.ganador, 'empate');
});

test('ninguna combinación de resultados permite un cuarto round', () => {
  const resultados = [0, 1, 'doble', 'tiempo'];
  let combates = 0;
  const explorar = (historia) => {
    const e = nueva('brasa', 'brasa');
    for (const r of historia) jugar(e, r);
    if (e.round.fase === 'terminado') {
      combates++;
      assert.ok(e.round.numero <= 3, historia.join(','));
      const [a, b] = e.round.victorias;
      assert.equal(e.round.ganador, a === b ? 'empate' : a > b ? 0 : 1);
      return;
    }
    assert.ok(historia.length < 3, `sin decidir tras 3 rounds: ${historia}`);
    for (const r of resultados) explorar([...historia, r]);
  };
  explorar([]);
  assert.ok(combates > 10);
});

test('el round siguiente conserva la energía y restablece vida y posición', () => {
  const e = nueva();
  const inicial = structuredClone(e.luchadores);
  hasta(e, 'pelea');
  const [a, b] = e.luchadores;
  Object.assign(a, { x: 100, energia: 40, vida: 10, combo: 3 });
  Object.assign(b, { x: 700, y: 200, enSuelo: false, energia: 75, vida: 0, aturdimiento: 12 });
  tick(e);
  hasta(e, 'resultado');
  hasta(e, 'anuncio');
  assert.deepEqual(e.luchadores, [{ ...inicial[0], energia: 40 }, { ...inicial[1], energia: 75 }]);
});

test('el perdedor cae (también desde el aire) y el ganador celebra al tocar el suelo', () => {
  const e = nueva();
  hasta(e, 'pelea');
  const [a, b] = e.luchadores;
  Object.assign(a, { y: SUELO - 80, vy: -2, vx: 3, enSuelo: false, estado: 'saltar', anim: 'saltar' });
  Object.assign(b, {
    y: SUELO - 60, vx: -3, enSuelo: false, vida: 0, aturdimiento: 9,
    ataque: { id: 'ataque_aereo', tick: 2, conecto: false }, estado: 'ataque_aereo', anim: 'ataque_aereo',
  });
  tick(e);
  assert.deepEqual([b.estado, b.anim, b.vx, b.ataque, b.aturdimiento], ['caer', 'caer', 0, null, 0]);
  for (let i = 0; i < DURACION_FASE.ko + 20; i++) {
    e.luchadores.forEach((l, j) => integrar(l, j, []));
    tick(e);
    assert.equal(b.estado, 'caer');
    if (!a.enSuelo) assert.notEqual(a.estado, 'victoria');
  }
  assert.equal(e.round.fase, 'resultado');
  assert.deepEqual([b.y, b.enSuelo], [SUELO, true]);
  assert.deepEqual([a.estado, a.anim, a.vx, a.enSuelo], ['victoria', 'victoria', 0, true]);
});

test('la escena reinicia el combate solo al pulsar Inicio en terminado', () => {
  const escena = crearEscenaPelea({ opciones: { p1: 'brasa', p2: 'tundra' }, recursos: {} });
  const primera = escena.estado;
  escena.paso({ p1: 0, p2: 0 });
  escena.paso({ p1: INICIO, p2: 0 });
  assert.equal(escena.estado, primera, 'en pleno combate no reinicia');
  assert.ok(escena.ui().pausa, 'en pleno combate Inicio pausa');
  escena.paso({ p1: 0, p2: 0 });
  escena.paso({ p1: INICIO, p2: 0 }); // "Continuar"
  Object.assign(primera.round, { fase: 'terminado', ganador: 1, victorias: [0, 2] });
  primera.luchadores[0].energia = 50;
  escena.paso({ p1: INICIO, p2: 0 });
  assert.equal(escena.estado, primera, 'una tecla mantenida no reinicia');
  escena.paso({ p1: 0, p2: 0 });
  escena.paso({ p1: 0, p2: INICIO });
  assert.notEqual(escena.estado, primera);
  assert.deepEqual(escena.estado.round, crearRound());
  assert.equal(escena.estado.luchadores[0].energia, 0);
});
