// Música y efectos con Web Audio. Ningún fallo de audio detiene ni ensucia el juego.

export const EFECTOS = Object.freeze(['golpe', 'bloqueo', 'especial', 'ko', 'menu']);
export const PISTAS = Object.freeze(['menu', 'pelea']);

const intentar = (fn) => {
  try {
    return fn();
  } catch {
    return undefined;
  }
};

export function crearAudio({
  ajustes, rutaBase = 'assets/', manifiesto = null, ventana = null,
  AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext,
  fetch = globalThis.fetch?.bind(globalThis),
} = {}) {
  let ctx = null;
  let ganancias = null; // { musica, efectos }
  let analizador = null;
  let muestras = null;
  let pedida = null; // pista que debe sonar
  let fuente = null; // fuente de música activa (como mucho una)
  let turno = 0; // invalida las cargas de pistas ya reemplazadas
  const cargas = new Map(); // ruta -> Promise<buffer|null>
  const listos = new Map(); // ruta -> buffer
  const contadores = Object.fromEntries(EFECTOS.map((n) => [n, 0]));
  let koPendiente = null; // origen del último KO que sonó, a la espera de su pareja

  const rutaDe = (tipo, nombre) => rutaBase + (manifiesto?.[tipo]?.[nombre] ?? `${tipo}/${nombre}.wav`);

  function cargar(ruta) {
    if (!cargas.has(ruta)) {
      cargas.set(ruta, (async () => {
        try {
          const respuesta = await fetch(ruta);
          if (!respuesta.ok) return null;
          const buffer = await ctx.decodeAudioData(await respuesta.arrayBuffer());
          listos.set(ruta, buffer);
          return buffer;
        } catch {
          return null;
        }
      })());
    }
    return cargas.get(ruta);
  }

  function aplicarVolumen() {
    if (!ganancias) return;
    const { musica, efectos } = ajustes.leer();
    intentar(() => {
      ganancias.musica.gain.value = musica;
      ganancias.efectos.gain.value = efectos;
    });
  }

  function reproducir(buffer, destino, bucle) {
    return intentar(() => {
      const nueva = ctx.createBufferSource();
      nueva.buffer = buffer;
      nueva.loop = bucle;
      nueva.connect(destino);
      nueva.start();
      return nueva;
    }) ?? null;
  }

  function detenerMusica() {
    const vieja = fuente;
    fuente = null;
    if (!vieja) return;
    intentar(() => vieja.stop());
    intentar(() => vieja.disconnect());
  }

  async function arrancarMusica() {
    const mio = ++turno;
    detenerMusica();
    if (!ctx || !pedida) return;
    const buffer = await cargar(rutaDe('musica', pedida));
    if (mio !== turno || !buffer) return;
    fuente = reproducir(buffer, ganancias.musica, true);
  }

  function crearGrafo() {
    const nuevo = new AudioContext();
    const maestro = nuevo.createGain();
    analizador = nuevo.createAnalyser();
    maestro.connect(analizador);
    analizador.connect(nuevo.destination);
    ganancias = { musica: nuevo.createGain(), efectos: nuevo.createGain() };
    ganancias.musica.connect(maestro);
    ganancias.efectos.connect(maestro);
    muestras = new Float32Array(analizador.fftSize);
    ctx = nuevo;
  }

  /** Debe llamarse desde un gesto del usuario (keydown o pointerdown). */
  function desbloquear() {
    if (!ctx) {
      intentar(crearGrafo);
      if (!ctx) return;
      aplicarVolumen();
      for (const nombre of EFECTOS) cargar(rutaDe('sfx', nombre));
      arrancarMusica();
    }
    if (ctx.state === 'suspended') intentar(() => ctx.resume()?.catch(() => {}));
  }

  function efecto(nombre) {
    if (!ctx || !EFECTOS.includes(nombre)) return;
    contadores[nombre] += 1;
    const ruta = rutaDe('sfx', nombre);
    if (listos.has(ruta)) reproducir(listos.get(ruta), ganancias.efectos, false);
    else cargar(ruta).then((buffer) => buffer && reproducir(buffer, ganancias.efectos, false));
  }

  // Cada KO llega dos veces: de combate (con `jugador`) y de rounds (con `ganador`),
  // en la misma tanda o en tandas distintas. Suena una sola vez.
  function procesarEventos(eventos = []) {
    const origenes = new Set();
    for (const e of eventos) {
      if (e.tipo === 'golpe' || e.tipo === 'bloqueo' || e.tipo === 'especial') efecto(e.tipo);
      else if (e.tipo === 'ko') origenes.add('ganador' in e ? 'rounds' : 'combate');
      else if (e.tipo === 'round_inicio') koPendiente = null;
    }
    if (origenes.size === 0) return;
    const [origen] = origenes;
    if (origenes.size === 1 && koPendiente && koPendiente !== origen) {
      koPendiente = null;
      return;
    }
    koPendiente = origenes.size === 1 ? origen : null;
    efecto('ko');
  }

  ajustes.alCambiar(aplicarVolumen);
  ventana?.addEventListener('keydown', desbloquear);
  ventana?.addEventListener('pointerdown', desbloquear);

  return {
    desbloquear,
    efecto,
    procesarEventos,
    /** 'menu' | 'pelea' | null. Antes de desbloquear solo se recuerda. */
    musica(nombre) {
      const nueva = PISTAS.includes(nombre) ? nombre : null;
      if (nueva === pedida) return;
      pedida = nueva;
      arrancarMusica();
    },
    estado() {
      const { musica, efectos } = ajustes.leer();
      return {
        desbloqueado: ctx !== null,
        musica: pedida,
        fuentesMusica: fuente ? 1 : 0,
        contadores: { ...contadores },
        volumen: { musica, efectos },
      };
    },
    /** RMS de la salida maestra (para pruebas). */
    nivel() {
      if (!analizador) return 0;
      return intentar(() => {
        analizador.getFloatTimeDomainData(muestras);
        return Math.sqrt(muestras.reduce((suma, v) => suma + v * v, 0) / muestras.length);
      }) ?? 0;
    },
  };
}
