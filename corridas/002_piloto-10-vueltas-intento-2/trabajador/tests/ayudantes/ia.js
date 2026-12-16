// Ayudantes compartidos por las pruebas de la IA (ia.test.js e ia-niveles.test.js).
import { readFileSync } from 'node:fs';
import { crearIA } from '../../src/ia/ia.js';
import { PERSONAJES } from '../../src/datos/personajes.js';
import { NEUTRA } from '../../src/logica/luchador.js';
import { crearPartida, pasoPartida } from '../../src/logica/partida.js';

export const IDS = Object.keys(PERSONAJES);
const CUERPOS = Object.fromEntries(IDS.map((id) => [id,
  JSON.parse(readFileSync(new URL(`../../assets/sprites/${id}.json`, import.meta.url))).cuerpo]));
export const nueva = (a, b, semilla) => crearPartida({
  modo: 'versus', semilla, luchadores: [a, b].map((id) => ({ id, ...CUERPOS[id] })),
});

export function hastaCombate(partida) {
  while (!partida.rounds.puedenActuar) pasoPartida(partida, NEUTRA, NEUTRA);
}

/** Principiante guionizado: solo se acerca y ataca (golpe y patada alternos cada 20 ticks). */
export function principiante(jugador) {
  let t = 0;
  let previo = {};
  return {
    decidir({ pelea, rounds }) {
      const yo = pelea.luchadores[jugador];
      const rival = pelea.luchadores[1 - jugador];
      const teclas = {};
      if (rounds.puedenActuar) {
        t += 1;
        if (Math.abs(rival.x - yo.x) > 75) teclas[rival.x > yo.x ? 'der' : 'izq'] = true;
        else if (t % 20 === 0) teclas[(t / 20) % 2 ? 'golpe' : 'patada'] = true;
      }
      const entrada = { ...NEUTRA, ...teclas, pulsado: {} };
      for (const k of ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada']) {
        entrada.pulsado[k] = entrada[k] && !previo[k];
      }
      previo = entrada;
      return entrada;
    },
  };
}

/** Pelea completa IA contra IA (o contra el principiante). */
export function pelear(niveles, ids, semilla, alTick) {
  const partida = nueva(ids[0], ids[1], semilla);
  const ias = niveles.map((nivel, jugador) => (nivel === 'principiante'
    ? principiante(jugador) : crearIA({ nivel, jugador, semilla })));
  const eventos = [];
  let ticks = 0;
  while (!partida.rounds.terminada && ticks < 40000) {
    const entradas = ias.map((ia) => ia.decidir(partida));
    const nuevos = pasoPartida(partida, ...entradas);
    eventos.push(...nuevos);
    alTick?.(partida, entradas, nuevos);
    ticks += 1;
  }
  return { partida, eventos, ticks };
}
