// Validador de assets (reglas de PLAN.md 3.3). Uso: node scripts/validar-assets.js [--raiz <dir>]
// Implementadas: 2, 3, 4, 5 (distincion por silueta y color), 6, 8 (validar-creditos.js), 9, 10 (D-020, entre
// todos los pares), 11 (hurtbox en la extremidad que golpea, D-024), efectos fx-* y apoyo en el suelo.
// Regla 1: 8 personajes, 4 escenarios, 5 SFX y 2 pistas obligatorios; regla 7 (WAV) en scripts/validar-audio.js.
// Escenarios (capas, huecos, uniformidad y contraste): ver scripts/validar-escenarios.js.
// Regla "pies" (B-007): cada pie declarado apoyado toca el suelo (tolerancia 2 px, medido sobre los pixeles).
// Exit 0 = sin errores; exit 1 = hay errores.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePNG, readIHDR } from './gen/png.js';
import { validarEscenarios } from './validar-escenarios.js';
import { validarAudio } from './validar-audio.js';
import { validarCreditos } from './validar-creditos.js';

const RAIZ_PROYECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CELDA = { w: 160, h: 128, ancla: [80, 120] };
const REQUERIDAS = ['idle', 'walk', 'jump', 'crouch', 'punch', 'kick', 'special', 'hit', 'fall', 'win'];
const MIN_FRAMES = { idle: 4, walk: 6, jump: 4, crouch: 2, punch: 3, kick: 4, special: 5, hit: 2, fall: 5, win: 4 };
const EXTRAS = ['highPunch', 'block', 'crouchBlock', 'crouchPunch', 'crouchKick', 'jumpKick', 'special2', 'getup'];
const ACTIVAS = ['punch', 'highPunch', 'kick', 'special', 'crouchPunch', 'crouchKick', 'jumpKick', 'special2'];
// Umbrales de la regla 5 (entre el frame 0 de idle de cada par, tras buscar el desplazamiento que mas los acerca)
export const MIN_DIF_SILUETA = 0.2; // pixeles de la union que solo pertenecen a una de las dos siluetas
export const MIN_DIF_COLOR = 0.15; // pixeles opacos de la union cuyo RGBA difiere
export const MIN_COBERTURA_EXTREMIDAD = 0.6; // regla 11: fraccion del area de cada hitbox cubierta por hurtboxes
export const TOTAL_PERSONAJES = 8;
export const TOLERANCIA_PIE = 2; // px que un pie declarado apoyado puede quedar por encima de la linea de suelo (B-007)
// En estas animaciones los dos pies deben declararse apoyados (evita "resolver" un pie flotante declarandolo en alto).
const DE_GUARDIA = ['idle', 'crouch', 'block', 'crouchBlock', 'win'];
/** Excepciones justificadas a DE_GUARDIA: { 'id/anim': 'motivo' }. Hoy ninguna. */
export const EXCEPCIONES_APOYO = {};

const cajaValida = (b) => Array.isArray(b) && b.length === 4 && b.every(Number.isInteger) && b[2] > 0 && b[3] > 0;

// ---- Cache por CONTENIDO (no por ruta): validar() sigue comprobando todo; solo evita recalcular lo que ya se calculo
// para exactamente los mismos bytes (las pruebas negativas llaman a validar() muchas veces cambiando un archivo).
const huella = (datos) => crypto.createHash('sha1').update(datos).digest('base64');
const cacheHojas = new Map(); // huella del PNG -> { png, frames: Map }
const cacheDistincion = new Map(); // huellas de las dos celdas -> resultado

function leerHoja(buf) {
  const h = huella(buf);
  let hoja = cacheHojas.get(h);
  if (!hoja) {
    hoja = { png: decodePNG(buf), frames: new Map() };
    cacheHojas.set(h, hoja);
    if (cacheHojas.size > 40) cacheHojas.delete(cacheHojas.keys().next().value);
  }
  return hoja;
}

/** Medidas de una celda de la hoja (opacos, bordes tocados, caja y huella de sus pixeles). */
function medirFrame(hoja, fila, col) {
  const clave = `${fila},${col}`;
  let m = hoja.frames.get(clave);
  if (m) return m;
  const { data, width } = hoja.png;
  const celda = new Uint8Array(CELDA.w * CELDA.h * 4);
  for (let y = 0; y < CELDA.h; y++) {
    const ini = ((fila * CELDA.h + y) * width + col * CELDA.w) * 4;
    celda.set(data.subarray(ini, ini + CELDA.w * 4), y * CELDA.w * 4);
  }
  let opacos = 0, suelo = -1, minx = 1e9, maxx = -1, miny = 1e9;
  const bordes = new Set();
  for (let y = 0; y < CELDA.h; y++) {
    for (let x = 0; x < CELDA.w; x++) {
      if (celda[(y * CELDA.w + x) * 4 + 3] === 0) continue;
      opacos++; if (y > suelo) suelo = y; if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y;
      if (y === 0) bordes.add('superior'); if (y === CELDA.h - 1) bordes.add('inferior');
      if (x === 0) bordes.add('izquierdo'); if (x === CELDA.w - 1) bordes.add('derecho');
    }
  }
  m = { celda, opacos, bordes, suelo, ancho: maxx - minx + 1, alto: suelo - miny + 1, huella: huella(celda) };
  hoja.frames.set(clave, m);
  return m;
}

function pixelesDe(c) {
  const xs = [], ys = [], rgb = new Int32Array(CELDA.w * CELDA.h).fill(-1);
  for (let y = 0; y < CELDA.h; y++) {
    for (let x = 0; x < CELDA.w; x++) {
      const k = (y * CELDA.w + x) * 4;
      if (c[k + 3] === 0) continue;
      xs.push(x); ys.push(y);
      rgb[y * CELDA.w + x] = (c[k] << 16) | (c[k + 1] << 8) | c[k + 2];
    }
  }
  return { xs, ys, rgb };
}

/** Diferencia de silueta y de color entre dos celdas RGBA, con el mejor alineamiento de +-6 px. */
export function distincion(a, b) {
  const A = pixelesDe(a), B = pixelesDe(b);
  let mejor = null;
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      let nb = 0, inter = 0, iguales = 0;
      for (let i = 0; i < B.xs.length; i++) {
        const x = B.xs[i] + dx, y = B.ys[i] + dy;
        if (x < 0 || y < 0 || x >= CELDA.w || y >= CELDA.h) continue;
        nb++;
        const ca = A.rgb[y * CELDA.w + x];
        if (ca < 0) continue;
        inter++;
        if (ca === B.rgb[B.ys[i] * CELDA.w + B.xs[i]]) iguales++;
      }
      const union = A.xs.length + nb - inter;
      const r = { silueta: union ? (union - inter) / union : 0, color: union ? (union - iguales) / union : 0 };
      if (!mejor || r.silueta < mejor.silueta) mejor = r;
    }
  }
  return mejor;
}

function distincionCacheada(a, b) {
  const clave = `${huella(a)}|${huella(b)}`;
  let r = cacheDistincion.get(clave);
  if (!r) cacheDistincion.set(clave, (r = distincion(a, b)));
  return r;
}

/** Fraccion del area de `hit` cubierta por la union de `hurts` (cajas [x,y,w,h]). */
export function cobertura(hit, hurts) {
  let n = 0;
  for (let y = hit[1]; y < hit[1] + hit[3]; y++) {
    for (let x = hit[0]; x < hit[0] + hit[2]; x++) {
      if (hurts.some((h) => x >= h[0] && x < h[0] + h[2] && y >= h[1] && y < h[1] + h[3])) n++;
    }
  }
  return n / (hit[2] * hit[3]);
}

export function validar({ raiz = RAIZ_PROYECTO } = {}) {
  const errores = [], avisos = [], info = [];
  const err = (regla, msg) => errores.push(`[regla ${regla}] ${msg}`);
  const dirAssets = path.join(raiz, 'assets');
  const rutaManifest = path.join(dirAssets, 'manifest.json');
  const resumen = { personajes: 0, escenarios: 0, frames: 0, pies: 0 };
  if (!fs.existsSync(rutaManifest)) {
    err('manifest', `no existe ${path.relative(raiz, rutaManifest)} (ejecuta npm run assets)`);
    return { errores, avisos, info, resumen, completo: false };
  }
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(rutaManifest, 'utf8')); } catch (e) { err('manifest', `JSON invalido: ${e.message}`); return { errores, avisos, info, resumen, completo: false }; }
  if (manifest.frame?.w !== CELDA.w || manifest.frame?.h !== CELDA.h) err('manifest', `frame debe ser ${CELDA.w}x${CELDA.h}`);

  const personajes = manifest.characters || {};
  const crouchTops = []; // [id, caja de cabeza agachada]
  const highPunch = []; // [id, [hitboxes activas]]
  const retratos = []; // [id, celda RGBA del frame 0 de idle]
  const refsFx = []; // [etiqueta, referencia]
  for (const [id, ch] of Object.entries(personajes)) {
    resumen.personajes++;
    const rSheet = path.join(dirAssets, ch.sheet || ''), rData = path.join(dirAssets, ch.data || '');
    // ---- regla 3: archivos y dimensiones
    if (!ch.sheet || !fs.existsSync(rSheet)) { err(3, `${id}: no existe la hoja ${ch.sheet}`); continue; }
    if (!ch.data || !fs.existsSync(rData)) { err(3, `${id}: no existe el JSON ${ch.data}`); continue; }
    let buf, ihdr, png, datos, hoja;
    try {
      buf = fs.readFileSync(rSheet); ihdr = readIHDR(buf); hoja = leerHoja(buf); png = hoja.png;
    } catch (e) { err(3, `${id}: PNG ilegible (${e.message})`); continue; }
    try { datos = JSON.parse(fs.readFileSync(rData, 'utf8')); } catch (e) { err(3, `${id}: JSON invalido (${e.message})`); continue; }
    if (!Array.isArray(ch.size) || ch.size[0] !== ihdr.width || ch.size[1] !== ihdr.height) {
      err(3, `${id}: size ${JSON.stringify(ch.size)} no coincide con el PNG real ${ihdr.width}x${ihdr.height}`);
    }
    if (ihdr.width % CELDA.w !== 0 || ihdr.height % CELDA.h !== 0) err(3, `${id}: ${ihdr.width}x${ihdr.height} no es multiplo de la celda ${CELDA.w}x${CELDA.h}`);
    const cols = ihdr.width / CELDA.w, filas = ihdr.height / CELDA.h;
    const anims = ch.animations || {};
    if (anims.idle && anims.idle.row < filas) retratos.push([id, medirFrame(hoja, anims.idle.row, 0).celda]);

    // ---- regla 2: animaciones y frames minimos
    for (const a of REQUERIDAS) {
      if (!anims[a]) { err(2, `${id}: falta la animacion requerida '${a}'`); continue; }
      if (anims[a].frames < MIN_FRAMES[a]) err(2, `${id}: '${a}' tiene ${anims[a].frames} frames (minimo ${MIN_FRAMES[a]})`);
    }
    for (const a of EXTRAS) if (!anims[a]) err(2, `${id}: falta la animacion extra '${a}' que usa el motor`);

    const dAnims = datos.anims || {};
    for (const [nombre, a] of Object.entries(anims)) {
      if (!Number.isInteger(a.row) || a.row < 0 || a.row >= filas) { err(3, `${id}/${nombre}: fila ${a.row} fuera de la hoja (${filas} filas)`); continue; }
      if (!Number.isInteger(a.frames) || a.frames < 1 || a.frames > cols) { err(3, `${id}/${nombre}: ${a.frames} frames excede las ${cols} columnas`); continue; }
      // ---- regla 4 y 9: pixeles
      const huellas = [];
      const bajos = [];
      for (let i = 0; i < a.frames; i++) {
        resumen.frames++;
        const m = medirFrame(hoja, a.row, i);
        if (m.opacos === 0) err(4, `${id}/${nombre}/frame ${i}: frame vacio (0 pixeles con alfa > 0)`);
        if (m.bordes.size) err(9, `${id}/${nombre}/frame ${i}: pixel opaco en el borde ${[...m.bordes].join(', ')} de su celda`);
        huellas.push(m.huella);
        bajos.push({ suelo: m.suelo, ancho: m.ancho, alto: m.alto });
      }
      if (a.frames > 1 && new Set(huellas).size === 1) err(4, `${id}/${nombre}: los ${a.frames} frames son identicos`);

      // ---- apoyo en el suelo (sin saltos): animaciones de suelo con la fila inferior en el ancla
      const d = dAnims[nombre];
      const metaSuelo = datos.animations?.[nombre]?.ground;
      if (metaSuelo) {
        bajos.forEach((b, i) => { if (b.suelo !== CELDA.ancla[1]) err('suelo', `${id}/${nombre}/frame ${i}: la fila opaca mas baja es y=${b.suelo}, debe ser ${CELDA.ancla[1]} (pies en el ancla)`); });
      }
      if (nombre === 'fall') {
        const u = bajos[bajos.length - 1];
        if (u.suelo !== CELDA.ancla[1]) err('suelo', `${id}/fall: el ultimo frame no termina en el suelo (y=${u.suelo})`);
        if (u.ancho <= u.alto) err('suelo', `${id}/fall: el ultimo frame no esta tumbado (ancho ${u.ancho} <= alto ${u.alto})`);
      }

      // ---- regla 6: cajas
      if (!d || !Array.isArray(d) || d.length !== a.frames) { err(6, `${id}/${nombre}: el JSON tiene ${d ? d.length : 0} frames de cajas, se esperaban ${a.frames}`); continue; }
      // ---- regla pies (B-007): cada pie declarado apoyado toca el suelo, medido tambien sobre los pixeles
      d.forEach((f, i) => {
        const donde = `${id}/${nombre}/frame ${i}`;
        for (const lado of ['A', 'B']) {
          const pie = f.pies?.[lado];
          if (!pie || !cajaValida(pie.caja)) { err('pies', `${donde}: falta el dato del pie ${lado}`); continue; }
          if (!pie.apoyado) {
            if (DE_GUARDIA.includes(nombre) && !EXCEPCIONES_APOYO[`${id}/${nombre}`]) err('pies', `${donde}: el pie ${lado} no se declara apoyado en una pose de guardia`);
            continue;
          }
          resumen.pies++;
          const x0 = CELDA.ancla[0] + pie.caja[0], y0 = CELDA.ancla[1] + pie.caja[1];
          let bajo = -1;
          for (let y = Math.max(0, y0); y < Math.min(CELDA.h, y0 + pie.caja[3]); y++) {
            for (let x = Math.max(0, x0); x < Math.min(CELDA.w, x0 + pie.caja[2]); x++) {
              if (png.data[((a.row * CELDA.h + y) * ihdr.width + i * CELDA.w + x) * 4 + 3] > 0) bajo = y;
            }
          }
          if (bajo < 0) err('pies', `${donde}: el pie ${lado} apoyado no tiene pixeles en su caja`);
          else if (CELDA.ancla[1] - bajo > TOLERANCIA_PIE) err('pies', `${donde}: el pie ${lado} apoyado flota ${CELDA.ancla[1] - bajo} px sobre el suelo`);
        }
      });
      let activos = 0;
      d.forEach((f, i) => {
        if (!Array.isArray(f.hurtboxes) || f.hurtboxes.length === 0 || !f.hurtboxes.every(cajaValida)) err(6, `${id}/${nombre}/frame ${i}: sin hurtboxes validas`);
        if (!cajaValida(f.pushbox)) err(6, `${id}/${nombre}/frame ${i}: sin pushbox valida`);
        if (f.fx) refsFx.push([`${id}/${nombre}/frame ${i}`, f.fx]);
        if (f.active) {
          activos++;
          if (!cajaValida(f.hitbox)) err(6, `${id}/${nombre}/frame ${i}: frame activo sin hitbox`);
          else if (Array.isArray(f.hurtboxes) && f.hurtboxes.every(cajaValida)) {
            const c = cobertura(f.hitbox, f.hurtboxes);
            if (c < MIN_COBERTURA_EXTREMIDAD) err(11, `${id}/${nombre}/frame ${i}: la extremidad que golpea no tiene hurtbox (cubierto ${Math.round(c * 100)} % de la hitbox)`);
          }
        } else if (f.hitbox) err(6, `${id}/${nombre}/frame ${i}: hitbox en un frame no activo`);
      });
      // solo `special2` puede declararse sin ataque (D-025: curacion de DON CEIBA)
      const sinAtaque = nombre === 'special2' && datos.animations?.[nombre]?.sinAtaque === true;
      if (ACTIVAS.includes(nombre) && !sinAtaque && activos === 0) err(6, `${id}/${nombre}: no tiene ningun frame activo con hitbox`);
      if (nombre === 'highPunch') {
        const hs = d.filter((f) => f.active && f.hitbox).map((f) => f.hitbox);
        if (hs.length) highPunch.push([id, hs]);
      }
      if (nombre === 'crouch' && d.length) {
        const ult = d[d.length - 1].hurtboxes;
        const cabeza = ult.reduce((m, b) => (b[1] < m[1] ? b : m), ult[0]); // la hurtbox mas alta = cabeza
        crouchTops.push([id, cabeza]);
      }
    }
  }

  // ---- regla 10 (interpretacion de D-020), entre todos los pares: el golpe alto de cada personaje debe solapar
  // verticalmente la cabeza agachada de cada rival (y la suya, por el duelo espejo)
  if (crouchTops.length && highPunch.length) {
    for (const [id, hs] of highPunch) {
      for (const [rival, [, yTop, , hh]] of crouchTops) {
        if (!hs.some((h) => h[1] + h[3] > yTop && h[1] < yTop + hh)) {
          err(10, `${id}/highPunch: ninguna hitbox activa alcanza la cabeza agachada de ${rival} (y ${yTop}..${yTop + hh})`);
        }
      }
    }
    const masBajo = crouchTops.reduce((m, c) => (c[1][1] > m[1][1] ? c : m));
    const rango = (hs) => `${Math.min(...hs.map((h) => h[1]))}..${Math.max(...hs.map((h) => h[1] + h[3]))}`;
    info.push(`regla 10: ${highPunch.length * crouchTops.length} pares revisados; cabeza agachada mas baja = ${masBajo[0]} (y ${masBajo[1][1]}..${masBajo[1][1] + masBajo[1][3]}); highPunch cubre `
      + highPunch.map(([i, hs]) => `${i} y ${rango(hs)}`).join('; '));
  }

  // ---- regla 5: distincion entre pares (la silueta debe cambiar: un recoloreo no basta)
  let pares = 0, parecido = null;
  for (let i = 0; i < retratos.length; i++) {
    for (let j = i + 1; j < retratos.length; j++) {
      const [a, ca] = retratos[i], [b, cb] = retratos[j];
      const d = distincionCacheada(ca, cb);
      pares++;
      // "mas parecido" = menor diferencia de silueta (desempata el color)
      if (!parecido || d.silueta < parecido.d.silueta || (d.silueta === parecido.d.silueta && d.color < parecido.d.color)) parecido = { a, b, d };
      const pct = (v) => `${Math.round(v * 100)} %`;
      info.push(`regla 5: ${a} vs ${b}: silueta ${pct(d.silueta)}, color ${pct(d.color)}`);
      if (d.silueta < MIN_DIF_SILUETA) err(5, `${a} y ${b} tienen casi la misma silueta (difiere ${pct(d.silueta)}, minimo ${pct(MIN_DIF_SILUETA)})`);
      if (d.color < MIN_DIF_COLOR) err(5, `${a} y ${b} son casi iguales en color (difiere ${pct(d.color)}, minimo ${pct(MIN_DIF_COLOR)})`);
    }
  }

  if (parecido) {
    info.push(`regla 5: ${pares} pares revisados; par mas parecido: ${parecido.a} vs ${parecido.b} (silueta ${Math.round(parecido.d.silueta * 100)} %, color ${Math.round(parecido.d.color * 100)} %)`);
  }

  // ---- efectos fx-*: archivos, dimensiones, frames, bordes (regla 9), cajas y referencias desde los personajes
  const efectos = manifest.fx || {};
  for (const [id, fx] of Object.entries(efectos)) {
    const rPng = path.join(dirAssets, fx.file || ''), rData = path.join(dirAssets, fx.data || '');
    if (!fx.file || !fs.existsSync(rPng)) { err(3, `fx ${id}: no existe ${fx.file}`); continue; }
    if (!fx.data || !fs.existsSync(rData)) { err(3, `fx ${id}: no existe ${fx.data}`); continue; }
    let png, datos;
    try { png = decodePNG(fs.readFileSync(rPng)); datos = JSON.parse(fs.readFileSync(rData, 'utf8')); } catch (e) { err(3, `fx ${id}: ilegible (${e.message})`); continue; }
    const { w, h } = datos.frame;
    if (fx.size?.[0] !== png.width || fx.size?.[1] !== png.height) err(3, `fx ${id}: size no coincide con el PNG real ${png.width}x${png.height}`);
    if (png.width !== w * fx.frames || png.height !== h || datos.frames.length !== fx.frames) { err(3, `fx ${id}: dimensiones o numero de frames incoherentes`); continue; }
    for (let i = 0; i < fx.frames; i++) {
      let opacos = 0, borde = false;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (png.data[(y * png.width + i * w + x) * 4 + 3] === 0) continue;
          opacos++;
          if (x === 0 || y === 0 || x === w - 1 || y === h - 1) borde = true;
        }
      }
      if (!opacos) err(4, `fx ${id}/frame ${i}: frame vacio`);
      if (borde) err(9, `fx ${id}/frame ${i}: pixel opaco en el borde de su celda`);
      const f = datos.frames[i];
      if (f.active && !cajaValida(f.hitbox)) err(6, `fx ${id}/frame ${i}: frame activo sin hitbox`);
      if (!f.active && f.hitbox) err(6, `fx ${id}/frame ${i}: hitbox en un frame no activo`);
      if (!Array.isArray(f.hurtboxes) || !f.hurtboxes.every(cajaValida)) err(6, `fx ${id}/frame ${i}: hurtboxes invalidas`);
    }
  }
  for (const [donde, ref] of refsFx) {
    const fx = efectos[ref.id];
    if (!fx || !Number.isInteger(ref.frame) || ref.frame < 0 || ref.frame >= fx.frames || !Number.isInteger(ref.x) || !Number.isInteger(ref.y)) {
      err(3, `${donde}: referencia a efecto invalida (${JSON.stringify(ref)})`);
    }
  }

  // ---- regla 8: CREDITS.md (un archivo, una fila)
  validarCreditos({ raiz, err, info });

  // ---- audio (reglas 1 y 7, mezcla, bucle, distincion y secciones)
  const audio = validarAudio({ dirAssets, manifest, err, info });
  resumen.sfx = Object.keys(audio.sfx).length;
  resumen.musica = Object.keys(audio.music).length;

  // ---- escenarios (regla 1, capas, huecos, contraste)
  resumen.escenarios = validarEscenarios({ dirAssets, manifest, retratos, err, info }).escenarios;

  // ---- conteos (regla 1) y pendientes
  const faltan = TOTAL_PERSONAJES - resumen.personajes;
  if (faltan > 0) err(1, `elenco incompleto: ${resumen.personajes} de ${TOTAL_PERSONAJES} personajes (faltan ${faltan})`);
  info.push(`personajes: ${resumen.personajes} de ${TOTAL_PERSONAJES}` + (faltan > 0 ? ` (faltan ${faltan} de ${TOTAL_PERSONAJES} personajes)` : ''));
  info.push(`frames revisados: ${resumen.frames}`);
  const pendientes = [];
  if (resumen.personajes < 2) pendientes.push('regla 5: requiere al menos 2 personajes');
  const completo = faltan <= 0 && pendientes.length === 0;
  return { errores, avisos: pendientes, info, resumen, completo };
}

const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const i = process.argv.indexOf('--raiz');
  const raiz = i >= 0 ? path.resolve(process.argv[i + 1]) : RAIZ_PROYECTO;
  const r = validar({ raiz });
  console.log('VALIDADOR DE ASSETS');
  console.log(`raiz: ${raiz}`);
  for (const l of r.info) console.log('INFO     ' + l);
  for (const l of r.avisos) console.log('PENDIENTE ' + l);
  for (const l of r.errores) console.log('ERROR    ' + l);
  console.log(`errores: ${r.errores.length}`);
  if (r.errores.length) {
    console.log('RESULTADO: FALLA');
    process.exit(1);
  }
  const elenco = r.resumen.personajes >= TOTAL_PERSONAJES;
  if (elenco) console.log(`SPRITES (M0.1): ${r.resumen.personajes} personajes sin errores; ${r.resumen.pies} pies apoyados comprobados`);
  if (elenco) console.log(`ESCENARIOS (M0.2): ${r.resumen.escenarios} escenarios sin errores`);
  console.log(`AUDIO (M0.3, M0.4): ${r.resumen.sfx} efectos y ${r.resumen.musica} pistas revisados sin errores`);
  console.log('CREDITOS (M0.5): todos los archivos de assets/ tienen URL, autor y licencia');
  console.log(r.completo ? 'RESULTADO: PASA (completo)' : 'RESULTADO: PARCIAL');
}
