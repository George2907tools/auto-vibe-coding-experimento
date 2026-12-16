// Evidencia visual de los fondos: compuestos completos, parallax con camara 0/240/480 y vista de pelea ampliada.
import fs from 'node:fs';
import path from 'node:path';
import { ESCENARIOS, SUELO_Y } from '../../src/data/stages.js';
import { Lienzo } from './hojas.js';
import { encodePNG } from './png.js';
import { componer } from './pintura.js';
import { CELDA } from './skeleton.js';

/** Quien aparece en cada vista de pelea: [id, x en pantalla, mirando a la izquierda]. Cubre los 8 personajes. */
export const PAREJAS = {
  mercado: [['kaira', 160, false], ['ascua', 320, true]],
  azotea: [['teo', 160, false], ['obsidio', 318, true]],
  cantera: [['tolo', 110, false], ['ceiba', 255, false], ['tuerca', 380, true]],
  ciudadela: [['ofira', 160, false], ['obsidio', 318, true]],
};

const guardar = (ruta, buf) => { fs.mkdirSync(path.dirname(ruta), { recursive: true }); fs.writeFileSync(ruta, buf); return ruta; };

/** Dibuja la celda `idle` 0 con los pies en (x, SUELO_Y) sobre una imagen RGBA. */
export function estampar(img, celda, x, espejo = false, y = SUELO_Y) {
  for (let j = 0; j < CELDA.h; j++) {
    for (let i = 0; i < CELDA.w; i++) {
      const s = (j * CELDA.w + i) * 4;
      if (celda[s + 3] === 0) continue;
      const dx = x + (espejo ? CELDA.ancla[0] - i - 1 : i - CELDA.ancla[0]), dy = y + j - CELDA.ancla[1];
      if (dx < 0 || dy < 0 || dx >= img.width || dy >= img.height) continue;
      img.data.set(celda.subarray(s, s + 4), (dy * img.width + dx) * 4);
    }
  }
}

export function generarEvidenciaFondos(capas, resultados, dir) {
  const out = [];
  const todos = new Lienzo(960, ESCENARIOS.length * 286, [20, 20, 28]);
  const parallax = new Lienzo(3 * 480 + 16, ESCENARIOS.length * 286, [20, 20, 28]);
  ESCENARIOS.forEach((e, k) => {
    const completo = componer(capas[e.id].map((c) => ({ ...c, parallax: 0 })), 0, 960);
    out.push(guardar(path.join(dir, `fondo-${e.id}.png`), encodePNG(completo)));
    const y = k * 286;
    todos.texto(6, y + 5, `${e.id} - ${e.nombre}`, [255, 232, 140]);
    todos.blit(completo.data, 960, 270, 0, 0, 960, 270, 0, y + 16);
    [0, 240, 480].forEach((cam, i) => {
      const v = componer(capas[e.id], cam);
      parallax.texto(i * 488 + 6, y + 5, `${e.id} camara ${cam}`, [255, 232, 140]);
      parallax.blit(v.data, 480, 270, 0, 0, 480, 270, i * 488, y + 16);
    });
    if (resultados && PAREJAS[e.id].every(([id]) => resultados[id])) {
      const v = componer(capas[e.id], 240);
      for (const [id, x, espejo] of PAREJAS[e.id]) estampar(v, resultados[id].frames.idle[0], x, espejo);
      const L = new Lienzo(960, 540);
      L.blit(v.data, 480, 270, 0, 0, 480, 270, 0, 0, 2);
      out.push(guardar(path.join(dir, `escenario-${e.id}-personajes.png`), L.png()));
    }
  });
  out.push(guardar(path.join(dir, 'fondos.png'), todos.png()));
  out.push(guardar(path.join(dir, 'parallax.png'), parallax.png()));
  return out;
}
