// Maquina de estados del luchador (T-09/T-10). Modulo puro.
// Estados: idle, walk, crouch, air (con o sin patada), attack, hit, block, launch, down, getup, ko.
import { duracionGolpe, frameDeGolpe, golpeDe } from '../data/moves.js';
import { SUELO_Y } from '../data/stages.js';
import { FISICA, cuerpoDesde, impulsoSalto, limitar, medioDe, velocidadCaminar, velocidadSalto, PASOS_POR_SEGUNDO } from './physics.js';

const ANIM = { idle: 'idle', walk: 'walk', crouch: 'crouch', air: 'jump', hit: 'hit', launch: 'fall', down: 'fall', ko: 'fall', getup: 'getup' };
export const PASOS_EN_SUELO = 36; // tumbado antes de levantarse
const IMPULSO_DERRIBO = 4; // px/paso hacia arriba

/** @param {object} o.personaje  entrada de data/characters.js; @param {object} o.datos  JSON del sprite */
export function crearLuchador({ personaje, datos, x, mirando }) {
  return {
    id: personaje.id,
    stats: personaje.stats,
    cuerpo: cuerpoDesde(datos),
    vida: personaje.stats.vida,
    x,
    y: SUELO_Y,
    altura: 0,
    vx: 0,
    vy: 0,
    mirando,
    estado: 'idle',
    postura: 'pie',
    atras: false,
    anim: 'idle',
    animPasos: 0,
    frame: 0,
    ataque: null, // {id, t, impacto}
    reloj: 0, // pasos restantes de aturdimiento, de suelo o de levantarse
    empuje: null, // {dir, resto} retroceso pendiente
    reaccion: null, // animacion de golpe recibido que entra en el paso siguiente
  };
}

function cambiar(f, estado, anim = ANIM[estado]) {
  f.estado = estado;
  if (f.anim === anim) return;
  f.anim = anim;
  f.animPasos = -1; // actualizarAnimacion lo deja en 0 en este mismo paso
}

/** Aturdimiento por golpe ('hit') o por bloqueo ('block'). */
export function aturdir(f, estado, pasos, postura = 'pie') {
  f.ataque = null;
  f.vx = 0;
  f.atras = false;
  f.reloj = pasos;
  f.postura = estado === 'block' && postura === 'agachado' ? 'agachado' : 'pie';
  reaccionar(f, estado, estado === 'block' ? (f.postura === 'agachado' ? 'crouchBlock' : 'block') : 'hit');
}

/**
 * Cambia el estado ya, pero el dibujo de la reaccion empieza en el paso siguiente: durante la pausa de impacto
 * se ve el instante del contacto. Cada golpe reinicia la animacion.
 */
function reaccionar(f, estado, anim) {
  f.estado = estado;
  f.reaccion = anim;
}

/** Cae (barrido, golpe en el aire o KO): no se le puede golpear hasta que se levante. */
export function derribar(f, dir) {
  f.ataque = null;
  f.postura = 'pie';
  f.atras = false;
  f.reloj = 0;
  f.vx = dir * 0.8;
  f.vy = IMPULSO_DERRIBO;
  reaccionar(f, 'launch', ANIM.launch);
}

function atacar(f, id, eventos) {
  f.ataque = { id, t: 0, impacto: false };
  if (f.estado !== 'air') {
    f.vx = 0;
    f.atras = false;
    f.postura = id === 'crouchPunch' || id === 'crouchKick' ? 'agachado' : 'pie';
    f.estado = 'attack';
  }
  f.anim = id;
  f.animPasos = -1;
  eventos.push('ataque');
}

/** Golpe que piden las pulsaciones de este paso desde el suelo, o null. */
function golpePedido(f, input, pulsos) {
  if (input.down) return pulsos.kick ? 'crouchKick' : pulsos.punch ? 'crouchPunch' : null;
  const lateral = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (pulsos.punch) return lateral === f.mirando ? 'highPunch' : 'punch';
  return pulsos.kick ? 'kick' : null;
}

function controlar(f, input, pulsos, eventos, amenaza) {
  const lateral = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const golpe = golpePedido(f, input, pulsos);
  f.postura = 'pie';
  if (input.up && !input.down) {
    cambiar(f, 'air');
    f.vx = lateral * velocidadSalto(f.stats);
    f.vy = impulsoSalto(f.stats);
    f.atras = lateral !== 0 && lateral !== f.mirando;
    eventos.push('salto');
    if (pulsos.kick) atacar(f, 'jumpKick', eventos);
  } else if (golpe) {
    atacar(f, golpe, eventos);
  } else if (amenaza && lateral === -amenaza) {
    // En guardia: con un ataque encima, "atras" no camina (se saldria del alcance) sino que cubre.
    f.vx = 0;
    f.atras = false;
    f.reloj = 0;
    f.postura = input.down ? 'agachado' : 'pie';
    cambiar(f, 'block', input.down ? 'crouchBlock' : 'block');
  } else if (input.down && !input.up) {
    cambiar(f, 'crouch');
    f.postura = 'agachado';
    f.vx = 0;
    f.atras = false;
  } else if (lateral !== 0) {
    cambiar(f, 'walk');
    f.atras = lateral !== f.mirando;
    f.vx = lateral * velocidadCaminar(f.stats) * (f.atras ? FISICA.factorAtras : 1);
  } else {
    cambiar(f, 'idle');
    f.vx = 0;
    f.atras = false;
  }
}

/** Avanza relojes (ataque, aturdimiento, suelo) y termina lo que haya acabado. */
function avanzarRelojes(f, datos, eventos) {
  if (f.ataque) {
    const g = golpeDe(f.id, f.ataque.id);
    f.ataque.t++;
    if (f.ataque.t === g.inicio + g.activo && !f.ataque.impacto) eventos.push('whiff');
    if (f.estado === 'attack' && f.ataque.t >= duracionGolpe(g)) {
      f.ataque = null;
      f.estado = 'libre';
    }
  } else if (f.estado === 'hit' || f.estado === 'block') {
    if (--f.reloj <= 0) f.estado = 'libre';
  } else if (f.estado === 'down') {
    if (--f.reloj <= 0) {
      const { frames, fps } = datos.animations.getup;
      f.reloj = Math.ceil((frames * PASOS_POR_SEGUNDO) / fps);
      cambiar(f, 'getup');
    }
  } else if (f.estado === 'getup') {
    if (--f.reloj <= 0) f.estado = 'libre';
  }
}

/**
 * Aplica la entrada de un paso y mueve al luchador. `pulsos` marca los botones recien pulsados (mantener no
 * repite). `amenaza` es el lado (-1/1) del rival que esta atacando cerca, o 0.
 * Devuelve los nombres de los eventos ocurridos.
 */
export function moverLuchador(f, input, pulsos = {}, datos = null, amenaza = 0) {
  const eventos = [];
  avanzarRelojes(f, datos, eventos);

  if (f.estado === 'air') {
    if (pulsos.kick && !f.ataque && !f.pateo) atacar(f, 'jumpKick', eventos);
  } else if (['idle', 'walk', 'crouch', 'libre'].includes(f.estado)) {
    controlar(f, input, pulsos, eventos, amenaza);
  } else if (f.estado === 'block') {
    // Durante el aturdimiento de bloqueo se puede cambiar entre bloqueo alto y bajo.
    f.postura = input.down ? 'agachado' : 'pie';
    cambiar(f, 'block', input.down ? 'crouchBlock' : 'block');
  }
  if (f.ataque?.id === 'jumpKick') f.pateo = true;

  f.x = limitar(f.x + f.vx, medioDe(f));

  if (f.estado === 'air' || f.estado === 'launch') {
    // Integracion exacta con aceleracion constante: el apice coincide con la altura del personaje.
    f.altura += f.vy - FISICA.gravedad / 2;
    f.vy -= FISICA.gravedad;
    if (f.altura <= 0 && f.vy < 0) {
      f.altura = 0;
      f.vy = 0;
      f.vx = 0;
      f.atras = false;
      f.pateo = false;
      if (f.estado === 'launch') {
        f.reloj = PASOS_EN_SUELO;
        cambiar(f, f.vida > 0 ? 'down' : 'ko');
        eventos.push('caida');
      } else {
        f.ataque = null;
        cambiar(f, 'idle');
        eventos.push('aterrizaje');
      }
    }
    f.y = SUELO_Y - f.altura;
  }
  return eventos;
}

/** Frame vigente; lo calcula el motor para que las cajas coincidan con lo dibujado. */
export function actualizarAnimacion(f, datos) {
  if (f.reaccion) {
    f.anim = f.reaccion;
    f.reaccion = null;
    f.animPasos = -1;
  }
  f.animPasos++;
  if (f.ataque) {
    f.frame = frameDeGolpe(datos.anims[f.anim], golpeDe(f.id, f.ataque.id), f.ataque.t);
    return;
  }
  const { frames, fps, loop } = datos.animations[f.anim];
  if (f.estado === 'air') {
    // La pose depende de la fase del salto, no del reloj: despegue, subida, bajada y aterrizaje.
    const v0 = impulsoSalto(f.stats);
    const fase = (v0 - f.vy) / (2 * v0);
    const i = fase < 0.08 ? 0 : fase < 0.5 ? 1 : fase < 0.92 ? 2 : 3;
    f.frame = Math.min(i, frames - 1);
    return;
  }
  const i = Math.floor((f.animPasos * fps) / PASOS_POR_SEGUNDO);
  // Caida: en el aire los tres primeros frames; en el suelo, los dos tumbados.
  if (f.estado === 'launch') { f.frame = Math.min(i, 2); return; }
  if (f.estado === 'down' || f.estado === 'ko') { f.frame = f.animPasos < 6 ? 3 : 4; return; }
  const frame = loop ? i % frames : Math.min(i, frames - 1);
  f.frame = f.estado === 'walk' && f.atras ? (frames - 1 - frame) : frame; // hacia atras, el paso al reves
}
