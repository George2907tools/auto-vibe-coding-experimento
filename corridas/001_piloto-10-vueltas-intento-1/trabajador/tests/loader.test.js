import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cargarAssets, ErrorDeCarga } from '../src/core/loader.js';
import { decodePNG } from '../scripts/gen/png.js';
import { ESCENARIOS } from '../src/data/stages.js';

const raiz = new URL('../', import.meta.url);
const leerJson = async (ruta) => JSON.parse(fs.readFileSync(new URL(ruta, raiz), 'utf8'));
const leerImagen = async (ruta) => {
  const { width, height } = decodePNG(fs.readFileSync(new URL(ruta, raiz)));
  return { width, height, ruta };
};

test('carga los 8 personajes, los efectos y los fondos con progreso real hasta el total', async () => {
  const avances = [];
  const a = await cargarAssets({ leerJson, leerImagen, progreso: (h, t) => avances.push([h, t]) });
  assert.equal(Object.keys(a.personajes).length, 8);
  for (const p of Object.values(a.personajes)) assert.ok(p.hoja.width === 1280 && p.datos.anims.idle && p.animaciones.idle, p.id);
  for (const f of Object.values(a.fx)) assert.ok(f.imagen && f.datos, f.id);
  assert.deepEqual(Object.keys(a.capas).sort(), ESCENARIOS.flatMap((e) => e.capas.map((c) => c.archivo)).sort());
  const total = 1 + 2 * (8 + Object.keys(a.fx).length) + 16;
  assert.deepEqual(avances, Array.from({ length: total }, (_, i) => [i + 1, total]));
});

async function fallo(opciones) {
  try {
    await cargarAssets({ leerJson, leerImagen, ...opciones });
  } catch (e) {
    assert.ok(e instanceof ErrorDeCarga, String(e));
    return e;
  }
  return assert.fail('debia fallar');
}

for (const archivo of ['manifest.json', 'sprites/tolo.png', 'sprites/tolo.json', 'sprites/fx-hit-spark.png', 'backgrounds/cantera-medio.png']) {
  test(`si falla ${archivo} el error lo nombra`, async () => {
    const romper = (lector) => async (r) => {
      if (r === `assets/${archivo}`) throw new Error('HTTP 404');
      return lector(r);
    };
    const e = await fallo({ leerJson: romper(leerJson), leerImagen: romper(leerImagen) });
    assert.equal(e.archivo, `assets/${archivo}`);
    assert.match(e.message, /HTTP 404/);
    assert.ok(e.message.includes(archivo));
  });
}

test('una imagen con dimensiones equivocadas es un error con su nombre', async () => {
  const e = await fallo({ leerImagen: async (r) => (r.endsWith('kaira.png') ? { width: 10, height: 10 } : leerImagen(r)) });
  assert.equal(e.archivo, 'assets/sprites/kaira.png');
  assert.match(e.motivo, /10x10/);
});
