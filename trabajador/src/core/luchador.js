// Estado de un luchador y su máquina de estados de movimiento.
import {
  ANIMACIONES, SUELO, FACTOR_SALTO_HORIZONTAL,
  ARRIBA, ABAJO, IZQ, DER,
} from './constantes.js';
import { obtenerPersonaje } from '../data/personajes.js';

/** Estados en los que el jugador tiene el control. Los de combate quedan fuera de esta lista. */
const ESTADOS_LIBRES = Object.freeze(['reposo', 'caminar', 'agacharse']);

export function crearLuchador(id, x, mira) {
  const { estadisticas } = obtenerPersonaje(id);
  return {
    id,
    x,
    y: SUELO,
    vx: 0,
    vy: 0,
    mira,
    enSuelo: true,
    estado: 'reposo',
    anim: 'reposo',
    cuadro: 0,
    tiempoAnim: 0,
    vida: estadisticas.vida,
    vidaMaxima: estadisticas.vida,
    energia: 0,
    // Combate (ver core/combate.js).
    ataque: null,
    aturdimiento: 0,
    combo: 0,
    empuje: 0,
    previos: 0,
    bufer: null,
    usoAereo: false,
    // Especiales (ver core/comandos.js).
    reloj: 0,
    direcciones: [],
  };
}

/** Cambia de estado; la animación solo se reinicia si el estado es distinto. */
export function cambiarEstado(l, estado, anim = estado) {
  l.estado = estado;
  if (l.anim !== anim) {
    l.anim = anim;
    l.cuadro = 0;
    l.tiempoAnim = 0;
  }
}

/** Aplica las entradas de este tick a las velocidades y al estado. */
export function aplicarEntrada(l, bits, jugador, eventos) {
  if (!l.enSuelo || !ESTADOS_LIBRES.includes(l.estado)) return;

  const { velocidad, salto } = obtenerPersonaje(l.id).estadisticas;
  const direccion = (bits & DER ? 1 : 0) - (bits & IZQ ? 1 : 0);

  if (bits & ABAJO) {
    l.vx = 0;
    cambiarEstado(l, 'agacharse');
  } else if (bits & ARRIBA) {
    l.vx = direccion * velocidad * FACTOR_SALTO_HORIZONTAL;
    l.vy = -salto;
    l.enSuelo = false;
    cambiarEstado(l, 'saltar');
    eventos.push({ tipo: 'salto', jugador });
  } else if (direccion !== 0) {
    l.vx = direccion * velocidad;
    cambiarEstado(l, 'caminar');
  } else {
    l.vx = 0;
    cambiarEstado(l, 'reposo');
  }
}

/** Calcula el cuadro actual a partir de las duraciones y avanza el reloj de la animación. */
export function avanzarAnimacion(l, duraciones) {
  const duracion = duraciones[l.anim] ?? ANIMACIONES[l.anim].duracion;
  const bucle = ANIMACIONES[l.anim]?.bucle ?? false;
  const total = duracion.reduce((suma, d) => suma + d, 0);
  let t = bucle ? l.tiempoAnim % total : Math.min(l.tiempoAnim, total - 1);
  let cuadro = 0;
  while (t >= duracion[cuadro]) t -= duracion[cuadro++];
  l.cuadro = cuadro;
  l.tiempoAnim = bucle ? (l.tiempoAnim + 1) % total : Math.min(l.tiempoAnim + 1, total);
}
