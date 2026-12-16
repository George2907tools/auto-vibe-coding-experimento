import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodePNG, decodePNG, readIHDR, crc32 } from '../scripts/gen/png.js';

function imagenAleatoria(w, h, semilla = 7) {
  const data = new Uint8Array(w * h * 4);
  let s = semilla;
  for (let i = 0; i < data.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; data[i] = (s >> 16) & 0xff; }
  return { width: w, height: h, data };
}

test('crc32 coincide con el vector estandar "123456789" = 0xCBF43926', () => {
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
  assert.equal(crc32(Buffer.alloc(0)), 0);
});

test('ida y vuelta sin perdida (RGBA aleatorio con alfa)', () => {
  const img = imagenAleatoria(37, 23);
  const buf = encodePNG(img);
  const dec = decodePNG(buf);
  assert.equal(dec.width, 37);
  assert.equal(dec.height, 23);
  assert.deepEqual(Buffer.from(dec.data), Buffer.from(img.data));
});

test('readIHDR devuelve dimensiones y formato', () => {
  const h = readIHDR(encodePNG(imagenAleatoria(160, 128)));
  assert.deepEqual(h, { width: 160, height: 128, depth: 8, colorType: 6 });
});

test('el encoder es determinista', () => {
  const a = encodePNG(imagenAleatoria(64, 64));
  const b = encodePNG(imagenAleatoria(64, 64));
  assert.ok(a.equals(b));
});

test('CRC correcto: cada chunk lleva el CRC de tipo+datos', () => {
  const buf = encodePNG(imagenAleatoria(8, 8));
  let pos = 8, n = 0;
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const crc = buf.readUInt32BE(pos + 8 + len);
    assert.equal(crc, crc32(buf.subarray(pos + 4, pos + 8 + len)), `chunk ${buf.toString('latin1', pos + 4, pos + 8)}`);
    pos += 12 + len; n++;
  }
  assert.equal(n, 3); // IHDR, IDAT, IEND
});

test('un CRC corrupto se detecta al decodificar', () => {
  const buf = Buffer.from(encodePNG(imagenAleatoria(8, 8)));
  buf[buf.length - 20] ^= 0xff; // dentro del IDAT
  assert.throws(() => decodePNG(buf), /CRC invalido/);
  const ihdr = Buffer.from(encodePNG(imagenAleatoria(8, 8)));
  ihdr[20] ^= 0x01; // dentro del IHDR
  assert.throws(() => readIHDR(ihdr), /CRC invalido/);
});

test('firma invalida y datos truncados se rechazan', () => {
  const buf = Buffer.from(encodePNG(imagenAleatoria(8, 8)));
  const mala = Buffer.from(buf); mala[0] = 0;
  assert.throws(() => decodePNG(mala), /firma invalida/);
  assert.throws(() => decodePNG(buf.subarray(0, buf.length - 5)), /truncado|CRC/);
});

test('el decoder soporta los filtros PNG Sub y Up de otros encoders', async () => {
  // construye a mano un PNG 2x2 RGBA con un filtro distinto por fila y comprueba la reconstruccion
  const zlib = await import('node:zlib');
  const filas = [
    [1, [10, 20, 30, 255, 1, 1, 1, 0]],       // Sub: segundo pixel = primero + delta
    [2, [5, 5, 5, 0, 2, 2, 2, 1]],            // Up
  ];
  const crudo = Buffer.concat(filas.map(([f, d]) => Buffer.from([f, ...d])));
  const idat = zlib.deflateSync(crudo);
  const trozo = (tipo, datos) => {
    const l = Buffer.alloc(4); l.writeUInt32BE(datos.length);
    const cuerpo = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc32(cuerpo));
    return Buffer.concat([l, cuerpo, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(2, 0); ihdr.writeUInt32BE(2, 4); ihdr[8] = 8; ihdr[9] = 6;
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), trozo('IHDR', ihdr), trozo('IDAT', idat), trozo('IEND', Buffer.alloc(0))]);
  const dec = decodePNG(png);
  assert.deepEqual([...dec.data.subarray(0, 8)], [10, 20, 30, 255, 11, 21, 31, 255]);
  assert.deepEqual([...dec.data.subarray(8, 16)], [15, 25, 35, 255, 13, 23, 33, 0]);
});
