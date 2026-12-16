// Codificador y decodificador PNG mínimos (RGBA 8 bits) sobre node:zlib.
import zlib from 'node:zlib';

const FIRMA = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function bloque(tipo, datos) {
  const cabeza = Buffer.alloc(8);
  cabeza.writeUInt32BE(datos.length, 0);
  cabeza.write(tipo, 4, 'ascii');
  const cola = Buffer.alloc(4);
  cola.writeUInt32BE(zlib.crc32(datos, zlib.crc32(cabeza.subarray(4))) >>> 0, 0);
  return Buffer.concat([cabeza, datos, cola]);
}

/** rgba: Uint8Array de ancho*alto*4. Devuelve un Buffer PNG. */
export function codificarPNG(ancho, alto, rgba) {
  if (rgba.length !== ancho * alto * 4) throw new Error('rgba no coincide con ancho*alto*4');
  const fila = ancho * 4;
  const crudo = Buffer.alloc((fila + 1) * alto);
  // Filtro 2 (Up): comprime bien imágenes con filas repetidas.
  for (let y = 0; y < alto; y++) {
    const d = y * (fila + 1);
    crudo[d] = 2;
    for (let x = 0; x < fila; x++) {
      const arriba = y ? rgba[(y - 1) * fila + x] : 0;
      crudo[d + 1 + x] = (rgba[y * fila + x] - arriba) & 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    FIRMA, bloque('IHDR', ihdr),
    bloque('IDAT', zlib.deflateSync(crudo, { level: 9 })),
    bloque('IEND', Buffer.alloc(0)),
  ]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** Decodifica PNG RGBA de 8 bits sin entrelazado (filtros 0 a 4). */
export function decodificarPNG(buffer) {
  if (!buffer.subarray(0, 8).equals(FIRMA)) throw new Error('No es un PNG');
  let ancho = 0, alto = 0;
  const idat = [];
  for (let p = 8; p < buffer.length;) {
    const largo = buffer.readUInt32BE(p);
    const tipo = buffer.toString('ascii', p + 4, p + 8);
    const datos = buffer.subarray(p + 8, p + 8 + largo);
    if (tipo === 'IHDR') {
      ancho = datos.readUInt32BE(0);
      alto = datos.readUInt32BE(4);
      if (datos[8] !== 8 || datos[9] !== 6 || datos[12] !== 0) throw new Error('Solo RGBA 8 bits sin entrelazado');
    } else if (tipo === 'IDAT') idat.push(datos);
    else if (tipo === 'IEND') break;
    p += 12 + largo;
  }
  const crudo = zlib.inflateSync(Buffer.concat(idat));
  const fila = ancho * 4;
  const rgba = new Uint8Array(fila * alto);
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (fila + 1)];
    for (let x = 0; x < fila; x++) {
      const v = crudo[y * (fila + 1) + 1 + x];
      const a = x >= 4 ? rgba[y * fila + x - 4] : 0;
      const b = y ? rgba[(y - 1) * fila + x] : 0;
      const c = y && x >= 4 ? rgba[(y - 1) * fila + x - 4] : 0;
      let pred;
      if (filtro === 0) pred = 0;
      else if (filtro === 1) pred = a;
      else if (filtro === 2) pred = b;
      else if (filtro === 3) pred = (a + b) >> 1;
      else if (filtro === 4) pred = paeth(a, b, c);
      else throw new Error(`Filtro PNG desconocido: ${filtro}`);
      rgba[y * fila + x] = (v + pred) & 255;
    }
  }
  return { ancho, alto, rgba };
}
