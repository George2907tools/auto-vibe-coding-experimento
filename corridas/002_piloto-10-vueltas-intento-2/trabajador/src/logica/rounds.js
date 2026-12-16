// Mejor de 3 rounds con cronómetro (PLAN 5.8). Lógica pura y determinista, en ticks de 60 Hz.

export const DURACION = Object.freeze({ anuncio: 90, fight: 45, resultado: 120, pose: 120 });
export const SEGUNDOS_ROUND = 99;
export const TICKS_POR_SEGUNDO = 60;
export const VICTORIAS_PARA_GANAR = 2;
export const MAX_ROUNDS = 5;

const ANUNCIO_MOTIVO = { ko: 'KO', tiempo: 'TIEMPO', doble_ko: 'DOBLE KO', empate: 'EMPATE' };

export function crearRounds({ modo = 'versus' } = {}) {
  return {
    modo,                 // 'versus' | 'arcade'
    fase: 'anuncio',      // 'anuncio' | 'fight' | 'combate' | 'resultado' | 'pose' | 'fin'
    t: 0,                 // ticks transcurridos en la fase actual
    numero: 1,
    victorias: [0, 0],
    segundos: SEGUNDOS_ROUND,
    ticksCombate: 0,
    puedenActuar: false,
    anuncio: 'ROUND 1',   // texto a mostrar o null
    motivo: null,         // 'ko' | 'tiempo' | 'doble_ko' | 'empate' (del round ya decidido)
    ganadorRound: null,   // 0 | 1 | null
    ganador: null,        // 0 | 1 | null (ganador de la pelea; solo con terminada)
    terminada: false,
    reiniciar: false,     // true solo en el tick en que hay que reponer vidas y posiciones
    iniciado: false,
  };
}

function cambiarFase(r, fase, anuncio) {
  r.fase = fase;
  r.t = 0;
  r.anuncio = anuncio;
  r.puedenActuar = fase === 'combate';
}

function eventoInicio(r) {
  return { tipo: 'round_inicio', numero: r.numero };
}

// Devuelve el evento que cierra el combate en este tick, o null si sigue.
function decidirRound(r, [va, vb], [maxA, maxB]) {
  let tipo = 'ko';
  let ganador = null;
  if (va <= 0 || vb <= 0) {
    if (va > 0) ganador = 0;
    else if (vb > 0) ganador = 1;
    r.motivo = ganador === null ? 'doble_ko' : 'ko';
  } else if (r.segundos <= 0) {
    tipo = 'tiempo';
    // Proporciones de vida comparadas en enteros.
    const a = va * maxB;
    const b = vb * maxA;
    if (a !== b) ganador = a > b ? 0 : 1;
    r.motivo = ganador === null ? 'empate' : 'tiempo';
  } else {
    return null;
  }
  r.ganadorRound = ganador;
  if (ganador !== null) r.victorias[ganador] += 1;
  return tipo === 'ko' ? { tipo, ganador, doble: ganador === null } : { tipo, ganador };
}

function ganadorDePelea(r) {
  const [a, b] = r.victorias;
  if (a !== b) return a > b ? 0 : 1;
  return r.modo === 'arcade' ? 1 : null;
}

function cerrarRound(r, eventos) {
  const decidida = Math.max(...r.victorias) >= VICTORIAS_PARA_GANAR || r.numero >= MAX_ROUNDS;
  if (decidida) {
    r.ganador = ganadorDePelea(r);
    r.terminada = true;
    cambiarFase(r, 'fin', r.ganador === null ? 'EMPATE' : null);
    eventos.push({ tipo: 'fin_pelea', ganador: r.ganador, victorias: [...r.victorias] });
    return;
  }
  r.numero += 1;
  r.segundos = SEGUNDOS_ROUND;
  r.ticksCombate = 0;
  r.motivo = null;
  r.ganadorRound = null;
  r.reiniciar = true;
  cambiarFase(r, 'anuncio', `ROUND ${r.numero}`);
  eventos.push(eventoInicio(r));
}

/**
 * Avanza un tick. Llamar después de simular el combate de ese tick, para que los
 * dos golpes de un intercambio se evalúen juntos. Muta `r` y devuelve eventos.
 */
export function pasoRounds(r, { vida, vidaMax, congelado = false }) {
  const eventos = [];
  r.reiniciar = false;
  if (r.terminada) return eventos;
  if (!r.iniciado) {
    r.iniciado = true;
    r.reiniciar = true;
    eventos.push(eventoInicio(r));
  }
  r.t += 1;

  if (r.fase === 'anuncio') {
    if (r.t >= DURACION.anuncio) {
      cambiarFase(r, 'fight', 'FIGHT');
      eventos.push({ tipo: 'fight', numero: r.numero });
    }
  } else if (r.fase === 'fight') {
    if (r.t >= DURACION.fight) cambiarFase(r, 'combate', null);
  } else if (r.fase === 'combate') {
    if (!congelado) {
      r.ticksCombate += 1;
      r.segundos = SEGUNDOS_ROUND - Math.floor(r.ticksCombate / TICKS_POR_SEGUNDO);
    }
    // El KO se evalúa también con hitstop: el golpe final congela ese mismo tick.
    const evento = decidirRound(r, vida, vidaMax);
    if (evento) {
      cambiarFase(r, 'resultado', ANUNCIO_MOTIVO[r.motivo]);
      eventos.push(evento);
    }
  } else if (r.fase === 'resultado') {
    if (r.t >= DURACION.resultado) {
      cambiarFase(r, 'pose', null);
      eventos.push({
        tipo: 'fin_round',
        numero: r.numero,
        ganador: r.ganadorRound,
        motivo: r.motivo,
        victorias: [...r.victorias],
      });
    }
  } else if (r.fase === 'pose' && r.t >= DURACION.pose) {
    cerrarRound(r, eventos);
  }
  return eventos;
}
