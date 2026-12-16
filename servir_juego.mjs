// servir_juego.mjs — Servidor local para jugar RUDOS: Pixel Arena sin tocar el código que construyó la IA.
// Sirve la carpeta trabajador/ con las mismas reglas de seguridad que trabajador/tools/servidor.js,
// pero permite elegir IP y puerto (el original usa 127.0.0.1 fijo).
// Uso: node servir_juego.mjs [--host 127.0.0.20] [--port 8080]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'trabajador');
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const HOST = arg('--host', '127.0.0.20');
const PUERTO = Number(arg('--port', '8080'));

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg', '.woff2': 'font/woff2',
};

function resolverRuta(url) {
  let ruta;
  try { ruta = decodeURIComponent(url.split(/[?#]/)[0]); } catch { return { error: 400 }; }
  if (ruta.includes('\0')) return { error: 400 };
  const partes = ruta.split(/[\\/]+/).filter(Boolean);
  if (partes.some((p) => p.startsWith('.') || p.includes(':'))) return { error: 403 };
  const archivo = path.resolve(RAIZ, ...partes);
  if (archivo !== RAIZ && !archivo.startsWith(RAIZ + path.sep)) return { error: 403 };
  return { archivo };
}

function responder(req, res, estado, cuerpo, tipo = 'text/plain; charset=utf-8') {
  res.writeHead(estado, { 'Content-Type': tipo, 'Content-Length': Buffer.byteLength(cuerpo),
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(req.method === 'HEAD' ? undefined : cuerpo);
}

const servidor = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return responder(req, res, 405, 'Método no permitido');
  const r = resolverRuta(req.url);
  if (r.error) return responder(req, res, r.error, 'Petición rechazada');
  try {
    let { archivo } = r;
    if ((await stat(archivo)).isDirectory()) archivo = path.join(archivo, 'index.html');
    responder(req, res, 200, await readFile(archivo), TIPOS[path.extname(archivo).toLowerCase()] ?? 'application/octet-stream');
  } catch {
    responder(req, res, 404, 'No encontrado');
  }
});

servidor.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está en uso en ${HOST}.` : `Error: ${e.message}`);
  process.exit(1);
});
servidor.listen(PUERTO, HOST, () => {
  console.log(`RUDOS: Pixel Arena en http://${HOST}:${PUERTO}/`);
  console.log('Deja esta ventana abierta mientras juegas. Ctrl+C para detener el servidor.');
});
