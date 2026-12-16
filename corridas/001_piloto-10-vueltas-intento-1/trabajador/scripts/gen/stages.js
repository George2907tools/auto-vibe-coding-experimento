// Fondos de los 4 escenarios (T-04). Genera las capas PNG y las entradas `stages` del manifest a partir de
// src/data/stages.js (fuente unica de ids, parallax y nombres de archivo). Uso directo: solo evidencia.
import { ESCENARIOS } from '../../src/data/stages.js';
import { encodePNG } from './png.js';
import { mercado } from './stages/mercado.js';
import { azotea } from './stages/azotea.js';
import { cantera } from './stages/cantera.js';
import { ciudadela } from './stages/ciudadela.js';

const PINTORES = { mercado, azotea, cantera, ciudadela };
/** Telas de un escenario { cielo, lejos, medio, suelo }. Se pinta de nuevo en cada llamada (sin memoria: B-009). */
export function pintarEscenario(id) {
  if (!PINTORES[id]) throw new Error(`escenario sin pintor: ${id}`);
  return PINTORES[id]();
}

/** Devuelve { archivos: [[rutaRelativa, Buffer]], stages: entradas del manifest, capas: {id: [capas]} }. */
export function generarEscenarios() {
  const archivos = [], stages = {}, capas = {};
  for (const e of ESCENARIOS) {
    const telas = pintarEscenario(e.id);
    stages[e.id] = { layers: [] };
    capas[e.id] = [];
    for (const c of e.capas) {
      const t = telas[c.id];
      archivos.push([c.archivo, encodePNG(t)]);
      stages[e.id].layers.push({ id: c.id, file: c.archivo, size: [t.width, t.height], parallax: c.parallax });
      capas[e.id].push({ width: t.width, height: t.height, data: t.data, parallax: c.parallax });
    }
  }
  return { archivos, stages, capas };
}
