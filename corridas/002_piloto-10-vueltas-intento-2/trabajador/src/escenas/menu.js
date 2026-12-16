// Menú principal: Arcade, Versus y Opciones.
import {
  centrado, COLOR, crearGuardia, dibujarBotones, dibujarFondo, pulso, sistema, sonar,
} from './comun.js';

export const OPCIONES_MENU = Object.freeze(['arcade', 'versus', 'opciones']);
const ETIQUETAS = ['Arcade', 'Versus', 'Opciones'];
const AYUDAS = ['Un jugador contra la CPU', 'Dos jugadores en el mismo teclado', 'Sonido, dificultad y controles'];

export function crearMenu({ audio, irASeleccionPersonaje, irATitulo, abrirOpciones }) {
  const guardia = crearGuardia();
  let cursor = 0;

  return {
    nombre: 'menu',
    entrar() {
      guardia.reiniciar();
    },
    paso(entradas) {
      const delta = Number(pulso(entradas, 'abajo')) - Number(pulso(entradas, 'arriba'));
      if (delta) {
        cursor = (cursor + delta + OPCIONES_MENU.length) % OPCIONES_MENU.length;
        sonar(audio);
      }
      if (!guardia.lista(entradas)) return;
      if (pulso(entradas, 'patada') || sistema(entradas, 'escape')) {
        sonar(audio);
        irATitulo();
      } else if (pulso(entradas, 'golpe') || sistema(entradas, 'enter')) {
        sonar(audio);
        if (OPCIONES_MENU[cursor] === 'opciones') abrirOpciones();
        else irASeleccionPersonaje(OPCIONES_MENU[cursor]);
      }
    },
    render(ctx) {
      dibujarFondo(ctx);
      centrado(ctx, 'MENÚ PRINCIPAL', 48, { escala: 4, color: COLOR.realce, contorno: true });
      dibujarBotones(ctx, ETIQUETAS, cursor, 130, 42);
      centrado(ctx, AYUDAS[cursor], 280, { escala: 1 });
      centrado(ctx, 'ARRIBA/ABAJO: MOVER   GOLPE O ENTER: CONFIRMAR   PATADA O ESC: VOLVER', 342, { color: COLOR.tenue });
    },
    estado: () => ({ cursor, opcion: OPCIONES_MENU[cursor], opciones: [...OPCIONES_MENU] }),
  };
}
