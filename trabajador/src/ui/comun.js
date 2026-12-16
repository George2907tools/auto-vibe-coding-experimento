// Utilidades de dibujo de las pantallas de menú (lienzo lógico de 640×360).
import { ANCHO_PANTALLA, ALTO_PANTALLA } from '../core/constantes.js';
import { CONTROLES_PREDETERMINADOS } from '../data/controles.js';

export const COLORES_JUGADOR = Object.freeze(['#ffd166', '#6ee7ff']);
export const CENTRO_X = ANCHO_PANTALLA / 2;

/** Texto en negrita con contorno negro, centrado en vertical sobre `y`. */
export function texto(ctx, cadena, x, y, { tamano = 14, color = '#ffffff', alineado = 'center' } = {}) {
  ctx.font = `bold ${tamano}px monospace`;
  ctx.textAlign = alineado;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, Math.round(tamano / 7));
  ctx.strokeStyle = '#000000';
  ctx.strokeText(cadena, x, y);
  ctx.fillStyle = color;
  ctx.fillText(cadena, x, y);
}

export function panel(ctx, x, y, ancho, alto,
  { relleno = 'rgba(8, 8, 16, 0.82)', borde = '#4a4a66', grosor = 2 } = {}) {
  ctx.fillStyle = relleno;
  ctx.fillRect(x, y, ancho, alto);
  ctx.lineWidth = grosor;
  ctx.strokeStyle = borde;
  ctx.strokeRect(x, y, ancho, alto);
}

/** Fondo de escenario oscurecido; sin imagen queda un color liso. */
export function fondoMenu(ctx, recursos, escenario = 'templo', oscuridad = 0.6) {
  ctx.fillStyle = '#1b1430';
  ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);
  const imagen = recursos?.fondos?.[escenario];
  if (imagen) ctx.drawImage(imagen, -160, 0);
  ctx.fillStyle = `rgba(8, 6, 18, ${oscuridad})`;
  ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);
}

/** Una o varias líneas de ayuda pegadas al pie de la pantalla. */
export function ayuda(ctx, ...lineas) {
  const alto = lineas.length * 13 + 5;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(0, ALTO_PANTALLA - alto, ANCHO_PANTALLA, alto);
  lineas.forEach((linea, i) => texto(ctx, linea, CENTRO_X, ALTO_PANTALLA - alto + 9 + i * 13,
    { tamano: 11, color: '#d8d8ee' }));
}

const NOMBRES_TECLA = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Enter: 'Enter', NumpadEnter: 'NumEnter', Space: 'Espacio',
};

export function nombreTecla(codigo = '') {
  return NOMBRES_TECLA[codigo] ?? codigo.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num');
}

/** Primera tecla asignada a una acción según el mapa actual (`servicios.mapa`, opcional). */
export function tecla(servicios, jugador, accion) {
  const mapa = servicios?.mapa?.() ?? CONTROLES_PREDETERMINADOS;
  return nombreTecla(mapa[jugador === 0 ? 'p1' : 'p2'][accion][0]);
}

/** "W/S" o "↑/↓": las dos direcciones de un eje para un jugador. */
export const eje = (servicios, jugador, a, b) =>
  `${tecla(servicios, jugador, a)}/${tecla(servicios, jugador, b)}`;

/** Las teclas de una acción ("K / Num1"), como mucho `maximo`. */
export function teclasDe(servicios, jugador, accion, maximo = 2) {
  const mapa = servicios?.mapa?.() ?? CONTROLES_PREDETERMINADOS;
  return mapa[jugador === 0 ? 'p1' : 'p2'][accion].slice(0, maximo).map(nombreTecla).join(' / ');
}
