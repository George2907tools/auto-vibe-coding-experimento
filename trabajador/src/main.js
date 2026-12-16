// Punto de entrada: carga recursos, abre el título (o una pelea directa) y corre a paso fijo.
// Sin parámetros se abre el título. Con p1, p2, escenario, ia, ia1, cajas o pelea=1 se va directo
// a una pelea. ?prueba=1 expone window.__rudos; ?cajas=1 dibuja hurtboxes, hitboxes y empuje.
// IA: ?ia=facil|normal|dificil controla a P2; ?ia1=<nivel> controla a P1. Con los dos
// (?ia1=normal&ia=dificil) pelean IA contra IA. Un valor desconocido deja a ese jugador en el
// teclado. ?semilla=<entero> fija el azar. ?dificultad=facil|normal|dificil es la del Arcade.
// Solo en prueba: ?prueba=1&arcade=<1..7>&p1=<id> abre el Arcade en esa pelea.
import { ANCHO_PANTALLA, ALTO_PANTALLA } from './core/constantes.js';
import { crearBucle } from './core/bucle.js';
import { cargarRecursos, dibujarErrorCarga, ESCENARIOS } from './render/cargador.js';
import { crearTeclado } from './input/teclado.js';
import { crearArcade, rivalActual, nivelActual, escenarioActual } from './core/arcade.js';
import { crearAudio } from './audio/audio.js';
import { crearGestor } from './ui/gestor.js';
import { crearOpciones } from './data/opciones.js';
import { crearEscenaOpciones } from './ui/escenas/opciones.js';
import { leerDificultad, crearEscenaSeleccion } from './ui/escenas/seleccion.js';
import { crearEscenaTitulo } from './ui/escenas/titulo.js';
import { crearEscenaMenu } from './ui/escenas/menu.js';
import { crearEscenaEscenarios } from './ui/escenas/escenarios.js';
import { crearEscenaEscalera } from './ui/escenas/escalera.js';
import { crearEscenaPelea } from './ui/escenas/pelea.js';
import { crearEscenaResultado } from './ui/escenas/resultado.js';
import { crearEscenaFinal } from './ui/escenas/final.js';

const PREDETERMINADOS = { p1: 'brasa', p2: 'tundra', escenario: 'mercado' };
const MAX_MUESTRAS = 20000;

const canvas = document.getElementById('juego');
canvas.width = ANCHO_PANTALLA;
canvas.height = ALTO_PANTALLA;
const ctx = canvas.getContext('2d');

/** Escala por CSS al mayor tamaño 16:9 que cabe en la ventana. */
function ajustarTamano() {
  const escala = Math.min(window.innerWidth / ANCHO_PANTALLA, window.innerHeight / ALTO_PANTALLA);
  canvas.style.width = `${Math.floor(ANCHO_PANTALLA * escala)}px`;
  canvas.style.height = `${Math.floor(ALTO_PANTALLA * escala)}px`;
}
window.addEventListener('resize', ajustarTamano);
ajustarTamano();

function obtenerAlmacen() {
  try {
    return window.localStorage;
  } catch {
    return undefined; // almacenamiento bloqueado por el navegador
  }
}

function leerOpciones(parametros, manifest) {
  const elegir = (clave, valido) => {
    const valor = parametros.get(clave);
    return valor !== null && valido(valor) ? valor : PREDETERMINADOS[clave];
  };
  const esPersonaje = (id) => Object.hasOwn(manifest.personajes, id);
  return {
    p1: elegir('p1', esPersonaje),
    p2: elegir('p2', esPersonaje),
    escenario: elegir('escenario', (id) => ESCENARIOS.includes(id)),
  };
}

const ESCENAS = {
  titulo: crearEscenaTitulo,
  menu: crearEscenaMenu,
  opciones: crearEscenaOpciones,
  seleccion: crearEscenaSeleccion,
  escenarios: crearEscenaEscenarios,
  escalera: crearEscenaEscalera,
  pelea: crearEscenaPelea,
  resultado: crearEscenaResultado,
  final: crearEscenaFinal,
};

const PARAMETROS_DIRECTOS = ['p1', 'p2', 'escenario', 'ia', 'ia1', 'cajas'];

/** Escena con la que arranca el juego según los parámetros de la URL. */
function escenaInicial(parametros, manifest, preferencias) {
  const opciones = leerOpciones(parametros, manifest);
  const semilla = Number.parseInt(parametros.get('semilla'), 10) || 1;
  const numero = Number.parseInt(parametros.get('arcade'), 10);
  if (parametros.get('prueba') === '1' && numero >= 1 && numero <= 7) {
    const arcade = crearArcade({
      jugador: opciones.p1 === 'obsidiana' ? PREDETERMINADOS.p1 : opciones.p1,
      dificultad: preferencias.dificultad(),
      semilla,
      indice: numero - 1,
    });
    return ['pelea', {
      modo: 'arcade', p1: arcade.jugador, p2: rivalActual(arcade),
      escenario: escenarioActual(arcade),
      ia: [parametros.get('ia1'), nivelActual(arcade)],
      semilla: semilla + arcade.indice * 101, // igual que desde la escalera
      arcade,
    }];
  }
  const directo = parametros.get('pelea') === '1' || PARAMETROS_DIRECTOS.some((p) => parametros.has(p));
  if (!directo) return ['titulo', {}];
  return ['pelea', {
    modo: 'directo', ...opciones, ia: [parametros.get('ia1'), parametros.get('ia')], semilla,
  }];
}

/** Registro de tiempos entre cuadros y ticks simulados (solo en modo prueba). */
function crearMedidor() {
  const muestras = [];
  let descartadas = 0;
  let cuadros = 0;
  let ticks = 0;
  const ventanas = new Set();
  return {
    registrar(deltaMs, pasos) {
      cuadros++;
      ticks += pasos;
      muestras.push(deltaMs);
      if (muestras.length > MAX_MUESTRAS) {
        muestras.shift();
        descartadas++;
      }
      for (const v of ventanas) {
        v.tiemposMs.push(deltaMs);
        v.ticks += pasos;
        v.duracionMs += deltaMs;
        if (v.duracionMs >= v.objetivo) {
          ventanas.delete(v);
          v.resolver({
            cuadros: v.tiemposMs.length,
            tiemposMs: v.tiemposMs,
            ticks: v.ticks,
            duracionMs: v.duracionMs,
          });
        }
      }
    },
    leer(desde = 0) {
      return { cuadros, ticks, tiemposMs: muestras.slice(Math.max(0, desde - descartadas)) };
    },
    medir(ms) {
      return new Promise((resolver) => {
        ventanas.add({ objetivo: ms, tiemposMs: [], ticks: 0, duracionMs: 0, resolver });
      });
    },
  };
}

const CAMPOS_LUCHADOR = ['id', 'x', 'y', 'vx', 'vy', 'mira', 'enSuelo', 'estado', 'anim', 'cuadro',
  'vida', 'vidaMaxima', 'energia', 'combo', 'aturdimiento', 'ataque'];

function resumir({ estado, ia }) {
  return {
    ia,
    proyectiles: structuredClone(estado.proyectiles),
    tick: estado.tick,
    escenario: estado.escenario,
    camara: { x: estado.camara.x },
    round: structuredClone(estado.round),
    luchadores: estado.luchadores.map((l) => Object.fromEntries(CAMPOS_LUCHADOR.map((c) => [c, structuredClone(l[c])]))),
  };
}

/** Copia de los datos de la escena actual más su estado de selección. */
function resumirUi(gestor) {
  const { escena } = gestor;
  // Las escenas sin ui() publican su selección como propiedades.
  const propias = escena.ui?.() ?? Object.fromEntries(['arcade', 'opciones', 'elegida', 'jugador']
    .filter((clave) => clave in escena).map((clave) => [clave, escena[clave]]));
  return structuredClone({ escena: gestor.nombre, datos: gestor.datos, ...propias });
}

/** Gancho de las pruebas de navegador: solo lectura, salvo fijarSemilla. */
function exponerPrueba(gestor, teclado, medidor, audio) {
  const pelea = () => (gestor.nombre === 'pelea' ? gestor.escena : null);
  Object.defineProperty(window, '__rudos', {
    value: Object.freeze({
      get escena() { return gestor.nombre; },
      estado: () => (pelea() ? resumir(pelea()) : null),
      ui: () => resumirUi(gestor),
      audio: () => structuredClone(audio.estado()),
      mapa: () => structuredClone(teclado.mapa?.() ?? null),
      fps: (desde) => medidor.leer(desde),
      medir: (ms) => medidor.medir(ms),
      fijarSemilla: (n) => pelea()?.fijarSemilla(n),
    }),
  });
}

async function arrancar() {
  const recursos = await cargarRecursos();
  const parametros = new URLSearchParams(window.location.search);
  const almacen = obtenerAlmacen();
  const teclado = crearTeclado({ objetivo: window, almacen });
  const audio = crearAudio({ almacen, objetivo: window });
  const preferencias = crearOpciones(almacen, leerDificultad(parametros));
  const gestor = crearGestor({
    escenas: ESCENAS,
    servicios: {
      recursos, parametros, almacen, audio, teclado, opciones: preferencias,
      mapa: () => teclado.mapa(),
    },
    audio,
  });
  gestor.ir(...escenaInicial(parametros, recursos.manifest, preferencias));
  const bucle = crearBucle();
  let anterior = null;

  const medidor = parametros.get('prueba') === '1' ? crearMedidor() : null;
  if (medidor) exponerPrueba(gestor, teclado, medidor, audio);

  // Al ocultar o mostrar la pestaña se olvida el tiempo pasado: no hay salto de simulación.
  document.addEventListener('visibilitychange', () => {
    anterior = null;
    bucle.reiniciar();
    if (document.hidden) teclado.liberarTodo();
  });

  function dibujar() {
    ctx.imageSmoothingEnabled = false;
    gestor.dibujar(ctx);
  }

  function cuadro(ahora) {
    if (anterior !== null) {
      const delta = ahora - anterior;
      const pasos = bucle.avanzar(delta);
      for (let i = 0; i < pasos; i++) gestor.paso(teclado.leer());
      dibujar();
      medidor?.registrar(delta, pasos);
    }
    anterior = ahora;
    requestAnimationFrame(cuadro);
  }

  dibujar();
  requestAnimationFrame(cuadro);
  canvas.dataset.listo = '1';
}

arrancar().catch((error) => {
  dibujarErrorCarga(ctx, error);
  canvas.dataset.error = '1';
  console.warn(error.message);
});
