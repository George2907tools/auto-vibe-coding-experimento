// IA: produce bits de entrada como un jugador. Decide sobre lo que vio hace `reaccion` ticks
// y nunca lee las entradas del rival (`previos`, `bufer`). Estado JSON puro, sin DOM.
import {
  ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, ANCHO_ESCENARIO, SUELO,
} from './constantes.js';
import { crearRng, aleatorio, enteroAleatorio } from './rng.js';
import { registrarDirecciones, detectarEspecial } from './comandos.js';
import { obtenerPersonaje } from '../data/personajes.js';
import { MOVIMIENTOS } from '../data/movimientos.js';

export const NIVELES = Object.freeze({
  facil: Object.freeze({
    reaccion: 30, agresividad: 0.28, bloqueo: 0.1, combo: 0.1, especial: 0.06,
    antiaereo: 0.05, castigo: 0.05, cautela: 0.06, pausa: [14, 34],
  }),
  normal: Object.freeze({
    reaccion: 15, agresividad: 0.55, bloqueo: 0.45, combo: 0.5, especial: 0.12,
    antiaereo: 0.4, castigo: 0.4, cautela: 0.15, pausa: [8, 20],
  }),
  dificil: Object.freeze({
    reaccion: 4, agresividad: 0.4, bloqueo: 0.95, combo: 0.95, especial: 0.18,
    antiaereo: 0.85, castigo: 0.95, cautela: 0.5, pausa: [4, 10],
  }),
});

const TICKS_PASO = 3; // duración de cada dirección de una secuencia
const TICKS_SOLTAR = 2; // entre dos direcciones iguales (p. ej. ↓↓)
const ESPECIAL_DESCONOCIDO = Object.freeze({
  arranque: 8, activo: 12, recuperacion: 16, altura: 'medio', alcance: 130,
});
const LIBRES = ['reposo', 'caminar', 'agacharse'];
const AGACHADOS = ['agacharse', 'golpe_agachado', 'patada_agachada', 'bloqueo_agachado'];

const movimiento = (personaje, id) => MOVIMIENTOS[personaje]?.[id] ?? ESPECIAL_DESCONOCIDO;
const cuerpo = (id) => obtenerPersonaje(id).cuerpo;

/** Distancia horizontal máxima, del ancla al borde del golpe. */
function alcance(personaje, id) {
  const m = movimiento(personaje, id);
  const caja = m.cajas?.golpe?.[0];
  return m.alcance ?? (caja ? caja[0] + caja[2] : ESPECIAL_DESCONOCIDO.alcance);
}

/** ¿El golpe llega en vertical a un rival con esa altura de cuerpo? */
function alcanzaAltura(personaje, id, altura) {
  const caja = movimiento(personaje, id).cajas?.golpe?.[0];
  return !caja || -(caja[1] + caja[3]) < altura;
}

/** Solo lo que se ve en pantalla del rival y los proyectiles. */
function observar(estado, jugador) {
  const r = estado.luchadores[1 - jugador];
  return {
    x: r.x, y: r.y, vx: r.vx, enSuelo: r.enSuelo, estado: r.estado,
    ataque: r.ataque ? { id: r.ataque.id, tick: r.ataque.tick, inicio: estado.tick - r.ataque.tick } : null,
    proyectiles: (estado.proyectiles ?? [])
      .filter((p) => p.dueno !== jugador)
      .map((p) => ({ especial: p.especial, x: p.x, y: p.y, vx: p.vx, ancho: p.ancho ?? 20 })),
  };
}

function estadoInicial(semilla) {
  return {
    rng: crearRng(semilla),
    vistos: [], // observaciones pendientes de "percibir"
    ultimo: 0, // bits emitidos en el tick anterior
    macro: [], // secuencia de bits en curso
    guardia: null, // { hasta, bajo }
    juzgado: null, // último ataque rival sobre el que ya decidió
    racha: null, // { id, veces }: especiales iguales seguidos
    juzgadoProyectil: null,
    antiaereo: null, // ¿se guarda del salto rival en curso?
    saltoProyectil: false,
    plan: { tipo: 'acercar', ticks: 0 },
    enlace: null, // decisión de combo para el golpe propio en curso
    parada: 0, // ticks seguidos sin desplazarse ni atacar
    ultimoRound: 0,
  };
}

export function crearIA({ jugador, nivel = 'normal', semilla = 1 }) {
  const cfg = NIVELES[nivel];
  if (!cfg) throw new Error(`Nivel desconocido: ${nivel}`);
  let m = estadoInicial(semilla);

  const azar = () => aleatorio(m.rng);
  const prob = (p) => azar() < p;
  const entre = ([a, b]) => a + enteroAleatorio(m.rng, b - a + 1);

  const haciaDe = (lado) => (lado > 0 ? DER : IZQ);
  const atrasDe = (lado) => (lado > 0 ? IZQ : DER);
  /** Pulsar exige flanco: si el botón ya estaba abajo, este tick se suelta. */
  const pulsar = (boton, extra = 0) => extra | (m.ultimo & boton ? 0 : boton);

  function secuencia(especial, lado) {
    const dir = { abajo: ABAJO, arriba: ARRIBA, adelante: haciaDe(lado), atras: atrasDe(lado) };
    const pasos = especial.secuencia.filter((s) => s in dir);
    const boton = especial.secuencia.includes('patada') ? PATADA : GOLPE;
    const bits = [];
    if (m.ultimo & boton) bits.push(0);
    let previa = 0;
    for (const paso of pasos) {
      if (dir[paso] === previa) for (let i = 0; i < TICKS_SOLTAR; i++) bits.push(0);
      for (let i = 0; i < TICKS_PASO; i++) bits.push(dir[paso]);
      previa = dir[paso];
    }
    bits.push(previa | boton, previa | boton);
    return bits;
  }

  function especialUtil(yo, rival, distancia) {
    const opciones = obtenerPersonaje(yo.id).especiales.filter((e) => {
      if (yo.energia < e.costo) return false;
      const mov = movimiento(yo.id, e.id);
      if (mov.tipo === 'proyectil') return distancia > 110;
      return distancia <= alcance(yo.id, e.id) + cuerpo(rival.id).ancho / 2;
    });
    if (!opciones.length) return null;
    // Con energía suficiente se prefiere el de costo.
    const caros = opciones.filter((e) => e.costo > 0);
    const lista = caros.length && prob(0.6) ? caros : opciones;
    const elegido = lista[enteroAleatorio(m.rng, lista.length)];
    return sinRepetir(elegido, opciones, yo, rival, distancia);
  }

  /** El mismo especial no sale más de 2 veces seguidas si hay otra cosa útil que hacer. */
  function sinRepetir(elegido, opciones, yo, rival, distancia) {
    let final = elegido;
    if (m.racha?.id === elegido.id && m.racha.veces >= 2) {
      const otros = opciones.filter((e) => e.id !== elegido.id);
      const normal = ['golpe', 'patada'].some(
        (id) => distancia <= alcance(yo.id, id) + cuerpo(rival.id).ancho / 2 - 2);
      if (otros.length) final = otros[enteroAleatorio(m.rng, otros.length)];
      else if (normal) return null;
    }
    m.racha = { id: final.id, veces: m.racha?.id === final.id ? m.racha.veces + 1 : 1 };
    return final;
  }

  /** El especial que saldría al pulsar `bits` con las direcciones que ya lleva, o null. */
  function especialAccidental(yo, bits) {
    const copia = { id: yo.id, mira: yo.mira, reloj: yo.reloj, direcciones: [...yo.direcciones] };
    registrarDirecciones(copia, bits);
    const id = detectarEspecial(copia, bits & GOLPE ? GOLPE : PATADA);
    return obtenerPersonaje(yo.id).especiales.find((e) => e.id === id && yo.energia >= e.costo) ?? null;
  }

  /**
   * Un ataque normal corta la racha de especiales. Caminar y golpear puede completar una
   * secuencia sin querer: cuenta para la racha y, si sería la tercera igual, no se pulsa.
   */
  function normalPulsado(yo, bits) {
    if (!(bits & (GOLPE | PATADA))) return bits;
    const e = especialAccidental(yo, bits);
    if (!e) m.racha = null;
    else if (m.racha?.id !== e.id) m.racha = { id: e.id, veces: 1 };
    else if (m.racha.veces < 2) m.racha.veces++;
    else return 0;
    return bits;
  }

  /** Elige un ataque de suelo que llegue; devuelve sus bits o null. */
  function golpear(yo, rival, visto, distancia, lado) {
    const agachado = AGACHADOS.includes(visto.estado);
    const alto = agachado ? cuerpo(rival.id).altoAgachado : cuerpo(rival.id).alto;
    const medio = cuerpo(rival.id).ancho / 2;
    const utiles = ['golpe', 'patada', 'golpe_agachado', 'patada_agachada'].filter(
      (id) => distancia <= alcance(yo.id, id) + medio - 2 && alcanzaAltura(yo.id, id, alto),
    );
    if (!utiles.length) return null;
    let lista = utiles;
    if (nivel !== 'facil') {
      // Contra la guardia: bajo si bloquea de pie, alto si bloquea agachado.
      const quiere = visto.estado === 'bloqueo_pie' ? 'bajo' : visto.estado === 'bloqueo_agachado' ? 'alto' : null;
      const contra = utiles.filter((id) => movimiento(yo.id, id).altura === quiere);
      if (contra.length) lista = contra;
      // Los golpes rápidos abren combos.
      else if (prob(cfg.combo * 0.6)) lista = utiles.filter((id) => id.startsWith('golpe'));
      if (!lista.length) lista = utiles;
    }
    const id = lista[enteroAleatorio(m.rng, lista.length)];
    const abajo = id.endsWith('agachado') || id.endsWith('agachada') ? ABAJO : 0;
    return normalPulsado(yo, pulsar(id.startsWith('golpe') ? GOLPE : PATADA, abajo || (prob(0.3) ? haciaDe(lado) : 0)));
  }

  /** Mientras el golpe propio conecta, encadena según el nivel. */
  function encadenar(yo, rival, distancia, lado) {
    const a = yo.ataque;
    if (a.tocado !== 'golpe') return 0;
    const clave = `${a.id}:${a.cadena}`;
    if (m.enlace?.clave !== clave || a.tick < m.enlace.tick) {
      let siguiente = null;
      if (prob(cfg.combo)) {
        if (a.id.startsWith('golpe') && a.cadena < 3) {
          siguiente = a.cadena === 1 && !a.repetido ? a.id : 'patada';
        } else if (a.id.startsWith('golpe') || a.id.startsWith('patada')) {
          siguiente = 'especial';
        }
      }
      m.enlace = { clave, siguiente };
    }
    m.enlace.tick = a.tick;
    const { siguiente } = m.enlace;
    if (!siguiente) return 0;
    if (siguiente === 'especial') {
      m.enlace.siguiente = null;
      const e = especialUtil(yo, rival, distancia);
      if (e) m.macro = secuencia(e, lado);
      return m.macro.shift() ?? 0;
    }
    const abajo = siguiente.endsWith('agachado') ? ABAJO : 0;
    return normalPulsado(yo, pulsar(siguiente.startsWith('golpe') ? GOLPE : PATADA, abajo));
  }

  /** Decide (una vez por ataque visto) si pone guardia. */
  function reaccionarAtaque(tick, yo, rival, visto, distancia) {
    const a = visto.ataque;
    if (!a || m.juzgado === a.inicio) return;
    const mov = movimiento(rival.id, a.id);
    const fin = a.inicio + mov.arranque + mov.activo;
    // El impacto se resuelve en el paso siguiente: la guardia sirve mientras tick < fin.
    if (tick >= fin) return;
    if (distancia > alcance(rival.id, a.id) + cuerpo(yo.id).ancho / 2 + 30) return;
    m.juzgado = a.inicio;
    if (!prob(cfg.bloqueo)) return;
    const bajo = mov.altura === 'bajo' || (mov.altura === 'medio' && prob(0.5));
    m.guardia = { hasta: fin + 1, bajo };
    m.macro = [];
  }

  function reaccionarProyectil(tick, yo, rival, visto) {
    for (const p of visto.proyectiles) {
      const x = p.x + p.vx * cfg.reaccion; // dónde está ahora
      const falta = (yo.x - x) * Math.sign(p.vx) - cuerpo(yo.id).ancho / 2 - p.ancho / 2;
      const llega = falta / Math.max(0.1, Math.abs(p.vx));
      if (llega < -4 || llega > 24) continue;
      const clave = `${p.especial}:${Math.sign(p.vx)}`;
      if (m.juzgadoProyectil?.clave === clave && tick < m.juzgadoProyectil.hasta) return;
      m.juzgadoProyectil = { clave, hasta: tick + Math.ceil(llega) + 8 };
      if (!prob(cfg.bloqueo)) return;
      const altura = movimiento(rival.id, p.especial).altura;
      m.macro = [];
      if (llega >= 12 && prob(0.35)) m.saltoProyectil = true;
      else m.guardia = { hasta: tick + Math.ceil(llega) + 6, bajo: altura === 'bajo' };
      return;
    }
  }

  function enElAire(yo, distancia, lado) {
    if (yo.usoAereo || yo.ataque || yo.vy < -2) return 0;
    if (distancia > alcance(yo.id, 'ataque_aereo') + 35 || yo.y < SUELO - 90) return 0;
    return prob(cfg.agresividad) ? pulsar(GOLPE) : 0;
  }

  function nuevoPlan(yo, distancia, cerca) {
    const r = azar();
    let tipo = 'acercar';
    if (distancia <= cerca) {
      if (r < cfg.agresividad) tipo = 'atacar';
      else if (r < cfg.agresividad + 0.08 * (1 - cfg.cautela * 2)) tipo = 'saltar';
      // Esperar: solo los niveles cautos lo hacen retrocediendo (es decir, en guardia).
      else tipo = prob(cfg.cautela * 2) ? (prob(0.5) ? 'alejar' : 'cubrirse') : 'agacharse';
    } else if (r < 0.08 && distancia > cerca + 40 * cfg.cautela) tipo = 'saltar';
    else if (r < 0.08 + 0.2 * (1 - cfg.agresividad)) tipo = 'alejar';
    else if (distancia < cerca + 60 && prob(cfg.cautela)) tipo = 'alejar';
    // Nunca dos esperas seguidas sin moverse.
    if (tipo === 'agacharse' && m.plan.tipo === 'agacharse') tipo = 'saltar';
    const corto = tipo === 'atacar' || tipo === 'saltar';
    const ticks = corto ? entre(cfg.pausa) : Math.min(30, entre(cfg.pausa) + 6);
    m.plan = { tipo, ticks };
  }

  function elegir(estado) {
    const tick = estado.tick;
    const yo = estado.luchadores[jugador];
    const rival = estado.luchadores[1 - jugador];
    m.vistos.push(observar(estado, jugador));
    while (m.vistos.length > cfg.reaccion + 1) m.vistos.shift();
    // Al principio aún no ha "visto" nada más antiguo que la primera observación.
    const visto = m.vistos[0];

    const lado = Math.sign(visto.x - yo.x) || yo.mira;
    const distancia = Math.abs(visto.x - yo.x);

    if (yo.vida <= 0 || yo.estado === 'caer' || yo.estado === 'recibir_golpe') {
      m.macro = [];
      return 0;
    }
    reaccionarAtaque(tick, yo, rival, visto, distancia);
    reaccionarProyectil(tick, yo, rival, visto);

    if (m.guardia && tick >= m.guardia.hasta) m.guardia = null;
    if (m.guardia && !yo.ataque) return atrasDe(lado) | (m.guardia.bajo ? ABAJO : 0);
    if (m.macro.length) return m.macro.shift();
    if (!yo.enSuelo) return enElAire(yo, distancia, lado);
    if (yo.ataque) return encadenar(yo, rival, distancia, lado);
    m.enlace = null;
    if (!LIBRES.includes(yo.estado)) return 0;

    if (m.saltoProyectil) {
      m.saltoProyectil = false;
      return ARRIBA | haciaDe(lado);
    }

    const cerca = Math.max(alcance(yo.id, 'golpe'), alcance(yo.id, 'patada'))
      + cuerpo(rival.id).ancho / 2 - 4;

    // Anti-aéreo: se decide una vez por salto. Atacar antes de tiempo deja a la IA vendida en
    // la recuperación, así que espera en guardia (retrocediendo) y contesta al aterrizar.
    if (!visto.enSuelo && distancia < cerca + 60) {
      m.antiaereo ??= prob(cfg.antiaereo);
      if (m.antiaereo) return atrasDe(lado);
    } else m.antiaereo = null;
    // Castigo: el ataque rival ya pasó su fase activa y queda recuperación.
    if (visto.ataque && distancia <= cerca) {
      const mov = movimiento(rival.id, visto.ataque.id);
      const fin = mov.arranque + mov.activo;
      const transcurrido = tick - visto.ataque.inicio;
      if (transcurrido >= fin && transcurrido < fin + (mov.recuperacion ?? 10) && prob(cfg.castigo)) {
        const bits = golpear(yo, rival, visto, distancia, lado);
        if (bits !== null) return bits;
      }
    }

    // Esquina: con el rival encima y la pared detrás, se sale saltando o atacando.
    const paredDetras = lado > 0 ? yo.x : ANCHO_ESCENARIO - yo.x;
    const arrinconado = paredDetras < cuerpo(yo.id).ancho / 2 + 40;
    if (arrinconado && distancia < 130 && prob(0.06)) return ARRIBA | haciaDe(lado);

    // Demasiado tiempo en el sitio: se mueve.
    if (m.parada > 45) {
      m.plan = { tipo: 'acercar', ticks: entre(cfg.pausa) };
      return ARRIBA | haciaDe(lado);
    }

    if (m.plan.ticks <= 0) {
      if (prob(cfg.especial)) {
        const e = especialUtil(yo, rival, distancia);
        if (e) {
          m.macro = secuencia(e, lado);
          m.plan = { tipo: 'acercar', ticks: entre(cfg.pausa) };
          return m.macro.shift();
        }
      }
      nuevoPlan(yo, distancia, cerca);
    }
    m.plan.ticks--;

    switch (m.plan.tipo) {
      case 'atacar': {
        const bits = golpear(yo, rival, visto, distancia, lado);
        if (bits === null) return haciaDe(lado);
        m.plan.ticks = Math.min(m.plan.ticks, entre(cfg.pausa));
        // Un golpe por plan; después se vuelve a evaluar.
        if (bits & (GOLPE | PATADA)) m.plan.tipo = prob(cfg.cautela * 2) ? 'cubrirse' : 'agacharse';
        return bits;
      }
      case 'saltar':
        m.plan.ticks = 0;
        return ARRIBA | (arrinconado || prob(0.8) ? haciaDe(lado) : 0);
      case 'alejar':
        if (arrinconado) {
          m.plan.ticks = 0;
          return haciaDe(lado);
        }
        return atrasDe(lado);
      case 'agacharse':
        return ABAJO;
      case 'cubrirse':
        // Agachado y atrás: guardia baja sin perder terreno.
        return ABAJO | atrasDe(lado);
      default:
        if (distancia <= cerca * 0.8) {
          m.plan.ticks = 0;
          return atrasDe(lado);
        }
        return haciaDe(lado);
    }
  }

  return {
    jugador,
    nivel,
    /** Estado interno (JSON puro); asignarlo lo restaura. */
    get estado() { return m; },
    set estado(nuevo) { m = structuredClone(nuevo); },
    decidir(estado) {
      const r = estado.round;
      if (r && r.fase !== 'pelea') {
        // Entre rounds se olvida todo lo pendiente.
        Object.assign(m, { vistos: [], macro: [], guardia: null, juzgado: null, juzgadoProyectil: null, antiaereo: null, saltoProyectil: false, ultimo: 0 });
        return 0;
      }
      const bits = elegir(estado);
      const activo = bits & (GOLPE | PATADA) || (bits & (IZQ | DER | ARRIBA) && !(bits & ABAJO));
      m.parada = activo ? 0 : m.parada + 1;
      m.ultimo = bits;
      return bits;
    },
  };
}
