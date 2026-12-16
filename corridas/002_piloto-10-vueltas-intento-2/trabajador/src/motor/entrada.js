// Teclado -> estado por jugador y por tick (PLAN 2.5).
//
// - Una pulsación más corta que un tick aparece mantenida y pulsada un tick.
// - Direcciones opuestas a la vez (izq+der, arriba+abajo): NEUTRO, ambas en false.
//   Al soltar una, la otra aparece con su flanco de subida.

import { ACCIONES, JUGADORES } from './controles.js';

const OPUESTAS = [['izq', 'der'], ['arriba', 'abajo']];
// Teclas del sistema (no reasignables). Escape sirve a la vez para volver y pausar.
const SISTEMA = { enter: ['Enter', 'NumpadEnter'], escape: ['Escape'], pausa: ['KeyP', 'Escape'] };
const TECLAS = new Set(Object.values(SISTEMA).flat());
const vacio = () => Object.fromEntries(ACCIONES.map((a) => [a, false]));

export function crearEntrada({ controles, objetivo = window, documento = document }) {
  const bajadas = new Set(); // teclas físicamente pulsadas
  const nuevas = new Set(); // pulsadas desde el muestreo anterior
  const previo = { j1: vacio(), j2: vacio() };

  let otra = false; // alguna tecla sin uso asignado, para "pulsa una tecla"

  function soltarTodo() {
    otra = false;
    bajadas.clear();
    nuevas.clear();
    sistemaPrevio = {};
    for (const jugador of JUGADORES) previo[jugador] = vacio();
  }

  function alBajar(e) {
    // Solo se anula la acción del navegador en las teclas de juego.
    if (controles.buscar(e.code)) e.preventDefault();
    else if (!TECLAS.has(e.code)) {
      if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d/.test(e.code ?? '')) otra = true;
      return;
    }
    if (e.repeat || bajadas.has(e.code)) return;
    bajadas.add(e.code);
    nuevas.add(e.code);
  }

  function alSubir(e) {
    bajadas.delete(e.code);
    if (controles.buscar(e.code)) e.preventDefault();
  }

  function alOcultar() {
    if (documento.visibilityState === 'hidden') soltarTodo();
  }

  objetivo.addEventListener('keydown', alBajar);
  objetivo.addEventListener('keyup', alSubir);
  objetivo.addEventListener('blur', soltarTodo);
  documento.addEventListener('visibilitychange', alOcultar);
  const dejarDeEscuchar = controles.alCambiar(soltarTodo);

  function leerJugador(jugador, mapa) {
    const actual = vacio();
    for (const a of ACCIONES) actual[a] = bajadas.has(mapa[a]) || nuevas.has(mapa[a]);
    for (const [uno, otro] of OPUESTAS) {
      if (actual[uno] && actual[otro]) actual[uno] = actual[otro] = false;
    }
    const pulsado = vacio();
    for (const a of ACCIONES) pulsado[a] = actual[a] && (!previo[jugador][a] || nuevas.has(mapa[a]));
    previo[jugador] = actual;
    return { ...actual, pulsado };
  }

  let sistemaPrevio = {};

  function leerSistema() {
    const actual = {};
    const pulsado = {};
    for (const [nombre, codigos] of Object.entries(SISTEMA)) {
      actual[nombre] = codigos.some((c) => bajadas.has(c) || nuevas.has(c));
      // Una tecla nueva cuenta aunque otra de la misma función siga abajo.
      pulsado[nombre] = codigos.some((c) => nuevas.has(c)) || (actual[nombre] && !sistemaPrevio[nombre]);
    }
    pulsado.cualquiera = otra;
    otra = false;
    sistemaPrevio = actual;
    return { ...actual, pulsado };
  }

  return {
    /** Llamar exactamente una vez por tick lógico. */
    muestrear() {
      const mapa = controles.leer();
      const entradas = { j1: leerJugador('j1', mapa.j1), j2: leerJugador('j2', mapa.j2), sistema: leerSistema() };
      nuevas.clear();
      return entradas;
    },
    soltarTodo,
    destruir() {
      objetivo.removeEventListener('keydown', alBajar);
      objetivo.removeEventListener('keyup', alSubir);
      objetivo.removeEventListener('blur', soltarTodo);
      documento.removeEventListener('visibilitychange', alOcultar);
      dejarDeEscuchar();
      soltarTodo();
    },
  };
}
