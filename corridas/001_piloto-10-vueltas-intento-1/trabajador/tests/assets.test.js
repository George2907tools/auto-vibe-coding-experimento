import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { construir, generarPersonaje } from '../scripts/gen/build.js';
import { PERSONAJES } from '../scripts/gen/chars.js';
import { ANIMACIONES } from '../scripts/gen/poses.js';
import { validar, cobertura, distincion, MIN_COBERTURA_EXTREMIDAD } from '../scripts/validar-assets.js';
import { encodePNG, decodePNG } from '../scripts/gen/png.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const CELDA = { w: 160, h: 128 };
const IDS = ['kaira', 'tolo', 'teo', 'ofira', 'ceiba', 'ascua', 'tuerca', 'obsidio'];
const FX_COMUNES = ['hit-spark', 'block-spark', 'polvo'];
const FX = ['tuerca-piston', 'tuerca-iman', 'tolo-onda', 'ofira-muda', 'hit-spark', 'block-spark', 'polvo', 'kaira-rafaga',
  'teo-voltio', 'ceiba-raiz', 'ceiba-savia', 'ascua-bola', 'ascua-estela', 'obsidio-lanza', 'obsidio-cupula'];
const ARCHIVOS = ['manifest.json', ...IDS.flatMap((i) => [`sprites/${i}.png`, `sprites/${i}.json`]),
  ...FX.flatMap((i) => [`sprites/fx-${i}.png`, `sprites/fx-${i}.json`]),
  ...['mercado', 'azotea', 'cantera', 'ciudadela'].flatMap((e) => ['cielo', 'lejos', 'medio', 'suelo'].map((c) => `backgrounds/${e}-${c}.png`)),
  ...['golpe', 'bloqueo', 'especial', 'ko', 'menu', 'golpe-fuerte', 'salto', 'confirmar', 'campana'].map((i) => `sfx/${i}.wav`),
  'music/menu.wav', 'music/pelea.wav'];
const generados = {};
const gen = (id) => (generados[id] ??= generarPersonaje(PERSONAJES[id]));
let tmpBase, dirA, dirB;
const raicesTemp = [];

/** Copia los assets generados en dirA a una raiz temporal (con CREDITS.md) para pruebas negativas. */
function raizTemporal() {
  const r = fs.mkdtempSync(path.join(tmpBase, 'raiz-'));
  fs.cpSync(dirA, path.join(r, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(raiz, 'CREDITS.md'), path.join(r, 'CREDITS.md'));
  raicesTemp.push(r);
  return r;
}
const leerJson = (r, rel) => JSON.parse(fs.readFileSync(path.join(r, 'assets', rel), 'utf8'));
const escribirJson = (r, rel, o) => fs.writeFileSync(path.join(r, 'assets', rel), JSON.stringify(o));
const hay = (res, regla, texto) => res.errores.some((e) => e.includes(`[regla ${regla}]`) && (!texto || e.includes(texto)));

before(() => {
  tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'rudos-assets-'));
  dirA = path.join(tmpBase, 'a');
  dirB = path.join(tmpBase, 'b');
  Object.assign(generados, construir({ out: dirA }).resultados); // gen(id) reutiliza esta generacion
  construir({ out: dirB });
});
after(() => fs.rmSync(tmpBase, { recursive: true, force: true }));

test('determinismo: dos generaciones producen archivos byte a byte identicos', () => {
  assert.deepEqual(Object.keys(PERSONAJES), IDS);
  for (const f of ARCHIVOS) assert.equal(sha(path.join(dirA, f)), sha(path.join(dirB, f)), f);
});

test('los assets del repositorio coinciden con lo que genera el generador (no estan obsoletos)', () => {
  for (const f of ARCHIVOS) {
    assert.ok(fs.existsSync(path.join(raiz, 'assets', f)), `falta assets/${f}: ejecuta npm run assets`);
    assert.equal(sha(path.join(raiz, 'assets', f)), sha(path.join(dirA, f)), `assets/${f} esta desactualizado: ejecuta npm run assets`);
  }
});

test('el validador completo acepta el repositorio: 8 personajes, 4 escenarios, audio y creditos', () => {
  const r = validar({ raiz });
  assert.deepEqual(r.errores, []);
  assert.equal(r.completo, true);
  assert.deepEqual([r.resumen.sfx, r.resumen.musica], [9, 2]);
  assert.equal(r.resumen.personajes, 8);
  assert.equal(r.resumen.escenarios, 4);
  assert.ok(!r.avisos.some((a) => /personajes/.test(a)), r.avisos.join('\n'));
  assert.ok(r.info.some((i) => /regla 5: 28 pares revisados; par mas parecido: \w+ vs \w+/.test(i)), r.info.join('\n'));
  assert.ok(r.resumen.pies > 500);
});

test('manifest: formato del PLAN (celda 160x128, hoja 1280x2304, 18 animaciones, filas fijas) en los 8 personajes y fx', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(dirA, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.frame, { w: 160, h: 128, anchor: [80, 120] });
  assert.deepEqual(Object.keys(manifest.characters), IDS);
  for (const id of IDS) {
    const c = manifest.characters[id];
    assert.deepEqual(c.size, [1280, 2304], id);
    assert.equal(Object.keys(c.animations).length, 18, id);
    assert.equal(c.animations.idle.row, 0);
    assert.equal(c.animations.highPunch.row, 10);
    assert.equal(c.animations.getup.row, 17);
  }
  assert.deepEqual(Object.keys(manifest.fx).sort(), [...FX].sort());
});

test('regla 2: 10 animaciones obligatorias + 8 extras con frames minimos en los 8 personajes', () => {
  const chars = JSON.parse(fs.readFileSync(path.join(dirA, 'manifest.json'), 'utf8')).characters;
  const min = { idle: 4, walk: 6, jump: 4, crouch: 2, punch: 3, kick: 4, special: 5, hit: 2, fall: 5, win: 4 };
  for (const id of IDS) {
    const k = chars[id].animations;
    for (const [a, n] of Object.entries(min)) assert.ok(k[a] && k[a].frames >= n, `${id}/${a}: ${k[a]?.frames} < ${n}`);
    for (const a of ['highPunch', 'block', 'crouchBlock', 'crouchPunch', 'crouchKick', 'jumpKick', 'special2', 'getup']) assert.ok(k[a], `${id}/${a}`);
  }
});

test('regla 3/9: dimensiones de la hoja y ningun pixel opaco en el borde de celda (verificado directamente)', () => {
  const png = decodePNG(fs.readFileSync(path.join(dirA, 'sprites/kaira.png')));
  assert.equal(png.width, 1280);
  assert.equal(png.height, 2304);
  const k = JSON.parse(fs.readFileSync(path.join(dirA, 'manifest.json'), 'utf8')).characters.kaira.animations;
  for (const [nombre, a] of Object.entries(k)) {
    for (let i = 0; i < a.frames; i++) {
      for (let y = 0; y < CELDA.h; y++) for (let x = 0; x < CELDA.w; x++) {
        if (x !== 0 && y !== 0 && x !== CELDA.w - 1 && y !== CELDA.h - 1) continue;
        const al = png.data[((a.row * CELDA.h + y) * png.width + i * CELDA.w + x) * 4 + 3];
        assert.equal(al, 0, `${nombre}/${i} pixel opaco en el borde (${x},${y})`);
      }
    }
  }
});

test('regla 6: frames activos tienen hitbox, todos tienen hurtboxes y las cajas salen del esqueleto', () => {
  const j = JSON.parse(fs.readFileSync(path.join(dirA, 'sprites/kaira.json'), 'utf8'));
  for (const a of ['punch', 'highPunch', 'kick', 'special', 'crouchPunch', 'crouchKick', 'jumpKick']) {
    const activos = j.anims[a].filter((f) => f.active);
    assert.ok(activos.length >= 1, `${a} sin frames activos`);
    for (const f of activos) assert.equal(f.hitbox.length, 4);
  }
  for (const [a, frames] of Object.entries(j.anims)) {
    for (const f of frames) {
      assert.ok(f.hurtboxes.length >= 2, a);
      if (!f.active) assert.equal(f.hitbox, null, `${a}: hitbox en frame no activo`);
    }
  }
  // la hitbox del puñetazo avanza mas alla de las hurtboxes del cuerpo (alcance real del brazo)
  const p = j.anims.punch.find((f) => f.active);
  const xmaxCuerpo = Math.max(...p.hurtboxes.slice(0, 3).map((b) => b[0] + b[2])); // cabeza, torso, piernas (sin D-024)
  assert.ok(p.hitbox[0] + p.hitbox[2] > xmaxCuerpo, 'el puño debe sobresalir del cuerpo');
});

test('regla 10: el golpe alto alcanza la cabeza agachada (interpretacion de D-020)', () => {
  const j = JSON.parse(fs.readFileSync(path.join(dirA, 'sprites/kaira.json'), 'utf8'));
  const crouch = j.anims.crouch.at(-1).hurtboxes;
  const cabeza = crouch.reduce((m, b) => (b[1] < m[1] ? b : m));
  const hs = j.anims.highPunch.filter((f) => f.active).map((f) => f.hitbox);
  const ymin = Math.min(...hs.map((h) => h[1])), ymax = Math.max(...hs.map((h) => h[1] + h[3]));
  assert.ok(ymax > cabeza[1] && ymin < cabeza[1] + cabeza[3], `highPunch y ${ymin}..${ymax} vs cabeza agachada ${cabeza[1]}..${cabeza[1] + cabeza[3]}`);
});

test('animacion: pies en el ancla (sin saltos) en poses de suelo y fall termina tumbada en el suelo', () => {
  const png = decodePNG(fs.readFileSync(path.join(dirA, 'sprites/kaira.png')));
  const j = JSON.parse(fs.readFileSync(path.join(dirA, 'sprites/kaira.json'), 'utf8'));
  const filaBaja = (row, i) => {
    let max = -1;
    for (let y = 0; y < CELDA.h; y++) for (let x = 0; x < CELDA.w; x++) {
      if (png.data[((row * CELDA.h + y) * png.width + i * CELDA.w + x) * 4 + 3] > 0) max = y;
    }
    return max;
  };
  for (const a of ['idle', 'walk', 'punch', 'kick', 'crouch', 'highPunch']) {
    const meta = j.animations[a];
    assert.equal(meta.ground, true, a);
    for (let i = 0; i < meta.frames; i++) assert.equal(filaBaja(meta.row, i), 120, `${a}/${i}`);
  }
  const f = j.animations.fall;
  assert.equal(filaBaja(f.row, f.frames - 1), 120);
});

test('golpe y patada tienen anticipacion, extension y recuperacion (cajas: la hitbox solo en la extension)', () => {
  const j = JSON.parse(fs.readFileSync(path.join(dirA, 'sprites/kaira.json'), 'utf8'));
  for (const a of ['punch', 'kick']) {
    const fr = j.anims[a];
    const primero = fr.findIndex((f) => f.active);
    const ultimo = fr.length - 1 - [...fr].reverse().findIndex((f) => f.active);
    assert.ok(primero >= 1, `${a}: debe haber anticipacion antes del primer frame activo`);
    assert.ok(ultimo <= fr.length - 2, `${a}: debe haber recuperacion despues del ultimo frame activo`);
  }
});

// ---------------------------------------------------------------- negativos: el validador debe fallar
test('negativa regla 2: animacion requerida faltante', () => {
  const r = raizTemporal();
  const m = leerJson(r, 'manifest.json');
  delete m.characters.kaira.animations.win;
  escribirJson(r, 'manifest.json', m);
  assert.ok(hay(validar({ raiz: r }), 2, "'win'"));
});

test('negativa regla 2: animacion extra faltante (highPunch) y frames insuficientes', () => {
  const r = raizTemporal();
  const m = leerJson(r, 'manifest.json');
  delete m.characters.kaira.animations.highPunch;
  m.characters.kaira.animations.walk.frames = 3;
  escribirJson(r, 'manifest.json', m);
  const res = validar({ raiz: r });
  assert.ok(hay(res, 2, 'highPunch'));
  assert.ok(hay(res, 2, 'walk'));
});

test('negativa regla 3: size distinto del PNG real y archivo inexistente', () => {
  const r = raizTemporal();
  const m = leerJson(r, 'manifest.json');
  m.characters.kaira.size = [1280, 2000];
  escribirJson(r, 'manifest.json', m);
  assert.ok(hay(validar({ raiz: r }), 3, 'no coincide'));
  const r2 = raizTemporal();
  fs.rmSync(path.join(r2, 'assets/sprites/kaira.json'));
  assert.ok(hay(validar({ raiz: r2 }), 3, 'no existe el JSON'));
});

function editarHoja(r, fn) {
  const f = path.join(r, 'assets/sprites/kaira.png');
  const img = decodePNG(fs.readFileSync(f));
  fn(img, (fila, col, x, y) => ((fila * CELDA.h + y) * img.width + col * CELDA.w + x) * 4);
  fs.writeFileSync(f, encodePNG(img));
}

test('negativa regla 4: frame vacio', () => {
  const r = raizTemporal();
  editarHoja(r, (img, k) => {
    for (let y = 0; y < CELDA.h; y++) for (let x = 0; x < CELDA.w; x++) img.data[k(0, 1, x, y) + 3] = 0; // idle frame 1
  });
  assert.ok(hay(validar({ raiz: r }), 4, 'kaira/idle/frame 1: frame vacio'));
});

test('negativa regla 4: todos los frames identicos', () => {
  const r = raizTemporal();
  editarHoja(r, (img, k) => {
    for (let c = 1; c < 4; c++) for (let y = 0; y < CELDA.h; y++) for (let x = 0; x < CELDA.w; x++) {
      for (let b = 0; b < 4; b++) img.data[k(0, c, x, y) + b] = img.data[k(0, 0, x, y) + b];
    }
  });
  assert.ok(hay(validar({ raiz: r }), 4, 'identicos'));
});

test('negativa regla 9: pixel opaco en el borde de la celda', () => {
  for (const [x, y, borde] of [[0, 60, 'izquierdo'], [159, 60, 'derecho'], [80, 0, 'superior'], [80, 127, 'inferior']]) {
    const r = raizTemporal();
    editarHoja(r, (img, k) => { img.data[k(4, 2, x, y) + 3] = 255; }); // punch frame 2
    const res = validar({ raiz: r });
    assert.ok(hay(res, 9, `kaira/punch/frame 2: pixel opaco en el borde ${borde}`), res.errores.join('\n'));
  }
});

test('negativa regla 6: frame activo sin hitbox y hitbox en frame no activo', () => {
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/kaira.json');
  const i = j.anims.punch.findIndex((f) => f.active);
  j.anims.punch[i].hitbox = null;
  j.anims.kick[0].hitbox = [0, 0, 10, 10];
  escribirJson(r, 'sprites/kaira.json', j);
  const res = validar({ raiz: r });
  assert.ok(hay(res, 6, `kaira/punch/frame ${i}: frame activo sin hitbox`), res.errores.join('\n'));
  assert.ok(hay(res, 6, 'kaira/kick/frame 0: hitbox en un frame no activo'));
});

test('negativa regla 6: frame sin hurtboxes', () => {
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/kaira.json');
  j.anims.idle[2].hurtboxes = [];
  escribirJson(r, 'sprites/kaira.json', j);
  assert.ok(hay(validar({ raiz: r }), 6, 'kaira/idle/frame 2: sin hurtboxes'));
});

test('negativa regla 10: un golpe alto que no llega a la cabeza agachada falla', () => {
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/kaira.json');
  for (const f of j.anims.highPunch) if (f.hitbox) f.hitbox = [30, -110, 20, 10];
  escribirJson(r, 'sprites/kaira.json', j);
  assert.ok(hay(validar({ raiz: r }), 10, 'highPunch'));
});

test('negativa suelo: una pose de suelo que flota falla', () => {
  const r = raizTemporal();
  editarHoja(r, (img, k) => {
    // sube 5 px todo el frame idle 0 (copia de abajo hacia arriba)
    for (let y = 0; y < CELDA.h - 5; y++) for (let x = 0; x < CELDA.w; x++) for (let b = 0; b < 4; b++) img.data[k(0, 0, x, y) + b] = img.data[k(0, 0, x, y + 5) + b];
    for (let y = CELDA.h - 5; y < CELDA.h; y++) for (let x = 0; x < CELDA.w; x++) img.data[k(0, 0, x, y) + 3] = 0;
  });
  assert.ok(hay(validar({ raiz: r }), 'suelo', 'kaira/idle/frame 0'));
});

test('negativa regla 8: archivo sin entrada en CREDITS.md', () => {
  const r = raizTemporal();
  const f = path.join(r, 'CREDITS.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\n').filter((l) => !l.includes('assets/sprites/kaira.json')).join('\n'));
  assert.ok(hay(validar({ raiz: r }), 8, 'assets/sprites/kaira.json'));
});

test('el repositorio registra los assets generados en CREDITS.md con autor y licencia', () => {
  const t = fs.readFileSync(path.join(raiz, 'CREDITS.md'), 'utf8');
  for (const f of ARCHIVOS.filter((a) => a !== 'manifest.json')) {
    const fila = t.split('\n').find((l) => l.startsWith(`| assets/${f} |`));
    assert.ok(fila, f);
    assert.match(fila, /Proyecto RUDOS \(generado por script\)/);
    assert.match(fila, /CC0-1\.0/);
  }
});

// ---------------------------------------------------------------- generador: no recorta
test('el generador FALLA con error claro si una pose se sale del margen de la celda (no recorta)', () => {
  const malas = structuredClone(ANIMACIONES);
  malas.punch.claves[1].hx = 80; // el brazo extendido sale por la derecha
  assert.throws(() => generarPersonaje(PERSONAJES.kaira, { animaciones: malas }), /Pose fuera del margen de 2px de la celda 160x128 \(kaira\/punch\/frame 1\)/);
});

test('el generador FALLA tambien por el borde superior (brazos en alto) con mensaje claro', () => {
  const malas = structuredClone(ANIMACIONES);
  malas.win.claves[3].lift = 40;
  assert.throws(() => generarPersonaje(PERSONAJES.kaira, { animaciones: malas }), /Pose fuera del margen.*kaira\/win\/frame 3.*y /);
});

// ---------------------------------------------------------------- regresiones de bugs
test('regresion B-002: las poses tumbadas no dejan bufanda ni trenza bajo el suelo ni fuera de la celda', () => {
  const j = JSON.parse(fs.readFileSync(path.join(dirA, 'sprites/kaira.json'), 'utf8'));
  const png = decodePNG(fs.readFileSync(path.join(dirA, 'sprites/kaira.png')));
  for (const a of ['fall', 'getup']) {
    const meta = j.animations[a];
    for (let i = 0; i < meta.frames; i++) {
      let max = -1;
      for (let y = 0; y < CELDA.h; y++) for (let x = 0; x < CELDA.w; x++) {
        if (png.data[((meta.row * CELDA.h + y) * png.width + i * CELDA.w + x) * 4 + 3] > 0) max = y;
      }
      assert.ok(max <= 120, `${a}/${i}: pixel opaco bajo el suelo (y=${max})`);
    }
  }
});

test('regresion B-003: la regla 10 compara la altura (y) de la cabeza agachada, no la x', () => {
  const r = validar({ raiz });
  assert.ok(!r.errores.some((e) => e.includes('[regla 10]')), r.errores.join('\n'));
  assert.ok(r.info.some((i) => /regla 10: 64 pares revisados; cabeza agachada mas baja = \w+ \(y -\d+\.\.-\d+\)/.test(i)), r.info.join('\n'));
});

// ---------------------------------------------------------------- distincion, golpe alto entre pares y efectos
test('regla 5: los 8 personajes difieren en silueta (no solo en color)', () => {
  const celdas = IDS.map((id) => gen(id).frames.idle[0]);
  for (let i = 0; i < IDS.length; i++) {
    for (let j = i + 1; j < IDS.length; j++) {
      const d = distincion(celdas[i], celdas[j]);
      assert.ok(d.silueta >= 0.25, `${IDS[i]} vs ${IDS[j]}: silueta ${d.silueta.toFixed(2)}`);
    }
  }
});

test('negativa regla 5: KAIRA recoloreada (y desplazada 3 px) no cuenta como otro personaje', () => {
  const r = raizTemporal();
  const img = decodePNG(fs.readFileSync(path.join(r, 'assets/sprites/kaira.png')));
  const data = new Uint8Array(img.data.length);
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (x % CELDA.w < 3) continue;
      const k = (y * img.width + x) * 4, o = k - 12;
      data.set([img.data[o + 2], img.data[o], img.data[o + 1], img.data[o + 3]], k); // canales rotados
    }
  }
  fs.writeFileSync(path.join(r, 'assets/sprites/kaira-roja.png'), encodePNG({ width: img.width, height: img.height, data }));
  const m = leerJson(r, 'manifest.json');
  m.characters['kaira-roja'] = { ...m.characters.kaira, sheet: 'sprites/kaira-roja.png' };
  escribirJson(r, 'manifest.json', m);
  const res = validar({ raiz: r });
  assert.ok(hay(res, 5, 'kaira y kaira-roja tienen casi la misma silueta'), res.errores.join('\n'));
  assert.ok(!hay(res, 5, 'en color'), 'el color si cambia: la que detecta el recoloreo es la silueta');
});

test('regla 10 entre todos los pares: el highPunch de cada uno solapa la cabeza agachada de cada rival', () => {
  const cabeza = (id) => gen(id).json.anims.crouch.at(-1).hurtboxes.reduce((m, b) => (b[1] < m[1] ? b : m));
  for (const atacante of IDS) {
    const hs = gen(atacante).json.anims.highPunch.filter((f) => f.active).map((f) => f.hitbox);
    for (const rival of IDS) {
      const c = cabeza(rival);
      assert.ok(hs.some((h) => h[1] + h[3] > c[1] && h[1] < c[1] + c[3]), `${atacante} no alcanza a ${rival}`);
    }
  }
});

test('negativa regla 10 por pares: basta un rival inalcanzable para fallar', () => {
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/ofira.json');
  for (const f of j.anims.crouch) for (const b of f.hurtboxes) b[1] += 100; // cabeza agachada bajo el suelo
  escribirJson(r, 'sprites/ofira.json', j);
  const res = validar({ raiz: r });
  for (const id of IDS) assert.ok(hay(res, 10, `${id}/highPunch: ninguna hitbox activa alcanza la cabeza agachada de ofira`), id);
});

test('regresion B-004: la extremidad que golpea tiene hurtbox en todos los frames activos de los 8 personajes', () => {
  for (const id of IDS) {
    for (const [anim, frames] of Object.entries(gen(id).json.anims)) {
      frames.forEach((f, i) => {
        if (!f.active) return;
        const c = cobertura(f.hitbox, f.hurtboxes);
        assert.ok(c >= MIN_COBERTURA_EXTREMIDAD, `${id}/${anim}/${i}: cubierto ${c.toFixed(2)}`);
      });
    }
    // la patada en concreto: su hurtbox de extremidad llega hasta casi la punta de la hitbox
    for (const f of gen(id).json.anims.kick.filter((x) => x.active)) {
      const punta = f.hitbox[0] + f.hitbox[2] - 6;
      assert.ok(f.hurtboxes.some((h) => h[0] + h[2] >= punta), `${id}/kick: la punta de la patada no es golpeable`);
    }
  }
});

test('negativa regla 11: quitar la hurtbox de la pierna que patea hace fallar el validador', () => {
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/kaira.json');
  for (const f of j.anims.kick) f.hurtboxes = f.hurtboxes.slice(0, 3);
  escribirJson(r, 'sprites/kaira.json', j);
  const res = validar({ raiz: r });
  assert.ok(hay(res, 11, 'kaira/kick/frame 1'), res.errores.join('\n'));
});

test('regresion B-005: la cara queda a la vista en todos los frames de idle y win', () => {
  for (const id of IDS) {
    for (const a of ['idle', 'win']) {
      gen(id).cara[a].forEach((c, i) => {
        assert.ok(c.pintados >= 10, `${id}/${a}/${i}: sin cara`);
        assert.ok(c.visibles / c.pintados >= 0.9, `${id}/${a}/${i}: cara tapada (${c.visibles}/${c.pintados})`);
      });
    }
  }
});

test('regresion B-006: el giro de special2 de KAIRA tiene al menos un frame de espaldas', () => {
  const k = gen('kaira');
  const espaldas = k.cara.special2.map((c, i) => [c.pintados, i]).filter(([p]) => p === 0);
  assert.ok(espaldas.length >= 1, 'ningun frame de espaldas');
  assert.equal(k.json.animations.special2.ground, false);
});

test('cada personaje nuevo tiene poses propias en idle, walk, special, special2 y win', () => {
  for (const id of ['tolo', 'teo', 'ofira', 'ceiba', 'ascua', 'tuerca', 'obsidio']) {
    for (const a of ['idle', 'walk', 'special', 'special2', 'win']) {
      assert.notDeepEqual(PERSONAJES[id].animaciones[a].claves, ANIMACIONES[a].claves, `${id}/${a}`);
    }
  }
});

test('efectos: referencias desde los frames, hitbox propia y el piston llega mas alla de la celda', () => {
  const leer = (f) => JSON.parse(fs.readFileSync(path.join(dirA, 'sprites', f), 'utf8'));
  const usados = new Set();
  for (const id of IDS) {
    for (const frames of Object.values(gen(id).json.anims)) for (const f of frames) if (f.fx) usados.add(f.fx.id);
  }
  assert.deepEqual([...usados].sort(), FX.filter((f) => !FX_COMUNES.includes(f)).sort(), 'todo efecto de personaje se usa');
  for (const id of FX_COMUNES) assert.ok(leer(`fx-${id}.json`).frames.every((f) => !f.active && !f.hitbox), id);
  for (const id of ['kaira-rafaga', 'ascua-bola']) assert.ok(leer(`fx-${id}.json`).frames.every((f) => f.hitbox), id);
  assert.ok(gen('kaira').json.anims.special.some((f) => f.fx?.id === 'kaira-rafaga' && f.active), 'el proyectil de KAIRA sale de special');
  const ref = gen('tuerca').json.anims.special.map((f) => f.fx).filter(Boolean);
  const piston = leer('fx-tuerca-piston.json');
  const alcance = Math.max(...ref.map((r) => r.x + piston.frames[r.frame].hitbox[0] + piston.frames[r.frame].hitbox[2]));
  assert.ok(alcance > CELDA.w - 80, `el alcance (${alcance}) debe superar el borde derecho de la celda (80)`);
  for (const id of ['tuerca-piston', 'tuerca-iman', 'tolo-onda']) assert.ok(leer(`fx-${id}.json`).frames.every((f) => f.hitbox), id);
  assert.ok(leer('fx-ofira-muda.json').frames.every((f) => !f.active), 'la piel vacia no golpea');
});

test('negativa efectos: referencia invalida y pixel en el borde de un fx', () => {
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/tuerca.json');
  j.anims.special.find((f) => f.fx).fx.frame = 9;
  escribirJson(r, 'sprites/tuerca.json', j);
  const f = path.join(r, 'assets/sprites/fx-tolo-onda.png');
  const img = decodePNG(fs.readFileSync(f));
  img.data[3] = 255;
  fs.writeFileSync(f, encodePNG(img));
  const res = validar({ raiz: r });
  assert.ok(hay(res, 3, 'referencia a efecto invalida'), res.errores.join('\n'));
  assert.ok(hay(res, 9, 'fx tolo-onda/frame 0'), res.errores.join('\n'));
});

// ---------------------------------------------------------------- elenco obligatorio y pies (B-007)
test('negativa regla 1: con 7 personajes el validador FALLA (exit != 0)', () => {
  const r = raizTemporal();
  const m = leerJson(r, 'manifest.json');
  delete m.characters.obsidio;
  escribirJson(r, 'manifest.json', m);
  assert.ok(hay(validar({ raiz: r }), 1, 'faltan 1'));
  const p = spawnSync(process.execPath, [path.join(raiz, 'scripts/validar-assets.js'), '--raiz', r], { encoding: 'utf8' });
  assert.equal(p.status, 1, p.stdout);
  assert.match(p.stdout, /RESULTADO: FALLA/);
});

test('regresion B-007: sin plantar los pies, la pose anterior de OFIRA en idle y win falla la regla de pies', () => {
  const out = fs.mkdtempSync(path.join(tmpBase, 'b007-'));
  construir({ out: path.join(out, 'assets'), personajes: { ofira: { ...PERSONAJES.ofira, sinPlantar: true } }, escenarios: false, audio: false });
  const res = validar({ raiz: out });
  assert.ok(hay(res, 'pies', 'ofira/idle/frame 0: el pie A apoyado flota 6 px'), res.errores.join('\n'));
  assert.ok(hay(res, 'pies', 'ofira/win/frame 0'), res.errores.join('\n'));
  // con la correccion, ninguna pose de ningun personaje tiene pies flotando
  assert.ok(!validar({ raiz }).errores.some((e) => e.startsWith('[regla pies]')));
});

test('regresion B-007: cada pie apoyado toca el suelo (2 px), medido en los pixeles, y las guardias usan los dos', () => {
  for (const id of IDS) {
    const g = gen(id);
    for (const [anim, frames] of Object.entries(g.json.anims)) {
      frames.forEach((f, i) => {
        for (const lado of ['A', 'B']) {
          const { apoyado, caja: [x, y, w, h] } = f.pies[lado];
          if (['idle', 'crouch', 'block', 'crouchBlock', 'win'].includes(anim)) assert.ok(apoyado, `${id}/${anim}/${i}/${lado}`);
          if (!apoyado) continue;
          let bajo = -1;
          for (let py = 120 + y; py < 120 + y + h; py++) for (let px = 80 + x; px < 80 + x + w; px++) {
            if (g.frames[anim][i][(py * CELDA.w + px) * 4 + 3] > 0) bajo = Math.max(bajo, py);
          }
          assert.ok(bajo >= 118, `${id}/${anim}/${i}: pie ${lado} en y=${bajo}`);
        }
      });
    }
  }
});

test('negativa regla pies: dato falso (pie en alto marcado apoyado) y guardia sin declarar', () => {
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/kaira.json');
  j.anims.kick[1].pies.A.apoyado = true; // la pierna que patea esta en el aire
  j.anims.idle[0].pies.B.apoyado = false;
  j.anims.walk[0].pies.A.caja[1] -= 40; // la caja declarada no llega al suelo
  escribirJson(r, 'sprites/kaira.json', j);
  const res = validar({ raiz: r });
  assert.ok(hay(res, 'pies', 'kaira/kick/frame 1'), res.errores.join('\n'));
  assert.ok(hay(res, 'pies', 'kaira/idle/frame 0: el pie B no se declara apoyado'));
  assert.ok(hay(res, 'pies', 'kaira/walk/frame 0'));
});

test('solo special2 puede declararse sin ataque (D-025: DON CEIBA se cura)', () => {
  assert.equal(gen('ceiba').json.animations.special2.sinAtaque, true);
  assert.ok(gen('ceiba').json.anims.special2.every((f) => !f.active));
  const r = raizTemporal();
  const j = leerJson(r, 'sprites/ceiba.json');
  delete j.animations.special2.sinAtaque;
  escribirJson(r, 'sprites/ceiba.json', j);
  assert.ok(hay(validar({ raiz: r }), 6, 'ceiba/special2: no tiene ningun frame activo'));
});

test('OBSIDIO es el mas imponente: mas ancho y con mas pixeles que el resto', () => {
  const area = (id) => { const c = gen(id).frames.idle[0]; let n = 0; for (let k = 3; k < c.length; k += 4) if (c[k]) n++; return n; };
  for (const id of IDS.filter((i) => i !== 'obsidio')) assert.ok(area('obsidio') > area(id) * 1.1, `${id}: ${area(id)} vs ${area('obsidio')}`);
});

test('regresion B-008: plantar los pies no levanta la cadera: agacharse sigue bajando la cabeza en los 8', () => {
  const cabeza = (id, a) => Math.min(...gen(id).json.anims[a].at(-1).hurtboxes.slice(0, 3).map((b) => b[1]));
  for (const id of IDS) {
    const baja = cabeza(id, 'crouch') - cabeza(id, 'idle');
    assert.ok(baja >= 8, `${id}: agacharse solo baja la cabeza ${baja} px`);
  }
});
