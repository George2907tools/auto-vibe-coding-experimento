// Lector/escritor WAV PCM de 16 bit (sin dependencias). Lo usan el generador, el validador y las pruebas.

/** { sampleRate, channels: Float64Array[] en [-1,1] } -> Buffer WAV PCM 16 bit. */
export function encodeWAV({ sampleRate, channels }) {
  const nc = channels.length, n = channels[0].length, datos = n * nc * 2;
  const b = Buffer.alloc(44 + datos);
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + datos, 4); b.write('WAVE', 8, 'latin1');
  b.write('fmt ', 12, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(nc, 22);
  b.writeUInt32LE(sampleRate, 24); b.writeUInt32LE(sampleRate * nc * 2, 28); b.writeUInt16LE(nc * 2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36, 'latin1'); b.writeUInt32LE(datos, 40);
  let p = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < nc; c++) {
      b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(channels[c][i] * 32767))), p);
      p += 2;
    }
  }
  return b;
}

/** Buffer WAV -> { sampleRate, numChannels, bits, channels: Float64Array[], duracion }. Lanza Error si no es valido. */
export function decodeWAV(b) {
  if (b.length < 12 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') throw new Error('WAV: no es RIFF/WAVE');
  if (b.readUInt32LE(4) + 8 !== b.length) throw new Error('WAV: tamano RIFF incoherente (archivo truncado o con basura)');
  let fmt = null, datos = null;
  for (let p = 12; p + 8 <= b.length;) {
    const id = b.toString('latin1', p, p + 4), len = b.readUInt32LE(p + 4);
    if (p + 8 + len > b.length) throw new Error(`WAV: bloque '${id}' truncado`);
    if (id === 'fmt ' && len >= 16) {
      fmt = { formato: b.readUInt16LE(p + 8), nc: b.readUInt16LE(p + 10), sr: b.readUInt32LE(p + 12), align: b.readUInt16LE(p + 20), bits: b.readUInt16LE(p + 22) };
    } else if (id === 'data') datos = b.subarray(p + 8, p + 8 + len);
    p += 8 + len + (len & 1);
  }
  if (!fmt || !datos) throw new Error('WAV: falta el bloque fmt o data');
  if (fmt.formato !== 1 || fmt.bits !== 16) throw new Error(`WAV: solo PCM 16 bit (formato ${fmt.formato}, ${fmt.bits} bit)`);
  if (fmt.nc < 1 || fmt.nc > 2 || !fmt.sr || fmt.align !== fmt.nc * 2 || datos.length % fmt.align !== 0) throw new Error('WAV: cabecera incoherente');
  const n = datos.length / fmt.align;
  const channels = Array.from({ length: fmt.nc }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let c = 0; c < fmt.nc; c++) channels[c][i] = datos.readInt16LE((i * fmt.nc + c) * 2) / 32767;
  return { sampleRate: fmt.sr, numChannels: fmt.nc, bits: fmt.bits, channels, duracion: n / fmt.sr };
}
