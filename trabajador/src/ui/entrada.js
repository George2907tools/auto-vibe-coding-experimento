// Entrada de los menús: convierte los bits de cada tick en pulsaciones (solo en flanco).
import { ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, INICIO } from '../core/constantes.js';
import { SIS_ENTER, SIS_ESCAPE } from '../data/controles.js';

const BOTONES = Object.freeze({
  arriba: ARRIBA, abajo: ABAJO, izq: IZQ, der: DER, confirmar: GOLPE | INICIO, volver: PATADA,
});

/** Cada escena crea la suya: lo que ya estaba abajo en la primera lectura no cuenta. */
export function crearEntradaMenu() {
  let antes = null;
  return {
    leer({ p1 = 0, p2 = 0, sistema = 0 }) {
      const ahora = [p1, p2];
      const previas = antes ?? ahora;
      antes = ahora;
      const mandos = ahora.map((bits, i) => {
        const nuevas = bits & ~previas[i];
        return Object.fromEntries(Object.entries(BOTONES)
          .map(([nombre, mascara]) => [nombre, (nuevas & mascara) !== 0]));
      });
      // Enter confirma y Escape vuelve con cualquier mapa; mandan sobre la acción que tengan.
      if (sistema & (SIS_ENTER | SIS_ESCAPE)) {
        const [boton, contrario] = sistema & SIS_ESCAPE ? ['volver', 'confirmar'] : ['confirmar', 'volver'];
        for (const m of mandos) {
          Object.assign(m, { [contrario]: false, arriba: false, abajo: false, izq: false, der: false });
        }
        if (!mandos.some((m) => m[boton])) mandos[0][boton] = true;
      }
      return mandos;
    },
  };
}
