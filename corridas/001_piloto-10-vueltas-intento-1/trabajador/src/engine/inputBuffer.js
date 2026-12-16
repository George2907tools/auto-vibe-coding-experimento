// Historial reciente de un jugador, en pasos logicos, con las direcciones RELATIVAS a hacia donde mira
// (x = 1 adelante, -1 atras; y = 1 arriba, -1 abajo). Lo usaran los especiales (T-11). Modulo puro y serializable.

export const CAPACIDAD = 30;

export const crearBuffer = () => [];

/** Anade la entrada del paso `paso`; `pulsoPunch`/`pulsoKick` marcan el flanco (recien pulsado). */
export function registrar(buffer, input, mirando, paso, capacidad = CAPACIDAD) {
  const previa = buffer[buffer.length - 1];
  const lateral = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const entrada = {
    paso,
    x: lateral === 0 ? 0 : lateral * mirando,
    y: (input.up ? 1 : 0) - (input.down ? 1 : 0),
    punch: !!input.punch,
    kick: !!input.kick,
    pulsoPunch: !!input.punch && !previa?.punch,
    pulsoKick: !!input.kick && !previa?.kick,
  };
  buffer.push(entrada);
  if (buffer.length > capacidad) buffer.splice(0, buffer.length - capacidad);
  return entrada;
}

/** Entradas de los ultimos `ventana` pasos, de la mas antigua a la mas reciente. */
export function recientes(buffer, ventana = CAPACIDAD) {
  return buffer.slice(Math.max(0, buffer.length - ventana));
}
