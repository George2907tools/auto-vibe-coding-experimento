// Seleccion de frame, parallax, dibujo reflejado, escala entera y escena provisional.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { indiceFrame, duracionPasos, rectFuente, dibujarSprite, CELDA } from '../src/render/sprites.js';
import { calcularEscala, xCapa, dibujarFondo, dibujarLuchador, partirLineas } from '../src/render/renderer.js';
import { camaraEn, leerParametros, pasosDeAnimacion, crearEscenaPrueba } from '../src/ui/escenaPrueba.js';
import { ESCENARIOS, CAMARA, SUELO_Y } from '../src/data/stages.js';

const manifest = JSON.parse(fs.readFileSync(new URL('../assets/manifest.json', import.meta.url), 'utf8'));

/** Contexto falso que anota el rectangulo de pantalla de cada drawImage (soporta translate/scale/save/restore). */
function ctxFalso() {
  let tx = 0;
  let sx = 1;
  let ty = 0;
  const pila = [];
  const dibujos = [];
  return {
    dibujos,
    save() { pila.push([tx, ty, sx]); },
    restore() { [tx, ty, sx] = pila.pop(); },
    translate(x, y) { tx += x * sx; ty += y; },
    scale(x) { sx *= x; },
    drawImage(img, ...a) {
      if (a.length === 2) { dibujos.push({ img, x: a[0], y: a[1] }); return; }
      const [ox, oy, w, h, dx, dy] = a;
      const x0 = tx + sx * dx;
      const x1 = tx + sx * (dx + w);
      dibujos.push({ img, fuente: [ox, oy, w, h], x: Math.min(x0, x1), y: ty + dy, w, h, reflejado: sx < 0 });
    },
  };
}

test('indiceFrame respeta fps y bucle, contando pasos logicos', () => {
  const bucle = { frames: 4, fps: 8, loop: true };
  assert.deepEqual([0, 7, 8, 15, 29, 30].map((p) => indiceFrame(bucle, p)), [0, 0, 1, 2, 3, 0]);
  const una = { frames: 4, fps: 12, loop: false };
  assert.deepEqual([0, 5, 15, 20, 1000].map((p) => indiceFrame(una, p)), [0, 1, 3, 3, 3]);
  assert.equal(duracionPasos(una), 20);
});

test('las animaciones reales del manifest recorren todos sus frames; sin bucle se quedan en el ultimo', () => {
  for (const [id, c] of Object.entries(manifest.characters)) {
    for (const [nombre, a] of Object.entries(c.animations)) {
      const vistos = new Set(Array.from({ length: duracionPasos(a) }, (_, p) => indiceFrame(a, p)));
      assert.equal(vistos.size, a.frames, `${id}.${nombre}`);
      assert.equal(indiceFrame(a, duracionPasos(a)), a.loop ? 0 : a.frames - 1, `${id}.${nombre}`);
    }
  }
});

test('las animaciones sin bucle se repiten en la escena de prueba tras una pausa', () => {
  const a = { frames: 3, fps: 12, loop: false };
  assert.equal(indiceFrame(a, pasosDeAnimacion(a, 44)), 2);
  assert.equal(indiceFrame(a, pasosDeAnimacion(a, 45)), 0);
  assert.equal(pasosDeAnimacion({ ...a, loop: true }, 45), 45);
});

test('rectFuente: columnas = frames, filas = animaciones', () => {
  assert.deepEqual(rectFuente({ row: 2 }, 3), [480, 256, 160, 128]);
});

test('dibujo normal y reflejado: pies en (x, y), mismas columnas respecto del ancla, coordenadas enteras', () => {
  for (const [mirando, reflejado] of [[1, false], [-1, true]]) {
    const ctx = ctxFalso();
    dibujarSprite(ctx, 'hoja', { row: 1 }, 2, 200.4, 250, mirando);
    const [d] = ctx.dibujos;
    assert.deepEqual([d.x, d.y, d.w, d.h, d.reflejado], [200 - CELDA.ax, 250 - CELDA.ay, 160, 128, reflejado]);
    assert.deepEqual(d.fuente, [320, 128, 160, 128]);
  }
});

test('dibujarLuchador: mundo menos camara, pies en la linea de suelo, frame segun pasos', () => {
  const ctx = ctxFalso();
  const personaje = { hoja: 'h', animaciones: { walk: { row: 1, frames: 6, fps: 12, loop: true } } };
  dibujarLuchador(ctx, personaje, { anim: 'walk', pasos: 10, x: 400.2, mirando: -1 }, 100.6);
  assert.equal(ctx.dibujos[0].x, 400 - 101 - CELDA.ax);
  assert.equal(ctx.dibujos[0].y, SUELO_Y - CELDA.ay);
  assert.deepEqual(ctx.dibujos[0].fuente, [320, 128, 160, 128]);
});

test('parallax: x = -round(camara * parallax) por capa, de atras hacia delante, sin huecos', () => {
  assert.equal(xCapa(0, 0.6), 0);
  assert.equal(xCapa(5, 0.1), -1);
  assert.equal(xCapa(480, 0.3), -144);
  for (const e of ESCENARIOS) {
    const imagenes = Object.fromEntries(e.capas.map((c) => [c.archivo, c.id]));
    for (const camara of [CAMARA.min, 101, CAMARA.max]) {
      const ctx = ctxFalso();
      dibujarFondo(ctx, e, imagenes, camara);
      assert.deepEqual(ctx.dibujos.map((d) => [d.img, d.x]), e.capas.map((c) => [c.id, xCapa(camara, c.parallax)]));
      assert.ok(ctx.dibujos.every((d) => Number.isInteger(d.x) && d.x <= 0 && d.x + 960 >= 480));
    }
  }
});

test('escala entera segun la ventana y el zoom del sistema (dpr)', () => {
  assert.deepEqual(calcularEscala(1280, 720), { k: 2, cssAncho: 960, cssAlto: 540 });
  assert.deepEqual(calcularEscala(1920, 1080), { k: 4, cssAncho: 1920, cssAlto: 1080 });
  assert.deepEqual(calcularEscala(1919, 1080).k, 3);
  assert.deepEqual(calcularEscala(300, 200), { k: 1, cssAncho: 480, cssAlto: 270 });
  assert.deepEqual(calcularEscala(1280, 720, 1.5), { k: 4, cssAncho: 1280, cssAlto: 720 });
  const r = calcularEscala(1536, 730, 1.25);
  assert.equal(r.k, 3);
  assert.ok(Math.abs(r.cssAncho * 1.25 - 1440) < 1e-9, 'tamano en pixeles fisicos multiplo exacto de 480');
});

test('camara de prueba: vaiven dentro de los limites y sin saltos', () => {
  const v = Array.from({ length: 2000 }, (_, p) => camaraEn(p));
  assert.equal(v[0], 240);
  assert.equal(Math.min(...v), CAMARA.min);
  assert.equal(Math.max(...v), CAMARA.max);
  assert.ok(v.every((c, i) => i === 0 || Math.abs(c - v[i - 1]) <= 2));
});

test('parametros URL: validos se respetan, desconocidos caen al defecto', () => {
  const ids = ['kaira', 'tolo'];
  const anims = ['idle', 'walk', 'kick'];
  assert.deepEqual(leerParametros('?escenario=cantera&p1=tolo&p2=kaira&anim=kick', ids, anims),
    { escenario: 'cantera', p1: 'tolo', p2: 'kaira', anim1: 'kick', anim2: 'kick' });
  assert.deepEqual(leerParametros('?escenario=luna&p1=nadie&anim2=volar', ids, anims),
    { escenario: 'mercado', p1: 'kaira', p2: 'tolo', anim1: 'walk', anim2: 'idle' });
});

test('escena de prueba: la animacion avanza con update(), no con render()', () => {
  const personajes = Object.fromEntries(Object.entries(manifest.characters).map(([id, c]) => [id, { hoja: id, animaciones: c.animations }]));
  const capas = Object.fromEntries(ESCENARIOS.flatMap((e) => e.capas).map((c) => [c.archivo, c.archivo]));
  const escena = crearEscenaPrueba({ assets: { personajes, capas }, search: '' });
  const ctx = ctxFalso();
  for (let i = 0; i < 50; i++) escena.render(ctx);
  assert.equal(escena.estado().pasos, 0);
  assert.equal(escena.estado().luchadores[0].frame, 0);
  for (let i = 0; i < 6; i++) escena.update();
  assert.equal(escena.estado().luchadores[0].frame, 1);
  assert.deepEqual(escena.estado().luchadores.map((l) => l.mirando), [1, -1]);
});

test('partirLineas no pierde texto y respeta el ancho', () => {
  const ruta = `assets/sprites/${'x'.repeat(70)}.png`;
  const l = partirLineas(ruta, 40);
  assert.ok(l.every((x) => x.length <= 40));
  assert.equal(l.join(''), ruta);
});
