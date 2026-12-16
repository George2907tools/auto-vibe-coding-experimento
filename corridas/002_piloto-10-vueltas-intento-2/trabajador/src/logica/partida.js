// Une el combate, los rounds y la energía en una pelea completa. Lógica pura.
import { aplicarEnergia } from './energia.js';
import { cambiarEstado } from './luchador.js';
import { crearPelea, pasoPelea, reiniciarRound } from './pelea.js';
import { vaciar } from './proyectiles.js';
import { crearRounds, pasoRounds } from './rounds.js';

/** `opciones` son las de crearPelea más `modo` ('versus' | 'arcade'). */
export function crearPartida({ modo, ...opciones }) {
  return { pelea: crearPelea(opciones), rounds: crearRounds({ modo }) };
}

/** En la pose celebra el ganador del round; al final, el de la pelea. */
function celebrar({ pelea, rounds }) {
  if (rounds.fase !== 'pose' && rounds.fase !== 'fin') return;
  const ganador = rounds.fase === 'fin' ? rounds.ganador : rounds.ganadorRound;
  pelea.luchadores.forEach((l, i) => {
    if (i !== ganador) {
      if (l.estado === 'victoria') cambiarEstado(l, 'reposo');
    } else if (l.estado !== 'victoria' && l.y === 0) {
      // Si sigue en el aire, celebra al aterrizar.
      Object.assign(l, { ataque: null, aturdido: 0, tendido: 0, vx: 0, empujeX: 0, pendiente: null });
      cambiarEstado(l, 'victoria');
    }
  });
}

/**
 * Avanza un tick y devuelve los eventos del combate y de los rounds. Fuera de la
 * fase 'combate' no se aceptan órdenes ni se resuelven impactos: un round ya
 * decidido no cambia.
 */
export function pasoPartida(partida, entradaJ1, entradaJ2) {
  const { pelea, rounds } = partida;
  const congelado = pelea.hitstop > 0;
  const quieto = !rounds.puedenActuar;
  const eventos = pasoPelea(pelea, entradaJ1, entradaJ2, { ignorarEntradas: quieto, sinImpactos: quieto });
  aplicarEnergia(pelea.luchadores, eventos);

  const [a, b] = pelea.luchadores;
  eventos.push(...pasoRounds(rounds, { vida: [a.vida, b.vida], vidaMax: [a.vidaMax, b.vidaMax], congelado }));
  // Al decidirse el round desaparecen los proyectiles.
  if (!rounds.puedenActuar) vaciar(pelea.proyectiles);
  if (rounds.reiniciar) reiniciarRound(pelea, pelea.luchadores.map((l) => ({ energia: l.energia })));
  else celebrar(partida);
  return eventos;
}
