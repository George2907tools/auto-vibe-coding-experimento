// Ajustes persistentes en localStorage['rudos.settings']. Sin almacen o con datos danados se usan los valores
// por defecto; nunca lanza. El almacen se pide con una funcion porque el simple acceso a localStorage puede fallar.
import { asignar, controlesPorDefecto, copiarControles, validarControles } from '../input/bindings.js';

export const CLAVE = 'rudos.settings';

export function crearAjustes({ obtenerAlmacen }) {
  function leerTodo() {
    try {
      const datos = JSON.parse(obtenerAlmacen().getItem(CLAVE));
      return datos && typeof datos === 'object' && !Array.isArray(datos) ? datos : {};
    } catch {
      return {};
    }
  }

  let controles = validarControles(leerTodo().controles) ?? controlesPorDefecto();

  /** Devuelve false si no se pudo escribir (el cambio sigue vigente en memoria). */
  function guardar() {
    try {
      obtenerAlmacen().setItem(CLAVE, JSON.stringify({ ...leerTodo(), controles }));
      return true;
    } catch {
      return false;
    }
  }

  return {
    /** Referencia vigente; no modificarla. */
    controles: () => controles,
    reasignar(grupo, accion, code, opciones) {
      const r = asignar(controles, grupo, accion, code, opciones);
      if (!r.ok) return { ok: false, motivo: r.motivo, conflicto: r.conflicto };
      controles = r.controles;
      return { ok: true, guardado: guardar() };
    },
    restaurar() {
      controles = controlesPorDefecto();
      return { ok: true, guardado: guardar() };
    },
    copia: () => copiarControles(controles),
  };
}
