// Datos de los controles: acciones, teclas predeterminadas (event.code) y teclas reservadas.

import { ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, INICIO } from '../core/constantes.js';

export const VERSION_CONTROLES = 1;
export const CLAVE_CONTROLES = 'rudos.controles.v1';

export const JUGADORES = Object.freeze(['p1', 'p2']);

/** Bit de entrada que produce cada acción. */
export const BITS_ACCION = Object.freeze({
  arriba: ARRIBA,
  abajo: ABAJO,
  izq: IZQ,
  der: DER,
  golpe: GOLPE,
  patada: PATADA,
  inicio: INICIO,
});

export const ACCIONES = Object.freeze(Object.keys(BITS_ACCION));

const teclas = (...codigos) => Object.freeze(codigos);

export const CONTROLES_PREDETERMINADOS = Object.freeze({
  p1: Object.freeze({
    arriba: teclas('KeyW'),
    abajo: teclas('KeyS'),
    izq: teclas('KeyA'),
    der: teclas('KeyD'),
    golpe: teclas('KeyF'),
    patada: teclas('KeyG'),
    inicio: teclas('Enter'),
  }),
  p2: Object.freeze({
    arriba: teclas('ArrowUp', 'Numpad8'),
    abajo: teclas('ArrowDown', 'Numpad5'),
    izq: teclas('ArrowLeft', 'Numpad4'),
    der: teclas('ArrowRight', 'Numpad6'),
    golpe: teclas('KeyK', 'Numpad1'),
    patada: teclas('KeyL', 'Numpad2'),
    inicio: teclas('KeyP', 'NumpadEnter'),
  }),
});

/** Teclas fijas de los menús (bits de `entradas.sistema`): funcionan con cualquier mapa. */
export const SIS_ENTER = 1;
export const SIS_ESCAPE = 2;
export const TECLAS_SISTEMA = Object.freeze({ Enter: SIS_ENTER, Escape: SIS_ESCAPE });

// Escape y F1-F12 las usan el juego y el navegador. Control, Meta y Alt forman atajos
// (Ctrl+W cierra la pestaña y W es una tecla de juego).
export const TECLAS_RESERVADAS = Object.freeze([
  'Escape',
  ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
  'ControlLeft', 'ControlRight', 'MetaLeft', 'MetaRight', 'AltLeft', 'AltRight',
]);
