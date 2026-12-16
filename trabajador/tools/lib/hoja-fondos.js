// Evidencia: rejilla 2×2 con los 4 fondos a tamaño completo.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { codificarPNG, decodificarPNG } from './png.js';

const raiz = new URL('../../', import.meta.url);
const hoja = new Uint8Array(1928 * 728 * 4).fill(255);
['mercado', 'puerto', 'templo', 'azotea'].forEach((n, k) => {
  const { rgba } = decodificarPNG(readFileSync(new URL(`assets/fondos/${n}.png`, raiz)));
  const ox = (k % 2) * 968, oy = Math.floor(k / 2) * 368;
  for (let y = 0; y < 360; y++) hoja.set(rgba.subarray(y * 3840, (y + 1) * 3840), ((oy + y) * 1928 + ox) * 4);
});
mkdirSync(new URL('evidencia/M0/', raiz), { recursive: true });
writeFileSync(new URL('evidencia/M0/fondos.png', raiz), codificarPNG(1928, 728, hoja));
