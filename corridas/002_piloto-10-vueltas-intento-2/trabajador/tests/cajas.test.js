// Cajas: espejo según orientación, hurtboxes por postura y alcance de los ataques.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PERSONAJES } from '../src/datos/personajes.js';
import { aMundo, cajasDano, cajasGolpe, seCruzan } from '../src/logica/cajas.js';
import { crearLuchador } from '../src/logica/luchador.js';

const IDS = Object.keys(PERSONAJES);
const cuerpo = (id) => JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url))).cuerpo;
const nuevo = (id, x = 500, orientacion = 1) => crearLuchador({ id, ...cuerpo(id) }, x, orientacion);
const agachar = (l) => Object.assign(l, { estado: 'agacharse', altoActual: l.altoAgachado });

function golpeando(id, mov, x, orientacion) {
  const l = nuevo(id, x, orientacion);
  const m = PERSONAJES[id].movimientos[mov];
  l.estado = mov;
  l.ataque = { id: mov, arranque: m.arranque, activo: m.activo, recuperacion: m.recuperacion, conectado: false };
  l.tickEstado = m.arranque;
  return l;
}

/** ¿Alcanza `mov` de i a j con los cuerpos a distancia de empuje, en esa orientación? */
function alcanza(i, mov, j, orientacion, agachado) {
  const a = golpeando(i, mov, 500, orientacion);
  const d = (a.anchoEmpuje + PERSONAJES[j].anchoEmpuje) / 2;
  const b = nuevo(j, 500 + orientacion * d, -orientacion);
  if (agachado) agachar(b);
  return cajasGolpe(a, PERSONAJES[i].movimientos).some((g) => cajasDano(b).some((h) => seCruzan(g, h)));
}

test('las cajas se reflejan según la orientación', () => {
  const caja = { x: 10, y: -50, w: 30, h: 8 };
  assert.deepEqual(aMundo({ x: 100, y: -5, orientacion: 1 }, caja), { x: 110, y: -55, w: 30, h: 8 });
  assert.deepEqual(aMundo({ x: 100, y: -5, orientacion: -1 }, caja), { x: 60, y: -55, w: 30, h: 8 });
});

test('tocarse por el borde no es intersección', () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(seCruzan(a, { x: 10, y: 0, w: 5, h: 5 }), false);
  assert.equal(seCruzan(a, { x: 9.9, y: 0, w: 5, h: 5 }), true);
});

test('hurtbox según postura; derribado o levantándose no tiene', () => {
  const l = nuevo('cobalto');
  assert.equal(cajasDano(l).length, 2);
  assert.equal(Math.min(...cajasDano(l).map((c) => c.y)), -l.alto);
  assert.equal(cajasDano(agachar(l))[0].y, -l.altoAgachado);
  for (const estado of ['caer', 'levantarse']) assert.deepEqual(cajasDano({ ...l, estado }), []);
});

test('la caja de ataque solo existe en la fase activa y antes de conectar', () => {
  const { movimientos } = PERSONAJES.cobalto;
  const l = golpeando('cobalto', 'patada', 500, 1);
  const { arranque, activo } = movimientos.patada;
  for (let t = 0; t < arranque + activo + 5; t++) {
    l.tickEstado = t;
    assert.equal(cajasGolpe(l, movimientos).length > 0, t >= arranque && t < arranque + activo, `tick ${t}`);
  }
  l.tickEstado = arranque;
  l.ataque.conectado = true;
  assert.deepEqual(cajasGolpe(l, movimientos), []);
});

test('el ancho de empuje separa los torsos sin cambiar la caja de daño', () => {
  for (const id of IDS) {
    const l = nuevo(id);
    assert.equal(l.ancho, cuerpo(id).ancho);
    assert.ok(l.anchoEmpuje >= l.ancho + 16, `${id}: empuje ${l.anchoEmpuje} vs ${l.ancho}`);
  }
});

test('a distancia de empuje los ataques alcanzan (64 parejas, ambas orientaciones)', () => {
  const fallos = [];
  const casos = [
    ['golpe', false], ['patada', false], ['patada', true],
    ['golpe_agachado', false], ['golpe_agachado', true],
    ['patada_agachada', false], ['patada_agachada', true],
  ];
  for (const i of IDS) {
    for (const j of IDS) {
      for (const o of [1, -1]) {
        for (const [mov, agachado] of casos) {
          if (!alcanza(i, mov, j, o, agachado)) fallos.push(`${i} ${mov} -> ${j}${agachado ? ' agachado' : ''} (${o})`);
        }
      }
    }
  }
  assert.deepEqual(fallos, []);
});

test('informe: golpe de pie que pasa por encima de un rival agachado', (t) => {
  const pasan = IDS.flatMap((i) => IDS.filter((j) => !alcanza(i, 'golpe', j, 1, true)).map((j) => `${i}>${j}`));
  t.diagnostic(`${pasan.length}/64: ${pasan.join(' ')}`);
  assert.ok(pasan.length < 32);
});
