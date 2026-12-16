// Arcade: escalera antes de cada pelea.
import { FICHAS } from '../datos/fichas.js';
import { ESCENARIOS } from '../datos/escenarios.js';
import { ANCHO } from '../motor/lienzo.js';
import { dibujarTexto } from '../render/texto.js';
import {
  cargarImagenes, centrado, COLOR, crearGuardia, dibujarFondo, dibujarPanel, pulso, sistema, sonar,
} from './comun.js';

const CASILLA = { x: 24, y: 52, w: 112, h: 34, paso: 120 };

/** deps.crearVariante(imagen, tipo) es opcional: sin ella se dibuja el atlas base. */
export function crearArcadeProgreso({ audio, recursos, irAPelea, irAMenu, crearVariante }) {
  const guardia = crearGuardia();
  let arcade = null;
  let carga = null;
  let atlas = null;
  let tick = 0;

  const actual = () => {
    const { indice } = arcade.estado();
    return { indice, pelea: arcade.escalera()[indice] };
  };

  function dibujarRival(ctx, pelea) {
    const sprite = carga?.datos?.personajes[pelea.rival];
    if (!sprite) return;
    atlas ??= (pelea.variante2 && crearVariante?.(sprite.atlas, pelea.variante2)) || sprite.atlas;
    const { cuadro, ancla, animaciones } = sprite.datos;
    const { cuadros } = animaciones.reposo;
    let resto = tick % cuadros.reduce((suma, c) => suma + c.dur, 0);
    const { x, y } = cuadros.find((c) => (resto -= c.dur) < 0) ?? cuadros[0];
    ctx.drawImage(atlas, x, y, cuadro.w, cuadro.h, ANCHO / 2 - ancla.x, 262 - ancla.y, cuadro.w, cuadro.h);
  }

  return {
    nombre: 'arcade-progreso',
    entrar(params) {
      arcade = params.arcade;
      tick = 0;
      atlas = null;
      guardia.reiniciar();
      const { pelea } = actual();
      carga = cargarImagenes(recursos, { personajes: [pelea.rival], escenario: pelea.escenario });
    },
    paso(entradas) {
      tick += 1;
      if (!guardia.lista(entradas)) return;
      if (pulso(entradas, 'patada') || sistema(entradas, 'escape')) {
        sonar(audio);
        irAMenu();
      } else if (pulso(entradas, 'golpe') || sistema(entradas, 'enter')) {
        sonar(audio);
        irAPelea(arcade.configActual(), arcade);
      }
    },
    render(ctx) {
      const { indice, pelea } = actual();
      dibujarFondo(ctx);
      centrado(ctx, `PELEA ${indice + 1} DE ${arcade.estado().total}`, 16, { escala: 3, color: COLOR.realce, contorno: true });
      arcade.escalera().forEach((p, i) => {
        const x = CASILLA.x + i * CASILLA.paso;
        const color = i === indice ? COLOR.realce : COLOR.borde;
        dibujarPanel(ctx, x, CASILLA.y, CASILLA.w, CASILLA.h, color);
        const rotulo = i < indice ? 'VENCIDO' : p.jefe ? 'JEFE' : `${i + 1}`;
        const opciones = { alinear: 'centro', color: i === indice ? COLOR.realce : COLOR.tenue };
        dibujarTexto(ctx, rotulo, x + CASILLA.w / 2, CASILLA.y + 7, opciones);
        dibujarTexto(ctx, p.nombre, x + CASILLA.w / 2, CASILLA.y + 21, opciones);
      });
      dibujarRival(ctx, pelea);
      if (carga?.fallo) centrado(ctx, 'ERROR AL CARGAR LOS SPRITES', 180, { color: COLOR.tenue });
      centrado(ctx, pelea.nombre, 274, { escala: 3, color: COLOR.j2, contorno: true });
      centrado(ctx, `${pelea.jefe ? 'JEFE FINAL - ' : ''}${ESCENARIOS[pelea.escenario].nombre}`, 306, { escala: 2 });
      centrado(ctx, 'GOLPE O ENTER: PELEAR   PATADA O ESC: ABANDONAR', 342, { color: COLOR.tenue });
    },
    estado() {
      const { indice, pelea } = actual();
      return {
        indice,
        numero: indice + 1,
        total: arcade.estado().total,
        jugador: FICHAS[arcade.jugador].id,
        rival: pelea.rival,
        nombre: pelea.nombre,
        escenario: pelea.escenario,
        jefe: pelea.jefe,
        listo: Boolean(carga?.datos),
        fallo: carga?.fallo ?? null,
      };
    },
  };
}
