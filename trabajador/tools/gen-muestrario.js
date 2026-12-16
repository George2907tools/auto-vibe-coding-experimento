// Muestrario ampliado (x2) de cada hoja, con el nombre de cada animación.
// Uso: node tools/gen-muestrario.js  ->  evidencia/M0/sprites-<id>.png y evidencia/M0/muestrario.png
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { codificarPNG, decodificarPNG } from './lib/png.js';
import { Lienzo } from './lib/dibujo.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Fuente de píxeles 3x5: 5 filas de 3 bits (7 = fila completa).
const FUENTE = {
  a: '25755', b: '65656', c: '34443', d: '65556', e: '74647', g: '34553', h: '55755', i: '72227',
  j: '11152', l: '44447', m: '57755', n: '65555', o: '25552', p: '65644', q: '25563', r: '65655',
  s: '34216', t: '72222', u: '55557', v: '55552', y: '55222', f: '74644', k: '55655', w: '55775',
  x: '55255', z: '71247', _: '00007',
};

function escribir(l, texto, x, y, escala, color) {
  [...texto].forEach((ch, n) => {
    const g = FUENTE[ch];
    if (!g) return;
    for (let f = 0; f < 5; f++) {
      for (let c = 0; c < 3; c++) {
        if (!(Number(g[f]) & (4 >> c))) continue;
        for (let dy = 0; dy < escala; dy++) {
          for (let dx = 0; dx < escala; dx++) l.pintar(x + n * 4 * escala + c * escala + dx, y + f * escala + dy, color);
        }
      }
    }
  });
}

const E = 2;
const MARGEN = 208; // columna de rótulos

/** Lienzo ×2 con rótulos a partir de una hoja {ancho, alto, rgba}. */
export function muestrario(hoja, animaciones, cuadro, ancla) {
  const { ancho: cw, alto: ch } = cuadro;
  const l = new Lienzo(MARGEN + hoja.ancho * E, hoja.alto * E);
  for (let y = 0; y < l.alto; y++) {
    for (let x = 0; x < hoja.ancho * E; x++) {
      const i = (Math.floor(y / E) * hoja.ancho + Math.floor(x / E)) * 4;
      const linea = y % (ch * E) === 0 || x % (cw * E) === 0;
      const suelo = y % (ch * E) === ancla.y * E;
      const color = hoja.rgba[i + 3] ? hoja.rgba.subarray(i, i + 3)
        : linea ? [96, 96, 100] : suelo ? [112, 112, 116] : [136, 136, 140];
      l.pintar(MARGEN + x, y, color);
    }
  }
  for (let y = 0; y < l.alto; y++) {
    for (let x = 0; x < MARGEN; x++) l.pintar(x, y, y % (ch * E) === 0 ? [96, 96, 100] : [70, 70, 76]);
  }
  for (const [nombre, a] of Object.entries(animaciones)) {
    escribir(l, nombre, 6, a.fila * ch * E + 6, 3, [255, 255, 255]);
  }
  return l;
}

const ORDEN = ['brasa', 'tundra', 'voltio', 'marea', 'granito', 'lince', 'ceiba', 'obsidiana'];
// [rótulo, animación, cuadro, color de silueta]
const FILAS = [
  ['reposo', 'reposo', 0], ['golpe', 'golpe', 1], ['especial', 'especial', 2],
  ['silueta', 'reposo', 0, [20, 16, 28]],
];

/** Los 8 lado a lado; `hojas` es Map id -> {ancho, alto, rgba}. */
function comparativa(hojas, manifest) {
  const { ancho: cw, alto: ch } = manifest.cuadro;
  const margen = 112, titulo = 28;
  const l = new Lienzo(margen + ORDEN.length * cw * E, titulo + FILAS.length * ch * E);
  for (let y = 0; y < l.alto; y++) {
    for (let x = 0; x < l.ancho; x++) {
      const borde = (y - titulo) % (ch * E) === 0 || (x - margen) % (cw * E) === 0;
      l.pintar(x, y, x < margen || y < titulo ? [70, 70, 76] : borde ? [96, 96, 100] : [150, 150, 154]);
    }
  }
  ORDEN.forEach((id, col) => {
    escribir(l, id, margen + col * cw * E + 8, 6, 3, [255, 255, 255]);
    const hoja = hojas.get(id);
    FILAS.forEach(([, anim, n, silueta], fila) => {
      const fy = manifest.personajes[id].animaciones[anim].fila * ch;
      for (let y = 0; y < ch * E; y++) {
        for (let x = 0; x < cw * E; x++) {
          const i = ((fy + Math.floor(y / E)) * hoja.ancho + n * cw + Math.floor(x / E)) * 4;
          if (hoja.rgba[i + 3]) l.pintar(margen + col * cw * E + x, titulo + fila * ch * E + y, silueta ?? hoja.rgba.subarray(i, i + 3));
        }
      }
    });
  });
  FILAS.forEach(([rotulo], fila) => escribir(l, rotulo, 6, titulo + fila * ch * E + 8, 3, [255, 255, 255]));
  return l;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.join(RAIZ, 'assets', 'sprites');
  const manifest = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const salida = path.join(RAIZ, 'evidencia', 'M0');
  mkdirSync(salida, { recursive: true });
  const hojas = new Map();
  for (const [id, p] of Object.entries(manifest.personajes)) {
    const hoja = decodificarPNG(readFileSync(path.join(dir, p.hoja)));
    hojas.set(id, hoja);
    const l = muestrario(hoja, p.animaciones, manifest.cuadro, manifest.ancla);
    writeFileSync(path.join(salida, `sprites-${id}.png`), codificarPNG(l.ancho, l.alto, l.rgba));
    console.log(`evidencia/M0/sprites-${id}.png (${l.ancho}x${l.alto})`);
  }  const c = comparativa(hojas, manifest);
  writeFileSync(path.join(salida, 'muestrario.png'), codificarPNG(c.ancho, c.alto, c.rgba));
  console.log(`evidencia/M0/muestrario.png (${c.ancho}x${c.alto})`);
}
