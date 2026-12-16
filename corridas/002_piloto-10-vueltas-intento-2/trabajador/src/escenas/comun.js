// Utilidades compartidas por las pantallas de menú.
import { ALTO, ANCHO } from '../motor/lienzo.js';
import { dibujarTexto } from '../render/texto.js';

export const COLOR = Object.freeze({
  fondo: '#1b1035', panel: '#2a1c4d', borde: '#4a3a78', texto: '#ffffff', tenue: '#a99fd0',
  realce: '#ffd23f', j1: '#4fd8ff', j2: '#ff9a3d',
});

const CONFIRMAR_CANCELAR = ['golpe', 'patada'];

/**
 * Ignora confirmar y cancelar mientras siga abajo una tecla que venía pulsada de
 * la pantalla anterior: hay que soltarla primero.
 */
export function crearGuardia() {
  let armada = false;
  const arrastrada = (e) => Boolean(e) && ['enter', 'escape', ...CONFIRMAR_CANCELAR]
    .some((a) => e[a] && !e.pulsado?.[a]);
  return {
    reiniciar() { armada = false; },
    lista(entradas) {
      armada ||= ![entradas.j1, entradas.j2, entradas.sistema].some(arrastrada);
      return armada;
    },
  };
}

/** Flanco de una acción en cualquiera de los dos jugadores. */
export const pulso = (entradas, accion) => Boolean(entradas.j1?.pulsado?.[accion] || entradas.j2?.pulsado?.[accion]);
export const sistema = (entradas, tecla) => Boolean(entradas.sistema?.pulsado?.[tecla]);

export const sonar = (audio) => audio?.efecto?.('menu');

export function dibujarFondo(ctx) {
  ctx.fillStyle = COLOR.fondo;
  ctx.fillRect(0, 0, ANCHO, ALTO);
}

export function dibujarMarco(ctx, x, y, w, h, color, grosor = 2) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, grosor);
  ctx.fillRect(x, y + h - grosor, w, grosor);
  ctx.fillRect(x, y, grosor, h);
  ctx.fillRect(x + w - grosor, y, grosor, h);
}

export function dibujarPanel(ctx, x, y, w, h, borde = COLOR.borde) {
  ctx.fillStyle = COLOR.panel;
  ctx.fillRect(x, y, w, h);
  dibujarMarco(ctx, x, y, w, h, borde);
}

export const centrado = (ctx, texto, y, opciones = {}) => (
  dibujarTexto(ctx, texto, ANCHO / 2, y, { alinear: 'centro', ...opciones })
);

/** Lista vertical de botones centrados. */
export function dibujarBotones(ctx, etiquetas, cursor, y, paso = 36) {
  etiquetas.forEach((etiqueta, i) => {
    const activo = i === cursor;
    dibujarPanel(ctx, ANCHO / 2 - 110, y + i * paso, 220, 30, activo ? COLOR.realce : COLOR.borde);
    centrado(ctx, etiqueta, y + i * paso + 8, { escala: 2, color: activo ? COLOR.realce : COLOR.tenue });
  });
}

/**
 * Carga de imágenes con el cargador del juego (o `recursos.cargarPelea`, para
 * pruebas). Devuelve un objeto que se llena cuando termina.
 */
export function cargarImagenes(recursos, peticion) {
  const carga = { datos: null, fallo: null };
  const cargar = recursos?.cargarPelea
    ?? (async (p) => (await import('../assets/cargador.js')).cargarPelea(p));
  Promise.resolve()
    .then(() => cargar(peticion))
    .then((datos) => { carga.datos = datos; })
    .catch((error) => {
      carga.fallo = error.message;
      console.error(error);
    });
  return carga;
}
