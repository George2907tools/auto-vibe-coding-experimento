// M0.2: datos, generacion y validacion de los 4 escenarios, con pruebas negativas del validador.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { construir } from '../scripts/gen/build.js';
import { validar } from '../scripts/validar-assets.js';
import { MIN_CONTRASTE, bordeSilueta, contrasteEn } from '../scripts/validar-escenarios.js';
import { encodePNG, decodePNG } from '../scripts/gen/png.js';
import { componer } from '../scripts/gen/pintura.js';
import { generarEscenarios, pintarEscenario } from '../scripts/gen/stages.js';
import { ESCENARIOS, CAMARA, MUNDO, VISTA, SUELO_Y, LIMITES, escenarioPorId } from '../src/data/stages.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IDS = ['mercado', 'azotea', 'cantera', 'ciudadela'];
let tmp, base;

// Los assets del repositorio ya se comparan byte a byte con el generador en assets.test.js (determinismo incluido).
before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rudos-fondos-'));
  base = path.join(tmp, 'base');
  fs.cpSync(path.join(raiz, 'assets'), path.join(base, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(raiz, 'CREDITS.md'), path.join(base, 'CREDITS.md'));
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function raizTemporal() {
  const r = fs.mkdtempSync(path.join(tmp, 'raiz-'));
  fs.cpSync(base, r, { recursive: true });
  return r;
}
const manifestDe = (r) => JSON.parse(fs.readFileSync(path.join(r, 'assets/manifest.json'), 'utf8'));
const guardarManifest = (r, m) => fs.writeFileSync(path.join(r, 'assets/manifest.json'), JSON.stringify(m));
const rutaCapa = (r, e, c) => path.join(r, 'assets', 'backgrounds', `${e}-${c}.png`);
const leerCapa = (r, e, c) => decodePNG(fs.readFileSync(rutaCapa(r, e, c)));
const fallo = (res, regla, texto) => res.errores.some((e) => e.startsWith(`[regla ${regla}]`) && e.includes(texto));
const todo = (res) => res.errores.join('\n');

test('datos: 4 escenarios con capas, parallax creciente hasta 1, suelo y limites dentro del mundo', () => {
  assert.deepEqual(ESCENARIOS.map((e) => e.id), IDS);
  assert.equal(CAMARA.max, MUNDO.ancho - VISTA.ancho);
  for (const e of ESCENARIOS) {
    assert.ok(e.nombre.length > 8, e.id);
    assert.equal(e.suelo, SUELO_Y);
    assert.ok(e.capas.length >= 3);
    const p = e.capas.map((c) => c.parallax);
    assert.deepEqual(p, [...p].sort((a, b) => a - b));
    assert.equal(new Set(p).size, p.length, 'parallax distinto por capa');
    assert.ok(p[0] >= 0 && p.at(-1) === 1);
    assert.ok(e.limites.izquierda >= 0 && e.limites.derecha <= MUNDO.ancho);
    assert.equal(escenarioPorId(e.id), e);
  }
  assert.deepEqual(LIMITES, ESCENARIOS[0].limites);
});

test('src/data/stages.js es puro: no importa nada ni usa APIs de Node o del navegador', () => {
  const t = fs.readFileSync(path.join(raiz, 'src/data/stages.js'), 'utf8');
  assert.ok(!/^import |require\(|\bdocument\.|\bwindow\.|\bprocess\./m.test(t));
});

test('las capas miden 960x270, el manifest repite el parallax y construir sin escenarios no los declara', () => {
  const m = manifestDe(base);
  assert.deepEqual(Object.keys(m.stages), IDS);
  for (const e of ESCENARIOS) {
    assert.deepEqual(m.stages[e.id].layers.map((c) => [c.id, c.file, c.parallax]), e.capas.map((c) => [c.id, c.archivo, c.parallax]));
    for (const c of e.capas) {
      const img = leerCapa(base, e.id, c.id);
      assert.deepEqual([img.width, img.height], [960, 270], `${e.id}/${c.id}`);
    }
  }
  const solo = construir({ out: path.join(tmp, 'sin'), personajes: {}, escenarios: false, audio: false });
  assert.equal(solo.manifest.stages, undefined);
});

test('fondo compuesto: totalmente opaco con camara 0, 240 y 480; la camara mueve cada capa segun su parallax', () => {
  for (const e of ESCENARIOS) {
    const capas = e.capas.map((c) => ({ ...leerCapa(base, e.id, c.id), parallax: c.parallax }));
    const vistas = [0, 240, 480].map((cam) => componer(capas, cam));
    for (const v of vistas) for (let k = 3; k < v.data.length; k += 4) assert.equal(v.data[k], 255, e.id);
    assert.notDeepEqual(vistas[0].data, vistas[2].data);
    // la capa de suelo (parallax 1) se desplaza exactamente lo que la camara
    const suelo = capas.at(-1), v = componer([suelo], 240);
    const i = (260 * 480 + 10) * 4, j = (260 * 960 + 250) * 4;
    assert.deepEqual([...v.data.subarray(i, i + 4)], [...suelo.data.subarray(j, j + 4)]);
  }
});

test('el validador acepta los escenarios del repositorio y lista los cruces de menor contraste', () => {
  const r = validar({ raiz: base });
  assert.deepEqual(r.errores, []);
  assert.equal(r.resumen.escenarios, 4);
  assert.ok(r.info.some((i) => /32 cruces; los 8 mas bajos/.test(i)), r.info.join('\n'));
  assert.ok(r.info.some((i) => /^  \w+ en \w+: \d+\.\d \(camara \d+, x=\d+\)$/.test(i)));
});

test('metrica de contraste: fondo del mismo color que la figura da 0 y fondo claro da un valor alto', () => {
  const celda = new Uint8Array(160 * 128 * 4);
  for (let j = 60; j < 120; j++) for (let i = 60; i < 100; i++) celda.set([40, 40, 40, 255], (j * 160 + i) * 4);
  const plano = (v) => {
    const img = { width: 480, height: 270, data: new Uint8Array(480 * 270 * 4) };
    for (let k = 0; k < img.data.length; k += 4) img.data.set([v, v, v, 255], k);
    return img;
  };
  const borde = bordeSilueta(celda);
  assert.equal(contrasteEn(borde, plano(40), 240, false), 0);
  assert.ok(contrasteEn(borde, plano(230), 240, false) > 70);
});

test('negativa: escenario faltante', () => {
  const r = raizTemporal();
  const m = manifestDe(r);
  delete m.stages.cantera;
  guardarManifest(r, m);
  const res = validar({ raiz: r });
  assert.ok(fallo(res, 1, 'faltan escenarios: cantera (3 de 4)'), todo(res));
});

test('negativa: capa faltante (en el manifest y en disco)', () => {
  const r = raizTemporal();
  const m = manifestDe(r);
  m.stages.azotea.layers = m.stages.azotea.layers.filter((c) => c.id !== 'medio');
  guardarManifest(r, m);
  fs.rmSync(rutaCapa(r, 'mercado', 'lejos'));
  const res = validar({ raiz: r });
  assert.ok(fallo(res, 'capa', "azotea: falta la capa 'medio'"), todo(res));
  assert.ok(fallo(res, 'capa', "mercado: falta el archivo de la capa 'lejos'"), todo(res));
});

test('negativa: capa con dimensiones incorrectas', () => {
  const r = raizTemporal();
  const img = leerCapa(r, 'mercado', 'medio');
  const data = img.data.slice(0, 959 * 270 * 4);
  fs.writeFileSync(rutaCapa(r, 'mercado', 'medio'), encodePNG({ width: 959, height: 270, data }));
  const res = validar({ raiz: r });
  assert.ok(fallo(res, 3, 'mercado/medio: mide 959x270'), todo(res));
});

test('negativa: capa uniforme', () => {
  const r = raizTemporal();
  const data = new Uint8Array(960 * 270 * 4);
  for (let k = 0; k < data.length; k += 4) data.set([120, 90, 60, 255], k);
  fs.writeFileSync(rutaCapa(r, 'cantera', 'lejos'), encodePNG({ width: 960, height: 270, data }));
  const res = validar({ raiz: r });
  assert.ok(fallo(res, 4, 'cantera/lejos: capa uniforme (1 colores'), todo(res));
});

test('negativa: hueco en el cielo (borde derecho) y en el suelo', () => {
  const r = raizTemporal();
  const cielo = leerCapa(r, 'ciudadela', 'cielo');
  // columna 520: solo entra en la vista del cielo (parallax 0.1) con la camara en 480
  for (let y = 0; y < 100; y++) cielo.data[(y * 960 + 520) * 4 + 3] = 0;
  for (const c of ['lejos', 'medio', 'suelo']) {
    const img = leerCapa(r, 'ciudadela', c);
    for (let y = 0; y < 100; y++) for (let x = 0; x < 960; x++) img.data[(y * 960 + x) * 4 + 3] = 0;
    fs.writeFileSync(rutaCapa(r, 'ciudadela', c), encodePNG(img));
  }
  fs.writeFileSync(rutaCapa(r, 'ciudadela', 'cielo'), encodePNG(cielo));
  const suelo = leerCapa(r, 'mercado', 'suelo');
  suelo.data[(260 * 960 + 955) * 4 + 3] = 0;
  fs.writeFileSync(rutaCapa(r, 'mercado', 'suelo'), encodePNG(suelo));
  const res = validar({ raiz: r });
  assert.ok(fallo(res, 'hueco', 'ciudadela: '), todo(res));
  assert.ok(fallo(res, 'hueco', 'camara en 480'), todo(res));
  assert.ok(!fallo(res, 'hueco', 'camara en 0'), todo(res));
  assert.ok(fallo(res, 'hueco', 'mercado/suelo: 1 pixeles no opacos'), todo(res));
});

test('negativa: fondo casi negro (con detalle, no uniforme) falla por contraste y no por otra regla', () => {
  const r = raizTemporal();
  for (const c of ['cielo', 'lejos', 'medio', 'suelo']) {
    const data = new Uint8Array(960 * 270 * 4);
    for (let i = 0; i < 960 * 270; i++) data.set([8 + (i % 5), 6 + (i % 3), 12 + (i % 4), 255], i * 4);
    fs.writeFileSync(rutaCapa(r, 'azotea', c), encodePNG({ width: 960, height: 270, data }));
  }
  const res = validar({ raiz: r });
  for (const id of ['teo', 'tolo', 'tuerca']) assert.ok(fallo(res, 'contraste', `${id} en azotea`), todo(res));
  assert.ok(res.errores.every((e) => e.startsWith('[regla contraste]') && e.includes('en azotea') && e.includes(`< ${MIN_CONTRASTE}`)), todo(res));
});

test('regresion B-009: cada generacion pinta de nuevo y produce los mismos bytes (determinismo real)', () => {
  const a = pintarEscenario('mercado');
  a.cielo.data.fill(0); // si hubiera memoria, la siguiente pintura devolveria esta tela alterada
  const b = pintarEscenario('mercado');
  assert.notEqual(a.cielo, b.cielo);
  assert.equal(b.cielo.data[3], 255);
  const uno = generarEscenarios(), dos = generarEscenarios();
  assert.equal(uno.archivos.length, 16);
  uno.archivos.forEach(([rel, png], i) => {
    assert.equal(rel, dos.archivos[i][0]);
    assert.ok(png.equals(dos.archivos[i][1]), rel);
    assert.ok(png.equals(fs.readFileSync(path.join(raiz, 'assets', rel))), `${rel} obsoleto`);
  });
});
