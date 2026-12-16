import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { decodificarPNG } from '../tools/lib/png.js';
import { cargarPersonajes, generarHoja } from '../tools/gen-sprites.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(RAIZ, 'assets', 'sprites');
const manifest = JSON.parse(readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
// Lista fija: si falta o sobra un personaje, la prueba debe fallar.
const ids = ['brasa', 'tundra', 'voltio', 'marea', 'granito', 'lince', 'ceiba', 'obsidiana'];

// 10 animaciones obligatorias y 5 extra
const MINIMOS = {
  reposo: 4, caminar: 6, saltar: 3, agacharse: 2, golpe: 3, patada: 3, especial: 4, recibir_golpe: 2,
  caer: 4, victoria: 4, bloqueo_pie: 2, bloqueo_agachado: 2, golpe_agachado: 2, patada_agachada: 2, ataque_aereo: 2,
};
const DURACIONES = {
  golpe: [3, 3, 8], patada: [5, 4, 11], golpe_agachado: [4, 3, 8], patada_agachada: [6, 4, 12],
  ataque_aereo: [5, 8, 5], especial: [6, 6, 6, 10],
};
const AIRE = ['saltar', 'ataque_aereo'];
const W = 128, H = 112;

const hojas = new Map(ids.map((id) => [id, decodificarPNG(readFileSync(path.join(DIR, `${id}.png`)))]));

function cuadro(id, anim, n) {
  const hoja = hojas.get(id);
  const { fila } = manifest.personajes[id].animaciones[anim];
  const px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const i = ((fila * H + y) * hoja.ancho + n * W) * 4;
    px.set(hoja.rgba.subarray(i, i + W * 4), y * W * 4);
  }
  return px;
}

function caja(px) {
  const c = { x0: W, y0: H, x1: -1, y1: -1, n: 0 };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!px[(y * W + x) * 4 + 3]) continue;
      c.n++;
      c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x);
      c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
    }
  }
  return c;
}

const todos = (id) => Object.entries(manifest.personajes[id].animaciones)
  .flatMap(([anim, a]) => Array.from({ length: a.cuadros }, (_, n) => ({ anim, n, px: cuadro(id, anim, n) })));

test('manifest: formato y personajes obligatorios', () => {
  assert.equal(manifest.version, 1);
  assert.deepEqual(manifest.cuadro, { ancho: W, alto: H });
  assert.deepEqual(manifest.ancla, { x: 64, y: 104 });
  assert.equal(Object.keys(MINIMOS).length, 15);
  assert.deepEqual(Object.keys(manifest.personajes).sort(), [...ids].sort());
});

for (const id of ids) {
  const p = manifest.personajes[id];

  test(`${id}: 15 animaciones, cuadros, duraciones y tamaño de hoja`, () => {
    assert.deepEqual(Object.keys(p.animaciones).sort(), Object.keys(MINIMOS).sort());
    const filas = Object.values(p.animaciones).map((a) => a.fila).sort((a, b) => a - b);
    assert.deepEqual(filas, [...Array(15).keys()]);
    for (const [nombre, a] of Object.entries(p.animaciones)) {
      assert.ok(a.cuadros >= MINIMOS[nombre], `${nombre}: pocos cuadros`);
      assert.equal(a.duracion.length, a.cuadros, nombre);
      assert.ok(a.duracion.every((d) => Number.isInteger(d) && d > 0), nombre);
      assert.equal(typeof a.bucle, 'boolean');
      if (DURACIONES[nombre]) assert.deepEqual(a.duracion, DURACIONES[nombre], nombre);
    }
    const hoja = hojas.get(id);
    assert.equal(hoja.ancho, Math.max(...Object.values(p.animaciones).map((a) => a.cuadros)) * W);
    assert.equal(hoja.alto, 15 * H);
  });

  test(`${id}: cuadros no vacíos, sin recortes y distintos en cada animación`, () => {
    const vistos = new Map();
    for (const { anim, n, px } of todos(id)) {
      const c = caja(px);
      assert.ok(c.n > 500, `${anim}[${n}] casi vacío`);
      assert.ok(c.x0 > 0 && c.y0 > 0 && c.x1 < W - 1 && c.y1 < H - 1, `${anim}[${n}] toca el borde`);
      const previos = vistos.get(anim) ?? [];
      for (const otro of previos) assert.ok(!Buffer.from(px).equals(Buffer.from(otro)), `${anim}[${n}] repetido`);
      vistos.set(anim, [...previos, px]);
    }
  });

  test(`${id}: pies en la fila 103 en las poses de suelo`, () => {
    for (const { anim, n, px } of todos(id)) {
      if (!AIRE.includes(anim)) assert.equal(caja(px).y1, 103, `${anim}[${n}]`);
    }
  });

  test(`${id}: agacharse baja, caer termina tendido, golpe y patada se extienden`, () => {
    const reposo = caja(cuadro(id, 'reposo', 0));
    const agachado = caja(cuadro(id, 'agacharse', p.animaciones.agacharse.cuadros - 1));
    assert.ok(agachado.y0 - reposo.y0 >= 10, 'agacharse no baja suficiente');
    const caido = caja(cuadro(id, 'caer', p.animaciones.caer.cuadros - 1));
    assert.ok(caido.x1 - caido.x0 > (caido.y1 - caido.y0) * 1.5, 'caer no termina tendido');
    for (const anim of ['golpe', 'patada', 'golpe_agachado', 'patada_agachada']) {
      const c = caja(cuadro(id, anim, 1));
      assert.ok(c.x1 - 64 >= 36, `${anim}: alcance ${c.x1 - 64}`);
      assert.ok(c.x1 - reposo.x1 >= 8, `${anim}: apenas se extiende (${c.x1 - reposo.x1})`);
    }
  });
}

/** Diferencia simétrica / unión de las siluetas (solo alfa; el ancla es común). */
function diferencia(a, b) {
  let union = 0, distintos = 0;
  for (let i = 3; i < a.length; i += 4) {
    const p = a[i] > 0, q = b[i] > 0;
    if (p || q) union++;
    if (p !== q) distintos++;
  }
  return distintos / union;
}

const UMBRAL = 0.2;

function matriz(anim, n) {
  const px = ids.map((id) => cuadro(id, anim, n));
  const m = ids.map((_, i) => ids.map((__, j) => diferencia(px[i], px[j])));
  console.log(`\nDiferencia de siluetas, ${anim}[${n}] (dif. simétrica / unión, umbral ${UMBRAL})`);
  console.log(['', ...ids].map((s) => s.slice(0, 9).padEnd(10)).join(''));
  m.forEach((fila, i) => console.log([ids[i], ...fila.map((v) => v.toFixed(3))].map((s) => s.padEnd(10)).join('')));
  return m;
}

for (const [anim, n] of [['reposo', 0], ['especial', 1], ['especial', 2]]) {
  test(`siluetas de ${anim}[${n}] distintas entre cada par de personajes`, () => {
    const m = matriz(anim, n);
    let min = [Infinity];
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) if (m[i][j] < min[0]) min = [m[i][j], ids[i], ids[j]];
    }
    console.log(`Par más parecido: ${min[1]} / ${min[2]} = ${min[0].toFixed(3)}`);
    assert.ok(min[0] >= UMBRAL, `${min[1]} y ${min[2]}: ${min[0].toFixed(3)}`);
  });
}

for (const id of ids) {
  test(`${id}: reposo se mueve de forma visible con los pies fijos`, () => {
    const base = cuadro(id, 'reposo', 0);
    let maximo = 0;
    for (let n = 1; n < manifest.personajes[id].animaciones.reposo.cuadros; n++) {
      const px = cuadro(id, 'reposo', n);
      maximo = Math.max(maximo, diferencia(base, px));
      // filas 102..103: suela y su contorno (más arriba caen los bajos del pantalón, que sí respiran)
      assert.ok(Buffer.from(px.subarray(102 * W * 4, 104 * W * 4)).equals(Buffer.from(base.subarray(102 * W * 4, 104 * W * 4))),
        `reposo[${n}]: los pies se mueven`);
    }
    assert.ok(maximo >= 0.04, `movimiento casi invisible: ${maximo.toFixed(3)}`);
  });
}

test('alcance de ataques y proporción del último cuadro de caer', () => {
  const activos = [['golpe', 1], ['patada', 1], ['golpe_agachado', 1], ['patada_agachada', 1], ['ataque_aereo', 1], ['especial', 1], ['especial', 2]];
  console.log('\nAlcance (px desde el ancla hasta el píxel más adelantado) y caer (ancho x alto)');
  console.log(['', ...activos.map(([a, n]) => `${a}[${n}]`), 'caer'].map((s) => s.padEnd(19)).join(''));
  for (const id of ids) {
    const alcances = activos.map(([a, n]) => caja(cuadro(id, a, n)).x1 - 64);
    const c = caja(cuadro(id, 'caer', manifest.personajes[id].animaciones.caer.cuadros - 1));
    const ancho = c.x1 - c.x0 + 1, alto = c.y1 - c.y0 + 1;
    console.log([id, ...alcances.map(String), `${ancho}x${alto} (${(ancho / alto).toFixed(2)})`].map((s) => s.padEnd(19)).join(''));
    assert.ok(ancho > alto * 1.5, `${id}: caer ${ancho}x${alto}`);
  }
});

test('generación determinista y hojas al día', async () => {
  const defs = await cargarPersonajes();
  assert.deepEqual(defs.map((d) => d.id), ids);
  for (const def of defs) {
    assert.ok(Buffer.from(generarHoja(def).rgba).equals(Buffer.from(hojas.get(def.id).rgba)), def.id);
  }
});
