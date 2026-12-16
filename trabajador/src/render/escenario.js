// Composición de la escena de pelea. Solo lee el estado del core.
import { dibujarEfectos } from './efectos.js';
import {
  dibujarSombra, dibujarLuchador, dibujarIndicador, hojaDe,
} from './sprites.js';

export function dibujarEscena(ctx, estado, { manifest, hojas, fondos }) {
  const camaraX = Math.round(estado.camara.x);
  ctx.drawImage(fondos[estado.escenario], -camaraX, 0);
  for (const l of estado.luchadores) dibujarSombra(ctx, l, camaraX);
  // Mismo personaje en los dos lados: P2 usa colores alternos.
  const repetido = estado.luchadores[0].id === estado.luchadores[1].id;
  estado.luchadores.forEach((l, i) => dibujarLuchador(ctx, l, camaraX, manifest,
    hojaDe(hojas[l.id], repetido && i === 1)));
  dibujarEfectos(ctx, estado, camaraX);
  estado.luchadores.forEach((l, i) => dibujarIndicador(ctx, l, i, camaraX));
}
