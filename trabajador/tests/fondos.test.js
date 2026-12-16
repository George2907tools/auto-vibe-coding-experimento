import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { decodificarPNG } from '../tools/lib/png.js';
import { generarFondo } from '../tools/gen-fondos.js';

const NOMBRES = ['mercado', 'puerto', 'templo', 'azotea'];
const ruta = (n) => new URL(`../assets/fondos/${n}.png`, import.meta.url);
const imagenes = {};
const leer = (n) => (imagenes[n] ??= decodificarPNG(readFileSync(ruta(n))));
const color = (img, i) => (img.rgba[i] << 16) | (img.rgba[i + 1] << 8) | img.rgba[i + 2];

for (const n of NOMBRES) {
  test(`${n}: existe, 960×360 y totalmente opaco`, () => {
    assert.ok(existsSync(ruta(n)));
    const img = leer(n);
    assert.deepEqual([img.ancho, img.alto], [960, 360]);
    for (let i = 3; i < img.rgba.length; i += 4) assert.equal(img.rgba[i], 255);
  });

  test(`${n}: variedad de color en la imagen y en cada ventana de cámara`, () => {
    const img = leer(n);
    for (const x0 of [0, 160, 320]) {
      const colores = new Set();
      for (let y = 0; y < 360; y += 2) for (let x = x0; x < x0 + 640; x += 2) colores.add(color(img, (y * 960 + x) * 4));
      assert.ok(colores.size >= 24, `solo ${colores.size} colores desde x=${x0}`);
    }
  });

  test(`${n}: el archivo coincide con el generador`, () => {
    assert.ok(generarFondo(n).equals(readFileSync(ruta(n))));
  });
}

test('los cuatro fondos son claramente distintos', () => {
  for (let a = 0; a < 4; a++) {
    for (let b = a + 1; b < 4; b++) {
      const x = leer(NOMBRES[a]), y = leer(NOMBRES[b]);
      let distintos = 0;
      for (let i = 0; i < x.rgba.length; i += 4) if (color(x, i) !== color(y, i)) distintos++;
      assert.ok(distintos / (960 * 360) > 0.8, `${NOMBRES[a]} y ${NOMBRES[b]} se parecen`);
    }
  }
});

// Regresión: quedaban franjas blancas (lienzo sin pintar) entre el fondo y el suelo.
test('ningún fondo tiene huecos sin pintar (blanco puro)', () => {
  for (const n of NOMBRES) {
    const img = leer(n);
    let blancos = 0;
    for (let i = 0; i < img.rgba.length; i += 4) if (color(img, i) === 0xffffff) blancos++;
    assert.equal(blancos, 0, `${n}: ${blancos} píxeles blancos`);
  }
});
