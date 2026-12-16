import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAudio } from '../src/audio/audio.js';
import { crearAjustes } from '../src/motor/ajustes.js';

function simular({ fetchFalla = false } = {}) {
  const fuentes = [];
  const ganancias = [];
  const esperas = []; // cargas pendientes: se resuelven a mano
  const nodo = () => ({ connect() {}, disconnect() {} });
  class Contexto {
    constructor() { this.state = 'running'; this.destination = nodo(); }
    createGain() { const g = { ...nodo(), gain: { value: 1 } }; ganancias.push(g); return g; }
    createAnalyser() { return { ...nodo(), fftSize: 4, getFloatTimeDomainData: (d) => d.fill(0.5) }; }
    createBufferSource() {
      const f = { ...nodo(), activa: false, start() { this.activa = true; }, stop() { this.activa = false; } };
      fuentes.push(f);
      return f;
    }
    async decodeAudioData(datos) { return datos; }
  }
  const fetch = (ruta) => (fetchFalla ? Promise.reject(new Error('sin red'))
    : new Promise((resolver) => esperas.push(() => resolver({ ok: true, arrayBuffer: async () => ruta }))));
  const ajustes = crearAjustes(null);
  const audio = crearAudio({ ajustes, AudioContext: Contexto, fetch });
  const completar = async () => {
    esperas.splice(0).forEach((r) => r());
    await new Promise((r) => setImmediate(r));
  };
  const musicas = () => fuentes.filter((f) => f.loop && f.activa).map((f) => f.buffer);
  return { audio, ajustes, fuentes, ganancias, completar, musicas };
}

test('música: en bucle, una sola aunque las cargas compitan', async () => {
  const { audio, completar, musicas } = simular();
  audio.musica('menu');
  assert.equal(audio.estado().desbloqueado, false);
  audio.desbloquear();
  audio.musica('pelea');
  await completar();
  assert.deepEqual(musicas(), ['assets/musica/pelea.wav']);
  audio.musica('pelea');
  audio.musica('menu');
  await completar();
  assert.deepEqual(musicas(), ['assets/musica/menu.wav']);
  assert.equal(audio.estado().fuentesMusica, 1);
  audio.musica(null);
  assert.deepEqual(musicas(), []);
  assert.equal(audio.estado().fuentesMusica, 0);
});

test('efectos: una vez por llamada y KO una sola vez', async () => {
  const { audio, completar, fuentes } = simular();
  audio.efecto('golpe');
  audio.desbloquear();
  await completar();
  audio.procesarEventos([{ tipo: 'golpe' }, { tipo: 'bloqueo' }, { tipo: 'especial' }]);
  audio.procesarEventos([{ tipo: 'ko', jugador: 1 }, { tipo: 'ko', ganador: 0 }]);
  audio.procesarEventos([{ tipo: 'round_inicio' }]);
  audio.procesarEventos([{ tipo: 'ko', jugador: 1 }]);
  audio.procesarEventos([{ tipo: 'ko', ganador: 0 }]);
  audio.procesarEventos([{ tipo: 'ko', jugador: 0 }, { tipo: 'ko', jugador: 1 }]);
  assert.deepEqual(audio.estado().contadores, { golpe: 1, bloqueo: 1, especial: 1, ko: 3, menu: 0 });
  assert.equal(fuentes.length, 6);
});

test('volumen separado, 0 silencia y sigue a los ajustes', () => {
  const { audio, ajustes, ganancias } = simular();
  ajustes.cambiar({ musica: 0.3 });
  audio.desbloquear();
  const [, musica, efectos] = ganancias;
  assert.equal(musica.gain.value, 0.3);
  ajustes.cambiar({ musica: 0, efectos: 0.5 });
  assert.deepEqual([musica.gain.value, efectos.gain.value], [0, 0.5]);
  assert.equal(audio.nivel(), 0.5);
});

test('los fallos de audio se ignoran', async (t) => {
  const errores = t.mock.method(console, 'error');
  const { audio, completar } = simular({ fetchFalla: true });
  audio.desbloquear();
  audio.musica('menu');
  audio.efecto('ko');
  await completar();
  const sinSoporte = crearAudio({ ajustes: crearAjustes(null), AudioContext: undefined });
  sinSoporte.desbloquear();
  sinSoporte.musica('menu');
  sinSoporte.efecto('golpe');
  assert.equal(sinSoporte.nivel(), 0);
  assert.equal(audio.estado().fuentesMusica, 0);
  assert.equal(errores.mock.callCount(), 0);
});
