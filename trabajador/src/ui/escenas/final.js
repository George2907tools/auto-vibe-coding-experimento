// Final del Arcade: texto de cierre del personaje. Golpe o inicio vuelve al menú.
import { ANCHO_PANTALLA } from '../../core/constantes.js';
import { obtenerPersonaje } from '../../data/personajes.js';
import { FINALES } from '../../data/finales.js';
import { crearEntradaMenu } from '../entrada.js';
import { tecla } from '../comun.js';
import { texto, dibujarFondo, dibujarRetrato, ESPERA_PANTALLA } from './resultado.js';

/** Parte el texto en líneas de como mucho `ancho` caracteres. */
export function partirLineas(cadena, ancho) {
  const lineas = [];
  for (const palabra of cadena.split(' ')) {
    const ultima = lineas.at(-1);
    if (ultima !== undefined && ultima.length + palabra.length < ancho) lineas[lineas.length - 1] += ` ${palabra}`;
    else lineas.push(palabra);
  }
  return lineas;
}

export function crearEscenaFinal(servicios, { jugador }) {
  const entrada = crearEntradaMenu();
  let ticks = 0;
  let salio = false;

  return {
    nombre: 'final',
    get jugador() {
      return jugador;
    },
    entrar() {},
    salir() {},
    paso(entradas) {
      const mandos = entrada.leer(entradas);
      if (salio || ++ticks <= ESPERA_PANTALLA || !mandos.some((m) => m.confirmar || (m.volver && entradas.sistema))) return [];
      salio = true;
      servicios.ir('menu', {});
      return [{ tipo: 'menu' }];
    },
    dibujar(ctx) {
      const centro = ANCHO_PANTALLA / 2;
      ctx.save();
      dibujarFondo(ctx, servicios.recursos, 'azotea');
      texto(ctx, `La arena es de ${obtenerPersonaje(jugador).nombre}`, centro, 28, 22, '#ffd166');
      dibujarRetrato(ctx, servicios.recursos, jugador, centro, 214, { anim: 'victoria', escala: 1.5 });
      partirLineas(FINALES[jugador], 66).forEach((linea, i) => texto(ctx, linea, centro, 236 + i * 19, 13));
      texto(ctx, `Volver al menú: Enter, ${tecla(servicios, 0, 'golpe')} / ${tecla(servicios, 1, 'golpe')}`, centro, 344, 12, '#c8c8d8');
      ctx.restore();
    },
  };
}
