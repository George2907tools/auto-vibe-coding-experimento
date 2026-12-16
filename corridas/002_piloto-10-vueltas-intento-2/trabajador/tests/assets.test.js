// Validación de los assets generados (M0) y de sus créditos.
// RUDOS_ASSETS permite apuntar a otra carpeta de assets (para demostrar que una prueba falla).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cajaOpaca, leerPng } from './ayudantes/png.js';
import { leerWav } from './ayudantes/wav.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ASSETS = resolve(RAIZ, process.env.RUDOS_ASSETS ?? 'assets');
const ruta = (...partes) => join(ASSETS, ...partes);
const huella = (datos) => createHash('sha256').update(datos).digest('hex');
const png = (...partes) => leerPng(readFileSync(ruta(...partes)));
const json = (...partes) => JSON.parse(readFileSync(ruta(...partes), 'utf8'));

// ---------------------------------------------------------------- fondos

const FONDOS = ['mercado', 'azotea', 'volcan', 'eclipse'];

test('los 4 fondos miden 1024x360, no son uniformes y son distintos entre sí', () => {
  const imagenes = FONDOS.map((id) => png('fondos', `${id}.png`));
  imagenes.forEach((im, i) => {
    assert.deepEqual([im.ancho, im.alto], [1024, 360], FONDOS[i]);
    const colores = new Map();
    for (let p = 0; p < im.rgba.length; p += 4) {
      const c = im.rgba.readUInt32BE(p);
      colores.set(c, (colores.get(c) ?? 0) + 1);
    }
    assert.ok(colores.size >= 16, `${FONDOS[i]}: solo ${colores.size} colores`);
    const dominante = Math.max(...colores.values()) / (1024 * 360);
    assert.ok(dominante < 0.6, `${FONDOS[i]}: un color ocupa ${dominante.toFixed(2)}`);
  });
  for (let i = 0; i < imagenes.length; i++) {
    for (let j = i + 1; j < imagenes.length; j++) {
      let distintos = 0;
      for (let p = 0; p < imagenes[i].rgba.length; p += 4) {
        if (imagenes[i].rgba.readUInt32BE(p) !== imagenes[j].rgba.readUInt32BE(p)) distintos++;
      }
      assert.ok(distintos / (1024 * 360) > 0.5, `${FONDOS[i]} y ${FONDOS[j]} se parecen demasiado`);
    }
  }
});

// ---------------------------------------------------------------- audio

const SFX = ['golpe', 'bloqueo', 'especial', 'ko', 'menu'].map((n) => ['sfx', `${n}.wav`]);
const MUSICA = ['menu', 'pelea'].map((n) => ['musica', `${n}.wav`]);

function comprobarSonido(partes, minimo, maximo) {
  const nombre = partes.join('/');
  const w = leerWav(readFileSync(ruta(...partes)));
  assert.equal(w.canales, 1, `${nombre}: canales`);
  assert.equal(w.frecuencia, 22050, `${nombre}: frecuencia`);
  assert.ok(w.duracion >= minimo && w.duracion <= maximo, `${nombre}: duración ${w.duracion.toFixed(3)} s`);
  let pico = 0;
  let cuadrados = 0;
  let saturadas = 0;
  for (const m of w.muestras) {
    pico = Math.max(pico, Math.abs(m));
    cuadrados += m * m;
    if (Math.abs(m) >= 32767) saturadas++;
  }
  const rms = Math.sqrt(cuadrados / w.muestras.length) / 32768;
  assert.ok(pico / 32768 > 0.2 && rms > 0.02, `${nombre}: casi en silencio (rms ${rms.toFixed(3)})`);
  assert.equal(saturadas, 0, `${nombre}: ${saturadas} muestras saturadas`);
  return w;
}

test('los 5 efectos de sonido son WAV PCM válidos, audibles y sin saturación', () => {
  for (const partes of SFX) comprobarSonido(partes, 0.05, 2);
});

test('las 2 pistas tienen duración razonable, pesan poco y no saltan al repetir el bucle', () => {
  for (const partes of MUSICA) {
    const { muestras } = comprobarSonido(partes, 24, 32);
    assert.ok(statSync(ruta(...partes)).size < 1.5 * 1024 * 1024, `${partes.join('/')}: demasiado grande`);
    const saltos = new Int32Array(muestras.length - 1);
    for (let i = 1; i < muestras.length; i++) saltos[i - 1] = Math.abs(muestras[i] - muestras[i - 1]);
    saltos.sort();
    const p99 = saltos[Math.floor(saltos.length * 0.99)];
    const enBucle = Math.abs(muestras[0] - muestras.at(-1));
    assert.ok(enBucle <= p99, `${partes.join('/')}: salto de ${enBucle} en el bucle (p99 ${p99})`);
  }
});

test('los efectos y las pistas son distintos entre sí', () => {
  const huellas = [...SFX, ...MUSICA].map((p) => huella(leerWav(readFileSync(ruta(...p))).muestras));
  assert.equal(new Set(huellas).size, 7);
});

// ---------------------------------------------------------------- sprites

// Altura en reposo de cada personaje (PLAN.md 4.1), con tolerancia de ±3 px.
const ALTURAS = {
  cobalto: 96, ventisca: 84, tonelada: 110, chispa: 88, ocote: 76, jaguara: 92, ferro: 100, obsidiano: 108,
};
const PERSONAJES = Object.keys(ALTURAS);
// Cuadros mínimos de la tabla 3.2 de PLAN.md (10 del SPEC + auxiliares).
const MINIMOS = {
  reposo: 4, caminar: 6, saltar: 4, agacharse: 2, golpe: 3, patada: 4, especial: 5,
  recibir_golpe: 2, caer: 4, victoria: 4, golpe_agachado: 3, patada_agachada: 4,
  ataque_aereo: 3, bloqueo: 1, bloqueo_agachado: 1, especial2: 5, levantarse: 3,
};

const cacheSprites = new Map();
function sprite(id) {
  if (!cacheSprites.has(id)) {
    const datos = json('sprites', `${id}.json`);
    const imagen = png('sprites', `${id}.png`);
    const cuadros = [];
    for (const [anim, { cuadros: lista }] of Object.entries(datos.animaciones)) {
      lista.forEach((c, i) => {
        const real = cajaOpaca(imagen, c.x, c.y, datos.cuadro.w, datos.cuadro.h);
        cuadros.push({ anim, i, etiqueta: `${id}/${anim}[${i}]`, ...c, real });
      });
    }
    cacheSprites.set(id, { datos, imagen, cuadros });
  }
  return cacheSprites.get(id);
}

const cuadro = (id, anim, i) => sprite(id).cuadros.find((c) => c.anim === anim && c.i === i);
const alto = (id, anim, i) => cuadro(id, anim, i).real[3];
const borde = (id, anim, i) => cuadro(id, anim, i).real[0] + cuadro(id, anim, i).real[2];

for (const id of PERSONAJES) {
  test(`${id}: animaciones completas y coordenadas dentro de la imagen`, () => {
    const { datos, imagen, cuadros } = sprite(id);
    assert.equal(datos.id, id);
    assert.deepEqual(datos.cuadro, { w: 128, h: 128 });
    assert.deepEqual(datos.ancla, { x: 64, y: 120 });
    for (const [anim, minimo] of Object.entries(MINIMOS)) {
      const n = datos.animaciones[anim]?.cuadros.length ?? 0;
      assert.ok(n >= minimo, `${id}/${anim}: ${n} cuadros, mínimo ${minimo}`);
    }
    for (const c of cuadros) {
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + 128 <= imagen.ancho && c.y + 128 <= imagen.alto, c.etiqueta);
      assert.ok(c.dur > 0, `${c.etiqueta}: duración`);
    }
    assert.equal(new Set(cuadros.map((c) => `${c.x},${c.y}`)).size, cuadros.length, 'celdas repetidas');
  });

  test(`${id}: cuadros no vacíos, pies en el ancla y bbox del JSON correcto`, () => {
    for (const c of sprite(id).cuadros) {
      assert.ok(c.real, `${c.etiqueta}: vacío`);
      assert.ok(c.real[2] * c.real[3] > 400, `${c.etiqueta}: casi vacío`);
      assert.deepEqual(c.bbox, c.real, `${c.etiqueta}: bbox del JSON`);
      // Todos los cuadros (también los aéreos) se dibujan apoyados en el ancla.
      const masBajo = c.real[1] + c.real[3] - 1;
      assert.ok(masBajo === 119 || masBajo === 120, `${c.etiqueta}: píxel más bajo en y=${masBajo}`);
    }
  });
}

// ---------------------------------------------------------------- regresiones de sprites

test('BUG-001: ningún cuadro toca el borde (sin recortes)', () => {
  for (const id of PERSONAJES) {
    for (const c of sprite(id).cuadros) {
      const [x, y, w, h] = c.real;
      assert.ok(x >= 1 && y >= 1 && x + w <= 127 && y + h <= 127, `${c.etiqueta}: toca el borde (${c.real})`);
    }
  }
});

test('BUG-002: el golpe activo sobresale claramente del reposo', () => {
  for (const id of PERSONAJES) {
    const extra = borde(id, 'golpe', 1) - borde(id, 'reposo', 0);
    assert.ok(extra >= 20, `${id}: el golpe solo sobresale ${extra} px`);
  }
});

test('BUG-003: agachado mide como mucho 0,72 de la altura de reposo', () => {
  for (const id of PERSONAJES) {
    const agachado = alto(id, 'agacharse', sprite(id).datos.animaciones.agacharse.cuadros.length - 1);
    const razon = agachado / alto(id, 'reposo', 0);
    assert.ok(razon <= 0.72, `${id}: agachado/reposo = ${razon.toFixed(3)}`);
  }
});

test('BUG-004: cada personaje mide en reposo lo previsto (±3 px)', () => {
  for (const [id, esperada] of Object.entries(ALTURAS)) {
    const h = alto(id, 'reposo', 0);
    assert.ok(Math.abs(h - esperada) <= 3, `${id}: ${h} px, se esperaban ${esperada}±3`);
    assert.equal(sprite(id).datos.cuerpo.alto, h, `${id}: cuerpo.alto del JSON`);
  }
});

// Cuadros agachados de apoyo (patada_agachada: solo los que no extienden la pierna).
function agachados(id) {
  const ultimo = sprite(id).datos.animaciones.agacharse.cuadros.length - 1;
  return [['agacharse', ultimo], ['golpe_agachado', 0], ['golpe_agachado', 1], ['golpe_agachado', 2],
    ['bloqueo_agachado', 0], ['patada_agachada', 0], ['patada_agachada', 3]].map(([a, i]) => cuadro(id, a, i));
}

const opaco = (imagen, x, y) => imagen.rgba[(y * imagen.ancho + x) * 4 + 3] > 0;
// ¿Hay algún píxel opaco del cuadro en las columnas [x0, x1] y filas [y0, y1]?
function hayPixel(imagen, c, x0, x1, y0, y1) {
  for (let y = Math.max(y0, 0); y <= Math.min(y1, 127); y++) {
    for (let x = Math.max(x0, 0); x <= Math.min(x1, 127); x++) {
      if (opaco(imagen, c.x + x, c.y + y)) return true;
    }
  }
  return false;
}

test('BUG-005: agachado hay apoyo en el suelo delante y detrás del ancla', () => {
  const errores = [];
  for (const id of PERSONAJES) {
    const { imagen } = sprite(id);
    for (const c of agachados(id)) {
      if (!hayPixel(imagen, c, 70, 127, 117, 120)) errores.push(`${c.etiqueta}: sin apoyo delante`);
      if (!hayPixel(imagen, c, 0, 58, 117, 120)) errores.push(`${c.etiqueta}: sin apoyo detrás`);
    }
  }
  assert.deepEqual(errores, []);
});

// `pies` = punto de contacto [cercano, lejano] que exporta el generador: así no basta un puño o una capa.
test('BUG-005: agachado los dos pies están en la línea del suelo, uno a cada lado', () => {
  const errores = [];
  for (const id of PERSONAJES) {
    const { imagen } = sprite(id);
    for (const c of agachados(id)) {
      if (!c.pies) { errores.push(`${c.etiqueta}: sin datos de pies`); continue; }
      const [cerca, lejos] = c.pies;
      if (!(cerca[0] > 64 && lejos[0] < 64)) errores.push(`${c.etiqueta}: pies del mismo lado (${c.pies.join(' ')})`);
      for (const [x, y] of c.pies) {
        if (y < 117 || !hayPixel(imagen, c, x - 2, x + 2, 117, 120)) errores.push(`${c.etiqueta}: pie en el aire (${x},${y})`);
      }
    }
  }
  assert.deepEqual(errores, []);
});

// ---------------------------------------------------------------- siluetas

// Máscara del cuadro 0 de reposo; todos comparten ancla, así que ya quedan alineadas.
function silueta(id) {
  const { imagen } = sprite(id);
  const c = cuadro(id, 'reposo', 0);
  return Array.from({ length: 128 * 128 }, (_, p) => opaco(imagen, c.x + (p % 128), c.y + Math.floor(p / 128)));
}

test('las siluetas de los 8 personajes se distinguen (IoU < 0,80 en los 28 pares)', () => {
  const mascaras = PERSONAJES.map(silueta);
  const parecidos = [];
  let pares = 0;
  for (let i = 0; i < mascaras.length; i++) {
    for (let j = i + 1; j < mascaras.length; j++) {
      let union = 0;
      let comun = 0;
      mascaras[i].forEach((a, p) => {
        if (a || mascaras[j][p]) union++;
        if (a && mascaras[j][p]) comun++;
      });
      pares++;
      if (comun / union >= 0.8) parecidos.push(`${PERSONAJES[i]} / ${PERSONAJES[j]}: ${(comun / union).toFixed(3)}`);
    }
  }
  assert.equal(pares, 28);
  assert.deepEqual(parecidos, []);
});

// ---------------------------------------------------------------- manifiesto

test('el manifiesto apunta a archivos que existen y no omite ningún asset', () => {
  const m = json('manifest.json');
  assert.equal(m.version, 1);
  assert.deepEqual(Object.keys(m.personajes).sort(), [...PERSONAJES].sort());
  assert.deepEqual(Object.keys(m.fondos).sort(), [...FONDOS].sort());
  for (const [id, p] of Object.entries(m.personajes)) {
    assert.deepEqual(p, { atlas: `sprites/${id}.png`, datos: `sprites/${id}.json` });
  }
  const listadas = [
    ...Object.values(m.personajes).flatMap((p) => [p.atlas, p.datos]),
    ...Object.values(m.fondos), m.efectos.atlas, m.efectos.datos,
    ...Object.values(m.sfx), ...Object.values(m.musica),
  ];
  const reales = archivos(ASSETS)
    .map((a) => relative(ASSETS, a).replaceAll('\\', '/'))
    .filter((a) => a !== 'manifest.json');
  assert.deepEqual(listadas.sort(), reales.sort());
});

// ---------------------------------------------------------------- efectos

const EFECTOS = {
  impacto: 4, bloqueo: 3, polvo: 4, proyectil_cobalto: 3, proyectil_chispa: 3,
  proyectil_obsidiano: 3, onda_tonelada: 3,
};

test('el atlas de efectos es coherente con su JSON y no tiene cuadros vacíos', () => {
  const { animaciones } = json('efectos', 'efectos.json');
  const imagen = png('efectos', 'efectos.png');
  for (const [anim, minimo] of Object.entries(EFECTOS)) {
    const n = animaciones[anim]?.cuadros.length ?? 0;
    assert.ok(n >= minimo, `${anim}: ${n} cuadros, mínimo ${minimo}`);
  }
  for (const [anim, { cuadros }] of Object.entries(animaciones)) {
    cuadros.forEach((c, i) => {
      assert.ok(c.w > 0 && c.h > 0 && c.dur > 0, `${anim}[${i}]`);
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= imagen.ancho && c.y + c.h <= imagen.alto, `${anim}[${i}]`);
      assert.ok(cajaOpaca(imagen, c.x, c.y, c.w, c.h), `${anim}[${i}]: vacío`);
    });
  }
});

// ---------------------------------------------------------------- créditos

function archivos(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const completa = join(carpeta, e.name);
    if (e.isDirectory()) return archivos(completa);
    return e.name === '.gitkeep' ? [] : [completa];
  });
}

test('CREDITS.md tiene exactamente una fila completa por cada archivo de assets/', () => {
  const filas = readFileSync(join(RAIZ, 'CREDITS.md'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.startsWith('| assets/'))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  const acreditados = filas.map((f) => f[0]);
  const reales = archivos(join(RAIZ, 'assets')).map((a) => relative(RAIZ, a).replaceAll('\\', '/'));
  assert.equal(new Set(acreditados).size, acreditados.length, 'filas repetidas');
  assert.deepEqual([...acreditados].sort(), reales.sort());
  for (const [archivo, origen, autor, licencia] of filas) {
    const guion = origen.split(' ')[0];
    assert.ok(guion.startsWith('tools/assets/') && existsSync(join(RAIZ, guion)), `${archivo}: origen ${origen}`);
    assert.equal(autor, 'proyecto RUDOS: Pixel Arena', archivo);
    assert.equal(licencia, 'CC0 1.0', archivo);
  }
});
