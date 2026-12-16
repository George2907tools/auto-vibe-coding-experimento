import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, raiz } from './helpers.js';
import { decodeWAV } from '../../scripts/gen/wav.js';

test('audio: Chrome decodifica todos los WAV con decodeAudioData sin errores de consola ni de red', async () => {
  const srv = await iniciarServidor();
  try {
    const r = await ejecutarPy('assets_audio.py', [srv.url]);
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));
    const m = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/manifest.json'), 'utf8')).audio;
    const esperados = [...Object.entries(m.sfx).map(([id, d]) => [`sfx/${id}`, d]), ...Object.entries(m.music).map(([id, d]) => [`music/${id}`, d])];
    assert.equal(esperados.length, 11);
    assert.deepEqual(Object.keys(r.audios).sort(), esperados.map(([k]) => k).sort());
    for (const [k, d] of esperados) {
      const w = decodeWAV(fs.readFileSync(path.join(raiz, 'assets', d.file)));
      const a = r.audios[k];
      assert.deepEqual([a.canales, a.frecuencia, a.muestras], [1, 22050, w.channels[0].length], k);
      assert.ok(a.pico > 0.2 && a.pico < 1, `${k}: pico ${a.pico}`);
    }
  } finally {
    await srv.cerrar();
  }
});
