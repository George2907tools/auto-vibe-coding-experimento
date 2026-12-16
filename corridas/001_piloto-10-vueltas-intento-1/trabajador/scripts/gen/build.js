// CLI del generador de assets. Uso: node scripts/gen/build.js [--out <dir>] [--sin-evidencia] [--solo <id>]
// Por defecto escribe en assets/ y evidencia/assets/. Determinista: misma entrada => mismos bytes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePNG } from './png.js';
import { PERSONAJES } from './chars.js';
import {
  ANIMACIONES, ORDEN_FILAS, OBLIGATORIAS, EXTRAS, MIN_FRAMES, muestrear,
} from './poses.js';
import { CELDA, apoyar, juntas, puntoDe, renderizarFrame } from './skeleton.js';
import { EFECTOS, generarEfecto } from './fx.js';
import { generarEscenarios } from './stages.js';
import { generarAudio } from './audio.js';

export const COLUMNAS = 8;
export const raizProyecto = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function escribirAtomico(ruta, datos) {
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  const tmp = `${ruta}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, datos);
  fs.renameSync(tmp, ruta);
}

/** Referencia a un efecto desde un frame: posicion del ancla del efecto respecto al ancla del personaje. */
function fxEnFrame(pose, J, etiqueta) {
  const def = EFECTOS[pose.fx.id];
  if (!def || !def.frames[pose.fx.frame]) throw new Error(`${etiqueta}: efecto inexistente ${pose.fx.id}#${pose.fx.frame}`);
  const [x, y] = puntoDe(J, pose.fx.en);
  // los efectos de suelo (colgados de un pie) se apoyan en la linea de los pies
  return { id: pose.fx.id, frame: pose.fx.frame, x, y: pose.fx.en === 'pieA' ? 0 : y };
}

/** Genera la hoja y los datos de un personaje. Devuelve { png: Buffer, json: object, frames: {anim:[Uint8Array]} }. */
export function generarPersonaje(char, { animaciones = char.animaciones || ANIMACIONES } = {}) {
  const ancho = COLUMNAS * CELDA.w, alto = ORDEN_FILAS.length * CELDA.h;
  const hoja = new Uint8Array(ancho * alto * 4);
  const json = {
    id: char.id,
    frame: { w: CELDA.w, h: CELDA.h, anchor: CELDA.ancla },
    animations: {},
    anims: {},
  };
  const frames = {};
  const cara = {};
  ORDEN_FILAS.forEach((nombre, fila) => {
    const def = animaciones[nombre];
    const sinAtaque = char.sinAtaque?.includes(nombre);
    if (!def) throw new Error(`${char.id}: falta la definicion de la animacion ${nombre}`);
    const poses = muestrear(def);
    const suelos = poses.map((p) => apoyar(char, p));
    const Ns = poses.map((p, i) => juntas(char, p, suelos[i].oy, suelos[i].aj).N);
    json.animations[nombre] = { row: fila, frames: def.frames, fps: def.fps, loop: def.loop, ground: poses.every((p) => !p.lift && !p.disolver), ...(sinAtaque ? { sinAtaque: true } : {}) };
    json.anims[nombre] = [];
    frames[nombre] = [];
    cara[nombre] = [];
    poses.forEach((pose, i) => {
      const prev = Ns[def.loop ? (i + def.frames - 1) % def.frames : Math.max(0, i - 1)];
      const vel = [Ns[i][0] - prev[0], Ns[i][1] - prev[1]];
      const fase = def.loop ? (2 * Math.PI * i) / def.frames : i * 0.9;
      const r = renderizarFrame(char, pose, { suelo: suelos[i], vel, fase, etiqueta: `${char.id}/${nombre}/frame ${i}` });
      frames[nombre].push(r.celda);
      cara[nombre].push(r.cara);
      for (let y = 0; y < CELDA.h; y++) {
        const src = r.celda.subarray(y * CELDA.w * 4, (y + 1) * CELDA.w * 4);
        hoja.set(src, ((fila * CELDA.h + y) * ancho + i * CELDA.w) * 4);
      }
      json.anims[nombre].push({
        active: !!pose.activo,
        hurtboxes: r.cajas.hurtboxes,
        hitbox: pose.activo ? r.cajas.hitbox : null,
        pushbox: r.cajas.pushbox,
        pies: r.pies,
        ...(pose.fx ? { fx: fxEnFrame(pose, r.J, `${char.id}/${nombre}/frame ${i}`) } : {}),
      });
    });
  });
  return { png: encodePNG({ width: ancho, height: alto, data: hoja }), json, frames, cara, ancho, alto };
}

/** Escribe sprites y manifest en `out` (carpeta tipo assets/). Devuelve la lista de archivos escritos. */
export function construir({ out, solo = null, personajes = PERSONAJES, escenarios = true, audio = true } = {}) {
  const escritos = [];
  const manifest = {
    version: 1,
    frame: { w: CELDA.w, h: CELDA.h, anchor: CELDA.ancla },
    requiredAnimations: OBLIGATORIAS,
    minFrames: MIN_FRAMES,
    extraAnimations: EXTRAS,
    characters: {},
  };
  const resultados = {};
  for (const id of Object.keys(personajes)) {
    if (solo && id !== solo) continue;
    const r = generarPersonaje(personajes[id]);
    resultados[id] = r;
    const png = path.join(out, 'sprites', `${id}.png`), js = path.join(out, 'sprites', `${id}.json`);
    escribirAtomico(png, r.png);
    escribirAtomico(js, JSON.stringify(r.json) + '\n');
    escritos.push(png, js);
    const animaciones = {};
    for (const [n, a] of Object.entries(r.json.animations)) animaciones[n] = { row: a.row, frames: a.frames, fps: a.fps, loop: a.loop };
    manifest.characters[id] = { sheet: `sprites/${id}.png`, data: `sprites/${id}.json`, size: [r.ancho, r.alto], animations: animaciones };
  }
  manifest.fx = {};
  const efectos = {};
  for (const [id, def] of Object.entries(EFECTOS)) {
    if (def.owner !== 'comun' && !resultados[def.owner]) continue;
    const r = generarEfecto(id);
    efectos[id] = r;
    const png = path.join(out, 'sprites', `fx-${id}.png`), js = path.join(out, 'sprites', `fx-${id}.json`);
    escribirAtomico(png, encodePNG({ width: r.ancho, height: r.alto, data: r.data }));
    escribirAtomico(js, JSON.stringify(r.json) + '\n');
    escritos.push(png, js);
    manifest.fx[id] = { file: `sprites/fx-${id}.png`, data: `sprites/fx-${id}.json`, size: [r.ancho, r.alto], frames: def.frames.length, owner: def.owner };
  }
  let capas = null;
  if (escenarios) {
    const f = generarEscenarios();
    for (const [rel, png] of f.archivos) {
      const ruta = path.join(out, rel);
      escribirAtomico(ruta, png);
      escritos.push(ruta);
    }
    manifest.stages = f.stages;
    capas = f.capas;
  }
  if (audio) {
    const a = generarAudio();
    for (const [rel, wav] of a.archivos) {
      const ruta = path.join(out, rel);
      escribirAtomico(ruta, wav);
      escritos.push(ruta);
    }
    manifest.audio = a.audio;
  }
  const mf = path.join(out, 'manifest.json');
  escribirAtomico(mf, JSON.stringify(manifest, null, 2) + '\n');
  escritos.push(mf);
  return { escritos, resultados, efectos, manifest, capas };
}

const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const args = process.argv.slice(2);
  const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const out = val('--out') ? path.resolve(val('--out')) : path.join(raizProyecto, 'assets');
  try {
    const { escritos, resultados, efectos, capas, manifest } = construir({ out, solo: val('--solo') });
    for (const f of escritos) console.log('escrito', path.relative(raizProyecto, f));
    if (!args.includes('--sin-evidencia') && !val('--out')) {
      const { generarEvidencia } = await import('./hojas.js');
      const ev = generarEvidencia(resultados, path.join(raizProyecto, 'evidencia', 'assets'), efectos);
      const { generarEvidenciaFondos } = await import('./hojas-stages.js');
      ev.push(...generarEvidenciaFondos(capas, resultados, path.join(raizProyecto, 'evidencia', 'assets')));
      const { generarEvidenciaAudio } = await import('./hojas-audio.js');
      ev.push(...generarEvidenciaAudio(out, manifest.audio, path.join(raizProyecto, 'evidencia', 'assets')));
      for (const f of ev) console.log('evidencia', path.relative(raizProyecto, f));
    }
  } catch (e) {
    console.error('ERROR del generador:', e.message);
    process.exit(1);
  }
}
