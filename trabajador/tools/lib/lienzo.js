// Lienzo mínimo de pixel art para los fondos (480×180 lógicos, escalado ×2 al exportar).
export const AN = 480;
export const AL = 180;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

const LETRAS = {
  A: '01110 10001 10001 11111 10001 10001 10001', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111',
  L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  R: '11110 10001 10001 11110 10100 10010 10001', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
};

export function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function crearLienzo() {
  const px = new Uint8Array(AN * AL * 4).fill(255);

  function punto(x, y, color, alfa = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= AN || y >= AL) return;
    const i = (y * AN + x) * 4, c = rgb(color);
    for (let k = 0; k < 3; k++) px[i + k] = Math.round(px[i + k] * (1 - alfa) + c[k] * alfa);
  }

  function rect(x, y, w, h, color, alfa = 1) {
    for (let j = Math.round(y); j < Math.round(y + h); j++) {
      for (let i = Math.round(x); i < Math.round(x + w); i++) punto(i, j, color, alfa);
    }
  }

  // Degradado vertical con tramado entre colores consecutivos.
  function degradado(y0, y1, colores) {
    for (let y = y0; y < y1; y++) {
      const t = ((y - y0) / (y1 - y0)) * (colores.length - 1);
      const k = Math.min(colores.length - 2, Math.floor(t));
      for (let x = 0; x < AN; x++) {
        punto(x, y, colores[t - k > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? k + 1 : k]);
      }
    }
  }

  function poligono(puntos, color, alfa = 1) {
    const ys = puntos.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const cortes = [];
      puntos.forEach(([x1, y1], n) => {
        const [x2, y2] = puntos[(n + 1) % puntos.length];
        if ((y1 <= y + 0.5) !== (y2 <= y + 0.5)) cortes.push(x1 + ((y + 0.5 - y1) / (y2 - y1)) * (x2 - x1));
      });
      cortes.sort((a, b) => a - b);
      for (let n = 0; n + 1 < cortes.length; n += 2) rect(cortes[n], y, cortes[n + 1] - cortes[n], 1, color, alfa);
    }
  }

  function elipse(cx, cy, rx, ry, color, alfa = 1) {
    for (let y = -ry; y <= ry; y++) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2)));
      rect(cx - w, cy + y, w * 2 + 1, 1, color, alfa);
    }
  }

  function halo(cx, cy, radio, color, fuerza = 0.18) {
    for (const f of [1, 0.66, 0.4]) elipse(cx, cy, Math.round(radio * f), Math.round(radio * f), color, fuerza * (1.2 - f * 0.6));
  }

  function linea(x1, y1, x2, y2, color, alfa = 1, grosor = 1) {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) rect(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, grosor, grosor, color, alfa);
  }

  function texto(x, y, cadena, color, escala = 1) {
    [...cadena].forEach((letra, n) => {
      LETRAS[letra].split(' ').forEach((fila, j) => {
        [...fila].forEach((bit, i) => {
          if (bit === '1') rect(x + (n * 6 + i) * escala, y + j * escala, escala, escala, color);
        });
      });
    });
  }

  function exportar() {
    const grande = new Uint8Array(AN * 2 * AL * 2 * 4);
    for (let y = 0; y < AL * 2; y++) {
      for (let x = 0; x < AN * 2; x++) {
        const o = (Math.floor(y / 2) * AN + Math.floor(x / 2)) * 4;
        grande.set(px.subarray(o, o + 4), (y * AN * 2 + x) * 4);
      }
    }
    return { ancho: AN * 2, alto: AL * 2, rgba: grande };
  }

  return { punto, rect, degradado, poligono, elipse, halo, linea, texto, exportar };
}
