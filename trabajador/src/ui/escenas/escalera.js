// Escalera del Arcade: rival, retrato y avance antes de cada pelea.
// Teclas: golpe o inicio empieza la pelea; patada vuelve al menú.
import { ANCHO_PANTALLA } from '../../core/constantes.js';
import { rivalActual, nivelActual, escenarioActual } from '../../core/arcade.js';
import { obtenerPersonaje } from '../../data/personajes.js';
import { crearEntradaMenu } from '../entrada.js';
import { tecla } from '../comun.js';
import { texto, dibujarFondo, dibujarRetrato, ESPERA_PANTALLA } from './resultado.js';

const NIVEL_VISIBLE = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };

export function crearEscenaEscalera(servicios, datos) {
  // La dificultad elegida en opciones vale desde esta pelea.
  const arcade = servicios.opciones
    ? { ...datos.arcade, dificultad: servicios.opciones.dificultad() } : datos.arcade;
  const entrada = crearEntradaMenu();
  let ticks = 0;
  let salio = false;

  return {
    nombre: 'escalera',
    get arcade() {
      return arcade;
    },
    entrar() {},
    salir() {},
    paso(entradas) {
      const [mando] = entrada.leer(entradas);
      if (salio || ++ticks <= ESPERA_PANTALLA) return [];
      if (mando.confirmar) {
        salio = true;
        servicios.ir('pelea', {
          modo: 'arcade',
          p1: arcade.jugador,
          p2: rivalActual(arcade),
          escenario: escenarioActual(arcade),
          ia: [null, nivelActual(arcade)],
          semilla: arcade.semilla + arcade.indice * 101,
          arcade,
        });
      } else if (mando.volver) {
        salio = true;
        servicios.ir('menu', {});
      } else return [];
      return [{ tipo: 'menu' }];
    },
    dibujar(ctx) {
      const { recursos } = servicios;
      const rival = obtenerPersonaje(rivalActual(arcade));
      const total = arcade.rivales.length;
      ctx.save();
      dibujarFondo(ctx, recursos, escenarioActual(arcade));
      texto(ctx, `Pelea ${arcade.indice + 1} de ${total}`, ANCHO_PANTALLA / 2, 26, 24, '#ffd166');
      // Escalera: la primera pelea abajo y el jefe arriba.
      arcade.rivales.forEach((id, i) => {
        const y = 300 - i * 36;
        ctx.fillStyle = i === arcade.indice ? '#6ee7ff' : i < arcade.indice ? '#3c6e47' : '#2b2b38';
        ctx.fillRect(30, y - 14, 170, 28);
        texto(ctx, `${i + 1}. ${obtenerPersonaje(id).nombre}`, 115, y, 14);
      });
      dibujarRetrato(ctx, recursos, rival.id, 420, 262);
      texto(ctx, rival.jefe ? `Jefe final: ${rival.nombre}` : rival.nombre, 420, 56, 22);
      texto(ctx, rival.estilo, 420, 282, 13);
      texto(ctx, `Dificultad: ${NIVEL_VISIBLE[nivelActual(arcade)]}`, 420, 302, 13);
      texto(ctx, `Pelear: Enter, ${tecla(servicios, 0, 'golpe')}   Menú: Escape, ${tecla(servicios, 0, 'patada')}`, 420, 336, 13, '#c8c8d8');
      ctx.restore();
    },
  };
}
