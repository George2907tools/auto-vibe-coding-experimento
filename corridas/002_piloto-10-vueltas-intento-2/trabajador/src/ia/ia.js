// IA del rival. Lógica pura y determinista: produce la misma entrada que el teclado.
//
// Juego limpio: del rival solo usa lo que se ve en pantalla (posición, animación y su
// avance, proyectiles, vida y energía), con `retardo` ticks de antigüedad. Nunca lee
// sus entradas ni su búfer, y su azar es propio (no toca el de la pelea).
import { especialesDe, movEspecial } from '../datos/especiales.js';
import { NIVELES_IA } from '../datos/ia.js';
import { PERSONAJES } from '../datos/personajes.js';
import { crearRng } from '../logica/rng.js';

const TECLAS = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada'];
const AEREOS = new Set(['saltar', 'ataque_aereo']);

const movDe = (id, ataque) => (ataque.especial ? movEspecial(ataque) : PERSONAJES[id].movimientos[ataque.id]);

/** Hasta dónde llega un movimiento, desde el centro de quien lo hace. */
function alcanceDe(mov) {
  const cajas = mov.cajas?.golpe ?? mov.impactos ?? [];
  const caja = Math.max(0, ...cajas.map((c) => c.x + c.w));
  const viaje = (mov.avance ?? 0) * mov.activo + (mov.salto ? mov.salto.vx * mov.activo : 0);
  return caja + viaje;
}

/** Copia de lo visible del rival y de los proyectiles. */
function mirar(pelea, jugador) {
  const r = pelea.luchadores[1 - jugador];
  const a = r.ataque;
  return {
    tick: pelea.tick,
    x: r.x,
    y: r.y,
    estado: r.estado,
    tickEstado: r.tickEstado,
    vida: r.vida,
    energia: r.energia,
    ataque: a && { id: a.id, especial: !!a.especial, respuesta: !!a.respuesta },
    proyectiles: pelea.proyectiles
      .filter((p) => p.jugador !== jugador)
      .map((p) => ({ id: p.especialId, x: p.x, w: p.w, vel: p.vel, orientacion: p.orientacion, altura: p.altura })),
  };
}

export function crearIA({ nivel = 'normal', jugador = 1, semilla = 1 } = {}) {
  const nombre = Object.hasOwn(NIVELES_IA, nivel) ? nivel : 'normal';
  const p = NIVELES_IA[nombre];
  let rng;
  let historia; // instantáneas de lo visible
  let cola; // pulsaciones pendientes (secuencias de especiales y botones)
  let anterior; // teclas del tick anterior, para calcular `pulsado`
  let intencion; // { dir: -1 atrás | 0 | 1 adelante, abajo, ticks }
  let defensa; // { agachado, hasta, clave }
  let vistas; // amenazas ya evaluadas (se decide una sola vez por ataque)
  let castigado;
  let encadenado;
  let espera;
  let memoria; // ataques del rival que ha visto: { clave, tick, altura }
  let hueco; // qué hacer en la pausa que sigue al último de ellos

  const azar = (chance) => rng() < chance;
  const elegir = (lista) => lista[Math.floor(rng() * lista.length)];

  function limpiar() {
    historia = [];
    cola = [];
    anterior = {};
    intencion = { dir: 0, abajo: false, ticks: 0 };
    defensa = null;
    vistas = new Set();
    castigado = null;
    encadenado = null;
    espera = 0;
    memoria = [];
    hueco = null;
  }

  function reiniciar() {
    rng = crearRng((Math.imul(semilla >>> 0, 2654435761) + jugador + 1) >>> 0);
    limpiar();
  }

  /** `teclas` usa direcciones absolutas. */
  function salida(teclas = {}) {
    const entrada = { pulsado: {} };
    for (const k of TECLAS) {
      entrada[k] = !!teclas[k];
      entrada.pulsado[k] = entrada[k] && !anterior[k];
    }
    anterior = entrada;
    return entrada;
  }

  const absolutas = (relativas, haciaRival) => {
    const t = {};
    for (const r of relativas) {
      if (r === 'adelante') t[haciaRival === 1 ? 'der' : 'izq'] = true;
      else if (r === 'atras') t[haciaRival === 1 ? 'izq' : 'der'] = true;
      else t[r] = true;
    }
    return t;
  };

  function encolarBoton(boton, abajo = false) {
    const base = abajo ? ['abajo'] : [];
    cola = [base, [...base, boton]];
  }

  function encolarEspecial(e) {
    cola = [[]];
    for (const paso of e.secuencia) cola.push([paso], []);
    cola.push([e.boton]);
  }

  /** Un especial que puede pagar y que tiene sentido a esta distancia. */
  function especialUtil(yo, dist, proyectilPropio) {
    const utiles = especialesDe(yo.id).filter((e) => {
      if (yo.energia < e.costo) return false;
      if (e.proyectil) return !proyectilPropio && dist > 90;
      if (e.contra) return dist < 120;
      return dist < alcanceDe(e) + 25;
    });
    return utiles.length ? elegir(utiles) : null;
  }

  /** Ataque o proyectil visto que puede alcanzarme: { clave, altura, hasta, llegada }. */
  function amenaza(yo, visto, rivalId) {
    const dist = Math.abs(visto.x - yo.x);
    if (visto.ataque) {
      const mov = movDe(rivalId, visto.ataque);
      const edad = visto.tickEstado + p.retardo;
      const fin = mov.arranque + mov.activo;
      const alcance = mov.contra || mov.proyectil ? 0 : alcanceDe(mov);
      const aereo = visto.estado === 'ataque_aereo' || visto.y < 0;
      if (alcance && dist < alcance + yo.ancho / 2 + (aereo ? 45 : 14) && (aereo || edad < fin)) {
        return {
          clave: `a${visto.ataque.id}:${visto.tick - visto.tickEstado}`,
          altura: mov.altura,
          hasta: visto.tick + Math.max(p.retardo + 1, aereo ? p.retardo + 8 : fin - visto.tickEstado + 2),
        };
      }
    }
    for (const pr of visto.proyectiles) {
      const x = pr.x + pr.vel * p.retardo * pr.orientacion;
      const hueco = pr.orientacion === 1 ? yo.x - yo.ancho / 2 - (x + pr.w) : x - (yo.x + yo.ancho / 2);
      if (hueco < -pr.w - yo.ancho) continue;
      const llegada = Math.max(0, hueco) / pr.vel;
      if (llegada > 30) continue;
      return {
        clave: `p${pr.id}:${Math.round((pr.x - pr.vel * pr.orientacion * visto.tick) / 8)}`,
        altura: pr.altura,
        hasta: visto.tick + p.retardo + Math.ceil(llegada) + 8,
        llegada,
      };
    }
    return null;
  }

  function defender(yo, visto, rivalId, ahora) {
    const a = amenaza(yo, visto, rivalId);
    if (a && !vistas.has(a.clave)) {
      vistas.add(a.clave);
      if (azar(p.reaccion)) {
        cola = [];
        if (a.llegada >= 14 && a.llegada <= 26 && azar(p.saltarProyectil)) {
          intencion = { dir: 0, abajo: false, ticks: 0 };
          cola = [['arriba', 'adelante']];
          defensa = null;
          return;
        }
        const bien = azar(p.acierto);
        const bajo = a.altura === 'bajo';
        const agachado = a.altura === 'medio' ? azar(0.3) : bien === bajo;
        defensa = { agachado, hasta: a.hasta };
      }
    }
    if (defensa && ahora >= defensa.hasta) defensa = null;
  }

  /** Castiga un ataque fallado o encadena el propio. Devuelve true si encoló algo. */
  function aprovechar(yo, visto, rivalId, dist, proyectilPropio) {
    const propio = yo.ataque;
    if (propio) {
      const clave = `${propio.id}:${historia.at(-1).tick - yo.tickEstado}`;
      if (!propio.conectado || propio.eslabon === 'especial' || cola.length || encadenado === clave) return false;
      encadenado = clave;
      if (!azar(p.combo)) return false;
      if (propio.id !== 'patada' && azar(0.7)) encolarBoton('patada');
      else {
        const e = especialUtil(yo, dist, proyectilPropio);
        if (!e) return false;
        encolarEspecial(e);
      }
      return true;
    }
    if (!visto.ataque) return false;
    const mov = movDe(rivalId, visto.ataque);
    const edad = visto.tickEstado + p.retardo;
    const resto = mov.arranque + mov.activo + mov.recuperacion - edad;
    if (edad < mov.arranque + mov.activo || resto < 5) return false;
    const clave = `${visto.ataque.id}:${visto.tick - visto.tickEstado}`;
    if (castigado === clave) return false;
    const movimientos = PERSONAJES[yo.id].movimientos;
    const margen = 18;
    const opciones = ['patada', 'golpe'].filter((id) => movimientos[id].arranque < resto
      && dist < alcanceDe(movimientos[id]) + margen);
    if (!opciones.length) return false;
    castigado = clave;
    if (!azar(p.castigo)) return false;
    defensa = null;
    encolarBoton(opciones.at(-1));
    return true;
  }

  /** Apunta cada ataque visto una sola vez y olvida los viejos. */
  function recordar(visto, rivalId) {
    if (visto.ataque) {
      const clave = `${visto.ataque.id}:${visto.tick - visto.tickEstado}`;
      if (memoria.at(-1)?.clave !== clave) {
        memoria.push({ clave, tick: visto.tick, altura: movDe(rivalId, visto.ataque).altura });
      }
    }
    while (memoria.length && visto.tick - memoria[0].tick > p.memoria) memoria.shift();
  }

  /**
   * Rival que repite ataques y está cerca: en la pausa que deja contragolpea o mantiene
   * la guardia a la espera del siguiente. Devuelve las teclas de guardia, o null.
   */
  function leer(yo, visto, dist, proyectilPropio) {
    if (memoria.length < 2 || visto.ataque || dist > p.cerca || AEREOS.has(yo.estado)) return null;
    const ultimo = memoria.at(-1);
    if (hueco?.clave !== ultimo.clave) {
      hueco = { clave: ultimo.clave, contra: azar(p.contra), cubrir: azar(p.anticipa) };
    }
    if (hueco.contra) {
      const movimientos = PERSONAJES[yo.id].movimientos;
      const opciones = ['golpe', 'patada'].filter((id) => dist < alcanceDe(movimientos[id]) + 14);
      if (opciones.length) {
        hueco.contra = false;
        encolarBoton(elegir(opciones));
        return null;
      }
    }
    if (!hueco.cubrir || cola.length) return null;
    return ultimo.altura === 'alto' ? ['atras'] : ['atras', 'abajo'];
  }

  function planear(yo, visto, dist, proyectilPropio) {
    intencion = { dir: 0, abajo: false, ticks: p.intervalo };
    if (azar(p.esperar)) return;
    if (azar(p.especial)) {
      const e = especialUtil(yo, dist, proyectilPropio);
      if (e) {
        encolarEspecial(e);
        return;
      }
    }
    const movimientos = PERSONAJES[yo.id].movimientos;
    const tiro = alcanceDe(movimientos.patada) + 16;
    const rivalEnSuelo = visto.estado !== 'caer' && visto.estado !== 'levantarse';
    if (dist <= tiro && rivalEnSuelo) {
      if (azar(p.atacar)) {
        const id = elegir(['golpe', 'golpe', 'patada', 'golpe_agachado', 'patada_agachada']);
        encolarBoton(id.startsWith('golpe') ? 'golpe' : 'patada', id.includes('_'));
      } else if (azar(p.guardia * 5)) intencion = { dir: -1, abajo: azar(0.5), ticks: p.intervalo };
      else intencion.dir = azar(p.retirada) ? -1 : elegir([0, 0, 1]);
      return;
    }
    if (dist < 190 && azar(0.12)) {
      cola = [[], ['arriba', 'adelante']];
      return;
    }
    if (azar(p.guardia)) intencion = { dir: -1, abajo: false, ticks: p.intervalo };
    else intencion.dir = rivalEnSuelo || dist > tiro + 20 ? 1 : 0;
  }

  function decidir(partida) {
    const { pelea, rounds } = partida;
    if (!rounds.puedenActuar) {
      limpiar();
      return salida();
    }
    const yo = pelea.luchadores[jugador];
    const rivalId = pelea.luchadores[1 - jugador].id; // el personaje elegido está a la vista
    historia.push(mirar(pelea, jugador));
    if (historia.length > p.retardo + 1) historia.shift();
    if (historia.length <= p.retardo) return salida();
    const visto = historia[0];
    const haciaRival = visto.x >= yo.x ? 1 : -1;
    const dist = Math.abs(visto.x - yo.x);
    const proyectilPropio = pelea.proyectiles.some((pr) => pr.jugador === jugador);

    const bloqueando = yo.estado === 'bloqueo' || yo.estado === 'bloqueo_agachado';
    const sinControl = yo.estado === 'caer' || yo.estado === 'levantarse' || yo.estado === 'victoria'
      || (yo.aturdido > 0 && !bloqueando);
    if (sinControl) {
      cola = [];
      defensa = null;
      intencion.ticks = 0;
      return salida();
    }

    recordar(visto, rivalId);
    defender(yo, visto, rivalId, pelea.tick);
    const castiga = aprovechar(yo, visto, rivalId, dist, proyectilPropio);
    if (defensa && !castiga && !yo.ataque) {
      cola = [];
      intencion.ticks = 0;
      return salida(absolutas(defensa.agachado ? ['atras', 'abajo'] : ['atras'], haciaRival));
    }
    const guardia = !castiga && !yo.ataque && !cola.length ? leer(yo, visto, dist, proyectilPropio) : null;
    if (guardia) {
      intencion.ticks = 0;
      return salida(absolutas(guardia, haciaRival));
    }
    if (cola.length) return salida(absolutas(cola.shift(), haciaRival));

    if (yo.ataque) return salida();
    if (AEREOS.has(yo.estado)) {
      if (yo.estado === 'saltar' && dist < 85 && azar(0.2)) {
        return salida(absolutas([azar(0.5) ? 'golpe' : 'patada'], haciaRival));
      }
      return salida();
    }
    if (espera > 0) espera -= 1;
    if (intencion.ticks <= 0 && espera <= 0) {
      planear(yo, visto, dist, proyectilPropio);
      espera = Math.ceil(p.intervalo * (0.5 + rng()));
      intencion.ticks = Math.min(intencion.ticks, espera);
      if (cola.length) return salida(absolutas(cola.shift(), haciaRival));
    }
    if (intencion.ticks <= 0) return salida();
    intencion.ticks -= 1;
    const rel = intencion.abajo ? ['abajo'] : [];
    if (intencion.dir) rel.push(intencion.dir > 0 ? 'adelante' : 'atras');
    return salida(absolutas(rel, haciaRival));
  }

  reiniciar();
  return { nivel: nombre, decidir, reiniciar };
}
