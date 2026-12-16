// Servidor estático local sin dependencias.
// Uso: node tools/servidor.js [--port N]   (también variable PORT; 0 = puerto libre)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};

/** Devuelve la ruta en disco dentro de `raiz`, o un código de error HTTP. */
function resolverRuta(url, raiz = RAIZ) {
  let ruta;
  try {
    ruta = decodeURIComponent(url.split(/[?#]/)[0]);
  } catch {
    return { error: 400 };
  }
  if (ruta.includes('\0')) return { error: 400 };
  const partes = ruta.split(/[\\/]+/).filter(Boolean);
  // Se rechazan "..", archivos ocultos (.git, .venv) y unidades o flujos de Windows (":").
  if (partes.some((p) => p.startsWith('.') || p.includes(':'))) return { error: 403 };
  const archivo = path.resolve(raiz, ...partes);
  if (archivo !== raiz && !archivo.startsWith(raiz + path.sep)) return { error: 403 };
  return { archivo };
}

function responder(res, estado, cuerpo, tipo = 'text/plain; charset=utf-8') {
  res.writeHead(estado, {
    'Content-Type': tipo,
    'Content-Length': Buffer.byteLength(cuerpo),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(res.req.method === 'HEAD' ? undefined : cuerpo);
}

async function atender(req, res, raiz) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return responder(res, 405, 'Método no permitido');
  const resuelta = resolverRuta(req.url, raiz);
  if (resuelta.error) return responder(res, resuelta.error, 'Petición rechazada');
  try {
    let { archivo } = resuelta;
    if ((await stat(archivo)).isDirectory()) archivo = path.join(archivo, 'index.html');
    const tipo = TIPOS[path.extname(archivo).toLowerCase()] ?? 'application/octet-stream';
    responder(res, 200, await readFile(archivo), tipo);
  } catch {
    responder(res, 404, 'No encontrado');
  }
}

/** Arranca el servidor y resuelve con { servidor, url }. */
export function iniciarServidor({ puerto = 8080, raiz = RAIZ } = {}) {
  const servidor = createServer((req, res) => atender(req, res, raiz));
  return new Promise((resolve, reject) => {
    servidor.once('error', reject);
    servidor.listen(puerto, '127.0.0.1', () => {
      resolve({ servidor, url: `http://127.0.0.1:${servidor.address().port}/` });
    });
  });
}

function leerPuerto(args) {
  const i = args.indexOf('--port');
  const valor = i >= 0 ? args[i + 1] : process.env.PORT;
  if (valor === undefined || valor === '') return 8080;
  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 0 || puerto > 65535) {
    throw new Error(`Puerto no válido: ${valor}`);
  }
  return puerto;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await iniciarServidor({ puerto: leerPuerto(process.argv.slice(2)) });
  console.log(url);
}
