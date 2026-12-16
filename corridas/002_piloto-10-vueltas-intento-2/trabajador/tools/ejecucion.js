// Utilidad compartida: saber si un módulo se lanzó directamente con node.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function esEjecucionDirecta(urlModulo) {
  if (!process.argv[1]) return false;
  try {
    const normalizar = (ruta) => {
      const real = realpathSync.native(ruta);
      return process.platform === 'win32' ? real.toLowerCase() : real;
    };
    return normalizar(process.argv[1]) === normalizar(fileURLToPath(urlModulo));
  } catch {
    return false;
  }
}
