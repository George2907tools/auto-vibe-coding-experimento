// Detección de especiales (PLAN 5.7). Lógica pura.
import { especialesDe } from '../datos/especiales.js';

export const TAMANO_BUFFER = 41;
export const VENTANA_PASO = 12; // ticks máximos entre direcciones de la secuencia
export const VENTANA_BOTON = 10; // ticks máximos entre la última dirección y el botón
export const EDAD_BOTON = 6; // un botón pulsado durante el hitstop sigue valiendo
export const VENTANA_DESPEGUE = 10; // cancelación del salto hacia un especial que acaba en 'arriba'

export function crearBuffer() {
  return { tick: 0, datos: new Array(TAMANO_BUFFER).fill(null) };
}

/** Llamar en CADA tick (también durante hitstop). La orientación es la de este tick. */
export function registrar(buffer, entrada, orientacion) {
  const p = entrada?.pulsado ?? {};
  const direcciones = [];
  if (p.arriba) direcciones.push('arriba');
  if (p.abajo) direcciones.push('abajo');
  if (p.der) direcciones.push(orientacion === 1 ? 'adelante' : 'atras');
  if (p.izq) direcciones.push(orientacion === 1 ? 'atras' : 'adelante');
  buffer.tick += 1;
  buffer.datos[buffer.tick % TAMANO_BUFFER] = {
    tick: buffer.tick, direcciones, golpe: !!p.golpe, patada: !!p.patada,
  };
}

export function vaciar(buffer) {
  buffer.datos.fill(null);
}

function leer(buffer, tick) {
  const d = tick > 0 ? buffer.datos[tick % TAMANO_BUFFER] : null;
  return d && d.tick === tick ? d : null;
}

/** ¿Los pasos 0..i aparecen antes de `tick`, con huecos de VENTANA_PASO como máximo? */
function pasosAntes(buffer, secuencia, i, tick) {
  if (i < 0) return true;
  for (let t = tick - 1; t >= tick - VENTANA_PASO; t -= 1) {
    if (leer(buffer, t)?.direcciones.includes(secuencia[i])
      && pasosAntes(buffer, secuencia, i - 1, t)) return true;
  }
  return false;
}

function cumple(buffer, secuencia, tickBoton) {
  for (let t = tickBoton; t >= tickBoton - VENTANA_BOTON; t -= 1) {
    const d = leer(buffer, t);
    if (!d || d.direcciones.length === 0) continue;
    // Solo cuenta la última pulsación de dirección anterior al botón.
    const ultimo = secuencia.length - 1;
    return d.direcciones.includes(secuencia[ultimo])
      && pasosAntes(buffer, secuencia, ultimo - 1, t);
  }
  return false;
}

/**
 * Especial que sale con `boton` ('golpe' | 'patada'), o null (ataque normal).
 * No modifica el búfer ni la energía.
 */
export function detectarEspecial(buffer, personajeId, energia, boton) {
  let tickBoton = 0;
  for (let t = buffer.tick; t >= buffer.tick - EDAD_BOTON; t -= 1) {
    if (leer(buffer, t)?.[boton]) {
      tickBoton = t;
      break;
    }
  }
  if (!tickBoton) return null;
  const candidatos = especialesDe(personajeId)
    .filter((e) => e.boton === boton && energia >= e.costo)
    .sort((a, b) => b.secuencia.length - a.secuencia.length || b.costo - a.costo);
  return candidatos.find((e) => cumple(buffer, e.secuencia, tickBoton)) ?? null;
}

/**
 * ¿Este especial puede cancelar un salto recién iniciado? `ticksDesdeDespegue` es 0 en el
 * tick del despegue (con el luchador actual: tickEstado del estado 'saltar' antes de avanzar, +1).
 */
export function puedeCancelarSalto(especial, ticksDesdeDespegue) {
  return !!especial && especial.secuencia.at(-1) === 'arriba'
    && ticksDesdeDespegue >= 0 && ticksDesdeDespegue <= VENTANA_DESPEGUE;
}
