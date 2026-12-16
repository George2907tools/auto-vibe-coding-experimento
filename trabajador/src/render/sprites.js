// Dibujo de luchadores: sombra, cuadro de animación desde el ancla e indicador de jugador.
import { SUELO } from '../core/constantes.js';
import { estaAgachado } from '../core/cajas.js';
import { obtenerPersonaje } from '../data/personajes.js';

const COLORES_JUGADOR = ['#ffd166', '#6ee7ff'];
const ALTURA_SOMBRA_MINIMA = 160;
const hojasAlternas = new WeakMap();

// Pieles de los personajes (tools/personajes/): no cambian en el color alterno.
const PIELES = ['#d99a6c', '#8a5a3b', '#a9795a', '#c98f72', '#c98c62', '#b9a3b4', '#e8ae8e', '#b97a50'];

/** Los tonos con los que tools/lib/dibujo.js pinta una piel: sombra, base, luz y atrasados. */
function tonosDe(hex) {
  const base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const tonos = [
    base.map((v, i) => Math.round(v * [0.62, 0.58, 0.68][i])),
    base,
    base.map((v, i) => Math.round(v + (255 - v) * [0.32, 0.32, 0.24][i])),
  ];
  return [...tonos, ...tonos.map((c) => c.map((v) => Math.round(v * 0.74)))];
}

const TONOS_PIEL = new Set(PIELES.flatMap(tonosDe).map(String));

function aHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 510;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = d / (255 - Math.abs(max + min - 255));
  const h = max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h / 6) % 1, s, l];
}

function aRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  });
}

/** Color alterno: gira el tono y tiñe los grises; conserva la piel y los contornos casi negros. */
export function colorAlterno(r, g, b) {
  const [h, s, l] = aHsl(r, g, b);
  if (l < 0.12 || TONOS_PIEL.has(`${r},${g},${b}`)) return [r, g, b];
  return s < 0.2 ? aRgb(0.38, 0.5, l) : aRgb((h + 0.45) % 1, s, l);
}

/** La hoja tal cual o, con `alterno`, una copia recoloreada que se calcula una sola vez. */
export function hojaDe(hoja, alterno = false) {
  if (!alterno || typeof document === 'undefined') return hoja;
  let copia = hojasAlternas.get(hoja);
  if (!copia) {
    copia = document.createElement('canvas');
    copia.width = hoja.width;
    copia.height = hoja.height;
    const ctx = copia.getContext('2d');
    ctx.drawImage(hoja, 0, 0);
    const imagen = ctx.getImageData(0, 0, copia.width, copia.height);
    const d = imagen.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3]) d.set(colorAlterno(d[i], d[i + 1], d[i + 2]), i);
    }
    ctx.putImageData(imagen, 0, 0);
    hojasAlternas.set(hoja, copia);
  }
  return copia;
}

/** La sombra se queda en el suelo y se encoge cuanto más alto está el luchador. */
export function dibujarSombra(ctx, l, camaraX) {
  const { ancho } = obtenerPersonaje(l.id).cuerpo;
  const escala = Math.max(0.4, 1 - (SUELO - l.y) / ALTURA_SOMBRA_MINIMA);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(Math.round(l.x) - camaraX, SUELO, Math.round(ancho * 0.7 * escala),
    Math.round(6 * escala), 0, 0, Math.PI * 2);
  ctx.fill();
}

export function dibujarLuchador(ctx, l, camaraX, manifest, hoja) {
  const { cuadro, ancla, personajes } = manifest;
  const { animaciones } = personajes[l.id];
  const anim = animaciones[l.anim] ?? animaciones.reposo;
  const columna = Math.min(l.cuadro, anim.cuadros - 1);
  ctx.save();
  ctx.translate(Math.round(l.x) - camaraX, Math.round(l.y));
  if (l.mira < 0) ctx.scale(-1, 1);
  ctx.drawImage(hoja, columna * cuadro.ancho, anim.fila * cuadro.alto, cuadro.ancho, cuadro.alto,
    -ancla.x, -ancla.y, cuadro.ancho, cuadro.alto);
  ctx.restore();
}

export function dibujarIndicador(ctx, l, jugador, camaraX) {
  if (l.estado === 'caer') return; // derribado: el rótulo flotaría sobre el vacío
  const x = Math.round(l.x) - camaraX;
  const { alto, altoAgachado } = obtenerPersonaje(l.id).cuerpo;
  const y = Math.round(l.y) - (estaAgachado(l) ? altoAgachado : alto) - 14;
  const texto = `P${jugador + 1}`;
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.strokeText(texto, x, y);
  ctx.fillStyle = COLORES_JUGADOR[jugador];
  ctx.fillText(texto, x, y);
}
