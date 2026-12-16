// M4.1: ocho personajes con nombre, estilo, estadísticas y frase propios.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { crearFinPelea, PANEL_FIN, textosFin } from '../src/escenas/finPelea.js';
import { FICHAS, nombreVisible, ORDEN } from '../src/datos/fichas.js';
import { PERSONAJES } from '../src/datos/personajes.js';
import { medirTexto } from '../src/render/texto.js';

const unicos = (valores) => new Set(valores).size === valores.length;

test('8 personajes con nombre, estilo y frase únicos', () => {
  assert.equal(ORDEN.length, 8);
  assert.deepEqual([...ORDEN].sort(), Object.keys(PERSONAJES).sort());
  for (const lista of [ORDEN.map((i) => FICHAS[i].nombre), ORDEN.map((i) => FICHAS[i].estilo), ORDEN.map((i) => PERSONAJES[i].frase)]) {
    assert.ok(lista.every((v) => typeof v === 'string' && v.trim()));
    assert.ok(unicos(lista));
  }
});

test('estadísticas distintas en todos los pares', () => {
  assert.ok(unicos(ORDEN.map((i) => JSON.stringify(FICHAS[i].stats))));
});

test('fin de pelea: la frase sale completa y dentro del panel', () => {
  for (const id of ORDEN) {
    for (const params of [{ nombre: nombreVisible(id) }, { id, nombre: nombreVisible(id) }]) {
      const { frase, lineas } = textosFin(params);
      assert.equal(frase, PERSONAJES[id].frase);
      assert.equal(lineas.join(' '), `"${frase}"`);
      assert.ok(lineas.length <= 2 && lineas.every((l) => medirTexto(l, 2) <= PANEL_FIN.w - 20), id);
    }
    const escena = crearFinPelea({});
    escena.entrar({ id, nombre: nombreVisible(id) });
    assert.equal(escena.estado().frase, PERSONAJES[id].frase);
  }
  assert.equal(textosFin({ nombre: 'Obsidiano Sombra' }).frase, PERSONAJES.obsidiano.frase);
  assert.deepEqual(textosFin({}).lineas, []);
});

test('escribe evidencia/M4/personajes.txt desde los datos', () => {
  const filas = ORDEN.map((id) => {
    const { nombre, estilo, stats } = FICHAS[id];
    const cifras = Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(', ');
    return `${nombre} (${id})\n  Estilo: ${estilo}\n  Estadísticas: ${cifras}\n  Frase: "${PERSONAJES[id].frase}"`;
  });
  mkdirSync(new URL('../evidencia/M4/', import.meta.url), { recursive: true });
  writeFileSync(new URL('../evidencia/M4/personajes.txt', import.meta.url), `${filas.join('\n\n')}\n`);
});
