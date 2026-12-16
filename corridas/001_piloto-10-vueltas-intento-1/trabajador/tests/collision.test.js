// Cajas en el mundo (M2.1), efectos visuales (T-10) y separacion de cabezas (B-013).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodePNG } from '../scripts/gen/png.js';
import { aMundo, solape, contacto, hurtboxesDe, hitboxDe } from '../src/engine/collision.js';
import { frenteCabeza, medioDe } from '../src/engine/physics.js';
import { pasoMatch } from '../src/engine/match.js';
import { crearEfectos, medidasSombra, recortesDeCabeza, efectoDe } from '../src/render/effects.js';
import { CAMARA } from '../src/data/stages.js';
import { IDS, DATOS, CUERPOS, E, NADA, montar, paso } from './_combate.js';

test('aMundo refleja la caja segun la orientacion y solape ignora el roce', () => {
  assert.deepEqual(aMundo([10, -50, 20, 8], 100, 250, 1), [110, 200, 20, 8]);
  assert.deepEqual(aMundo([10, -50, 20, 8], 100, 250, -1), [70, 200, 20, 8]);
  assert.deepEqual(solape([0, 0, 10, 10], [5, 6, 10, 10]), [5, 6, 5, 4]);
  assert.equal(solape([0, 0, 10, 10], [10, 0, 5, 5]), null);
});

test('las cajas son las del frame vigente, reflejadas; la hitbox solo en frames activos', () => {
  for (const id of IDS) {
    const esc = montar(id, id, { distancia: 300 });
    const { a, d } = esc;
    assert.equal(hitboxDe(a, DATOS[id]), null);
    const local = DATOS[id].anims.idle[a.frame].hurtboxes;
    assert.deepEqual(hurtboxesDe(a, DATOS[id]), local.map((c) => aMundo(c, a.x, a.y, 1)));
    assert.deepEqual(hurtboxesDe(d, DATOS[id]), local.map((c) => aMundo(c, d.x, d.y, -1)));
    paso(esc, E('punch'), NADA);
    let vistos = 0;
    for (let i = 0; i < 30; i++) {
      const hit = hitboxDe(a, DATOS[id]);
      if (hit) { vistos++; assert.deepEqual(hit, aMundo(DATOS[id].anims.punch[a.frame].hitbox, a.x, a.y, 1)); }
      assert.equal(contacto(a, DATOS[id], d, DATOS[id]), null, 'lejos no hay contacto');
      paso(esc, NADA, NADA);
    }
    assert.ok(vistos > 0, id);
  }
});

test('tumbado, levantandose o fuera de combate no tiene hurtboxes', () => {
  const esc = montar('kaira', 'tolo');
  for (const estado of ['launch', 'down', 'getup', 'ko']) {
    esc.d.estado = estado;
    assert.deepEqual(hurtboxesDe(esc.d, DATOS.tolo), [], estado);
  }
});

const HOJAS = Object.fromEntries(IDS.map((id) => [id, decodePNG(fs.readFileSync(new URL(`../assets/sprites/${id}.png`, import.meta.url)))]));
/** Pixel opaco del frame `frame` de idle en la posicion local (x, y) respecto del ancla. */
const opaco = (id, frame, x, y) => x >= -80 && x < 80 && y >= -120 && y < 8
  && HOJAS[id].data[((y + 120) * HOJAS[id].width + frame * 160 + x + 80) * 4 + 3] > 0;

test('regresion B-013: en contacto las cabezas no se tapan en idle (64 cruces, todos los frames)', () => {
  for (const a of IDS) {
    for (const b of IDS) {
      const distancia = CUERPOS[a].medio + CUERPOS[b].medio;
      assert.ok(distancia >= frenteCabeza(DATOS[a]) + frenteCabeza(DATOS[b]) + 2, `${a}/${b}: ${distancia} px`);
      for (let fa = 0; fa < 4; fa++) {
        for (let fb = 0; fb < 4; fb++) {
          const esc = montar(a, b);
          const fs_ = esc.m.luchadores;
          fs_[0].frame = fa;
          fs_[1].frame = fb;
          const recortes = recortesDeCabeza(fs_, [DATOS[a], DATOS[b]]);
          assert.ok(recortes[0] && recortes[1], `${a}/${b} ${fa}/${fb}: recortes de cabeza pisados`);
          // Se compone la escena como el juego: cuerpo 2, cuerpo 1 y las dos cabezas encima.
          const lee = (i, wx, wy) => opaco(fs_[i].id, fs_[i].frame, fs_[i].mirando > 0 ? wx - Math.round(fs_[i].x) : Math.round(fs_[i].x) - 1 - wx, wy - 250);
          const visible = (wx, wy) => {
            for (const i of [1, 0]) {
              const [x, y, w, h] = recortes[i];
              if (wx >= Math.round(x) && wx < Math.round(x) + w && wy >= y && wy < y + h && lee(i, wx, wy)) return i;
            }
            return lee(0, wx, wy) ? 0 : lee(1, wx, wy) ? 1 : -1;
          };
          for (const i of [0, 1]) {
            const [x, y, w, h] = hurtboxesDe(fs_[i], esc.m.datos[i])[0];
            for (let wy = y; wy < y + h; wy++) {
              for (let wx = Math.round(x); wx < Math.round(x) + w; wx++) {
                if (lee(i, wx, wy)) assert.equal(visible(wx, wy), i, `${a}/${b} ${fa}/${fb}: cabeza ${i + 1} tapada en ${wx},${wy}`);
              }
            }
          }
        }
      }
    }
  }
});

test('regresion B-013: en el juego los dos cuerpos se detienen a la distancia nueva; con un golpe no se redibuja', () => {
  const esc = montar('kaira', 'tolo', { distancia: 120 });
  for (let i = 0; i < 120; i++) pasoMatch(esc.m, E('right'), E('left'));
  const [a, b] = esc.m.luchadores;
  assert.ok(Math.abs(b.x - a.x - (medioDe(a) + medioDe(b))) < 1e-6);
  assert.ok(b.x - a.x >= 46, `antes 40 px, ahora ${b.x - a.x}`);
  pasoMatch(esc.m, E('punch'), NADA);
  assert.deepEqual(recortesDeCabeza(esc.m.luchadores, esc.m.datos), [null, null]);
});

test('efectos: chispas y polvo por evento, caducan, y la sacudida no sale del escenario', () => {
  assert.equal(efectoDe({ tipo: 'hit', x: 1, y: 2 }).id, 'hit-spark');
  assert.equal(efectoDe({ tipo: 'block', x: 1, y: 2 }).id, 'block-spark');
  assert.equal(efectoDe({ tipo: 'caida', x: 1, y: 2 }).id, 'polvo');
  assert.equal(efectoDe({ tipo: 'whiff' }), null);
  const manifest = JSON.parse(fs.readFileSync(new URL('../assets/manifest.json', import.meta.url), 'utf8'));
  const fx = Object.fromEntries(['hit-spark', 'block-spark', 'polvo'].map((id) => [id, {
    datos: JSON.parse(fs.readFileSync(new URL(`../assets/${manifest.fx[id].data}`, import.meta.url), 'utf8')),
  }]));
  const efectos = crearEfectos(fx);
  assert.equal(efectos.camara(100), 100);
  efectos.emitir([{ tipo: 'hit', fuerte: true, x: 50, y: 60 }]);
  assert.equal(efectos.lista().length, 1);
  const camaras = [];
  for (let i = 0; i < 60; i++) {
    camaras.push(efectos.camara(100) - 100, efectos.camara(CAMARA.min), efectos.camara(CAMARA.max) - CAMARA.max);
    efectos.update();
  }
  assert.ok(camaras.every((c) => Math.abs(c) <= 3));
  assert.ok(camaras.some((c) => c !== 0));
  assert.deepEqual(efectos.lista(), []);
  assert.equal(efectos.camara(100), 100);
});

test('sombra: mas pequena y tenue cuanto mas alto', () => {
  const f = (altura) => medidasSombra({ altura, cuerpo: CUERPOS.kaira });
  const [suelo, medio, alto] = [f(0), f(50), f(105)];
  assert.ok(suelo.rx > medio.rx && medio.rx > alto.rx && alto.rx > 0);
  assert.ok(suelo.alfa > medio.alfa && medio.alfa > alto.alfa);
});
