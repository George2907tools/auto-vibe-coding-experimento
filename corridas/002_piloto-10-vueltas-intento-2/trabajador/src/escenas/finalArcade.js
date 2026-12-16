// Arcade completado: texto del personaje y créditos.
import { CREDITOS, FINALES } from '../datos/finales.js';
import { FICHAS } from '../datos/fichas.js';
import { ANCHO } from '../motor/lienzo.js';
import { medirTexto } from '../render/texto.js';
import {
  centrado, COLOR, crearGuardia, dibujarFondo, pulso, sistema, sonar,
} from './comun.js';

/** Ticks sin aceptar confirmar, para que dé tiempo a ver la pantalla. */
export const ESPERA_FINAL = 60;
export const ANCHO_TEXTO = ANCHO - 60;
export const ESCALA_TEXTO = 2;

/** Parte un texto en líneas que caben en `ancho` píxeles. */
export function partirLineas(texto, ancho = ANCHO_TEXTO, escala = ESCALA_TEXTO) {
  return texto.split(' ').reduce((lineas, palabra) => {
    const ultima = lineas.at(-1);
    const junta = ultima ? `${ultima} ${palabra}` : palabra;
    if (ultima && medirTexto(junta, escala) <= ancho) lineas[lineas.length - 1] = junta;
    else lineas.push(palabra);
    return lineas;
  }, []);
}

export function crearFinalArcade({ audio, irAMenu }) {
  const guardia = crearGuardia();
  let personaje = 'cobalto';
  let lineas = [];
  let tick = 0;

  return {
    nombre: 'final-arcade',
    entrar(params) {
      personaje = params.personaje;
      lineas = partirLineas(FINALES[personaje]);
      tick = 0;
      guardia.reiniciar();
    },
    paso(entradas) {
      tick += 1;
      if (!guardia.lista(entradas) || tick <= ESPERA_FINAL) return;
      if (['golpe', 'patada'].some((a) => pulso(entradas, a)) || sistema(entradas, 'enter') || sistema(entradas, 'escape')) {
        sonar(audio);
        irAMenu();
      }
    },
    render(ctx) {
      dibujarFondo(ctx);
      centrado(ctx, '¡CAMPEÓN DEL ARCADE!', 20, { escala: 3, color: COLOR.realce, contorno: true });
      centrado(ctx, FICHAS[personaje].nombre, 56, { escala: 3, color: COLOR.j1, contorno: true });
      lineas.forEach((linea, i) => centrado(ctx, linea, 100 + i * 22, { escala: ESCALA_TEXTO }));
      centrado(ctx, 'CRÉDITOS', 232, { escala: 2, color: COLOR.realce });
      CREDITOS.forEach((linea, i) => centrado(ctx, linea, 258 + i * 16, { color: COLOR.tenue }));
      centrado(ctx, 'GOLPE O ENTER: MENÚ PRINCIPAL', 342, { color: COLOR.tenue });
    },
    estado: () => ({ personaje, lineas: [...lineas], activo: tick >= ESPERA_FINAL }),
  };
}
