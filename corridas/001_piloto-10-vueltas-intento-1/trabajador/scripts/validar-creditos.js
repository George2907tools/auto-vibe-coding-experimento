// Regla 8 (M0.5): cada archivo bajo assets/ tiene su fila en CREDITS.md con URL, autor y licencia, y ninguna fila
// apunta a un archivo inexistente. Independiente del generador: solo mira el disco y CREDITS.md.
import fs from 'node:fs';
import path from 'node:path';

export function listarArchivos(dir, base = dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listarArchivos(p, base));
    else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}

/** Filas de las tablas de CREDITS.md cuyo primer campo es una ruta assets/... */
export function leerCreditos(texto) {
  const filas = [];
  for (const linea of texto.split(/\r?\n/)) {
    if (!linea.startsWith('|')) continue;
    const c = linea.split('|').slice(1, -1).map((x) => x.trim());
    const archivo = (c[0] || '').replace(/`/g, '');
    if (archivo.startsWith('assets/')) filas.push({ archivo, url: c[1] || '', autor: c[2] || '', licencia: c[3] || '' });
  }
  return filas;
}

const vacio = (v) => !v || /^(-+|\?+|_+|pendiente|desconocid[oa])$/i.test(v);

/** Devuelve [{archivo, fila|null}] de todos los archivos de assets/ y reporta los errores. */
export function validarCreditos({ raiz, err, info }) {
  const f = path.join(raiz, 'CREDITS.md');
  if (!fs.existsSync(f)) { err(8, 'no existe CREDITS.md'); return []; }
  const filas = leerCreditos(fs.readFileSync(f, 'utf8'));
  const archivos = listarArchivos(path.join(raiz, 'assets')).map((a) => `assets/${a}`);
  const existentes = new Set(archivos);
  const porRuta = new Map();
  for (const fila of filas) {
    if (porRuta.has(fila.archivo)) err(8, `${fila.archivo}: entrada duplicada en CREDITS.md`);
    porRuta.set(fila.archivo, fila);
    if (!existentes.has(fila.archivo)) err(8, `CREDITS.md apunta a un archivo inexistente: ${fila.archivo}`);
  }
  for (const a of archivos) {
    const fila = porRuta.get(a);
    if (!fila) { err(8, `${a} no aparece en CREDITS.md`); continue; }
    const faltan = ['url', 'autor', 'licencia'].filter((k) => vacio(fila[k]));
    if (faltan.length) err(8, `${a}: falta ${faltan.join(', ')} en CREDITS.md`);
  }
  info.push(`creditos: ${archivos.length} archivos en assets/, ${filas.length} entradas en CREDITS.md`);
  return archivos.map((a) => ({ archivo: a, fila: porRuta.get(a) || null }));
}
