// Utilidades reutilizables para pruebas de navegador.
// Playwright para Python (npm no era alcanzable, ver evidencia/t01-instalacion.txt) con Chrome del sistema.
// Los scripts estan en tests/e2e/py/; aqui se lanzan desde node:test y se lee su JSON.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../../server/server.js';

export const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const dirPy = path.join(raiz, 'tests', 'e2e', 'py');
export const dirCapturas = path.join(raiz, 'evidencia', 'capturas');

/** Levanta el servidor del juego en un puerto libre. Devuelve { server, url, cerrar }. */
export async function iniciarServidor(root = raiz) {
  const server = await startServer({ port: 0, root });
  const url = `http://127.0.0.1:${server.address().port}`;
  const cerrar = () => new Promise((res) => { server.closeAllConnections?.(); server.close(() => res()); });
  return { server, url, cerrar };
}

export const MENSAJE_VENV = 'Falta el entorno virtual de Python (.venv). Crealo con: '
  + '`py -3.12 -m venv .venv` y luego `.venv\\Scripts\\pip install -r tests/e2e/py/requirements.txt` '
  + '(en Linux/macOS: `python3 -m venv .venv` y `.venv/bin/pip install -r tests/e2e/py/requirements.txt`).';

/** Ruta del python del .venv. `base`, `plataforma` y `existe` son inyectables para pruebas. Lanza Error con ayuda si falta. */
export function pythonDelEntorno({ base = raiz, plataforma = process.platform, existe = fs.existsSync } = {}) {
  const ruta = plataforma === 'win32' ? path.join(base, '.venv', 'Scripts', 'python.exe') : path.join(base, '.venv', 'bin', 'python');
  if (!existe(ruta)) throw new Error(`${MENSAJE_VENV} (no existe ${ruta})`);
  return ruta;
}

/**
 * Ejecuta un script Python de tests/e2e/py. Lanza Error si el proceso falla; si no, devuelve el JSON
 * de la linea `RESULTADO_JSON: ...`. Es asincrono para no bloquear el servidor HTTP del mismo proceso.
 */
export async function ejecutarPy(script, args = [], { env = {}, timeoutMs = 120000 } = {}) {
  const { spawn } = await import('node:child_process');
  const cmd = [pythonDelEntorno(), [path.join(dirPy, script), ...args]];
  return new Promise((resolve, reject) => {
    const hijo = spawn(cmd[0], cmd[1], { cwd: dirPy, env: { ...process.env, PYTHONPATH: dirPy, ...env } });
    let out = '';
    let err = '';
    const t = setTimeout(() => { hijo.kill(); reject(new Error(`${script}: timeout`)); }, timeoutMs);
    hijo.stdout.on('data', (d) => { out += d; });
    hijo.stderr.on('data', (d) => { err += d; });
    hijo.on('error', (e) => { clearTimeout(t); reject(e); });
    hijo.on('close', (code) => {
      clearTimeout(t);
      const m = /RESULTADO_JSON: (.*)/.exec(out);
      if (code !== 0 || !m) return reject(new Error(`${script} fallo (exit ${code}):\n${out}\n${err}`));
      resolve(JSON.parse(m[1]));
    });
  });
}
