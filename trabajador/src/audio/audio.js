// Audio del juego sobre WebAudio: buses 'musica' y 'efectos', música en bucle y efectos por evento.
// Sin gesto del usuario no se crea el AudioContext; cualquier fallo deja el juego en silencio.

const CLAVE = 'rudos.audio.v1';
const EFECTOS = ['golpe', 'bloqueo', 'especial', 'ko', 'menu'];
const PISTAS = { menu: 'musica_menu', pelea: 'musica_pelea' };
const POR_DEFECTO = { musica: 0.6, efectos: 0.8 };
const GESTOS = ['keydown', 'pointerdown'];
// Fracción del volumen que conserva la música atenuada (en pausa).
const ATENUACION = 0.2;
// Muestras que cubre cada medición: unos 0,7 s, para no perder los efectos cortos.
const MUESTRAS = 32768;
const enPrueba = () => new URLSearchParams(globalThis.location?.search ?? '').get('prueba') === '1';

const ruta = (nombre) => `assets/audio/${nombre}.wav`;
const limitar = (v) => Math.min(1, Math.max(0, v));

// Limitador sin retardo: los efectos que se suman no pueden pasar de 1.0 (BUG-016). Es la
// identidad hasta CODO y de ahí se acerca a TECHO. MARGEN es la suma de picos que admite sin recorte.
const CODO = 0.9;
const TECHO = 0.99;
const MARGEN = 4;

export function curvaLimitador(puntos = 8193) {
  return Float32Array.from({ length: puntos }, (_, i) => {
    const u = ((2 * i) / (puntos - 1) - 1) * MARGEN;
    const a = Math.abs(u);
    return a <= CODO ? u : Math.sign(u) * (CODO + (TECHO - CODO) * Math.tanh((a - CODO) / (TECHO - CODO)));
  });
}

/** Conecta `origen` a `destino` pasando por el limitador; devuelve el nodo de salida del tramo. */
function limitado(contexto, origen, destino) {
  if (!contexto.createWaveShaper) {
    origen.connect(destino);
    return origen;
  }
  const previa = contexto.createGain();
  previa.gain.value = 1 / MARGEN;
  const forma = contexto.createWaveShaper();
  forma.curve = curvaLimitador();
  origen.connect(previa);
  previa.connect(forma);
  forma.connect(destino);
  return forma;
}

async function cargarArchivo(url) {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  return respuesta.arrayBuffer();
}

function contextoPorDefecto() {
  const Clase = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  return Clase ? new Clase() : null;
}

/** `cargar(url)` devuelve (promesa) los bytes del archivo; el contexto los decodifica. */
export function crearAudio({
  almacen, objetivo = globalThis.window, crearContexto = contextoPorDefecto, cargar = cargarArchivo,
  medir = enPrueba(),
} = {}) {
  // Solo acceder a localStorage puede lanzar.
  let guardado = almacen;
  try { guardado ??= globalThis.localStorage; } catch { guardado = null; }

  const volumenes = { ...POR_DEFECTO };
  try {
    const datos = JSON.parse(guardado.getItem(CLAVE));
    for (const bus of Object.keys(volumenes)) {
      if (Number.isFinite(datos?.[bus])) volumenes[bus] = limitar(datos[bus]);
    }
  } catch { /* sin almacén o datos corruptos: valores por defecto */ }

  let contexto = null;
  let buses = null;
  let pista = null;       // música pedida
  let fuente = null;      // { nodo, pista } que está sonando
  let destruido = false;
  let avisado = false;
  let atenuada = false;
  let medidores = null;   // AnalyserNode por punto de medida, solo al medir
  let puntos = null;      // lo que se mide: cada bus tras su limitador y la salida final
  const cache = new Map();
  const fuentesMusica = new Set();
  const reproducidos = Object.fromEntries(EFECTOS.map((n) => [n, 0]));

  function avisar(error) {
    if (avisado) return;
    avisado = true;
    console.warn('Audio no disponible:', error?.message ?? error);
  }

  /** Promesa del búfer decodificado, o de null si falla. */
  function bufer(nombre) {
    if (!cache.has(nombre)) {
      cache.set(nombre, (async () => {
        const bytes = await cargar(ruta(nombre));
        return contexto.decodeAudioData(bytes);
      })().catch((error) => { avisar(error); return null; }));
    }
    return cache.get(nombre);
  }

  const ganancia = (bus) => volumenes[bus] * (bus === 'musica' && atenuada ? ATENUACION : 1);

  function aplicarGanancia(bus) {
    if (buses) buses[bus].gain.value = ganancia(bus);
  }

  /** Derivación pasiva de cada bus: no altera lo que se oye. */
  function crearMedidores() {
    try {
      medidores = Object.fromEntries(Object.entries(puntos).map(([bus, nodo]) => {
        const analizador = contexto.createAnalyser();
        analizador.fftSize = MUESTRAS;
        nodo.connect(analizador);
        return [bus, { analizador, datos: new Float32Array(MUESTRAS) }];
      }));
    } catch (error) { avisar(error); }
  }

  /** Pico (0..1) de la señal que acaba de salir por cada bus. */
  function niveles() {
    return Object.fromEntries(Object.entries(medidores).map(([bus, { analizador, datos }]) => {
      analizador.getFloatTimeDomainData(datos);
      return [bus, datos.reduce((pico, v) => Math.max(pico, Math.abs(v)), 0)];
    }));
  }

  function reproducir(datos, bus, bucle) {
    const nodo = contexto.createBufferSource();
    nodo.buffer = datos;
    nodo.loop = bucle;
    nodo.connect(buses[bus]);
    nodo.start();
    return nodo;
  }

  function pararMusica() {
    if (!fuente) return;
    const { nodo } = fuente;
    fuente = null;
    fuentesMusica.delete(nodo);
    try { nodo.stop(); nodo.disconnect(); } catch (error) { avisar(error); }
  }

  async function ponerMusica() {
    if (fuente && fuente.pista !== pista) pararMusica();
    const pedida = pista;
    if (!contexto || !pedida || fuente) return;
    const datos = await bufer(PISTAS[pedida]);
    // Mientras cargaba pudo cambiar la pista o haber arrancado ya.
    if (!datos || destruido || pista !== pedida || fuente) return;
    try {
      const nodo = reproducir(datos, 'musica', true);
      fuente = { nodo, pista: pedida };
      fuentesMusica.add(nodo);
    } catch (error) { avisar(error); }
  }

  function reanudar() {
    if (contexto.state === 'suspended') contexto.resume()?.catch?.(avisar);
  }

  function alGesto() {
    if (destruido) return;
    if (contexto) { reanudar(); return; }
    try {
      const nuevo = crearContexto();
      if (!nuevo) return;
      const creados = {};
      // Con limitador, los dos buses se suman en `mezcla`, que se limita antes de salir.
      const mezcla = nuevo.createWaveShaper ? nuevo.createGain() : nuevo.destination;
      for (const bus of Object.keys(volumenes)) {
        creados[bus] = nuevo.createGain();
        creados[bus].gain.value = ganancia(bus);
      }
      creados.musica.connect(mezcla);
      const efectos = limitado(nuevo, creados.efectos, mezcla);
      puntos = { musica: creados.musica, efectos };
      if (mezcla !== nuevo.destination) puntos.salida = limitado(nuevo, mezcla, nuevo.destination);
      contexto = nuevo;
      buses = creados;
      if (medir) crearMedidores();
      reanudar();
    } catch (error) { avisar(error); return; }
    for (const nombre of EFECTOS) bufer(nombre);
    ponerMusica();
  }

  for (const tipo of GESTOS) objetivo?.addEventListener(tipo, alGesto);

  return {
    /** Un efecto por tipo y por lote. Antes del primer gesto se descartan. */
    eventos(lista = []) {
      if (!contexto || destruido) return;
      const tipos = new Set(lista.map((e) => e?.tipo));
      for (const nombre of EFECTOS) {
        if (!tipos.has(nombre)) continue;
        bufer(nombre).then((datos) => {
          if (!datos || destruido) return;
          try {
            reproducir(datos, 'efectos', false);
            reproducidos[nombre] += 1;
          } catch (error) { avisar(error); }
        });
      }
    },
    musica(nombre) {
      if (destruido) return;
      const nueva = Object.hasOwn(PISTAS, nombre) ? nombre : null;
      // Una pista distinta nunca hereda la atenuación de la pausa.
      if (nueva !== pista && atenuada) {
        atenuada = false;
        aplicarGanancia('musica');
      }
      pista = nueva;
      ponerMusica();
    },
    volumen(bus, v) {
      if (!Object.hasOwn(volumenes, bus) || !Number.isFinite(v)) return;
      volumenes[bus] = limitar(v);
      aplicarGanancia(bus);
      try { guardado.setItem(CLAVE, JSON.stringify(volumenes)); } catch { /* no se persiste */ }
    },
    leerVolumen: (bus) => volumenes[bus],
    /** Baja la música (pausa) o la recupera, sin reiniciarla ni tocar el volumen guardado. */
    atenuarMusica(si) {
      if (destruido) return;
      atenuada = Boolean(si);
      aplicarGanancia('musica');
    },
    estado: () => ({
      activo: contexto !== null && !destruido,
      musica: pista,
      fuentesMusica: fuentesMusica.size,
      reproducidos: { ...reproducidos },
      volumen: { ...volumenes },
      atenuada,
      ...(medidores && { niveles: niveles() }),
    }),
    destruir() {
      if (destruido) return;
      destruido = true;
      for (const tipo of GESTOS) objetivo?.removeEventListener(tipo, alGesto);
      pararMusica();
      contexto?.close?.()?.catch?.(avisar);
    },
  };
}
