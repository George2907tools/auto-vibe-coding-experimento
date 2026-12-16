// Encoder/decoder PNG propio (solo node:zlib). Determinista: filtro 0 fijo y nivel de compresion fijo.
import zlib from 'node:zlib';

const FIRMA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const TABLA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** CRC32 (polinomio PNG/zlib) de un Buffer o Uint8Array. */
export function crc32(buf, previo = 0) {
  let c = (previo ^ 0xffffffff) >>> 0;
  for (let i = 0; i < buf.length; i++) c = TABLA_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(tipo, datos) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([len, cuerpo, crc]);
}

/** Codifica una imagen RGBA 8 bit. `data` es Uint8Array/Buffer de width*height*4 bytes. */
export function encodePNG({ width, height, data }) {
  if (data.length !== width * height * 4) throw new Error(`encodePNG: datos (${data.length}) no coinciden con ${width}x${height}x4`);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // profundidad
  ihdr[9] = 6; // RGBA
  const fila = width * 4;
  const crudo = Buffer.alloc((fila + 1) * height);
  for (let y = 0; y < height; y++) {
    crudo[y * (fila + 1)] = 0; // filtro None
    Buffer.from(data.buffer, data.byteOffset + y * fila, fila).copy(crudo, y * (fila + 1) + 1);
  }
  const idat = zlib.deflateSync(crudo, { level: 9, memLevel: 9 });
  return Buffer.concat([FIRMA, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/** Recorre los chunks verificando firma y CRC. Lanza Error si algo es invalido. */
function* chunks(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(FIRMA)) throw new Error('PNG: firma invalida');
  let pos = 8;
  while (pos < buf.length) {
    if (pos + 12 > buf.length) throw new Error('PNG: chunk truncado');
    const len = buf.readUInt32BE(pos);
    const tipo = buf.toString('latin1', pos + 4, pos + 8);
    if (pos + 12 + len > buf.length) throw new Error(`PNG: chunk ${tipo} truncado`);
    const cuerpo = buf.subarray(pos + 8, pos + 8 + len);
    const crcLeido = buf.readUInt32BE(pos + 8 + len);
    const crcCalc = crc32(buf.subarray(pos + 4, pos + 8 + len));
    if (crcLeido !== crcCalc) throw new Error(`PNG: CRC invalido en chunk ${tipo}`);
    yield { tipo, cuerpo };
    pos += 12 + len;
    if (tipo === 'IEND') return;
  }
}

/** Lee solo ancho/alto/tipo de color de la cabecera IHDR (valida su CRC). */
export function readIHDR(buf) {
  for (const c of chunks(buf)) {
    if (c.tipo !== 'IHDR') break;
    return { width: c.cuerpo.readUInt32BE(0), height: c.cuerpo.readUInt32BE(4), depth: c.cuerpo[8], colorType: c.cuerpo[9] };
  }
  throw new Error('PNG: falta IHDR');
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** Decodifica PNG 8 bit RGBA o RGB (sin entrelazado). Devuelve { width, height, data: Uint8Array RGBA }. */
export function decodePNG(buf) {
  let ihdr = null;
  const idats = [];
  for (const c of chunks(buf)) {
    if (c.tipo === 'IHDR') {
      ihdr = { width: c.cuerpo.readUInt32BE(0), height: c.cuerpo.readUInt32BE(4), depth: c.cuerpo[8], colorType: c.cuerpo[9], interlace: c.cuerpo[12] };
    } else if (c.tipo === 'IDAT') idats.push(c.cuerpo);
  }
  if (!ihdr) throw new Error('PNG: falta IHDR');
  if (ihdr.depth !== 8 || (ihdr.colorType !== 6 && ihdr.colorType !== 2) || ihdr.interlace !== 0) {
    throw new Error(`PNG: formato no soportado (depth ${ihdr.depth}, color ${ihdr.colorType}, interlace ${ihdr.interlace})`);
  }
  const bpp = ihdr.colorType === 6 ? 4 : 3;
  const { width, height } = ihdr;
  const crudo = zlib.inflateSync(Buffer.concat(idats));
  const fila = width * bpp;
  if (crudo.length !== (fila + 1) * height) throw new Error('PNG: tamano de datos inesperado');
  const px = new Uint8Array(fila * height);
  for (let y = 0; y < height; y++) {
    const f = crudo[y * (fila + 1)];
    const src = y * (fila + 1) + 1;
    const dst = y * fila;
    for (let i = 0; i < fila; i++) {
      const x = crudo[src + i];
      const a = i >= bpp ? px[dst + i - bpp] : 0;
      const b = y > 0 ? px[dst - fila + i] : 0;
      const c = i >= bpp && y > 0 ? px[dst - fila + i - bpp] : 0;
      let v;
      switch (f) {
        case 0: v = x; break;
        case 1: v = x + a; break;
        case 2: v = x + b; break;
        case 3: v = x + ((a + b) >> 1); break;
        case 4: v = x + paeth(a, b, c); break;
        default: throw new Error(`PNG: filtro ${f} desconocido`);
      }
      px[dst + i] = v & 0xff;
    }
  }
  if (bpp === 4) return { width, height, data: px };
  const data = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < px.length; i += 3, j += 4) { data[j] = px[i]; data[j + 1] = px[i + 1]; data[j + 2] = px[i + 2]; data[j + 3] = 255; }
  return { width, height, data };
}
