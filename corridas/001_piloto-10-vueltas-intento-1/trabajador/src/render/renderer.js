// Dibujo sobre el canvas interno de 480x270: fondos con parallax, luchadores, pantalla de carga y de error,
// y escalado ENTERO a la ventana. Los datos de capas salen de src/data/stages.js.
import { VISTA, SUELO_Y } from '../data/stages.js';
import { dibujarSprite, indiceFrame } from './sprites.js';

export const ANCHO = VISTA.ancho;
export const ALTO = VISTA.alto;

/**
 * Mayor escala entera (en pixeles fisicos, para que sigan nitidos con el zoom de Windows) que cabe en la ventana.
 * Devuelve k y el tamano CSS del canvas. Minimo k = 1.
 */
export function calcularEscala(anchoVentana, altoVentana, dpr = 1) {
  const k = Math.max(1, Math.floor(Math.min((anchoVentana * dpr) / ANCHO, (altoVentana * dpr) / ALTO) + 1e-6));
  return { k, cssAncho: (ANCHO * k) / dpr, cssAlto: (ALTO * k) / dpr };
}

export function ajustarCanvas(canvas, win) {
  const { cssAncho, cssAlto } = calcularEscala(win.innerWidth, win.innerHeight, win.devicePixelRatio || 1);
  canvas.style.width = `${cssAncho}px`;
  canvas.style.height = `${cssAlto}px`;
}

export function xCapa(camara, parallax) {
  return 0 - Math.round(camara * parallax);
}

export function dibujarFondo(ctx, escenario, imagenes, camara) {
  for (const capa of escenario.capas) ctx.drawImage(imagenes[capa.archivo], xCapa(camara, capa.parallax), 0);
}

/** `x` es la posicion en el mundo; los pies van en la linea de suelo salvo que se indique `y`. */
export function dibujarLuchador(ctx, personaje, { anim, pasos, frame, x, y = SUELO_Y, mirando = 1 }, camara) {
  const info = personaje.animaciones[anim];
  // Se redondean por separado mundo y camara para que los pies no vibren respecto de la capa de suelo.
  dibujarSprite(ctx, personaje.hoja, info, frame ?? indiceFrame(info, pasos), Math.round(x) - Math.round(camara), y, mirando);
}

/** Barras de vida minimas (el HUD completo llega en T-11/T-12). */
export function dibujarHud(ctx, luchadores) {
  luchadores.forEach((f, i) => {
    const x = i === 0 ? 12 : ANCHO - 12 - 180;
    const w = Math.round(178 * (f.vida / f.stats.vida));
    ctx.fillStyle = '#10081c';
    ctx.fillRect(x, 10, 180, 9);
    ctx.fillStyle = '#ffcc33';
    ctx.fillRect(i === 0 ? x + 1 : x + 179 - w, 11, w, 7);
  });
}

export function dibujarCargando(ctx, progreso = 0) {
  const p = Math.min(1, Math.max(0, progreso));
  ctx.fillStyle = '#1a1030';
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.fillStyle = '#ffcc33';
  ctx.fillRect(140, 150, 200, 10);
  ctx.fillStyle = '#1a1030';
  ctx.fillRect(142, 152, 196, 6);
  ctx.fillStyle = '#ffcc33';
  ctx.fillRect(142, 152, Math.round(196 * p), 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CARGANDO', ANCHO / 2, 125);
  ctx.font = '10px monospace';
  ctx.fillText(`${Math.round(p * 100)} %`, ANCHO / 2, 178);
}

/** Parte un texto en lineas de como maximo `max` caracteres (las rutas largas se cortan). */
export function partirLineas(texto, max) {
  const lineas = [''];
  for (const palabra of String(texto).split(/\s+/).filter(Boolean)) {
    const actual = lineas[lineas.length - 1];
    if ((actual ? actual.length + 1 : 0) + palabra.length <= max) {
      lineas[lineas.length - 1] = actual ? `${actual} ${palabra}` : palabra;
      continue;
    }
    if (actual) lineas.push('');
    let resto = palabra;
    while (resto.length > max) {
      lineas[lineas.length - 1] = resto.slice(0, max);
      resto = resto.slice(max);
      lineas.push('');
    }
    lineas[lineas.length - 1] = resto;
  }
  return lineas;
}

export function dibujarError(ctx, archivo, motivo) {
  ctx.fillStyle = '#300c14';
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcc33';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('ERROR DE CARGA', ANCHO / 2, 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px monospace';
  const lineas = [
    'No se pudo cargar el archivo:',
    ...partirLineas(archivo, 56),
    '',
    ...partirLineas(`Motivo: ${motivo}`, 56).slice(0, 4),
    '',
    'Comprueba el archivo y recarga la pagina.',
  ];
  lineas.forEach((l, i) => ctx.fillText(l, ANCHO / 2, 105 + i * 16));
}
