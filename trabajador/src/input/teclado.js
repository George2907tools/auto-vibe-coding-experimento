// Teclado compartido para dos jugadores: traduce event.code a máscaras de bits.

import {
  ACCIONES,
  BITS_ACCION,
  CLAVE_CONTROLES,
  CONTROLES_PREDETERMINADOS,
  JUGADORES,
  TECLAS_RESERVADAS,
  TECLAS_SISTEMA,
  VERSION_CONTROLES,
} from '../data/controles.js';

const codigoValido = (codigo) =>
  typeof codigo === 'string' && codigo.trim() !== '' && codigo !== 'Unidentified';

function copiarMapa(mapa) {
  return Object.fromEntries(JUGADORES.map((jugador) => [
    jugador,
    Object.fromEntries(ACCIONES.map((accion) => [accion, [...mapa[jugador][accion]]])),
  ]));
}

/** Un mapa guardado solo sirve si está completo, sin teclas repetidas ni reservadas. */
function mapaValido(datos) {
  if (datos?.version !== VERSION_CONTROLES) return false;
  const usadas = new Set();
  return JUGADORES.every((jugador) => ACCIONES.every((accion) => {
    const lista = datos[jugador]?.[accion];
    if (!Array.isArray(lista) || lista.length === 0) return false;
    return lista.every((codigo) => {
      if (!codigoValido(codigo) || TECLAS_RESERVADAS.includes(codigo) || usadas.has(codigo)) {
        return false;
      }
      usadas.add(codigo);
      return true;
    });
  }));
}

// Con el almacenamiento bloqueado, el simple acceso a window.localStorage lanza.
function almacenDelNavegador() {
  try {
    return globalThis.window?.localStorage ?? null;
  } catch {
    return null;
  }
}

function cargar(almacen) {
  try {
    const datos = JSON.parse(almacen?.getItem(CLAVE_CONTROLES) ?? 'null');
    if (mapaValido(datos)) return copiarMapa(datos);
  } catch {
    // Almacén inaccesible o JSON inválido: se usan los predeterminados.
  }
  return copiarMapa(CONTROLES_PREDETERMINADOS);
}

export function crearTeclado({ objetivo = globalThis.window, almacen } = {}) {
  const deposito = almacen === undefined ? almacenDelNavegador() : almacen;
  let mapa = cargar(deposito);

  const pulsadas = new Set(); // teclas físicamente abajo
  const pendientes = new Set(); // pulsadas desde la última lectura, aunque ya se soltaran
  let asignadas = new Set();
  let sistema = 0; // bits de Enter/Escape pulsados desde la última lectura
  let captura = null; // función que recibe la siguiente tecla (reasignación)

  function indexar() {
    asignadas = new Set(JUGADORES.flatMap((j) => ACCIONES.flatMap((a) => mapa[j][a])));
  }

  function guardar() {
    try {
      deposito?.setItem(CLAVE_CONTROLES, JSON.stringify({ version: VERSION_CONTROLES, ...mapa }));
    } catch {
      // Almacén lleno o bloqueado: el cambio vale solo para esta sesión.
    }
  }

  function evitarDesplazamiento(evento) {
    if (!evento.ctrlKey && !evento.metaKey && !evento.altKey) evento.preventDefault();
  }

  function alBajar(evento) {
    if (captura) {
      evento.preventDefault();
      if (evento.repeat) return;
      const recibir = captura;
      captura = null;
      recibir(evento.code);
      return;
    }
    const fija = Object.hasOwn(TECLAS_SISTEMA, evento.code) ? TECLAS_SISTEMA[evento.code] : 0;
    if (fija && !evento.repeat) sistema |= fija;
    if (!asignadas.has(evento.code)) {
      if (fija) evitarDesplazamiento(evento);
      return;
    }
    evitarDesplazamiento(evento);
    // Una autorrepetición no revive una tecla que se liberó a la fuerza.
    if (evento.repeat) return;
    pulsadas.add(evento.code);
    pendientes.add(evento.code);
  }

  function alSoltar(evento) {
    if (!asignadas.has(evento.code)) return;
    evitarDesplazamiento(evento);
    pulsadas.delete(evento.code);
  }

  function liberarTodo() {
    pulsadas.clear();
    pendientes.clear();
    sistema = 0;
  }

  function bitsDe(jugador) {
    let bits = 0;
    for (const accion of ACCIONES) {
      if (mapa[jugador][accion].some((c) => pulsadas.has(c) || pendientes.has(c))) {
        bits |= BITS_ACCION[accion];
      }
    }
    return bits;
  }

  function leer() {
    const entradas = { p1: bitsDe('p1'), p2: bitsDe('p2') };
    pendientes.clear();
    // Solo aparece cuando hay algo: la forma habitual sigue siendo { p1, p2 }.
    if (sistema) entradas.sistema = sistema;
    sistema = 0;
    return entradas;
  }

  function reasignar(jugador, accion, codigo) {
    if (!JUGADORES.includes(jugador)) return { ok: false, motivo: 'Jugador inválido' };
    if (!ACCIONES.includes(accion)) return { ok: false, motivo: 'Acción inválida' };
    if (!codigoValido(codigo)) return { ok: false, motivo: 'Tecla vacía o no identificada' };
    if (TECLAS_RESERVADAS.includes(codigo)) return { ok: false, motivo: 'Tecla reservada' };
    for (const j of JUGADORES) {
      for (const a of ACCIONES) {
        if ((j !== jugador || a !== accion) && mapa[j][a].includes(codigo)) {
          return { ok: false, motivo: `Tecla ya usada por ${j.toUpperCase()} (${a})` };
        }
      }
    }
    mapa[jugador][accion] = [codigo];
    indexar();
    liberarTodo();
    guardar();
    return { ok: true };
  }

  function restaurar() {
    mapa = copiarMapa(CONTROLES_PREDETERMINADOS);
    indexar();
    liberarTodo();
    guardar();
  }

  const documento = typeof document === 'undefined' ? null : document;
  const escuchas = [
    [objetivo, 'keydown', alBajar],
    [objetivo, 'keyup', alSoltar],
    [objetivo, 'blur', liberarTodo],
    [documento, 'visibilitychange', liberarTodo],
  ];
  for (const [emisor, tipo, fn] of escuchas) emisor?.addEventListener(tipo, fn);

  function destruir() {
    for (const [emisor, tipo, fn] of escuchas) emisor?.removeEventListener(tipo, fn);
    liberarTodo();
  }

  indexar();

  /** La siguiente tecla va a `recibir` y no cuenta como entrada; null cancela. */
  function capturar(recibir) {
    captura = recibir;
  }

  return { leer, capturar, reasignar, restaurar, mapa: () => copiarMapa(mapa), liberarTodo, destruir };
}
