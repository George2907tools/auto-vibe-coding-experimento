// Combate: ataques, bloqueo, impactos, aturdimiento, combos y energía. Estado JSON puro.
import { ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, ENERGIA_MAXIMA, SUELO } from './constantes.js';
import { cajaMundo, hurtbox, seSolapan } from './cajas.js';
import { cambiarEstado } from './luchador.js';
import { obtenerPersonaje } from '../data/personajes.js';
import { COMUNES, MOVIMIENTOS, duracionTotal } from '../data/movimientos.js';
import { registrarDirecciones, detectarEspecial } from './comandos.js';
import { crearProyectil, cajaProyectil, tieneProyectil } from './proyectil.js';

const TICKS_BUFER = 8;
export const CADENA_MAXIMA = 4;
/** Se puede cancelar hasta estos ticks después del final de la fase activa. */
const VENTANA_CANCELA = 5;
const ESCALADO_COMBO = Object.freeze([100, 100, 80, 70]);
const DISTANCIA_AMENAZA = 140;
const ATURDIMIENTO_DERRIBO = 30;
/** Parte del daño que un especial hace a través de la guardia. */
const DANIO_BLOQUEADO = 0.15;
const IMPULSO_DERRIBO = 4;
const ENERGIA_BLOQUEO = { atacante: 2, defensor: 3 };

const esBloqueo = (e) => e === 'bloqueo_pie' || e === 'bloqueo_agachado';
const LIBRES = ['reposo', 'caminar', 'agacharse'];

const ESTADOS_DE_COMBATE = [...Object.keys(COMUNES), 'especial', 'recibir_golpe'];
const movimientoDe = (l) => MOVIMIENTOS[l.id][l.ataque.id];
const esEspecial = (ataque) => !(ataque.id in COMUNES);

/** Hitbox en coordenadas del mundo, o null si no hay ataque en fase activa. */
export function hitbox(l) {
  if (l.ataque === null) return null;
  const m = movimientoDe(l);
  if (m.cajas.golpe.length === 0) return null; // los proyectiles tienen su propia caja
  if (l.ataque.tick < m.arranque || l.ataque.tick >= m.arranque + m.activo) return null;
  return cajaMundo(m.cajas.golpe[0], l.x, l.y, l.mira);
}

/** Reinicia la animación aunque sea la misma (golpe seguido de golpe). */
function reiniciarEstado(l, estado) {
  l.anim = null;
  cambiarEstado(l, estado);
}

/** Avanza ataques y aturdimientos un tick. */
export function actualizarTemporizadores(l) {
  if (l.ataque !== null) {
    l.ataque.tick++;
    if (l.ataque.tick >= duracionTotal(movimientoDe(l))) {
      if (esEspecial(l.ataque)) l.vx = 0;
      l.ataque = null;
      if (l.enSuelo) cambiarEstado(l, 'reposo');
      else {
        cambiarEstado(l, 'saltar');
        l.tiempoAnim = 4; // cuadro de vuelo, sin repetir el impulso
      }
    }
  }
  // Si algo externo (fin de round) quitó el ataque o el aturdimiento, no queda atascado.
  else if (l.aturdimiento === 0 && l.enSuelo && ESTADOS_DE_COMBATE.includes(l.estado)) {
    cambiarEstado(l, 'reposo');
  }
  if (l.aturdimiento > 0 && l.enSuelo && l.vida > 0) {
    l.aturdimiento--;
    if (l.aturdimiento === 0) cambiarEstado(l, 'reposo');
  }
}

/** Desplazamiento, salto y lanzamiento propios del especial en curso. */
export function actualizarEspecial(estado, jugador) {
  const l = estado.luchadores[jugador];
  if (l.ataque === null || !esEspecial(l.ataque)) return;
  const m = movimientoDe(l);
  const { tick } = l.ataque;
  if (m.avance && l.enSuelo) {
    const [velocidad, desde, hasta] = m.avance;
    l.vx = tick >= desde && tick < hasta ? l.mira * velocidad : 0;
  }
  if (m.salto && tick === m.salto.tick) {
    l.enSuelo = false;
    l.vy = -m.salto.vy;
    l.vx = l.mira * m.salto.vx;
  }
  if (m.proyectil && tick === m.arranque && !tieneProyectil(estado, jugador)) {
    estado.proyectiles.push(crearProyectil(l, jugador, m));
  }
}

/** El contador de combo dura mientras el rival siga sin recuperarse. */
export function actualizarCombo(l, rival) {
  if (rival.estado !== 'recibir_golpe' && rival.estado !== 'caer') l.combo = 0;
}

/** ¿Hay un ataque o un proyectil cerca que todavía puede tocar? Solo decide la postura de guardia. */
export function hayAmenaza(l, rival, proyectiles = [], jugador = 0) {
  const vieneProyectil = proyectiles.some((p) => p.dueno !== jugador
    && (l.x - p.x) * p.vx > 0 && Math.abs(l.x - p.x) <= DISTANCIA_AMENAZA);
  if (vieneProyectil) return true;
  if (rival.ataque === null || rival.ataque.conecto) return false;
  const m = movimientoDe(rival);
  if (m.proyectil) return false;
  return rival.ataque.tick < m.arranque + m.activo
    && Math.abs(rival.x - l.x) <= Math.max(DISTANCIA_AMENAZA, m.alcance ?? 0);
}

/** ¿Se mantiene la dirección contraria al rival? */
function vaAtras(l, rival, bits) {
  const lado = Math.sign(rival.x - l.x) || l.mira;
  return (bits & (lado > 0 ? IZQ : DER)) !== 0 && (bits & (lado > 0 ? DER : IZQ)) === 0;
}

function puedeCancelar(ataque, nuevo) {
  const m = COMUNES[ataque.id];
  if (!m) return false; // los especiales no cancelan
  if (ataque.tocado !== 'golpe' || ataque.cadena >= CADENA_MAXIMA) return false;
  if (ataque.tick > m.arranque + m.activo + VENTANA_CANCELA) return false;
  if (!m.cancelaEn.includes(nuevo)) return false;
  // El mismo golpe débil solo puede encadenarse consigo mismo una vez seguida.
  return !(nuevo === ataque.id && ataque.repetido);
}

function atacar(l, id, jugador, eventos) {
  const previo = l.ataque;
  l.ataque = {
    id, tick: 0, conecto: false, tocado: null,
    cadena: previo ? previo.cadena + 1 : 1,
    repetido: previo !== null && previo.id === id,
  };
  if (l.enSuelo) l.vx = 0;
  else l.usoAereo = true;
  l.bufer = null;
  reiniciarEstado(l, id);
  eventos.push({ tipo: 'ataque', jugador, ataque: id });
}

function lanzarEspecial(l, id, jugador, eventos) {
  const previo = l.ataque;
  l.ataque = {
    id, tick: 0, conecto: false, tocado: null,
    cadena: previo ? previo.cadena + 1 : 1, repetido: false,
  };
  l.energia -= MOVIMIENTOS[l.id][id].costoEnergia;
  l.vx = 0;
  l.bufer = null;
  l.direcciones = [];
  reiniciarEstado(l, 'especial');
  eventos.push({ tipo: 'especial', jugador, especial: id });
}

/** El especial pedido, solo si hay energía y, si es proyectil, no queda uno en vuelo. */
function especialDisponible(l, proyectilEnVuelo) {
  const id = l.bufer?.especial;
  if (!id) return null;
  const m = MOVIMIENTOS[l.id][id];
  return l.energia >= m.costoEnergia && !(m.proyectil && proyectilEnVuelo) ? id : null;
}

/** Registra las pulsaciones nuevas (flanco) en el búfer de entrada. */
function leerBotones(l, bits) {
  registrarDirecciones(l, bits);
  const pulsados = bits & ~l.previos;
  l.previos = bits;
  if (l.bufer && --l.bufer.ticks <= 0) l.bufer = null;
  if (pulsados & (GOLPE | PATADA)) {
    const boton = pulsados & GOLPE ? GOLPE : PATADA;
    l.bufer = { boton, ticks: TICKS_BUFER, especial: detectarEspecial(l, boton) };
  }
}

/**
 * Ataques y guardia de un tick.
 * @returns {boolean} true si el movimiento normal no debe aplicarse.
 */
export function controlarCombate(l, rival, bits, amenaza, jugador, eventos, proyectilEnVuelo = false) {
  leerBotones(l, bits);

  if (l.aturdimiento > 0) {
    // En aturdimiento de bloqueo se puede cambiar de guardia.
    if (esBloqueo(l.estado) && vaAtras(l, rival, bits)) {
      cambiarEstado(l, bits & ABAJO ? 'bloqueo_agachado' : 'bloqueo_pie');
    }
    return true;
  }
  // Una guardia sin aturdimiento equivale a estar libre (sin reiniciar la animación).
  if (esBloqueo(l.estado)) l.estado = 'reposo';

  const boton = l.bufer?.boton;
  if (l.enSuelo) {
    const especial = especialDisponible(l, proyectilEnVuelo);
    if (especial) {
      const permitido = l.ataque === null
        ? LIBRES.includes(l.estado) : puedeCancelar(l.ataque, 'especial');
      if (permitido) {
        lanzarEspecial(l, especial, jugador, eventos);
        return true;
      }
    } else if (boton) {
      const [dePie, agachado] = boton === GOLPE
        ? ['golpe', 'golpe_agachado'] : ['patada', 'patada_agachada'];
      const id = bits & ABAJO ? agachado : dePie;
      const permitido = l.ataque === null ? LIBRES.includes(l.estado) : puedeCancelar(l.ataque, id);
      if (permitido) {
        atacar(l, id, jugador, eventos);
        return true;
      }
    }
  } else if (boton && l.ataque === null && l.estado === 'saltar' && !l.usoAereo) {
    atacar(l, 'ataque_aereo', jugador, eventos);
    return true;
  }
  if (l.ataque !== null) return true;

  const salta = (bits & ARRIBA) && !(bits & ABAJO);
  if (amenaza && l.enSuelo && !salta && LIBRES.includes(l.estado) && vaAtras(l, rival, bits)) {
    l.vx = 0;
    cambiarEstado(l, bits & ABAJO ? 'bloqueo_agachado' : 'bloqueo_pie');
    return true;
  }
  return false;
}

function bloquea(defensor, atacante, bits, altura) {
  if (!defensor.enSuelo || defensor.ataque !== null) return null;
  if (!LIBRES.includes(defensor.estado) && !esBloqueo(defensor.estado)) return null;
  if (!vaAtras(defensor, atacante, bits)) return null;
  const agachado = (bits & ABAJO) !== 0;
  if (altura !== 'medio' && altura !== (agachado ? 'bajo' : 'alto')) return null;
  return agachado ? 'bloqueo_agachado' : 'bloqueo_pie';
}

/** Daño final con fuerza, defensa y escalado según el número de golpe del combo. */
export function calcularDanio(base, idAtacante, idDefensor, combo) {
  const { fuerza } = obtenerPersonaje(idAtacante).estadisticas;
  const { defensa } = obtenerPersonaje(idDefensor).estadisticas;
  const escala = ESCALADO_COMBO[Math.min(combo, ESCALADO_COMBO.length) - 1];
  return Math.round((base * fuerza * escala) / (defensa * 100));
}

/** Calcula un impacto (cuerpo a cuerpo o de proyectil) sin modificar nada. */
function detectar(luchadores, bits, i, proyectil = null) {
  const atacante = luchadores[i];
  const defensor = luchadores[1 - i];
  if (!proyectil && (atacante.ataque === null || atacante.ataque.conecto)) return null;
  if (defensor.vida <= 0 || defensor.estado === 'caer') return null;
  const enCombo = defensor.estado === 'recibir_golpe';
  // Tope absoluto del combo, también si empezó con un ataque aéreo.
  if (enCombo && atacante.combo >= CADENA_MAXIMA) return null;
  const golpe = proyectil ? cajaProyectil(proyectil) : hitbox(atacante);
  const zona = hurtbox(defensor);
  if (!golpe || !seSolapan(golpe, zona)) return null;
  const id = proyectil ? proyectil.especial : atacante.ataque.id;
  const m = MOVIMIENTOS[atacante.id][id];
  const guardia = bloquea(defensor, atacante, bits[1 - i], m.altura);
  const combo = enCombo ? atacante.combo + 1 : 1;
  let danio = calcularDanio(m.danio, atacante.id, defensor.id, combo);
  if (guardia) {
    // Solo los especiales dañan a través de la guardia, y nunca dejan por debajo de 1 de vida.
    danio = id in COMUNES ? 0 : Math.min(defensor.vida - 1,
      Math.round(calcularDanio(m.danio, atacante.id, defensor.id, 1) * DANIO_BLOQUEADO));
  }
  return {
    i, m, guardia, combo, proyectil, danio,
    ataque: id,
    lado: (proyectil ? Math.sign(proyectil.vx) : Math.sign(defensor.x - atacante.x)) || atacante.mira,
    x: (Math.max(golpe.x, zona.x) + Math.min(golpe.x + golpe.ancho, zona.x + zona.ancho)) / 2,
    y: (Math.max(golpe.y, zona.y) + Math.min(golpe.y + golpe.alto, zona.y + zona.alto)) / 2,
  };
}

const sumarEnergia = (l, n) => { l.energia = Math.min(ENERGIA_MAXIMA, l.energia + n); };

/** Impacto de este jugador en este tick: su ataque o, si no toca, su proyectil. */
function impactoDe(estado, bits, i) {
  const directo = detectar(estado.luchadores, bits, i);
  if (directo) return directo;
  const proyectil = estado.proyectiles.find((p) => p.dueno === i);
  return proyectil ? detectar(estado.luchadores, bits, i, proyectil) : null;
}

/** Resuelve los dos impactos contra el mismo estado y después los aplica. */
export function resolverImpactos(estado, bits, eventos) {
  const { luchadores } = estado;
  const impactos = [0, 1].map((i) => impactoDe(estado, bits, i)).filter(Boolean);
  estado.proyectiles = estado.proyectiles.filter((p) => !impactos.some((v) => v.proyectil === p));

  // Primero el lado atacante: un intercambio de golpes no puede anular al otro.
  for (const { i, m, guardia, combo, proyectil } of impactos) {
    const atacante = luchadores[i];
    if (!proyectil) {
      atacante.ataque.conecto = true;
      atacante.ataque.tocado = guardia ? 'bloqueo' : 'golpe';
    }
    if (!guardia) atacante.combo = combo;
    sumarEnergia(atacante, guardia ? ENERGIA_BLOQUEO.atacante : m.energiaAlPegar);
  }

  for (const { i, m, guardia, combo, ataque, danio, lado, x, y } of impactos) {
    const defensor = luchadores[1 - i];
    defensor.ataque = null;
    defensor.bufer = null;
    defensor.vx = 0;
    defensor.empuje = lado * m.retroceso;
    sumarEnergia(defensor, guardia ? ENERGIA_BLOQUEO.defensor : m.energiaAlRecibir);
    defensor.vida = Math.max(0, defensor.vida - danio);
    if (guardia) {
      defensor.aturdimiento = m.aturdimientoBloqueo;
      cambiarEstado(defensor, guardia);
      eventos.push({ tipo: 'bloqueo', atacante: i, defensor: 1 - i, ataque, danio, x, y });
      continue;
    }
    if (m.derriba || !defensor.enSuelo || defensor.vida === 0) {
      defensor.aturdimiento = ATURDIMIENTO_DERRIBO;
      defensor.enSuelo = false;
      defensor.y = Math.min(defensor.y, SUELO - 1); // ya está en el aire en este mismo tick
      defensor.vy = -IMPULSO_DERRIBO;
      reiniciarEstado(defensor, 'caer');
    } else {
      defensor.aturdimiento = m.aturdimiento;
      reiniciarEstado(defensor, 'recibir_golpe');
    }
    eventos.push({ tipo: 'golpe', atacante: i, defensor: 1 - i, ataque, danio, combo, x, y });
  }
}
