// Decodificador PNG mínimo para las pruebas: 8 bits sin entrelazado, tipos de color
// 0 (gris), 2 (RGB), 3 (indexado, con tRNS), 4 (gris+alfa) y 6 (RGBA). Devuelve RGBA.
import { inflateSync } from 'node:zlib';

const FIRMA = '89504e470d0a1a0a';
const CANALES = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

export function leerPng(buffer) {
  if (buffer.subarray(0, 8).toString('hex') !== FIRMA) throw new Error('no es un PNG');
  let ancho = 0;
  let alto = 0;
  let tipo = 0;
  let paleta = null;
  let transparencia = null;
  const idat = [];
  for (let i = 8; i < buffer.length; ) {
    const largo = buffer.readUInt32BE(i);
    const nombre = buffer.toString('latin1', i + 4, i + 8);
    const datos = buffer.subarray(i + 8, i + 8 + largo);
    if (nombre === 'IHDR') {
      ancho = datos.readUInt32BE(0);
      alto = datos.readUInt32BE(4);
      tipo = datos[9];
      if (datos[8] !== 8 || datos[12] !== 0 || !(tipo in CANALES)) {
        throw new Error(`PNG no soportado: bits ${datos[8]}, color ${tipo}, entrelazado ${datos[12]}`);
      }
    } else if (nombre === 'PLTE') paleta = datos;
    else if (nombre === 'tRNS') transparencia = datos;
    else if (nombre === 'IDAT') idat.push(datos);
    else if (nombre === 'IEND') break;
    i += 12 + largo;
  }
  const n = CANALES[tipo];
  const paso = ancho * n;
  const crudo = inflateSync(Buffer.concat(idat));
  if (crudo.length !== alto * (paso + 1)) throw new Error('PNG truncado');
  const lineas = Buffer.alloc(alto * paso);
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (paso + 1)];
    if (filtro > 4) throw new Error(`filtro PNG desconocido: ${filtro}`);
    const origen = y * (paso + 1) + 1;
    const fila = y * paso;
    for (let x = 0; x < paso; x++) {
      const a = x >= n ? lineas[fila + x - n] : 0;
      const b = y > 0 ? lineas[fila - paso + x] : 0;
      const c = x >= n && y > 0 ? lineas[fila - paso + x - n] : 0;
      let pred = 0;
      if (filtro === 1) pred = a;
      else if (filtro === 2) pred = b;
      else if (filtro === 3) pred = (a + b) >> 1;
      else if (filtro === 4) pred = paeth(a, b, c);
      lineas[fila + x] = (crudo[origen + x] + pred) & 255;
    }
  }
  const rgba = Buffer.alloc(ancho * alto * 4);
  for (let p = 0; p < ancho * alto; p++) {
    const s = p * n;
    const d = p * 4;
    if (tipo === 6) lineas.copy(rgba, d, s, s + 4);
    else if (tipo === 2) {
      lineas.copy(rgba, d, s, s + 3);
      rgba[d + 3] = 255;
    } else if (tipo === 3) {
      const k = lineas[s];
      paleta.copy(rgba, d, k * 3, k * 3 + 3);
      rgba[d + 3] = transparencia?.[k] ?? 255;
    } else {
      rgba.fill(lineas[s], d, d + 3);
      rgba[d + 3] = tipo === 4 ? lineas[s + 1] : 255;
    }
  }
  return { ancho, alto, rgba };
}

// Caja [x, y, w, h] de los píxeles con alfa > 0 dentro de una región, relativa a ella.
export function cajaOpaca(imagen, rx, ry, rw, rh) {
  let x0 = rw;
  let y0 = rh;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      if (imagen.rgba[((ry + y) * imagen.ancho + rx + x) * 4 + 3] === 0) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
