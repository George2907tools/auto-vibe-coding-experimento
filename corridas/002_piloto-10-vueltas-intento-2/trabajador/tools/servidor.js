// Servidor estático local sin dependencias. Solo escucha en 127.0.0.1.
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esEjecucionDirecta } from './ejecucion.js';

const RAIZ_PROYECTO = fileURLToPath(new URL('..', import.meta.url));
const ANFITRION = '127.0.0.1';

export const TIPOS_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
};

function responder(res, codigo, texto) {
  res.writeHead(codigo, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(texto);
}

// Valida la URL cruda y devuelve sus segmentos, o el código de error.
function segmentosSeguros(url) {
  let ruta;
  try {
    ruta = decodeURIComponent(url.split(/[?#]/, 1)[0]);
  } catch {
    return { error: 400 };
  }
  if (!ruta.startsWith('/')) return { error: 400 };
  if (ruta.includes('\0')) return { error: 400 };
  if (ruta.includes('\\')) return { error: 403 };

  const segmentos = ruta.split('/').filter((s) => s !== '');
  const prohibido = (s) =>
    s.startsWith('.') || // "..", "." y ocultos
    s.includes(':') || // letras de unidad y flujos alternos de NTFS
    s.endsWith('.') || s.endsWith(' '); // Windows los recorta al abrir
  if (segmentos.some(prohibido)) return { error: 403 };
  return { segmentos };
}

// Comprueba la ruta real (ya resueltos los enlaces y nombres cortos 8.3).
function dentroDeRaiz(raizReal, rutaReal) {
  const rel = relative(raizReal, rutaReal);
  if (isAbsolute(rel)) return false;
  return !rel.split(sep).some((s) => s.startsWith('.'));
}

async function atender(raiz, req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return responder(res, 405, 'Método no permitido');
  }
  const { segmentos, error } = segmentosSeguros(req.url);
  if (error) return responder(res, error, 'Petición rechazada');

  let archivo;
  let info;
  try {
    const raizReal = await realpath(raiz);
    archivo = await realpath(join(raizReal, ...segmentos));
    info = await stat(archivo);
    if (info.isDirectory()) {
      archivo = await realpath(join(archivo, 'index.html'));
      info = await stat(archivo);
    }
    if (!dentroDeRaiz(raizReal, archivo)) return responder(res, 403, 'Petición rechazada');
    if (!info.isFile()) return responder(res, 404, 'No encontrado');
  } catch {
    return responder(res, 404, 'No encontrado');
  }

  res.writeHead(200, {
    'Content-Type': TIPOS_MIME[extname(archivo).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': info.size,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(archivo).on('error', () => res.destroy()).pipe(res);
}

// Arranca el servidor. Con puerto 0 el sistema elige uno libre.
export function arrancar({ raiz = RAIZ_PROYECTO, puerto = 0 } = {}) {
  const servidor = createServer((req, res) => {
    atender(raiz, req, res).catch(() => {
      if (res.headersSent) res.destroy();
      else responder(res, 500, 'Error interno');
    });
  });
  return new Promise((resolver, rechazar) => {
    servidor.once('error', rechazar);
    servidor.listen(puerto, ANFITRION, () => {
      const puertoReal = servidor.address().port;
      resolver({
        puerto: puertoReal,
        url: `http://${ANFITRION}:${puertoReal}/`,
        cerrar: () =>
          new Promise((fin) => {
            servidor.close(() => fin());
            servidor.closeAllConnections();
          }),
      });
    });
  });
}

if (esEjecucionDirecta(import.meta.url)) {
  const puerto = process.env.PORT === undefined ? 8080 : Number(process.env.PORT);
  try {
    const { url } = await arrancar({ puerto });
    console.log(`Servidor en ${url}`);
  } catch (error) {
    console.error(`No se pudo arrancar el servidor: ${error.message}`);
    process.exitCode = 1;
  }
}
