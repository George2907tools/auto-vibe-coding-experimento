// Servidor estatico minimo (solo modulos de Node). Uso: node server/server.js  (PORT, por defecto 8080)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const BLOQUEADOS = new Set(['.git', 'node_modules', 'server']);

function responder(res, status, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extra,
  });
  res.end(body);
}

function dentro(raiz, destino) {
  const rel = path.relative(raiz, destino);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/** Devuelve { status, file } con la ruta resuelta o un codigo de error. */
export function resolverRuta(rootReal, rawUrl) {
  let pathname = rawUrl.split('?')[0].split('#')[0];
  if (pathname.includes('\\')) return { status: 400 };
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return { status: 400 }; }
  if (decoded.includes('\0')) return { status: 400 };
  if (decoded.includes('\\')) return { status: 400 };
  if (!decoded.startsWith('/')) return { status: 400 };
  const partes = decoded.split('/').filter(Boolean);
  if (partes.some((p) => p === '..' || p === '.')) return { status: 403 };
  if (/^[a-zA-Z]:/.test(partes[0] || '')) return { status: 403 };
  if (partes.some((p) => p.startsWith('.') || BLOQUEADOS.has(p.toLowerCase()))) return { status: 403 };
  if (decoded.endsWith('/') || partes.length === 0) partes.push('index.html');
  const candidato = path.resolve(rootReal, ...partes);
  if (!dentro(rootReal, candidato)) return { status: 403 };
  let real;
  try { real = fs.realpathSync(candidato); } catch { return { status: 404 }; }
  if (!dentro(rootReal, real)) return { status: 403 };
  let st;
  try { st = fs.statSync(real); } catch { return { status: 404 }; }
  if (!st.isFile()) return { status: 404 };
  return { status: 200, file: real, size: st.size };
}

export function createServer(root = process.cwd(), opts = {}) {
  const rootReal = fs.realpathSync(path.resolve(root));
  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return responder(res, 405, 'Metodo no permitido', { Allow: 'GET, HEAD' });
    }
    const r = resolverRuta(rootReal, req.url || '/');
    if (r.status !== 200) {
      return responder(res, r.status, r.status === 404 ? 'No encontrado' : r.status === 403 ? 'Prohibido' : 'Peticion invalida');
    }
    const tipo = MIME[path.extname(r.file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': r.size, 'Cache-Control': 'no-store' });
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(r.file);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
}

export function startServer({ port = 8080, root = process.cwd(), host = '127.0.0.1' } = {}) {
  const server = createServer(root);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const port = process.env.PORT !== undefined ? Number(process.env.PORT) : 8080;
  startServer({ port, root }).then((s) => {
    console.log(`Servidor en http://127.0.0.1:${s.address().port}/`);
  });
}
