// WAV PCM 16 bits mono: codificar y decodificar. Muestras en coma flotante [-1, 1].
export function codificarWAV(muestras, frecuencia = 22050) {
  const datos = muestras.length * 2;
  const b = Buffer.alloc(44 + datos);
  b.write('RIFF', 0); b.writeUInt32LE(36 + datos, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(frecuencia, 24); b.writeUInt32LE(frecuencia * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(datos, 40);
  for (let i = 0; i < muestras.length; i++) {
    const v = Math.max(-1, Math.min(1, muestras[i]));
    b.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return b;
}

export function decodificarWAV(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('No es un archivo RIFF/WAVE');
  }
  let p = 12, fmt = null, muestras = null;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4), n = b.readUInt32LE(p + 4);
    if (p + 8 + n > b.length) throw new Error(`Bloque ${id} truncado`);
    if (id === 'fmt ') {
      fmt = {
        formato: b.readUInt16LE(p + 8), canales: b.readUInt16LE(p + 10),
        frecuencia: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22),
      };
    } else if (id === 'data') {
      muestras = new Int16Array(n / 2);
      for (let i = 0; i < muestras.length; i++) muestras[i] = b.readInt16LE(p + 8 + i * 2);
    }
    p += 8 + n + (n % 2);
  }
  if (!fmt || !muestras) throw new Error('Faltan los bloques fmt o data');
  return { ...fmt, tamanoRiff: b.readUInt32LE(4), muestras };
}
