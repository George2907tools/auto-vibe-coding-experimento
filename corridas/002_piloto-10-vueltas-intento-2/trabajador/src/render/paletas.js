// Variantes de color generadas al cargar (PLAN 4.4): `alt` para el espejo y `sombra`
// para el jefe Obsidiano Sombra. No necesitan assets nuevos.

/** Color base de la piel de cada personaje (PIEL en tools/assets/personajes_arte). */
const PIEL = Object.freeze({
  cobalto: '#d09468', ventisca: '#e8b08a', tonelada: '#e0a47a', chispa: '#b87650',
  ocote: '#b4754c', jaguara: '#b9774f', ferro: '#a9704c',
});
const CONTORNO_L = 0.12;
const SATURACION_MIN = 0.2;
const OJOS = new Map([[0xfffabe, [255, 40, 40]], [0xffbe3c, [200, 0, 40]]]);
export const RIBETE_SOMBRA = Object.freeze([255, 59, 120]);

const clave = (r, g, b) => (r << 16) | (g << 8) | b;

/** Tonos exactos de una rampa de piel: sombra, base y luz, más los del lado lejano. */
export function coloresDePiel(id) {
  const hex = PIEL[id];
  if (!hex) return new Set();
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rampa = [
    [r * 0.66, g * 0.62, b * 0.74],
    [r, g, b],
    [r * 1.16 + 26, g * 1.16 + 24, b * 1.1 + 18],
  ].map((c) => c.map((v) => Math.min(255, Math.trunc(v))));
  const lejanos = rampa.map(([x, y, z]) => [x * 0.7, y * 0.68, z * 0.78].map(Math.trunc));
  return new Set([...rampa, ...lejanos].map((c) => clave(...c)));
}

/** Luminosidad HSL (0..1). */
const luz = (r, g, b) => (Math.max(r, g, b) + Math.min(r, g, b)) / 510;

function saturacion(r, g, b) {
  const d = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
  return d === 0 ? 0 : d / (1 - Math.abs(2 * luz(r, g, b) - 1));
}

/**
 * Transforma en el sitio un búfer RGBA de `ancho` x `alto`. `alt`: tono girado 180°
 * (conserva luminosidad y saturación) salvo piel y contorno. `sombra`: cuerpo al 45 %,
 * ojos rojos y un ribete en todo el borde de la silueta.
 */
export function transformarPixeles(datos, ancho, alto, tipo, id) {
  if (tipo !== 'alt' && tipo !== 'sombra') throw new Error(`variante desconocida: ${tipo}`);
  const piel = coloresDePiel(id);
  const opaco = (x, y) => x >= 0 && y >= 0 && x < ancho && y < alto && datos[(y * ancho + x) * 4 + 3] > 0;
  for (let i = 0; i < datos.length; i += 4) {
    if (datos[i + 3] === 0) continue;
    const [r, g, b] = [datos[i], datos[i + 1], datos[i + 2]];
    if (tipo === 'alt') {
      if (luz(r, g, b) < CONTORNO_L || saturacion(r, g, b) < SATURACION_MIN || piel.has(clave(r, g, b))) continue;
      // Girar 180° en HSL equivale a reflejar cada canal respecto a (max + min) / 2.
      const suma = Math.max(r, g, b) + Math.min(r, g, b);
      datos[i] = suma - r;
      datos[i + 1] = suma - g;
      datos[i + 2] = suma - b;
      continue;
    }
    const x = (i / 4) % ancho;
    const y = Math.floor(i / 4 / ancho);
    let color = OJOS.get(clave(r, g, b));
    if (!color && !(opaco(x - 1, y) && opaco(x + 1, y) && opaco(x, y - 1) && opaco(x, y + 1))) color = RIBETE_SOMBRA;
    [datos[i], datos[i + 1], datos[i + 2]] = color ?? [r * 0.45, g * 0.45, b * 0.45];
  }
  return datos;
}

function lienzoNuevo(w, h) {
  const lienzo = document.createElement('canvas');
  lienzo.width = w;
  lienzo.height = h;
  return lienzo;
}

const cache = new Map();

/** Canvas con el atlas de `id` recoloreado; se calcula una vez por `<id>:<tipo>`. */
export function crearVariante(imagen, tipo, id, crearLienzo = lienzoNuevo) {
  const llave = `${id}:${tipo}`;
  if (!cache.has(llave)) {
    const lienzo = crearLienzo(imagen.width, imagen.height);
    const ctx = lienzo.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(imagen, 0, 0);
    const pixeles = ctx.getImageData(0, 0, imagen.width, imagen.height);
    transformarPixeles(pixeles.data, imagen.width, imagen.height, tipo, id);
    ctx.putImageData(pixeles, 0, 0);
    cache.set(llave, lienzo);
  }
  return cache.get(llave);
}

/** Variantes que puede necesitar una pelea: { alt } y, para Obsidiano, también { sombra }. */
export function prepararVariantes(imagen, id, crearLienzo) {
  if (!crearLienzo && typeof document === 'undefined') return {}; // pruebas en Node, sin canvas
  const tipos = id === 'obsidiano' ? ['alt', 'sombra'] : ['alt'];
  return Object.fromEntries(tipos.map((t) => [t, crearVariante(imagen, t, id, crearLienzo)]));
}
