// Teclado del navegador -> InputFrame por paso logico.
// Una pulsacion que empieza y termina entre dos pasos se conserva para el siguiente muestreo.
import { codigosDe, resolver } from './bindings.js';

/**
 * @param {object} o
 * @param {EventTarget} o.ventana          recibe keydown, keyup y blur
 * @param {EventTarget & {hidden?:boolean}} [o.documento]  recibe visibilitychange
 * @param {() => object} o.controles       juego de teclas vigente
 */
export function crearTeclado({ ventana, documento, controles }) {
  const mantenidas = new Set();
  const recientes = new Set(); // pulsadas desde el ultimo muestreo

  function alPulsar(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return; // atajos del navegador: ni se tocan ni mueven al luchador
    if (!codigosDe(controles()).has(e.code)) return;
    e.preventDefault();
    if (!e.repeat) recientes.add(e.code);
    mantenidas.add(e.code);
  }

  function alSoltar(e) {
    mantenidas.delete(e.code);
    if (codigosDe(controles()).has(e.code) && !(e.ctrlKey || e.altKey || e.metaKey)) e.preventDefault();
  }

  function soltarTodo() {
    mantenidas.clear();
    recientes.clear();
  }
  const alOcultar = () => { if (documento.hidden) soltarTodo(); };

  ventana.addEventListener('keydown', alPulsar);
  ventana.addEventListener('keyup', alSoltar);
  ventana.addEventListener('blur', soltarTodo);
  documento?.addEventListener('visibilitychange', alOcultar);

  return {
    /** Estado para UN paso logico; consume las pulsaciones breves. */
    muestrear() {
      const pulsadas = new Set([...mantenidas, ...recientes]);
      recientes.clear();
      return resolver(pulsadas, controles());
    },
    soltarTodo,
    destruir() {
      soltarTodo();
      ventana.removeEventListener('keydown', alPulsar);
      ventana.removeEventListener('keyup', alSoltar);
      ventana.removeEventListener('blur', soltarTodo);
      documento?.removeEventListener('visibilitychange', alOcultar);
    },
  };
}
