// Genera los 4 fondos de RUDOS (960×360, suelo en y=320). Determinista, CC0.
// Se dibuja a 480×180 (suelo en y=160) y se escala ×2.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { codificarPNG } from './lib/png.js';
import { AN, AL, azar, crearLienzo } from './lib/lienzo.js';

const SALIDA = fileURLToPath(new URL('../assets/fondos/', import.meta.url));
const SUELO = 160;

function estrellas(L, r, n, alto, color) {
  for (let i = 0; i < n; i++) L.punto(r() * AN, r() * alto, color, 0.4 + r() * 0.6);
}

// Silueta de edificios con ventanas.
function ciudad(L, r, { base, minimo, maximo, color, ventana, densidad }) {
  for (let x = -6; x < AN;) {
    const w = 18 + Math.floor(r() * 26), h = minimo + Math.floor(r() * (maximo - minimo));
    L.rect(x, base - h, w, h, color);
    if (r() < 0.4) L.rect(x + w / 2, base - h - 7, 1, 7, color);
    if (r() < 0.3) L.rect(x + 3, base - h - 4, 8, 4, color);
    for (let j = base - h + 4; j < base - 4; j += 6) {
      for (let i = x + 3; i < x + w - 3; i += 5) if (r() < densidad) L.rect(i, j, 2, 3, ventana);
    }
    x += w + Math.floor(r() * 3);
  }
}

function farol(L, x, y, color = '#ff9a3c') {
  L.halo(x, y, 14, color, 0.2);
  L.elipse(x, y, 4, 5, '#d9482b');
  L.elipse(x, y, 2, 4, color);
  L.rect(x, y - 2, 1, 4, '#ffe9a8');
  L.rect(x - 2, y - 7, 5, 2, '#3a1f24');
  L.rect(x - 2, y + 5, 5, 2, '#3a1f24');
  L.rect(x, y + 7, 1, 3, '#e8b04a');
}

function cuerdaFaroles(L, x1, x2, y, comba) {
  for (let x = x1; x <= x2; x++) L.punto(x, y + comba * Math.sin((Math.PI * (x - x1)) / (x2 - x1)), '#171024');
  for (let x = x1 + 18; x < x2 - 8; x += 34) farol(L, x, Math.round(y + comba * Math.sin((Math.PI * (x - x1)) / (x2 - x1))) + 8);
}

function mercado() {
  const L = crearLienzo(), r = azar(101);
  L.degradado(0, 130, ['#0b0b24', '#171540', '#2e1f55', '#57315f']);
  estrellas(L, r, 110, 70, '#dfe4ff');
  L.halo(392, 28, 26, '#b9c4ff', 0.14);
  L.elipse(392, 28, 10, 10, '#eef0ff'); L.elipse(396, 25, 8, 8, '#1a1844');
  ciudad(L, r, { base: 118, minimo: 25, maximo: 62, color: '#241c46', ventana: '#8b6a75', densidad: 0.18 });
  ciudad(L, r, { base: 130, minimo: 18, maximo: 40, color: '#33234a', ventana: '#c08a55', densidad: 0.14 });
  L.rect(0, 128, AN, 28, '#33234a');
  L.rect(0, 128, AN, 1, '#4a3358');
  // Puestos del mercado (plano medio, colores apagados).
  const toldos = [['#7a3444', '#9b7a70'], ['#2f5560', '#8c9086'], ['#7d5a32', '#a08c6c'], ['#4d3a66', '#8a7c92']];
  for (let n = 0, x = 4; x < AN; n++, x += 80) {
    const [a, b] = toldos[n % 4];
    L.rect(x + 4, 104, 3, 52, '#3a2a3c'); L.rect(x + 65, 104, 3, 52, '#3a2a3c');
    L.rect(x + 7, 106, 58, 34, '#4a2f43');
    L.rect(x + 7, 108, 58, 20, '#d08a4a', 0.22);
    for (let i = 0; i < 6; i++) { // mercancía colgada
      const cx = x + 13 + i * 9;
      L.rect(cx, 108, 1, 4 + (i % 3) * 2, '#2a1c30');
      L.elipse(cx, 115 + (i % 3) * 2, 2, 3, ['#8a5a48', '#6f7450', '#8a6e42'][i % 3]);
    }
    for (let i = 0; i < 72; i += 9) {
      const c = (i / 9) % 2 ? b : a;
      L.poligono([[x + i, 94], [x + i + 9, 94], [x + i + 9, 106], [x + i, 106]], c);
      L.elipse(x + i + 4, 106, 4, 2, c);
    }
    L.rect(x - 1, 92, 74, 3, '#2a1c30');
    L.rect(x + 2, 140, 68, 16, '#503542'); L.rect(x + 2, 140, 68, 2, '#7a5358');
    for (let i = 8; i < 68; i += 12) L.rect(x + i, 143, 1, 13, '#3f2a38');
    for (let i = 8; i < 64; i += 6) L.elipse(x + i, 138, 2, 2, ['#96604a', '#77784a', '#8a4a50'][(i + n) % 3]);
  }
  L.rect(0, 100, AN, 60, '#3b2848', 0.2);
  cuerdaFaroles(L, -20, 170, 52, 16);
  cuerdaFaroles(L, 170, 330, 46, 18);
  cuerdaFaroles(L, 330, 500, 54, 15);
  // Letrero
  L.rect(196, 68, 1, 24, '#171024'); L.rect(283, 68, 1, 24, '#171024');
  L.rect(188, 72, 104, 22, '#2a1520'); L.rect(190, 74, 100, 18, '#7c2f33');
  L.texto(199, 76, 'MERCADO', '#ffd98a', 2);
  // Suelo de adoquines
  L.degradado(SUELO - 4, AL, ['#4a3550', '#2b1f36']);
  L.rect(0, SUELO - 4, AN, 1, '#7a5a6c');
  for (let j = 0, y = SUELO; y < AL; j++, y += 5 + j) {
    L.rect(0, y, AN, 1, '#2a1d34');
    for (let x = (j % 2) * 12; x < AN; x += 24) L.rect(x, y - 4 - j, 1, 4 + j, '#2a1d34');
  }
  for (let x = 40; x < AN; x += 80) L.elipse(x, SUELO + 8, 22, 4, '#d9824a', 0.14);
  return L;
}

function grua(L, x, base, alto, color) {
  const cima = base - alto;
  for (const dx of [0, 14]) L.rect(x + dx, cima, 3, alto, color);
  for (let y = cima; y < base - 12; y += 12) { L.linea(x, y, x + 15, y + 12, color); L.linea(x + 15, y, x, y + 12, color); }
  L.rect(x - 22, cima - 4, 88, 4, color);
  L.linea(x + 8, cima - 22, x - 22, cima - 3, color); L.linea(x + 8, cima - 22, x + 65, cima - 3, color);
  L.rect(x + 7, cima - 22, 3, 20, color);
  L.rect(x + 14, cima, 11, 9, color); L.rect(x + 17, cima + 2, 5, 3, '#ffd27a');
  L.rect(x + 52, cima, 1, 30, color); L.rect(x + 47, cima + 30, 11, 6, color);
}

function puerto() {
  const L = crearLienzo(), r = azar(202);
  L.degradado(0, 108, ['#2d3f73', '#6a5088', '#c26478', '#f0915c', '#ffc873']);
  L.halo(150, 100, 46, '#ffe3a0', 0.2);
  L.elipse(150, 103, 19, 19, '#ffe9b0');
  for (let i = 0; i < 16; i++) {
    const x = r() * AN, y = 14 + r() * 62, w = 18 + r() * 40;
    L.elipse(x, y, w, 3, '#8d5a84', 0.7); L.elipse(x + 6, y + 2, w * 0.7, 2, '#f7a878', 0.6);
  }
  for (const [x, y] of [[90, 40], [104, 33], [260, 52], [273, 46], [400, 30]]) {
    L.linea(x - 4, y - 2, x, y, '#2a2240'); L.linea(x, y, x + 4, y - 2, '#2a2240');
  }
  L.poligono([[0, 108], [0, 90], [40, 78], [95, 96], [130, 108]], '#7a4d70');
  L.poligono([[300, 108], [350, 86], [395, 94], [440, 72], [480, 84], [480, 108]], '#7a4d70');
  L.degradado(108, 156, ['#d98a68', '#7c5c7e', '#3d4a70', '#343c5e']);
  for (let y = 109; y < 155; y += 3) {
    for (let i = 0; i < 26; i++) L.rect(r() * AN, y, 4 + r() * 10, 1, '#8a6a92', 0.5);
    const w = Math.max(2, 30 - (y - 108) * 0.6);
    L.rect(150 - w / 2 + (r() - 0.5) * 8, y, w, 1, '#ffd995', 0.75);
  }
  // Barco de carga lejano
  L.poligono([[196, 112], [276, 112], [268, 122], [204, 122]], '#4a3050');
  L.rect(246, 100, 18, 12, '#4a3050'); L.rect(252, 92, 5, 8, '#4a3050');
  for (let i = 0; i < 4; i++) L.rect(204 + i * 10, 106, 9, 6, ['#6c4560', '#59506c'][i % 2]);
  grua(L, 50, 134, 88, '#33233f');
  grua(L, 352, 130, 72, '#4a3153');
  // Bodega con letrero
  L.poligono([[404, 92], [444, 76], [484, 92]], '#3b2a42');
  L.rect(408, 90, 72, 56, '#5a3d50');
  for (let x = 412; x < 480; x += 6) L.rect(x, 114, 1, 32, '#4c3346');
  L.rect(410, 95, 66, 17, '#2c2036'); L.texto(425, 100, 'PUERTO', '#f4c982');
  L.rect(430, 122, 22, 24, '#36253c'); L.rect(432, 126, 18, 1, '#5a3d50'); L.rect(432, 134, 18, 1, '#5a3d50');
  // Carga apilada (plano medio apagado)
  const cajas = [[4, 128, 34, 18, '#6b4a58'], [40, 132, 28, 14, '#4f5470'], [14, 112, 30, 16, '#54586e'],
    [284, 130, 36, 16, '#755058'], [322, 134, 24, 12, '#5c4a62']];
  for (const [x, y, w, h, c] of cajas) {
    L.rect(x, y, w, h, c); L.rect(x, y, w, 2, '#94707a', 0.6);
    for (let i = x + 4; i < x + w - 2; i += 5) L.rect(i, y + 3, 1, h - 4, '#3a2a44', 0.6);
  }
  // Barandal y muelle de tablones
  for (let x = 8; x < AN; x += 40) { L.rect(x, 138, 4, 18, '#4a3244'); L.rect(x, 138, 4, 2, '#a4707a'); }
  for (let x = 8; x < AN - 40; x += 40) for (let i = 0; i <= 40; i++) L.punto(x + i + 2, 142 + 4 * Math.sin((Math.PI * i) / 40), '#7a5660');
  L.degradado(156, AL, ['#8a5c56', '#4a3040']);
  L.rect(0, 156, AN, 1, '#c08a74');
  for (let x = -60; x < AN + 60; x += 22) L.linea(x + (x - 240) * 0.02, 157, x + (x - 240) * 0.16, AL - 1, '#543744');
  L.rect(0, 168, AN, 1, '#63404a');
  for (let x = 10; x < AN; x += 22) { L.punto(x, 160, '#3a2634'); L.punto(x + 2, 172, '#3a2634'); }
  return L;
}

function frondas(L, r, y, n, radio, color) {
  for (let i = 0; i < n; i++) {
    const x = (i / n) * AN + r() * 20 - 10;
    L.elipse(x, y + r() * 16 - 8, radio * (0.7 + r() * 0.6), radio * (0.5 + r() * 0.4), color);
  }
  L.rect(0, y + 4, AN, 160 - y - 4, color);
}

function columna(L, x, alto, color, luz, sombra, rota) {
  const y = 154 - alto;
  L.rect(x, y, 18, alto, color); L.rect(x, y, 4, alto, luz); L.rect(x + 14, y, 4, alto, sombra);
  for (let j = y + 14; j < 154; j += 16) L.rect(x, j, 18, 1, sombra);
  if (rota) L.poligono([[x, y], [x + 4, y - 7], [x + 8, y - 2], [x + 13, y - 9], [x + 18, y]], color);
  else { L.rect(x - 4, y - 5, 26, 5, color); L.rect(x - 4, y - 5, 26, 2, luz); L.rect(x - 2, y - 8, 22, 3, sombra); }
  L.rect(x - 3, 149, 24, 6, sombra);
}

function templo() {
  const L = crearLienzo(), r = azar(303);
  L.degradado(0, 110, ['#5fb4bc', '#98d4bc', '#dcefc0']);
  L.halo(330, 30, 34, '#fffbd0', 0.25); L.elipse(330, 30, 11, 11, '#fffbe0');
  L.poligono([[0, 120], [60, 58], [96, 84], [150, 46], [220, 120]], '#7fb6a4');
  L.poligono([[250, 120], [330, 66], [372, 88], [420, 52], [480, 100], [480, 120]], '#7fb6a4');
  frondas(L, r, 92, 30, 18, '#5e9c80');
  // Pirámide escalonada en ruinas
  for (let i = 0; i < 6; i++) {
    const w = 190 - i * 27, y = 118 - i * 13;
    L.rect(240 - w / 2, y, w, 13, '#8f9d80'); L.rect(240 - w / 2, y, w, 2, '#b4bd98');
    L.rect(240 + w / 2 - 14, y + 2, 14, 11, '#76866e');
    for (let x = 240 - w / 2 + 6; x < 240 + w / 2 - 6; x += 13) L.rect(x, y + 6, 1, 7, '#76866e');
    for (let k = 0; k < 5; k++) L.elipse(240 - w / 2 + r() * w, y + 2, 4, 2, '#5f8a5a');
  }
  L.rect(227, 40, 26, 15, '#8f9d80'); L.rect(224, 37, 32, 4, '#b4bd98'); L.rect(235, 45, 10, 10, '#3f5246');
  L.poligono([[228, 131], [235, 55], [245, 55], [252, 131]], '#a8b090');
  for (let y = 60; y < 130; y += 5) L.rect(230, y, 20, 1, '#7e8c70');
  frondas(L, r, 128, 42, 13, '#3f7a5c');
  // Columnas y muro
  for (let x = 0; x < AN; x += 26) {
    const h = 14 + Math.floor(r() * 3) * 5;
    L.rect(x, 154 - h, 25, h, '#667864'); L.rect(x, 154 - h, 25, 2, '#86947a');
    L.rect(x + 12, 154 - h + 9, 1, h - 9, '#53655a');
  }
  columna(L, 30, 102, '#8c9278', '#aab092', '#646c5c', false);
  columna(L, 108, 62, '#7e8a72', '#99a286', '#5c6856', true);
  columna(L, 354, 76, '#7e8a72', '#99a286', '#5c6856', true);
  columna(L, 436, 104, '#8c9278', '#aab092', '#646c5c', false);
  // Lianas y follaje en primer plano (solo arriba)
  for (let i = 0; i < 22; i++) {
    const x = r() * AN, largo = 18 + r() * 55;
    for (let y = 0; y < largo; y++) {
      const xx = x + 2 * Math.sin(y / 7 + i);
      L.punto(xx, y, '#265c40');
      if (y % 7 === 0) L.elipse(xx + (y % 14 ? 2 : -2), y, 2, 1, '#3f8a52');
    }
  }
  for (let i = 0; i < 90; i++) {
    const x = r() * AN, borde = Math.abs(x - 240) / 240;
    L.elipse(x, r() * 14 * (0.4 + borde), 9 + r() * 10, 4 + r() * 4, ['#1f4a36', '#2a6042', '#38744a'][i % 3]);
  }
  // Patio de losas
  L.degradado(154, AL, ['#9a9c80', '#5c6252']);
  L.rect(0, 154, AN, 1, '#c2c4a0');
  for (let x = -40; x < AN + 40; x += 36) L.linea(x + (x - 240) * 0.03, 155, x + (x - 240) * 0.2, AL - 1, '#6e7460');
  L.rect(0, 165, AN, 1, '#6e7460');
  for (let i = 0; i < 70; i++) L.rect(r() * AN, 156 + r() * 22, 2 + r() * 5, 1, '#5f7e4c');
  return L;
}

function azotea() {
  const L = crearLienzo(), r = azar(404);
  L.degradado(0, 136, ['#090c14', '#151c2c', '#273246', '#46526a']);
  for (let i = 0; i < 70; i++) {
    const x = r() * AN, y = r() * 56;
    L.elipse(x, y, 16 + r() * 34, 4 + r() * 8, ['#1b2234', '#232c40', '#10141f'][i % 3], 0.75);
  }
  const rayo = (puntos) => {
    for (let i = 1; i < puntos.length; i++) {
      const [a, b] = [puntos[i - 1], puntos[i]];
      L.linea(a[0] - 1, a[1], b[0] - 1, b[1], '#8fa4ff', 0.35, 3);
      L.linea(a[0], a[1], b[0], b[1], '#eef4ff');
    }
  };
  L.halo(318, 45, 60, '#8ea0e8', 0.1);
  rayo([[322, 6], [310, 30], [321, 34], [305, 62], [314, 65], [300, 96]]);
  rayo([[310, 30], [294, 44], [292, 58]]);
  rayo([[62, 12], [70, 34], [61, 40], [68, 58]]);
  ciudad(L, r, { base: 134, minimo: 22, maximo: 66, color: '#1c2438', ventana: '#566488', densidad: 0.2 });
  ciudad(L, r, { base: 144, minimo: 14, maximo: 40, color: '#131929', ventana: '#8a7a58', densidad: 0.1 });
  L.rect(0, 134, AN, 22, '#131929');
  // Depósito de agua
  for (const x of [36, 52, 68]) L.rect(x, 96, 3, 56, '#2e2a38');
  L.linea(37, 110, 70, 140, '#2e2a38'); L.linea(70, 110, 37, 140, '#2e2a38');
  L.rect(30, 62, 48, 36, '#4a3c48'); L.rect(30, 62, 7, 36, '#5e4c58');
  for (let x = 37; x < 78; x += 7) L.rect(x, 62, 1, 36, '#392f3c');
  L.rect(30, 70, 48, 2, '#2a2430'); L.rect(30, 88, 48, 2, '#2a2430');
  L.poligono([[27, 62], [54, 46], [81, 62]], '#322a38');
  // Caseta con letrero y antena
  L.rect(386, 92, 70, 60, '#343a4e'); L.rect(383, 88, 76, 5, '#4c546c');
  L.rect(394, 99, 54, 17, '#171a28'); L.texto(403, 104, 'TALLER', '#c85aa8');
  L.halo(421, 107, 24, '#d050b0', 0.07);
  L.rect(408, 124, 20, 28, '#232838'); L.rect(424, 138, 2, 3, '#8a90a8');
  L.rect(444, 40, 2, 48, '#59627c');
  for (const [y, w] of [[46, 14], [55, 10], [64, 16]]) L.rect(445 - w / 2, y, w, 1, '#59627c');
  L.elipse(445, 39, 1, 1, '#ff5a6a'); L.halo(445, 39, 8, '#ff5a6a', 0.2);
  // Ductos y ventiladores (plano medio apagado)
  for (const [x, w] of [[96, 38], [146, 24], [296, 40], [346, 26]]) {
    L.rect(x, 136, w, 16, '#3a4258'); L.rect(x, 136, w, 2, '#566078');
    for (let i = x + 4; i < x + w - 3; i += 4) L.rect(i, 141, 2, 8, '#2a3044');
  }
  L.rect(180, 144, 100, 4, '#343c52'); L.rect(180, 144, 100, 1, '#4c566e');
  // Pretil y piso mojado
  L.rect(0, 150, AN, 6, '#2c3246'); L.rect(0, 150, AN, 1, '#66728e');
  L.degradado(156, AL, ['#454c62', '#202536']);
  L.rect(0, 156, AN, 1, '#717c98');
  for (let x = 0; x < AN; x += 48) L.linea(x + (x - 240) * 0.03, 157, x + (x - 240) * 0.18, AL - 1, '#2b3042');
  for (const [x, y, w] of [[70, 168, 34], [200, 174, 46], [322, 165, 28], [420, 173, 38]]) {
    L.elipse(x, y, w, 3, '#5e6c92', 0.55); L.rect(x - w / 2, y - 1, w * 0.6, 1, '#a8b8e0', 0.6);
  }
  L.rect(303, 157, 4, 22, '#8294c8', 0.2); L.rect(424, 157, 14, 18, '#c85aa8', 0.14);
  // Lluvia (más tenue en la zona de pelea)
  for (let i = 0; i < 620; i++) {
    const x = r() * (AN + 30), y = r() * AL;
    L.linea(x, y, x - 2, y + 6, '#a9bbe0', y > 96 ? 0.14 : 0.3);
  }
  return L;
}

export const ESCENARIOS = { mercado, puerto, templo, azotea };

export function generarFondo(nombre) {
  const { ancho, alto, rgba } = ESCENARIOS[nombre]().exportar();
  return codificarPNG(ancho, alto, rgba);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(SALIDA, { recursive: true });
  for (const nombre of Object.keys(ESCENARIOS)) {
    const datos = generarFondo(nombre);
    writeFileSync(`${SALIDA}${nombre}.png`, datos);
    console.log(`assets/fondos/${nombre}.png (${datos.length} bytes)`);
  }
}
