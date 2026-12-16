// Rounds: mejor de 3, cronómetro y secuencia Round / Fight / KO. Puro y serializable.
//
// Puntuación: cada round da una victoria al ganador; el doble KO y la igualdad por tiempo
// dan una a cada uno. Gana el combate quien llega a 2; si ambos llegan a la vez, empate.
// Cada round reparte al menos una victoria, así que tras 3 rounds alguien tiene 2:
// nunca hay un cuarto round.
import { ANCHO_ESCENARIO, SEPARACION_INICIAL, HZ } from './constantes.js';
import { crearLuchador, cambiarEstado } from './luchador.js';
import { calcularCamara } from './camara.js';

export const TIEMPO_ROUND = 99 * HZ;
export const VICTORIAS_PARA_GANAR = 2;
/** Duración en ticks de las fases con tiempo fijo. */
export const DURACION_FASE = Object.freeze({ anuncio: 90, fight: 45, ko: 90, resultado: 120 });

export function crearRound() {
  return {
    fase: 'anuncio',
    numero: 1,
    faseTick: 0,
    tiempo: TIEMPO_ROUND,
    victorias: [0, 0],
    ganadoresRound: [], // quién puntuó en el round que acaba de terminar
    ganador: null,
    motivo: null,
  };
}

function cambiarFase(round, fase) {
  round.fase = fase;
  round.faseTick = 0;
}

/** Quita ataque, aturdimiento e impulso horizontal. */
function neutralizar(l) {
  l.ataque = null;
  l.aturdimiento = 0;
  l.combo = 0;
  l.vx = 0;
}

function terminarRound(estado, motivo, ganadores, eventos) {
  const { round, luchadores } = estado;
  round.motivo = motivo;
  round.ganadoresRound = ganadores;
  for (const i of ganadores) round.victorias[i]++;
  cambiarFase(round, 'ko');
  estado.proyectiles = [];

  const empate = ganadores.length === 2;
  luchadores.forEach((l, i) => {
    // En un empate por tiempo nadie cae: ambos se quedan quietos.
    if (!ganadores.includes(i) || empate) neutralizar(l);
    if (empate && motivo === 'tiempo' && l.enSuelo) cambiarEstado(l, 'reposo');
  });
}

/** Mantiene las poses finales; se repite cada tick porque al aterrizar la física las cambia. */
function aplicarPoses(estado) {
  const { fase, ganadoresRound, motivo } = estado.round;
  const empate = ganadoresRound.length === 2;
  estado.luchadores.forEach((l, i) => {
    const cae = empate ? motivo === 'ko' : !ganadoresRound.includes(i);
    if (cae) {
      neutralizar(l);
      cambiarEstado(l, 'caer');
    } else if (!empate && fase !== 'ko' && l.enSuelo) {
      neutralizar(l);
      cambiarEstado(l, 'victoria');
    }
  });
}

function revisarPelea(estado, eventos) {
  const { round, luchadores } = estado;
  const perdedores = [0, 1].filter((i) => luchadores[i].vida <= 0);
  if (perdedores.length) {
    const ganadores = perdedores.length === 2 ? [0, 1] : [1 - perdedores[0]];
    eventos.push({ tipo: 'ko', perdedores });
    terminarRound(estado, 'ko', ganadores, eventos);
    return;
  }
  round.tiempo = Math.max(0, round.tiempo - 1);
  if (round.tiempo > 0) return;
  // Porcentaje de vida comparado sin dividir, para que la igualdad sea exacta.
  const [a, b] = luchadores;
  const diferencia = a.vida * b.vidaMaxima - b.vida * a.vidaMaxima;
  const ganadores = diferencia > 0 ? [0] : diferencia < 0 ? [1] : [0, 1];
  eventos.push({ tipo: 'tiempo' });
  terminarRound(estado, 'tiempo', ganadores, eventos);
}

/** Vida, posición y estado de partida; solo se conserva la energía. */
function reiniciarLuchadores(estado) {
  const centro = ANCHO_ESCENARIO / 2;
  estado.luchadores = estado.luchadores.map((l, i) => {
    const lado = i === 0 ? -1 : 1;
    const nuevo = crearLuchador(l.id, centro + (lado * SEPARACION_INICIAL) / 2, -lado);
    nuevo.energia = l.energia;
    return nuevo;
  });
  estado.camara = calcularCamara(...estado.luchadores);
}

function siguiente(estado, eventos) {
  const { round } = estado;
  const [a, b] = round.victorias;
  if (Math.max(a, b) >= VICTORIAS_PARA_GANAR) {
    round.ganador = a === b ? 'empate' : a > b ? 0 : 1;
    cambiarFase(round, 'terminado');
    eventos.push({ tipo: 'finCombate', ganador: round.ganador });
    return;
  }
  round.numero++;
  round.tiempo = TIEMPO_ROUND;
  round.motivo = null;
  round.ganadoresRound = [];
  reiniciarLuchadores(estado);
  cambiarFase(round, 'anuncio');
  eventos.push({ tipo: 'round', numero: round.numero });
}

/** Avanza un tick de la secuencia. Modifica `estado` y añade a `eventos`. */
export function actualizarRound(estado, eventos) {
  const { round } = estado;
  // El anuncio del primer round no tiene transición previa que lo emita.
  if (round.fase === 'anuncio' && round.numero === 1 && round.faseTick === 0) {
    eventos.push({ tipo: 'round', numero: 1 });
  }

  if (round.fase === 'pelea') {
    round.faseTick++;
    revisarPelea(estado, eventos);
  } else if (round.fase !== 'terminado') {
    round.faseTick++;
    if (round.faseTick >= DURACION_FASE[round.fase]) {
      if (round.fase === 'anuncio') {
        cambiarFase(round, 'fight');
        eventos.push({ tipo: 'fight' });
      } else if (round.fase === 'fight') {
        cambiarFase(round, 'pelea');
      } else if (round.fase === 'ko') {
        cambiarFase(round, 'resultado');
        eventos.push({ tipo: 'finRound', ganadores: [...round.ganadoresRound] });
      } else {
        siguiente(estado, eventos);
      }
    }
  }

  if (['ko', 'resultado', 'terminado'].includes(estado.round.fase)) aplicarPoses(estado);
}
