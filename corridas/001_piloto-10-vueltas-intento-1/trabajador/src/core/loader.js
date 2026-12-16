// Carga de assets a partir de assets/manifest.json: hojas de personajes, efectos y fondos, con sus JSON.
// Las funciones de lectura se pueden inyectar (pruebas en Node).
import { ESCENARIOS, MUNDO } from '../data/stages.js';

const ESPERA_MS = 30000; // ningun archivo puede dejar la carga colgada para siempre

export class ErrorDeCarga extends Error {
  constructor(archivo, motivo) {
    super(`No se pudo cargar ${archivo}: ${motivo}`);
    this.name = 'ErrorDeCarga';
    this.archivo = archivo;
    this.motivo = motivo;
  }
}

async function pedir(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ESPERA_MS) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
}

const leerJsonWeb = async (url) => (await pedir(url)).json();
const leerImagenWeb = async (url) => createImageBitmap(await (await pedir(url)).blob());

/**
 * @returns {Promise<{manifest, personajes, fx, capas}>}; `capas` indexa las imagenes por `archivo` de stages.js.
 * Rechaza con ErrorDeCarga (que nombra el archivo) ante el primer fallo.
 */
export async function cargarAssets({ base = 'assets/', leerJson = leerJsonWeb, leerImagen = leerImagenWeb, progreso = () => {} } = {}) {
  const leer = async (lector, archivo) => {
    try {
      return await lector(base + archivo);
    } catch (e) {
      throw new ErrorDeCarga(base + archivo, e?.message || String(e));
    }
  };

  const manifest = await leer(leerJson, 'manifest.json');
  if (!manifest?.characters || !manifest.fx || !manifest.stages) {
    throw new ErrorDeCarga(`${base}manifest.json`, 'faltan las secciones characters, fx o stages');
  }

  const personajes = {};
  const fx = {};
  const capas = {};
  const tareas = [];
  const json = (archivo, guardar) => tareas.push({ archivo, lector: leerJson, guardar });
  const imagen = (archivo, tamano, guardar) => tareas.push({
    archivo,
    lector: leerImagen,
    guardar: (img) => {
      if (tamano && (img.width !== tamano[0] || img.height !== tamano[1])) {
        throw new ErrorDeCarga(base + archivo, `mide ${img.width}x${img.height} y se esperaba ${tamano[0]}x${tamano[1]}`);
      }
      guardar(img);
    },
  });

  for (const [id, c] of Object.entries(manifest.characters)) {
    personajes[id] = { id, animaciones: c.animations };
    imagen(c.sheet, c.size, (v) => { personajes[id].hoja = v; });
    json(c.data, (v) => { personajes[id].datos = v; });
  }
  for (const [id, f] of Object.entries(manifest.fx)) {
    fx[id] = { id, frames: f.frames, owner: f.owner };
    imagen(f.file, f.size, (v) => { fx[id].imagen = v; });
    json(f.data, (v) => { fx[id].datos = v; });
  }
  const declaradas = new Set(Object.values(manifest.stages).flatMap((s) => s.layers.map((l) => l.file)));
  for (const capa of ESCENARIOS.flatMap((e) => e.capas)) {
    if (!declaradas.has(capa.archivo)) throw new ErrorDeCarga(base + capa.archivo, 'no esta declarado en manifest.json');
    imagen(capa.archivo, [MUNDO.ancho, MUNDO.alto], (v) => { capas[capa.archivo] = v; });
  }

  const total = tareas.length + 1; // +1: el propio manifest
  let hechos = 1;
  progreso(hechos, total, 'manifest.json');
  await Promise.all(tareas.map(async (t) => {
    t.guardar(await leer(t.lector, t.archivo));
    hechos++;
    progreso(hechos, total, t.archivo);
  }));

  return { manifest, personajes, fx, capas };
}
