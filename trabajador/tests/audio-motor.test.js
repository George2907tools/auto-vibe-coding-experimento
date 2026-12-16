import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAudio, curvaLimitador } from '../src/audio/audio.js';

const esperar = () => new Promise((r) => setTimeout(r, 0));

function montar({ almacen, cargar, decodificar } = {}) {
  const c = { contextos: 0, fuentes: [], ganancias: [], urls: [], cerrado: false, reanudado: 0 };
  const datos = new Map();
  const memoria = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
  const objetivo = new EventTarget();
  const crearContexto = () => {
    c.contextos += 1;
    return {
      state: 'suspended',
      destination: {},
      resume() { c.reanudado += 1; this.state = 'running'; return Promise.resolve(); },
      close() { c.cerrado = true; return Promise.resolve(); },
      createGain() {
        const g = { gain: { value: 1 }, connect() {} };
        c.ganancias.push(g);
        return g;
      },
      createBufferSource() {
        const f = {
          iniciada: false, parada: false,
          connect(destino) { this.destino = destino; }, disconnect() {},
          start() { this.iniciada = true; }, stop() { this.parada = true; },
        };
        c.fuentes.push(f);
        return f;
      },
      decodeAudioData: decodificar ?? (async (bytes) => bytes),
    };
  };
  const audio = crearAudio({
    almacen: almacen ?? memoria, objetivo, crearContexto,
    cargar: async (url) => { c.urls.push(url); return cargar ? cargar(url) : url; },
  });
  const gesto = async (tipo = 'keydown') => { objetivo.dispatchEvent(new Event(tipo)); await esperar(); };
  const sonando = () => c.fuentes.filter((f) => f.loop && f.iniciada && !f.parada);
  return { audio, c, datos, memoria, gesto, sonando };
}

/** Captura console.warn/error durante `fn`. */
async function consola(fn) {
  const { warn, error } = console;
  const salida = { warn: 0, error: 0 };
  console.warn = () => { salida.warn += 1; };
  console.error = () => { salida.error += 1; };
  try { await fn(); } finally { Object.assign(console, { warn, error }); }
  return salida;
}

test('no crea contexto ni carga nada antes del primer gesto', async () => {
  const { audio, c } = montar();
  audio.musica('menu');
  audio.eventos([{ tipo: 'golpe' }]);
  audio.volumen('musica', 0.3);
  await esperar();
  assert.equal(c.contextos, 0);
  assert.equal(c.urls.length, 0);
  assert.equal(audio.estado().activo, false);
  assert.equal(audio.estado().musica, 'menu');
});

test('el gesto crea un solo contexto y arranca la música recordada en bucle', async () => {
  for (const tipo of ['keydown', 'pointerdown']) {
    const { audio, c, gesto, sonando } = montar();
    audio.musica('menu');
    await gesto(tipo);
    await gesto(tipo);
    assert.equal(c.contextos, 1);
    assert.equal(c.reanudado, 1);
    assert.equal(sonando().length, 1);
    assert.equal(sonando()[0].buffer, 'assets/audio/musica_menu.wav');
    assert.equal(audio.estado().activo, true);
    assert.equal(audio.estado().fuentesMusica, 1);
  }
});

test('cambiar de pista para la anterior; repetirla no reinicia; null calla', async () => {
  const { audio, c, gesto, sonando } = montar();
  await gesto();
  audio.musica('menu');
  await esperar();
  audio.musica('menu');
  await esperar();
  assert.equal(c.fuentes.length, 1);
  audio.musica('pelea');
  await esperar();
  assert.equal(sonando().length, 1);
  assert.equal(sonando()[0].buffer, 'assets/audio/musica_pelea.wav');
  audio.musica(null);
  assert.equal(sonando().length, 0);
  assert.equal(audio.estado().fuentesMusica, 0);
});

test('cambios de pista durante la carga no dejan dos músicas', async () => {
  const pendientes = [];
  const { audio, gesto, sonando } = montar({
    cargar: (url) => url.includes('musica')
      ? new Promise((r) => pendientes.push(() => r(url))) : url,
  });
  await gesto();
  audio.musica('menu');
  audio.musica('pelea');
  audio.musica('menu');
  audio.musica('pelea');
  await esperar();
  for (const liberar of pendientes.reverse()) { liberar(); await esperar(); }
  assert.equal(sonando().length, 1);
  assert.equal(sonando()[0].buffer, 'assets/audio/musica_pelea.wav');
  assert.equal(audio.estado().fuentesMusica, 1);
});

test('efectos por evento, sin duplicados en el lote y por el bus de efectos', async () => {
  const { audio, c, gesto } = montar();
  await gesto();
  audio.eventos([
    { tipo: 'golpe' }, { tipo: 'golpe' }, { tipo: 'bloqueo' }, { tipo: 'especial' },
    { tipo: 'ko' }, { tipo: 'menu' }, { tipo: 'round' }, { tipo: 'toString' },
  ]);
  await esperar();
  audio.eventos([{ tipo: 'golpe' }]);
  await esperar();
  assert.deepEqual(audio.estado().reproducidos, { golpe: 2, bloqueo: 1, especial: 1, ko: 1, menu: 1 });
  assert.equal(c.fuentes.length, 6);
  assert.ok(c.fuentes.every((f) => f.destino === c.ganancias[1] && !f.loop));
  assert.ok(c.urls.every((u) => /^assets\/audio\/\w+\.wav$/.test(u)));
});

test('volumen independiente por bus, limitado y persistente', async () => {
  const uno = montar();
  uno.audio.volumen('musica', 0.25);
  await uno.gesto();
  assert.equal(uno.c.ganancias[0].gain.value, 0.25);
  uno.audio.volumen('efectos', 5);
  uno.audio.volumen('otro', 0.1);
  uno.audio.volumen('musica', NaN);
  assert.equal(uno.c.ganancias[1].gain.value, 1);
  assert.equal(uno.audio.leerVolumen('musica'), 0.25);
  assert.deepEqual(JSON.parse(uno.datos.get('rudos.audio.v1')), { musica: 0.25, efectos: 1 });
  const dos = montar({ almacen: uno.memoria });
  assert.deepEqual(dos.audio.estado().volumen, { musica: 0.25, efectos: 1 });
});

test('tolera datos corruptos y un almacén que lanza', () => {
  for (const texto of ['{mal', 'null', '7', '{"musica":"x","efectos":null}']) {
    const { audio } = montar({ almacen: { getItem: () => texto, setItem() {} } });
    assert.deepEqual(audio.estado().volumen, { musica: 0.6, efectos: 0.8 });
  }
  const lanza = () => { throw new Error('bloqueado'); };
  const { audio } = montar({ almacen: { getItem: lanza, setItem: lanza } });
  audio.volumen('efectos', 0.5);
  assert.equal(audio.leerVolumen('efectos'), 0.5);
});

test('fallos de fetch o decode: silencio, un solo warn y ningún error', async () => {
  const falla = async () => { throw new Error('roto'); };
  for (const opciones of [{ cargar: falla }, { decodificar: falla }]) {
    const salida = await consola(async () => {
      const { audio, c, gesto } = montar(opciones);
      audio.musica('menu');
      await gesto();
      audio.eventos([{ tipo: 'golpe' }, { tipo: 'ko' }]);
      audio.musica('pelea');
      await esperar();
      assert.equal(c.fuentes.length, 0);
    });
    assert.deepEqual(salida, { warn: 1, error: 0 });
  }
});

test('destruir para la música, cierra el contexto y deja de escuchar', async () => {
  const { audio, c, gesto, sonando } = montar();
  audio.musica('menu');
  await gesto();
  audio.destruir();
  await gesto();
  audio.musica('pelea');
  audio.eventos([{ tipo: 'golpe' }]);
  await esperar();
  assert.equal(sonando().length, 0);
  assert.equal(c.fuentes.length, 1);
  assert.equal(c.cerrado, true);
  assert.equal(audio.estado().activo, false);

  const previo = montar();
  previo.audio.destruir();
  await previo.gesto();
  assert.equal(previo.c.contextos, 0);
});

test('atenuar baja la música sin reiniciarla ni tocar el volumen guardado', async () => {
  const { audio, c, gesto, sonando, datos } = montar();
  audio.musica('pelea');
  await gesto();
  const [musica, efectos] = c.ganancias;
  audio.atenuarMusica(true);
  audio.atenuarMusica(true);
  assert.ok(musica.gain.value < 0.6 * 0.5);
  assert.equal(efectos.gain.value, 0.8);
  assert.equal(audio.leerVolumen('musica'), 0.6);
  assert.equal(datos.size, 0);
  audio.volumen('musica', 1); // ajustar en pausa conserva la atenuación
  assert.ok(musica.gain.value < 0.5);
  audio.atenuarMusica(false);
  assert.equal(musica.gain.value, 1);
  assert.equal(c.fuentes.length, 1);
  assert.equal(sonando().length, 1);
  audio.atenuarMusica(true);
  audio.musica('menu'); // otra pista: la atenuación no se hereda
  assert.equal(musica.gain.value, 1);
  assert.equal(audio.estado().atenuada, false);
});

test('BUG-016: el limitador nunca pasa de 1.0 y no toca un efecto solo', () => {
  const curva = curvaLimitador();
  assert.ok(curva.every((v) => Math.abs(v) <= 0.99 + 1e-6));
  // La entrada va de -4 a 4: un efecto a volumen máximo (pico 0,9) sale igual.
  for (let i = 0; i < curva.length; i++) {
    const u = ((2 * i) / (curva.length - 1) - 1) * 4;
    if (Math.abs(u) <= 0.9) assert.ok(Math.abs(curva[i] - u) < 1e-6);
    if (i) assert.ok(curva[i] >= curva[i - 1]);
  }
});
