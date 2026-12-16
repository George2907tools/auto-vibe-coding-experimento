// BUG-014: los eventos de pelea deben verse como efectos dibujados. Usa la escena real.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { crearEscenaPelea } from '../src/escenas/pelea.js';
import { crearEfectos } from '../src/render/efectos.js';

// --- Navegador mínimo: fetch desde disco, imágenes y lienzos falsos ---
globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(await readFile(url, 'utf8')) });
globalThis.Image = class {
  set src(v) { this.url = v; queueMicrotask(() => this.onload()); }
};
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      drawImage() {}, putImageData() {}, getImageData: () => ({ data: new Uint8ClampedArray(0) }),
    }),
  }),
};

const NADA = { pulsado: {} };
/** Fila del atlas de efectos (y / 48) de cada tipo. */
const FILA = { impacto: 0, bloqueo: 1, polvo: 2 };

async function escena() {
  const pelea = crearEscenaPelea({ semilla: 1, prueba: true, audio: { procesarEventos() {} } });
  pelea.entrar({ p1: 'cobalto', p2: 'tonelada' });
  for (let i = 0; i < 200 && !pelea.estado().listo; i += 1) await new Promise((r) => setTimeout(r, 5));
  assert.ok(pelea.estado().listo, pelea.estado().fallo ?? 'no cargó');
  return pelea;
}

/** Sprites del atlas de efectos dibujados en un render: [{ fila, x, y }] (centro en pantalla). */
function efectosDibujados(pelea) {
  const dibujados = [];
  let origen = [0, 0];
  const pila = [];
  const base = {
    drawImage(img, sx, sy, w, h, dx, dy) {
      if (!img?.url?.endsWith('efectos.png')) return;
      dibujados.push({ fila: sy / 48, x: origen[0] + dx + w / 2, y: origen[1] + dy + h / 2 });
    },
    save() { pila.push(origen); },
    restore() { origen = pila.pop() ?? [0, 0]; },
    translate(x, y) { origen = [origen[0] + x, origen[1] + y]; },
    measureText: () => ({ width: 0 }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  pelea.render(new Proxy(base, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true }));
  return dibujados;
}

function avanzarHasta(pelea, j1, j2, tipo, max = 120) {
  for (let i = 0; i < max; i += 1) {
    const antes = pelea.eventos().length;
    pelea.paso({ j1: i === 0 ? j1 : { ...j1, pulsado: {} }, j2 });
    const evento = pelea.eventos().slice(antes).find((e) => e.tipo === tipo);
    if (evento) return evento;
  }
  return assert.fail(`no hubo evento ${tipo}`);
}

const GOLPE = { pulsado: { golpe: true } };

test('BUG-014: un golpe dibuja la chispa entre los dos luchadores', async () => {
  const pelea = await escena();
  pelea.reiniciar({ x: [480, 530] });
  assert.equal(efectosDibujados(pelea).length, 0);
  avanzarHasta(pelea, GOLPE, NADA, 'golpe');
  const [chispa] = efectosDibujados(pelea).filter((e) => e.fila === FILA.impacto);
  assert.ok(chispa, 'sin chispa');
  const { camara, luchadores: [a, b] } = pelea.estado();
  const x = chispa.x + camara.x;
  assert.ok(x > a.x && x < b.x + 10, `x=${x} fuera de ${a.x}..${b.x}`);
  assert.ok(chispa.y > 320 - b.alto && chispa.y < 320, `y=${chispa.y}`);
  assert.equal(pelea.estado().efectos.total.impacto, 1);
});

test('BUG-014: bloquear dibuja el destello de bloqueo', async () => {
  const pelea = await escena();
  pelea.reiniciar({ x: [480, 530] });
  avanzarHasta(pelea, GOLPE, { der: true, pulsado: {} }, 'bloqueo');
  assert.ok(efectosDibujados(pelea).some((e) => e.fila === FILA.bloqueo));
  assert.equal(pelea.estado().efectos.total.bloqueo, 1);
});

test('BUG-014: aterrizar levanta polvo, que se apaga solo y se limpia al reiniciar', async () => {
  const pelea = await escena();
  pelea.reiniciar({ x: [300, 600] });
  avanzarHasta(pelea, { arriba: true, pulsado: {} }, NADA, 'aterrizaje');
  assert.ok(efectosDibujados(pelea).some((e) => e.fila === FILA.polvo));
  assert.equal(pelea.estado().efectos.vivos, 1);
  for (let i = 0; i < 40; i += 1) pelea.paso({ j1: NADA, j2: NADA });
  assert.equal(pelea.estado().efectos.vivos, 0);
  pelea.reiniciar();
  assert.deepEqual(pelea.estado().efectos, { vivos: 0, total: { impacto: 0, bloqueo: 0, polvo: 0, choque: 0 } });
});

test('BUG-014: choque de proyectiles, sacudida en KO, tope de vivos y quietud sin paso()', () => {
  const efectos = crearEfectos({ max: 3 });
  const pelea = { luchadores: [], proyectiles: [] };
  const choque = { tipo: 'choque_proyectiles', x: 500, y: -60 };
  efectos.emitir([choque, choque, choque, choque, choque], pelea);
  assert.deepEqual([efectos.estado().vivos, efectos.estado().total.choque], [3, 5]);
  assert.equal(efectos.desplazamiento(), 0);
  efectos.emitir([{ tipo: 'ko', jugador: 1 }], pelea);
  assert.notEqual(efectos.desplazamiento(), 0);
  assert.equal(efectos.desplazamiento(), efectos.desplazamiento(), 'sin paso() no se mueve (pausa)');
  for (let i = 0; i < 40; i += 1) efectos.paso();
  assert.deepEqual([efectos.desplazamiento(), efectos.estado().vivos], [0, 0]);
});
