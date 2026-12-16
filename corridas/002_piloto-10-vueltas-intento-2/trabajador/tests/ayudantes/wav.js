// Lector mínimo de WAV PCM de 16 bits.
export function leerWav(buffer) {
  if (buffer.toString('latin1', 0, 4) !== 'RIFF' || buffer.toString('latin1', 8, 12) !== 'WAVE') {
    throw new Error('no es un WAV');
  }
  let formato = null;
  let datos = null;
  for (let i = 12; i + 8 <= buffer.length; ) {
    const nombre = buffer.toString('latin1', i, i + 4);
    const largo = buffer.readUInt32LE(i + 4);
    const cuerpo = buffer.subarray(i + 8, i + 8 + largo);
    if (nombre === 'fmt ') {
      formato = {
        codigo: cuerpo.readUInt16LE(0),
        canales: cuerpo.readUInt16LE(2),
        frecuencia: cuerpo.readUInt32LE(4),
        bits: cuerpo.readUInt16LE(14),
      };
    } else if (nombre === 'data') {
      if (cuerpo.length !== largo) throw new Error('WAV truncado');
      datos = cuerpo;
    }
    i += 8 + largo + (largo % 2);
  }
  if (!formato || !datos) throw new Error('WAV sin bloque fmt o data');
  if (formato.codigo !== 1 || formato.bits !== 16) throw new Error('WAV no es PCM de 16 bits');
  const muestras = new Int16Array(datos.length / 2);
  for (let i = 0; i < muestras.length; i++) muestras[i] = datos.readInt16LE(i * 2);
  return { ...formato, muestras, duracion: muestras.length / formato.canales / formato.frecuencia };
}
