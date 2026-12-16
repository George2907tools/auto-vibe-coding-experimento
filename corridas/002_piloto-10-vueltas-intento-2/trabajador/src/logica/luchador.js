// Máquina de estados del luchador: movimiento, ataques, aturdimiento y derribo.
import { movEspecial } from '../datos/especiales.js';
import { PERSONAJES } from '../datos/personajes.js';
import {
  FRICCION_RETROCESO, GRAVEDAD, IMPULSO_CANCELACION, MOVIMIENTO, RETROCESO_MINIMO, TICKS_LEVANTARSE, TICKS_TENDIDO,
} from '../datos/reglas.js';
import { puedeCancelar } from './combos.js';
import { detectarEspecial, puedeCancelarSalto, vaciar } from './comandos.js';
import { ganarEnergia } from './energia.js';
import { volar } from './fisica.js';
import { puedeLanzar } from './proyectiles.js';

const AGACHADOS = new Set(['agacharse', 'golpe_agachado', 'patada_agachada', 'bloqueo_agachado']);

export const NEUTRA = Object.freeze({
  arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false,
  pulsado: Object.freeze({}),
});

export function crearLuchador(datos, x, orientacion) {
  const tabla = MOVIMIENTO[datos.id];
  const ficha = PERSONAJES[datos.id];
  // Variante de color y vida extra (jefe) sobreviven a cada round: reiniciarRound
  // recrea al luchador a partir de sí mismo.
  const vidaMax = Math.round(ficha.vida * (datos.vidaExtra ?? 1));
  return {
    ...(datos.variante && { variante: datos.variante }),
    ...(datos.vidaExtra && { vidaExtra: datos.vidaExtra }),
    id: datos.id,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    orientacion,
    estado: 'reposo',
    tickEstado: 0,
    alto: datos.alto,
    ancho: datos.ancho,
    anchoEmpuje: datos.anchoEmpuje ?? ficha.anchoEmpuje,
    altoAgachado: datos.altoAgachado,
    altoActual: datos.alto,
    caminar: datos.caminar ?? tabla.caminar,
    salto: datos.salto ?? tabla.salto,
    vida: vidaMax,
    vidaMax,
    energia: 0,
    ataque: null, // { id, eslabon, arranque, activo, recuperacion, conectado }
    combo: 0, // golpes seguidos recibidos sin poder actuar
    avisoCombo: null, // { golpes, ticks }: rótulo del combo que está haciendo
    aturdido: 0,
    empujeX: 0,
    tendido: 0,
    pendiente: null, // botón pulsado durante el hitstop
    empujeRemoto: false, // empujado por un proyectil: no traspasa el retroceso al rival
    entrada: { izq: false, der: false, abajo: false },
  };
}

export function cambiarEstado(l, estado, reiniciar = false) {
  if (l.estado === estado && !reiniciar) {
    l.tickEstado += 1;
    return;
  }
  l.estado = estado;
  l.tickEstado = 0;
  l.altoActual = AGACHADOS.has(estado) ? l.altoAgachado : l.alto;
}

/**
 * Empieza el movimiento `id`. `eslabon` es su puesto en la cadena de combos: los
 * especiales deben pasar 'especial' (y su propio `mov` si no está en movimientos).
 */
export function atacar(l, id, eslabon = id, mov = PERSONAJES[l.id].movimientos[id]) {
  const { arranque, activo, recuperacion } = mov;
  l.ataque = { id, eslabon, arranque, activo, recuperacion, conectado: false };
  if (eslabon !== 'especial') {
    cambiarEstado(l, id, true);
    return;
  }
  Object.assign(l.ataque, {
    especial: true,
    desfaseAnim: mov.desfaseAnim,
    armadura: mov.armadura ?? 0,
    hechos: [], // índices de impactos que ya conectaron
  });
  // El estado lleva el nombre de la animación; el id del especial queda en ataque.id.
  cambiarEstado(l, mov.anim ?? l.estado, true);
}

/** Movimiento propio del especial en este tick: avance, salto y vuelo. */
function moverEspecial(l, jugador, eventos) {
  const a = l.ataque;
  const mov = movEspecial(a);
  const t = l.tickEstado;
  if (mov.avance && t >= a.arranque && t < a.arranque + a.activo) l.x += mov.avance * l.orientacion;
  const { salto } = mov;
  if (salto && t === salto.inicio) {
    l.vx = salto.vx * l.orientacion;
    l.vy = salto.alturaMax ? -Math.sqrt(2 * GRAVEDAD * Math.max(0, salto.alturaMax + l.y)) : -salto.vy;
    a.volando = true;
  }
  if (!a.volando) return;
  if (volar(l)) {
    // Al aterrizar termina la fase activa y empieza la recuperación.
    a.volando = false;
    a.activo = Math.max(0, t + 1 - a.arranque);
    eventos.push({ tipo: 'aterrizaje', jugador });
  } else if (t + 1 >= a.arranque + a.activo) {
    a.activo += 1; // sigue activo mientras esté en el aire
  }
}

/** Sale el especial: cobra la energía, vacía el búfer y empieza el movimiento. */
function lanzarEspecial(l, especial, jugador, eventos, buffer) {
  ganarEnergia(l, -especial.costo);
  if (buffer) vaciar(buffer);
  l.vx = 0;
  l.vy = 0;
  atacar(l, especial.id, 'especial', especial);
  eventos.push({ tipo: 'especial', jugador, id: especial.id, costo: especial.costo });
  moverEspecial(l, jugador, eventos);
}

/** Especial que pide `boton` y se puede lanzar ahora (1 proyectil por jugador), o null. */
function especialPedido(l, boton, jugador, contexto) {
  if (!boton || !contexto?.buffer) return null;
  const e = detectarEspecial(contexto.buffer, l.id, l.energia, boton);
  return e?.proyectil && !puedeLanzar(contexto.proyectiles, jugador) ? null : e;
}

const movimientoDe = (boton, abajo) =>
  (abajo ? `${boton}_agachado`.replace('patada_agachado', 'patada_agachada') : boton);

/** Único punto de cancelación: con el ataque conectado, encadena lo pedido (especial antes). */
function cancelar(l, boton, jugador, eventos, contexto) {
  if (!boton || l.ataque.sinCancelar) return false;
  const especial = especialPedido(l, boton, jugador, contexto);
  if (especial && puedeCancelar(l, 'especial')) {
    lanzarEspecial(l, especial, jugador, eventos, contexto.buffer);
  } else {
    const id = movimientoDe(boton, l.entrada.abajo);
    if (!puedeCancelar(l, id)) return false;
    atacar(l, id);
  }
  l.empujeX = l.orientacion * IMPULSO_CANCELACION;
  return true;
}

const botonDe = (entrada) => (entrada.pulsado?.patada ? 'patada' : entrada.pulsado?.golpe ? 'golpe' : null);

function retroceder(l) {
  if (!l.empujeX) return;
  l.x += l.empujeX;
  l.empujeX *= FRICCION_RETROCESO;
  if (Math.abs(l.empujeX) < RETROCESO_MINIMO) l.empujeX = 0;
}

function pasoDerribado(l, jugador, eventos) {
  cambiarEstado(l, 'caer');
  if (l.y < 0 || l.vy < 0) {
    if (volar(l)) eventos.push({ tipo: 'aterrizaje', jugador });
    return;
  }
  if (l.vida <= 0) return; // KO: queda tendido
  l.tendido += 1;
  if (l.tendido >= TICKS_TENDIDO) {
    l.tendido = 0;
    cambiarEstado(l, 'levantarse');
  }
}

/** Estados que no aceptan órdenes. Devuelve true si el tick ya quedó resuelto. */
function pasoOcupado(l, jugador, eventos, boton, contexto) {
  if (l.estado === 'caer') {
    pasoDerribado(l, jugador, eventos);
    return true;
  }
  if (l.estado === 'levantarse') {
    if (l.tickEstado + 1 >= TICKS_LEVANTARSE) return false;
    l.tickEstado += 1;
    return true;
  }
  if (l.estado === 'victoria') {
    l.tickEstado += 1;
    return true;
  }
  if (l.aturdido > 0) {
    l.aturdido -= 1;
    if (l.aturdido === 0) return false;
    l.tickEstado += 1;
    return true;
  }
  if (!l.ataque) return false;
  if (cancelar(l, boton, jugador, eventos, contexto)) return true;
  if (l.estado === 'ataque_aereo') {
    l.tickEstado += 1;
    if (volar(l)) {
      l.ataque = null;
      cambiarEstado(l, 'reposo');
      eventos.push({ tipo: 'aterrizaje', jugador });
    }
    return true;
  }
  const { arranque, activo, recuperacion } = l.ataque;
  if (l.tickEstado + 1 >= arranque + activo + recuperacion) {
    l.ataque = null;
    return false;
  }
  l.tickEstado += 1;
  if (l.ataque.especial) moverEspecial(l, jugador, eventos);
  return true;
}

/** Aplica un tick de entrada y movimiento. Añade a `eventos` lo ocurrido. */
export function pasoLuchador(l, entrada, jugador, eventos, contexto) {
  l.entrada = { izq: !!entrada.izq, der: !!entrada.der, abajo: !!entrada.abajo };
  const boton = botonDe(entrada) ?? l.pendiente;
  l.pendiente = null;
  retroceder(l);
  if (pasoOcupado(l, jugador, eventos, boton, contexto)) return;

  const especial = especialPedido(l, boton, jugador, contexto);
  // En el aire solo sale el que cancela el despegue (termina en 'arriba').
  if (especial && (l.estado !== 'saltar' || puedeCancelarSalto(especial, l.tickEstado + 1))) {
    lanzarEspecial(l, especial, jugador, eventos, contexto.buffer);
    return;
  }

  const direccion = (entrada.der ? 1 : 0) - (entrada.izq ? 1 : 0);
  let despega = false;

  if (l.estado !== 'saltar') {
    if (boton) {
      l.vx = 0;
      atacar(l, movimientoDe(boton, entrada.abajo));
      return;
    }
    if (entrada.abajo) {
      l.vx = 0;
      cambiarEstado(l, 'agacharse');
      return;
    }
    if (!entrada.arriba) {
      l.vx = direccion * l.caminar;
      l.x += l.vx;
      cambiarEstado(l, direccion === 0 ? 'reposo' : 'caminar');
      return;
    }
    // Despegue: la dirección queda fijada hasta aterrizar.
    l.vx = direccion * l.caminar;
    l.vy = -l.salto;
    despega = true;
    eventos.push({ tipo: 'salto', jugador });
  } else if (boton) {
    atacar(l, 'ataque_aereo');
    if (volar(l)) {
      l.ataque = null;
      cambiarEstado(l, 'reposo');
      eventos.push({ tipo: 'aterrizaje', jugador });
    }
    return;
  }

  cambiarEstado(l, 'saltar');
  if (volar(l) && !despega) {
    cambiarEstado(l, 'reposo');
    eventos.push({ tipo: 'aterrizaje', jugador });
  }
}

/** Gira hacia el rival; solo libre y en el suelo (ni en el aire, atacando o aturdido). */
export function mirarAlRival(l, rival) {
  const libre = ['reposo', 'caminar', 'agacharse', 'bloqueo', 'bloqueo_agachado'].includes(l.estado);
  if (!libre || rival.x === l.x) return;
  l.orientacion = rival.x > l.x ? 1 : -1;
}
