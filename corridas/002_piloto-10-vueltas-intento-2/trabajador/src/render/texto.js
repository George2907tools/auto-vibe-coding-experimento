// Texto pixelado propio: fuente de mapa de bits de 5x7 dibujada con rectángulos.

export const ANCHO_GLIFO = 5;
export const ALTO_GLIFO = 7;
const AVANCE = ANCHO_GLIFO + 1;

const GLIFOS = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.',
  D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####',
  F: '#####|#....|#....|####.|#....|#....|#....',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.###.',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  I: '#####|..#..|..#..|..#..|..#..|..#..|#####',
  J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  L: '#....|#....|#....|#....|#....|#....|#####',
  M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
  N: '#...#|##..#|##..#|#.#.#|#..##|#..##|#...#',
  'Ñ': '.###.|.....|#...#|##..#|#.#.#|#..##|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  P: '####.|#...#|#...#|####.|#....|#....|#....',
  Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  S: '.####|#....|#....|.###.|....#|....#|####.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
  X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
  Z: '#####|....#|...#.|..#..|.#...|#....|#####',
  0: '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
  1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####',
  3: '####.|....#|....#|.###.|....#|....#|####.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
  5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '.###.|#....|#....|####.|#...#|#...#|.###.',
  7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
  9: '.###.|#...#|#...#|.####|....#|....#|.###.',
  ' ': '.....|.....|.....|.....|.....|.....|.....',
  '.': '.....|.....|.....|.....|.....|.##..|.##..',
  ',': '.....|.....|.....|.....|.##..|..#..|.#...',
  ':': '.....|.##..|.##..|.....|.##..|.##..|.....',
  '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
  '¡': '..#..|.....|..#..|..#..|..#..|..#..|..#..',
  '?': '.###.|#...#|....#|...#.|..#..|.....|..#..',
  '¿': '..#..|.....|..#..|.#...|#....|#...#|.###.',
  '-': '.....|.....|.....|#####|.....|.....|.....',
  '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  '/': '....#|....#|...#.|..#..|.#...|#....|#....',
  '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##',
  "'": '..#..|..#..|.....|.....|.....|.....|.....',
  '"': '.#.#.|.#.#.|.....|.....|.....|.....|.....',
  '<': '...#.|..#..|.#...|#....|.#...|..#..|...#.',
  '>': '.#...|..#..|...#.|....#|...#.|..#..|.#...',
};

const AGUDO = [[3, -2, 1], [2, -1, 1]];
const DIERESIS = [[1, -2, 1], [3, -2, 1]];
// Vocales con signo: el signo va en las dos filas de encima de la celda de 5x7.
const ACENTUADAS = { 'Á': ['A', AGUDO], 'É': ['E', AGUDO], 'Í': ['I', AGUDO], 'Ó': ['O', AGUDO], 'Ú': ['U', AGUDO], 'Ü': ['U', DIERESIS] };

// Cada glifo como tramos horizontales [columna, fila, largo].
const TRAMOS = new Map(Object.entries(GLIFOS).map(([letra, dibujo]) => [
  letra,
  dibujo.split('|').flatMap((fila, y) => [...fila.matchAll(/#+/g)].map((m) => [m.index, y, m[0].length])),
]));
for (const [letra, [base, signo]] of Object.entries(ACENTUADAS)) TRAMOS.set(letra, [...signo, ...TRAMOS.get(base)]);

// Mayúsculas. Se conservan Á É Í Ó Ú Ü Ñ; otros signos (à, ê...) se quitan.
function normalizar(texto) {
  return String(texto).toUpperCase().normalize('NFC')
    .replace(/[ÀÄÂ]/g, 'A').replace(/[ÈËÊ]/g, 'E').replace(/[ÌÏÎ]/g, 'I')
    .replace(/[ÒÖÔ]/g, 'O').replace(/[ÙÛ]/g, 'U');
}

/** Ancho en píxeles del texto (sin contorno). */
export function medirTexto(texto, escala = 1) {
  const n = [...normalizar(texto)].length;
  return n === 0 ? 0 : (n * AVANCE - 1) * escala;
}

/** Mayor escala entera (<= `escalaMax`, mínimo 1) con la que el texto cabe en `anchoMax`. */
export function escalaQueCabe(texto, anchoMax, escalaMax) {
  let escala = escalaMax;
  while (escala > 1 && medirTexto(texto, escala) > anchoMax) escala -= 1;
  return escala;
}

/** Parte por palabras en líneas de `anchoMax` como máximo (una palabra más larga queda sola). */
export function partirEnLineas(texto, anchoMax, escala = 1) {
  const lineas = [];
  for (const palabra of String(texto).split(/\s+/).filter(Boolean)) {
    const junta = lineas.length ? `${lineas.at(-1)} ${palabra}` : palabra;
    if (lineas.length && medirTexto(junta, escala) <= anchoMax) lineas[lineas.length - 1] = junta;
    else lineas.push(palabra);
  }
  return lineas;
}

/**
 * Dibuja texto. `y` es el borde superior (las tildes sobresalen 2*escala por encima); `x` es el borde izquierdo, el centro o
 * el borde derecho según `alinear`. `contorno`: color (o true = negro).
 */
export function dibujarTexto(ctx, texto, x, y, {
  escala = 1, color = '#ffffff', alinear = 'izquierda', contorno = null,
} = {}) {
  const letras = [...normalizar(texto)];
  const ancho = medirTexto(texto, escala);
  const desfase = alinear === 'centro' ? ancho / 2 : alinear === 'derecha' ? ancho : 0;
  const x0 = Math.round(x - desfase);
  const y0 = Math.round(y);
  const pintar = (margen, relleno) => {
    ctx.fillStyle = relleno;
    letras.forEach((letra, i) => {
      for (const [col, fila, largo] of TRAMOS.get(letra) ?? TRAMOS.get('?')) {
        ctx.fillRect(
          x0 + (i * AVANCE + col) * escala - margen,
          y0 + fila * escala - margen,
          largo * escala + margen * 2,
          escala + margen * 2,
        );
      }
    });
  };
  // Todo el contorno primero, para que no tape letras vecinas.
  if (contorno) pintar(Math.max(1, Math.floor(escala / 2)), contorno === true ? '#000000' : contorno);
  pintar(0, color);
}
