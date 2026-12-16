// Arcade: "¿Continuar?" tras perder o empatar.
import {
  centrado, COLOR, crearGuardia, dibujarFondo, pulso, sistema, sonar,
} from './comun.js';

export const TICKS_CONTINUAR = 9 * 60;
/** Ticks sin aceptar botones, para no saltarse la pantalla machacándolos. */
export const ESPERA_CONTINUAR = 30;

export function crearContinuar({ audio, irAProgreso, irAMenu }) {
  const guardia = crearGuardia();
  let arcade = null;
  let tick = 0;
  let resuelto = false;

  const segundos = () => Math.max(0, Math.ceil((TICKS_CONTINUAR - tick) / 60));

  function resolver(continuar) {
    resuelto = true;
    sonar(audio);
    if (!continuar) return irAMenu();
    arcade.continuar();
    return irAProgreso(arcade);
  }

  return {
    nombre: 'continuar',
    entrar(params) {
      arcade = params.arcade;
      tick = 0;
      resuelto = false;
      guardia.reiniciar();
    },
    paso(entradas) {
      if (resuelto) return;
      tick += 1;
      const lista = guardia.lista(entradas) && tick > ESPERA_CONTINUAR;
      if (lista && (pulso(entradas, 'golpe') || sistema(entradas, 'enter'))) resolver(true);
      else if (lista && (pulso(entradas, 'patada') || sistema(entradas, 'escape'))) resolver(false);
      else if (tick >= TICKS_CONTINUAR) resolver(false);
      else if (tick % 60 === 0) sonar(audio);
    },
    render(ctx) {
      dibujarFondo(ctx);
      centrado(ctx, '¿CONTINUAR?', 70, { escala: 5, color: COLOR.realce, contorno: true });
      centrado(ctx, String(segundos()), 150, { escala: 12, contorno: true });
      centrado(ctx, 'GOLPE O ENTER: CONTINUAR   PATADA O ESC: MENÚ', 320, { color: COLOR.tenue });
    },
    estado: () => ({ segundos: segundos(), activo: tick >= ESPERA_CONTINUAR, resuelto }),
  };
}
