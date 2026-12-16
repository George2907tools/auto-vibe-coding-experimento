// Casos de PLAN 5.8: mejor de 3, cronómetro, KO, tiempo, empates y anuncios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRounds, pasoRounds, DURACION } from '../src/logica/rounds.js';
import { dibujarAnuncio } from '../src/render/anuncios.js';
import { dibujarTexto, medirTexto } from '../src/render/texto.js';

const MAX = [1000, 1000];
const paso = (r, vida = MAX, extra = {}) => pasoRounds(r, { vida, vidaMax: MAX, ...extra });

function avanzar(r, n, vida, extra) {
  const eventos = [];
  for (let i = 0; i < n; i += 1) eventos.push(...paso(r, vida, extra));
  return eventos;
}
const aCombate = (r) => avanzar(r, DURACION.anuncio + DURACION.fight);
const cerrar = (r) => avanzar(r, DURACION.resultado + DURACION.pose);
const agotar = (r, vida, vidaMax = MAX) => {
  const eventos = [];
  while (r.fase === 'combate') eventos.push(...pasoRounds(r, { vida, vidaMax }));
  return eventos;
};
function round(r, vida) {
  aCombate(r);
  const eventos = paso(r, vida);
  return [...eventos, ...cerrar(r)];
}
const tipos = (eventos) => eventos.map((e) => e.tipo);

test('secuencia ROUND 1 (90) -> FIGHT (45) -> combate', () => {
  const r = crearRounds();
  assert.equal(r.anuncio, 'ROUND 1');
  assert.deepEqual(paso(r), [{ tipo: 'round_inicio', numero: 1 }]);
  assert.equal(r.reiniciar, true);
  assert.deepEqual(avanzar(r, 88), []);
  assert.equal(r.reiniciar, false);
  assert.deepEqual(tipos(paso(r)), ['fight']);
  assert.equal(r.anuncio, 'FIGHT');
  avanzar(r, 44);
  assert.equal(r.puedenActuar, false);
  paso(r);
  assert.equal(r.fase, 'combate');
  assert.equal(r.puedenActuar, true);
  assert.equal(r.anuncio, null);
  assert.equal(r.segundos, 99);
});

test('cronómetro exacto: 99 -> 0 en 99 x 60 ticks; parado en anuncios e hitstop', () => {
  const r = crearRounds();
  aCombate(r);
  assert.equal(r.ticksCombate, 0);
  avanzar(r, 59);
  assert.equal(r.segundos, 99);
  paso(r);
  assert.equal(r.segundos, 98);
  avanzar(r, 600, MAX, { congelado: true });
  assert.equal(r.segundos, 98);
  avanzar(r, 99 * 60 - 61);
  assert.equal(r.segundos, 1);
  assert.equal(r.fase, 'combate');
  assert.deepEqual(tipos(paso(r)), ['tiempo']);
  assert.equal(r.segundos, 0);
});

test('KO 2-0: puntos, anuncios, pose, reinicio y fin de pelea', () => {
  const r = crearRounds();
  aCombate(r);
  assert.deepEqual(paso(r, [500, 0]), [{ tipo: 'ko', ganador: 0, doble: false }]);
  assert.equal(r.anuncio, 'KO');
  assert.equal(r.puedenActuar, false);
  assert.deepEqual(r.victorias, [1, 0]);
  assert.deepEqual(tipos(avanzar(r, DURACION.resultado, [500, 0])), ['fin_round']);
  assert.equal(r.fase, 'pose');
  assert.equal(r.ganadorRound, 0);
  avanzar(r, DURACION.pose - 1, [500, 0]);
  assert.deepEqual(paso(r, [500, 0]), [{ tipo: 'round_inicio', numero: 2 }]);
  assert.equal(r.reiniciar, true);
  assert.equal(r.anuncio, 'ROUND 2');
  assert.equal(r.segundos, 99);
  assert.equal(r.ganadorRound, null);
  const eventos = round(r, [500, 0]);
  assert.deepEqual(eventos.at(-1), { tipo: 'fin_pelea', ganador: 0, victorias: [2, 0] });
  assert.equal(r.ganador, 0);
  assert.equal(r.terminada, true);
  assert.equal(r.fase, 'fin');
  assert.deepEqual(avanzar(r, 500), []);
});

test('KO 2-1', () => {
  const r = crearRounds();
  round(r, [0, 500]);
  round(r, [500, 0]);
  assert.equal(r.terminada, false);
  round(r, [0, 500]);
  assert.equal(r.numero, 3);
  assert.deepEqual(r.victorias, [1, 2]);
  assert.equal(r.ganador, 1);
});

test('el KO se detecta aunque el golpe deje el tick congelado', () => {
  const r = crearRounds();
  aCombate(r);
  assert.deepEqual(tipos(paso(r, [1000, -20], { congelado: true })), ['ko']);
});

test('tiempo con ventaja: compara proporciones, no vida absoluta', () => {
  const r = crearRounds();
  aCombate(r);
  const eventos = agotar(r, [600, 700], [800, 1000]); // 75 % contra 70 %
  assert.deepEqual(eventos, [{ tipo: 'tiempo', ganador: 0 }]);
  assert.equal(r.anuncio, 'TIEMPO');
  assert.deepEqual(r.victorias, [1, 0]);
});

test('tiempo con proporciones iguales: EMPATE sin puntos', () => {
  const r = crearRounds();
  aCombate(r);
  assert.deepEqual(agotar(r, [400, 500], [800, 1000]), [{ tipo: 'tiempo', ganador: null }]);
  assert.equal(r.anuncio, 'EMPATE');
  assert.deepEqual(r.victorias, [0, 0]);
});

test('golpe mutuo en el mismo tick: DOBLE KO sin puntos', () => {
  const r = crearRounds();
  aCombate(r);
  assert.deepEqual(paso(r, [0, -5]), [{ tipo: 'ko', ganador: null, doble: true }]);
  assert.equal(r.anuncio, 'DOBLE KO');
  cerrar(r);
  assert.deepEqual(r.victorias, [0, 0]);
  assert.equal(r.numero, 2);
});

for (const [modo, ganador] of [['versus', null], ['arcade', 1]]) {
  test(`5 rounds empatados en ${modo}: ganador ${ganador}`, () => {
    const r = crearRounds({ modo });
    for (let i = 0; i < 4; i += 1) round(r, [0, 0]);
    assert.equal(r.terminada, false);
    const eventos = round(r, [0, 0]);
    assert.equal(r.numero, 5);
    assert.equal(r.terminada, true);
    assert.equal(r.ganador, ganador);
    assert.equal(eventos.at(-1).tipo, 'fin_pelea');
    assert.equal(r.anuncio, ganador === null ? 'EMPATE' : null);
  });
}

test('tras el 5.º round gana quien tenga más victorias', () => {
  const r = crearRounds();
  round(r, [500, 0]);
  for (let i = 0; i < 4; i += 1) round(r, [0, 0]);
  assert.equal(r.ganador, 0);
});

function ctxFalso() {
  const rects = [];
  return { rects, fillStyle: '', fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: this.fillStyle }); } };
}

test('anuncios centrados en 640x360, dentro de pantalla y con contorno', () => {
  for (const anuncio of ['ROUND 1', 'ROUND 5', 'FIGHT', 'KO', 'TIEMPO', 'DOBLE KO', 'EMPATE']) {
    const ctx = ctxFalso();
    dibujarAnuncio(ctx, { anuncio });
    const izq = Math.min(...ctx.rects.map((q) => q.x));
    const der = Math.max(...ctx.rects.map((q) => q.x + q.w));
    assert.ok(izq >= 0 && der <= 640, anuncio);
    assert.ok(Math.abs((izq + der) / 2 - 320) <= 8, anuncio);
    assert.ok(ctx.rects.every((q) => q.y >= 0 && q.y + q.h <= 360));
    assert.equal(new Set(ctx.rects.map((q) => q.color)).size, 2);
  }
  const vacio = ctxFalso();
  dibujarAnuncio(vacio, { anuncio: null });
  assert.equal(vacio.rects.length, 0);
});

test('texto: medida, alineación y acentos', () => {
  assert.equal(medirTexto('KO', 2), 22);
  const [a, b] = [ctxFalso(), ctxFalso()];
  dibujarTexto(a, 'À', 100, 10, { alinear: 'derecha' });
  dibujarTexto(b, 'A', 95, 10);
  assert.deepEqual(a.rects, b.rects);
});
