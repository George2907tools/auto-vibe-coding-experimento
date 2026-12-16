import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ORDEN } from '../src/datos/fichas.js';
import { coloresDePiel, RIBETE_SOMBRA, transformarPixeles } from '../src/render/paletas.js';
import { dibujarLuchador } from '../src/render/sprites.js';
import { leerPng } from './ayudantes/png.js';

const atlas = (id) => leerPng(readFileSync(new URL(`../assets/sprites/${id}.png`, import.meta.url)));
const rgb = (b, i) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
const esContorno = (b, i) => (Math.max(b[i], b[i + 1], b[i + 2]) + Math.min(b[i], b[i + 1], b[i + 2])) / 510 < 0.12;

test('alt: piel, contorno y alfa intactos; cambia al menos el 30 % con diferencia visible', () => {
  for (const id of ORDEN) {
    const { rgba, ancho, alto } = atlas(id);
    const nuevo = transformarPixeles(Buffer.from(rgba), ancho, alto, 'alt', id);
    const piel = coloresDePiel(id);
    let opacos = 0;
    let visibles = 0;
    let dePiel = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      assert.equal(nuevo[i + 3], rgba[i + 3]);
      if (!rgba[i + 3]) continue;
      opacos += 1;
      if (piel.has(rgb(rgba, i))) dePiel += 1;
      if (piel.has(rgb(rgba, i)) || esContorno(rgba, i)) assert.equal(rgb(nuevo, i), rgb(rgba, i), id);
      if (Math.hypot(nuevo[i] - rgba[i], nuevo[i + 1] - rgba[i + 1], nuevo[i + 2] - rgba[i + 2]) >= 40) visibles += 1;
    }
    assert.ok(visibles / opacos >= 0.3, `${id}: ${(visibles / opacos).toFixed(2)}`);
    if (id !== 'obsidiano') assert.ok(dePiel > 0, `${id}: la piel declarada no aparece en el atlas`);
  }
});

test('sombra: cuerpo oscurecido, ribete en la silueta y ojos rojos', () => {
  const { rgba, ancho, alto } = atlas('obsidiano');
  const nuevo = transformarPixeles(Buffer.from(rgba), ancho, alto, 'sombra', 'obsidiano');
  let ribete = 0;
  let ojos = 0;
  let antes = 0;
  let despues = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue;
    if (rgb(nuevo, i) === ((RIBETE_SOMBRA[0] << 16) | (RIBETE_SOMBRA[1] << 8) | RIBETE_SOMBRA[2])) ribete += 1;
    else if (rgb(rgba, i) === 0xfffabe) {
      assert.equal(rgb(nuevo, i), 0xff2828);
      ojos += 1;
    } else {
      antes += rgba[i] + rgba[i + 1] + rgba[i + 2];
      despues += nuevo[i] + nuevo[i + 1] + nuevo[i + 2];
    }
  }
  assert.ok(ribete > 1000 && ojos > 0, `ribete ${ribete}, ojos ${ojos}`);
  assert.ok(despues < antes * 0.55);
});

test('el render usa luchador.variante y cae al atlas base', () => {
  const datos = JSON.parse(readFileSync(new URL('../assets/sprites/cobalto.json', import.meta.url), 'utf8'));
  const usado = (variante) => {
    let imagen;
    const ctx = { save() {}, restore() {}, translate() {}, scale() {}, drawImage: (i) => { imagen = i; } };
    const l = { estado: 'reposo', tickEstado: 0, vx: 0, vy: 0, orientacion: 1, variante };
    dibujarLuchador(ctx, { atlas: 'base', datos, variantes: { alt: 'alt' } }, l, 0, 0);
    return imagen;
  };
  assert.deepEqual([undefined, 'alt', 'sombra'].map(usado), ['base', 'alt', 'base']);
});
