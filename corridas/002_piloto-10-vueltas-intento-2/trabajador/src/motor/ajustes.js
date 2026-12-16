// Ajustes persistentes: volúmenes y dificultad.

export const CLAVE = 'rudos.ajustes.v1';
export const DIFICULTADES = Object.freeze(['facil', 'normal', 'dificil']);
export const POR_DEFECTO = Object.freeze({ musica: 0.6, efectos: 0.8, dificultad: 'normal' });

const esVolumen = (v) => typeof v === 'number' && v >= 0 && v <= 1;
const VALIDOS = { musica: esVolumen, efectos: esVolumen, dificultad: (v) => DIFICULTADES.includes(v) };

function almacenDelNavegador() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function crearAjustes(almacen = almacenDelNavegador()) {
  const oyentes = new Set();
  const actual = { ...POR_DEFECTO };
  try {
    const guardado = JSON.parse(almacen?.getItem(CLAVE) ?? 'null');
    for (const [campo, valido] of Object.entries(VALIDOS)) {
      if (valido(guardado?.[campo])) actual[campo] = guardado[campo];
    }
  } catch {
    // Datos ilegibles: valen los de por defecto.
  }

  return {
    leer: () => ({ ...actual }),
    /** Los volúmenes se acotan a 0..1; los valores de otro tipo se ignoran. */
    cambiar(parcial) {
      for (const [campo, valido] of Object.entries(VALIDOS)) {
        let v = parcial?.[campo];
        if (campo !== 'dificultad' && Number.isFinite(v)) v = Math.round(Math.min(1, Math.max(0, v)) * 100) / 100;
        if (valido(v)) actual[campo] = v;
      }
      try {
        almacen?.setItem(CLAVE, JSON.stringify(actual));
      } catch {
        // Sin espacio o bloqueado: vale solo para esta sesión.
      }
      for (const oyente of oyentes) oyente({ ...actual });
    },
    /** Registra un aviso de cambio; devuelve la función para quitarlo. */
    alCambiar(oyente) {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
  };
}
