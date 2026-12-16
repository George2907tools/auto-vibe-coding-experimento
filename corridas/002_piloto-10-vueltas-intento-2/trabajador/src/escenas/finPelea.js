// Se apila sobre la pelea terminada: revancha o menú principal. Con `alContinuar`
// (Arcade) solo hay un botón, que sigue la escalera.
import { nombreVisible, ORDEN } from '../datos/fichas.js';
import { PERSONAJES } from '../datos/personajes.js';
import { ALTO, ANCHO } from '../motor/lienzo.js';
import { escalaQueCabe, partirEnLineas } from '../render/texto.js';
import {
  centrado, COLOR, crearGuardia, dibujarBotones, dibujarPanel, pulso, sistema, sonar,
} from './comun.js';

export const OPCIONES_FIN = Object.freeze(['revancha', 'menu']);
/** Ticks sin aceptar confirmar ni volver, para no saltarse la pantalla machacando botones. */
export const ESPERA_FIN = 45;

export const PANEL_FIN = Object.freeze({ x: 100, y: 60, w: 440, h: 244 });
const ANCHO_UTIL = PANEL_FIN.w - 20;
const ESCALA_FRASE = 2;

/** `id` del ganador a partir de los parámetros (`id`, o el nombre visible si no llega). */
function idDe({ id, nombre }) {
  if (PERSONAJES[id]) return id;
  return ORDEN.find((i) => [nombreVisible(i), nombreVisible(i, 'sombra')].includes(nombre));
}

/** Título, escala y líneas de la frase para unos parámetros. Función pura. */
export function textosFin(datos) {
  const titulo = datos.nombre ? `¡GANA ${datos.nombre}!` : 'EMPATE';
  const frase = datos.nombre ? (datos.frase ?? PERSONAJES[idDe(datos)]?.frase) : null;
  return {
    titulo,
    escala: escalaQueCabe(titulo, ANCHO_UTIL, 4),
    frase: frase ?? null,
    lineas: frase ? partirEnLineas(`"${frase}"`, ANCHO_UTIL, ESCALA_FRASE) : [],
  };
}

export function crearFinPelea({ audio, irAMenu }) {
  const guardia = crearGuardia();
  let datos = {};
  let cursor = 0;
  let tick = 0;

  const opciones = () => (datos.alContinuar ? ['continuar'] : OPCIONES_FIN);

  function salirAlMenu() {
    (datos.alMenu ?? irAMenu)();
  }

  return {
    nombre: 'fin-pelea',
    entrar(params) {
      datos = params ?? {};
      cursor = 0;
      tick = 0;
      guardia.reiniciar();
    },
    paso(entradas) {
      tick += 1;
      if (['arriba', 'abajo', 'izq', 'der'].some((a) => pulso(entradas, a))) {
        if (datos.alContinuar) return;
        cursor = 1 - cursor;
        sonar(audio);
      }
      if (!guardia.lista(entradas) || tick <= ESPERA_FIN) return;
      if (datos.alContinuar) {
        if (['golpe', 'patada'].some((a) => pulso(entradas, a))
          || sistema(entradas, 'enter') || sistema(entradas, 'escape')) {
          sonar(audio);
          datos.alContinuar();
        }
      } else if (pulso(entradas, 'patada') || sistema(entradas, 'escape')) {
        sonar(audio);
        salirAlMenu();
      } else if (pulso(entradas, 'golpe') || sistema(entradas, 'enter')) {
        sonar(audio);
        if (opciones()[cursor] === 'revancha') datos.alRevancha?.();
        else salirAlMenu();
      }
    },
    render(ctx) {
      ctx.fillStyle = 'rgba(10, 5, 25, 0.72)';
      ctx.fillRect(0, 0, ANCHO, ALTO);
      dibujarPanel(ctx, PANEL_FIN.x, PANEL_FIN.y, PANEL_FIN.w, PANEL_FIN.h, COLOR.realce);
      const { titulo, escala, lineas } = textosFin(datos);
      centrado(ctx, titulo, 80, { escala, color: COLOR.realce, contorno: true });
      lineas.forEach((linea, i) => centrado(ctx, linea, 124 + i * 22, { escala: ESCALA_FRASE }));
      const arcade = Boolean(datos.alContinuar);
      dibujarBotones(ctx, arcade ? ['Continuar'] : ['Revancha', 'Menú principal'], cursor, 176, 40);
      const ayuda = arcade ? 'GOLPE O ENTER: CONTINUAR' : 'GOLPE O ENTER: ELEGIR   PATADA O ESC: MENÚ';
      centrado(ctx, ayuda, 280, { color: COLOR.tenue });
    },
    estado: () => ({
      cursor,
      opcion: opciones()[cursor],
      ganador: datos.ganador ?? null,
      nombre: datos.nombre ?? null,
      frase: textosFin(datos).frase,
      activo: tick >= ESPERA_FIN,
    }),
  };
}
