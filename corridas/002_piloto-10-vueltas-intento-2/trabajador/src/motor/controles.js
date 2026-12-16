// Mapas de teclas (por event.code), validación de conflictos y persistencia.

export const CLAVE = 'rudos.controles.v1';
export const JUGADORES = Object.freeze(['j1', 'j2']);
export const ACCIONES = Object.freeze(['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada']);
export const TECLAS_SISTEMA = Object.freeze(['Escape', 'KeyP', 'Enter']);
export const POR_DEFECTO = Object.freeze({
  j1: Object.freeze({ arriba: 'KeyW', abajo: 'KeyS', izq: 'KeyA', der: 'KeyD', golpe: 'KeyF', patada: 'KeyG' }),
  j2: Object.freeze({ arriba: 'ArrowUp', abajo: 'ArrowDown', izq: 'ArrowLeft', der: 'ArrowRight', golpe: 'KeyK', patada: 'KeyL' }),
});

const copiar = (mapa) => Object.fromEntries(
  JUGADORES.map((j) => [j, Object.fromEntries(ACCIONES.map((a) => [a, mapa[j][a]]))]),
);
const codigoValido = (code) => typeof code === 'string' && code !== '' && code !== 'Unidentified';

/** Verdadero si el mapa está completo y no repite teclas ni usa las del sistema. */
export function mapaValido(mapa) {
  const usadas = new Set();
  return JUGADORES.every((j) => ACCIONES.every((a) => {
    const code = mapa?.[j]?.[a];
    if (!codigoValido(code) || TECLAS_SISTEMA.includes(code) || usadas.has(code)) return false;
    usadas.add(code);
    return true;
  }));
}

function almacenDelNavegador() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // almacenamiento bloqueado por el navegador
  }
}

function cargar(almacen) {
  try {
    const guardado = JSON.parse(almacen?.getItem(CLAVE) ?? 'null');
    return mapaValido(guardado) ? copiar(guardado) : copiar(POR_DEFECTO);
  } catch {
    return copiar(POR_DEFECTO);
  }
}

export function crearControles(almacen = almacenDelNavegador()) {
  let mapa = cargar(almacen);
  const oyentes = new Set();

  function aplicar(nuevo) {
    mapa = nuevo;
    try {
      almacen?.setItem(CLAVE, JSON.stringify(mapa));
    } catch {
      // Sin espacio o bloqueado: el cambio vale solo para esta sesión.
    }
    for (const oyente of oyentes) oyente();
  }

  /** { jugador, accion } que usa la tecla, o null. */
  function buscar(code) {
    for (const jugador of JUGADORES) {
      const accion = ACCIONES.find((a) => mapa[jugador][a] === code);
      if (accion) return { jugador, accion };
    }
    return null;
  }

  return {
    leer: () => copiar(mapa),
    buscar,
    /**
     * Devuelve { ok: true } o { ok: false, motivo, con? } con motivo
     * 'jugador' | 'accion' | 'codigo' | 'sistema' | 'conflicto'.
     */
    reasignar(jugador, accion, code) {
      if (!JUGADORES.includes(jugador)) return { ok: false, motivo: 'jugador' };
      if (!ACCIONES.includes(accion)) return { ok: false, motivo: 'accion' };
      if (!codigoValido(code)) return { ok: false, motivo: 'codigo' };
      if (TECLAS_SISTEMA.includes(code)) return { ok: false, motivo: 'sistema' };
      const uso = buscar(code);
      if (uso && (uso.jugador !== jugador || uso.accion !== accion)) {
        return { ok: false, motivo: 'conflicto', con: uso };
      }
      const nuevo = copiar(mapa);
      nuevo[jugador][accion] = code;
      aplicar(nuevo);
      return { ok: true };
    },
    restaurar() {
      aplicar(copiar(POR_DEFECTO));
    },
    /** Registra un aviso de cambio; devuelve la función para quitarlo. */
    alCambiar(oyente) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
  };
}
