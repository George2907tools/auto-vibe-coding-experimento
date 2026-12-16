// Barra de energía (PLAN 5.6): se gana al pegar, recibir y bloquear. Lógica pura.
// El gasto llega con los especiales.
import { PERSONAJES } from '../datos/personajes.js';

export const ENERGIA_MAX = 100;

/** Suma (con tope 0..100). Se redondea a centésimas para no acumular error decimal. */
export function ganarEnergia(l, cantidad) {
  l.energia = Math.min(ENERGIA_MAX, Math.max(0, Math.round((l.energia + cantidad) * 100) / 100));
}

/**
 * Reparte la energía de los eventos 'golpe' y 'bloqueo' de un tick. El
 * multiplicador del personaje solo afecta a lo ganado al pegar.
 */
export function aplicarEnergia(luchadores, eventos) {
  for (const e of eventos) {
    if (e.tipo === 'golpe') {
      const atacante = luchadores[e.atacante];
      ganarEnergia(atacante, e.energia.pegar * PERSONAJES[atacante.id].energia);
      ganarEnergia(luchadores[e.defensor], e.energia.recibir);
    } else if (e.tipo === 'bloqueo') {
      ganarEnergia(luchadores[e.defensor], e.energia.bloquear);
    }
  }
}
