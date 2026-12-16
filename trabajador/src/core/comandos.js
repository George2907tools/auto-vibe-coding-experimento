// Búfer de direcciones y detección de las secuencias de especiales. Estado JSON puro.
//
// El búfer guarda solo los cambios de dirección: l.direcciones = [{ d, t }], donde `d` son los
// bits de abajo/izquierda/derecha y `t` el valor de l.reloj en que empezaron. Las secuencias se
// leen respecto a hacia dónde mira el luchador en el momento de pulsar el botón.
// Se aceptan diagonales y teclas traslapadas. Una dirección repetida (abajo, abajo) exige
// soltarla y volver a pulsarla.
import { ABAJO, IZQ, DER, GOLPE, PATADA } from './constantes.js';
import { obtenerPersonaje } from '../data/personajes.js';

/** Máximo entre el último tick de la primera dirección y la pulsación de la última. */
const VENTANA_DIRECCIONES = 18;
/** Máximo entre la pulsación de la última dirección y el botón. */
const VENTANA_BOTON = 10;
const MAX_ENTRADAS = 20;
const BOTONES = { golpe: GOLPE, patada: PATADA };

/** Registra las direcciones de este tick. */
export function registrarDirecciones(l, bits) {
  l.reloj++;
  const d = bits & (ABAJO | IZQ | DER);
  const ultima = l.direcciones[l.direcciones.length - 1];
  if (d === (ultima?.d ?? 0)) return;
  l.direcciones.push({ d, t: l.reloj });
  if (l.direcciones.length > MAX_ENTRADAS) l.direcciones.shift();
}

function bitDe(direccion, mira) {
  if (direccion === 'abajo') return ABAJO;
  return (direccion === 'adelante') === (mira > 0) ? DER : IZQ;
}

/** Devuelve el tick de la última dirección si la secuencia está completa y a tiempo, o null. */
function buscar(l, direcciones) {
  const lista = l.direcciones;
  const bits = direcciones.map((n) => bitDe(n, l.mira));
  const pulsada = (i, bit) => (lista[i].d & bit) !== 0;
  const nueva = (i, bit) => pulsada(i, bit) && !((lista[i - 1]?.d ?? 0) & bit);
  let fin = null;
  let i = lista.length - 1;
  for (let k = bits.length - 1; k >= 0; k--) {
    const bit = bits[k];
    // Si la anterior es la misma dirección, esta tiene que ser una pulsación nueva.
    const repetida = k > 0 && direcciones[k - 1] === direcciones[k];
    while (i >= 0 && !(repetida ? nueva(i, bit) : pulsada(i, bit))) i--;
    if (i < 0) return null;
    if (fin === null) {
      // Momento en que se pulsó la última dirección (aunque después cambiaran otras teclas).
      let j = i;
      while (j > 0 && !nueva(j, bit)) j--;
      fin = lista[j].t;
      if (l.reloj - fin > VENTANA_BOTON) return null;
    }
    if (k === 0) {
      // Último tick en que la primera dirección seguía pulsada.
      const hasta = i + 1 < lista.length ? lista[i + 1].t - 1 : l.reloj;
      if (fin - hasta > VENTANA_DIRECCIONES) return null;
    }
    i--;
  }
  return fin;
}

/**
 * Especial que completa este botón, o null. Gana la secuencia más larga y, entre iguales,
 * la terminada más recientemente.
 */
export function detectarEspecial(l, boton) {
  let mejor = null;
  for (const { id, secuencia } of obtenerPersonaje(l.id).especiales) {
    if (BOTONES[secuencia[secuencia.length - 1]] !== boton) continue;
    const direcciones = secuencia.slice(0, -1);
    const fin = buscar(l, direcciones);
    if (fin === null) continue;
    const largo = direcciones.length;
    if (!mejor || largo > mejor.largo || (largo === mejor.largo && fin > mejor.fin)) {
      mejor = { id, largo, fin };
    }
  }
  return mejor?.id ?? null;
}
