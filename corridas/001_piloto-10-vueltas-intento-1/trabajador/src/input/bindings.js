// Asignacion de teclas: resolucion a InputFrame, reasignacion con conflictos y validacion. Modulo puro.
import { TECLAS_POR_DEFECTO } from '../data/defaults.js';

export const ACCIONES = ['up', 'down', 'left', 'right', 'punch', 'kick'];
export const ACCIONES_GLOBALES = ['pause', 'confirm'];
export const GRUPOS = { p1: ACCIONES, p2: ACCIONES, global: ACCIONES_GLOBALES };

// Ctrl/Alt/Meta quedan para el navegador y el sistema; las F1-F12 y Tab tambien.
const NO_ASIGNABLE = /^((Control|Alt|Meta|OS)(Left|Right)?|AltGraph|ContextMenu|Tab|F\d{1,2})$/;

export const teclaAsignable = (code) => typeof code === 'string' && /^[A-Za-z0-9]{1,32}$/.test(code) && !NO_ASIGNABLE.test(code);

export function copiarControles(c) {
  return Object.fromEntries(Object.keys(GRUPOS).map((g) => [g, { ...c[g] }]));
}

export const controlesPorDefecto = () => copiarControles(TECLAS_POR_DEFECTO);

export function inputVacio() {
  return { up: false, down: false, left: false, right: false, punch: false, kick: false };
}

/** Teclas pulsadas -> InputFrame. Direcciones opuestas a la vez se anulan. */
function inputDe(pulsadas, mapa) {
  const f = Object.fromEntries(ACCIONES.map((a) => [a, pulsadas.has(mapa[a])]));
  if (f.left && f.right) f.left = f.right = false;
  if (f.up && f.down) f.up = f.down = false;
  return f;
}

export function resolver(pulsadas, controles) {
  return {
    p1: inputDe(pulsadas, controles.p1),
    p2: inputDe(pulsadas, controles.p2),
    pause: pulsadas.has(controles.global.pause),
    confirm: pulsadas.has(controles.global.confirm),
  };
}

export function codigosDe(controles) {
  return new Set(Object.keys(GRUPOS).flatMap((g) => Object.values(controles[g])));
}

/** Que accion usa ya la tecla `code` (o null). */
export function accionDe(controles, code) {
  for (const [grupo, acciones] of Object.entries(GRUPOS)) {
    const accion = acciones.find((a) => controles[grupo][a] === code);
    if (accion) return { grupo, accion };
  }
  return null;
}

/**
 * Reasigna una accion sin modificar `controles`. Si la tecla ya se usa en otra accion no cambia nada y devuelve
 * el conflicto, salvo con `intercambiar`, que da a la otra accion la tecla anterior.
 * @returns {{ok:boolean, controles:object, motivo?:'accion'|'tecla'|'conflicto', conflicto?:{grupo,accion}}}
 */
export function asignar(controles, grupo, accion, code, { intercambiar = false } = {}) {
  if (!Object.hasOwn(GRUPOS, grupo) || !GRUPOS[grupo].includes(accion)) return { ok: false, controles, motivo: 'accion' };
  if (!teclaAsignable(code)) return { ok: false, controles, motivo: 'tecla' };
  const otra = accionDe(controles, code);
  const nuevos = copiarControles(controles);
  if (otra && !(otra.grupo === grupo && otra.accion === accion)) {
    if (!intercambiar) return { ok: false, controles, motivo: 'conflicto', conflicto: otra };
    nuevos[otra.grupo][otra.accion] = controles[grupo][accion];
  }
  nuevos[grupo][accion] = code;
  return { ok: true, controles: nuevos };
}

/** Devuelve una copia limpia si `datos` es un juego completo de teclas, validas y sin repetir; si no, null. */
export function validarControles(datos) {
  const limpio = {};
  const usadas = new Set();
  for (const [grupo, acciones] of Object.entries(GRUPOS)) {
    limpio[grupo] = {};
    for (const a of acciones) {
      const code = datos?.[grupo]?.[a];
      if (!teclaAsignable(code) || usadas.has(code)) return null;
      usadas.add(code);
      limpio[grupo][a] = code;
    }
  }
  return limpio;
}
