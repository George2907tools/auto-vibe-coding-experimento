// Menú de pausa que la pelea dibuja encima. Mientras existe, la pelea no avanza el core.
import { ANCHO_PANTALLA, ALTO_PANTALLA } from '../../core/constantes.js';
import { crearEntradaMenu } from '../entrada.js';
import { crearEscenaOpciones } from './opciones.js';
import { ayuda, panel, tecla, texto, CENTRO_X } from '../comun.js';

const OPCIONES_PAUSA = Object.freeze(['continuar', 'opciones', 'salir']);
const NOMBRES = { continuar: 'Continuar', opciones: 'Opciones', salir: 'Salir al menú' };

export function crearPausa(servicios) {
  const entrada = crearEntradaMenu();
  let cursor = 0;
  let opciones = null;

  return {
    ui: () => ({ cursor, eleccion: OPCIONES_PAUSA[cursor], opciones: opciones?.ui() ?? null }),
    /** @returns {{ eventos: object[], accion: 'continuar'|'salir'|null }} */
    paso(entradas) {
      const mandos = entrada.leer(entradas);
      const seguir = (eventos = [], accion = null) => ({ eventos, accion });
      if (opciones) return seguir(opciones.paso(entradas));
      const hubo = (boton) => mandos.some((m) => m[boton]);
      const sonido = [{ tipo: 'menu' }];
      if (hubo('volver')) return seguir(sonido, 'continuar');
      if (hubo('confirmar')) {
        const eleccion = OPCIONES_PAUSA[cursor];
        if (eleccion !== 'opciones') return seguir(sonido, eleccion);
        opciones = crearEscenaOpciones(servicios, {
          alCerrar: () => {
            opciones.salir();
            opciones = null;
          },
        });
        opciones.paso(entradas); // lo que ya está abajo no cuenta
        return seguir(sonido);
      }
      const paso = (hubo('abajo') ? 1 : 0) - (hubo('arriba') ? 1 : 0);
      if (!paso) return seguir();
      cursor = (cursor + paso + OPCIONES_PAUSA.length) % OPCIONES_PAUSA.length;
      return seguir(sonido);
    },
    dibujar(ctx) {
      if (opciones) {
        opciones.dibujar(ctx);
        return;
      }
      ctx.fillStyle = 'rgba(8, 6, 18, 0.65)';
      ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);
      texto(ctx, 'PAUSA', CENTRO_X, 82, { tamano: 36, color: '#ffd166' });
      OPCIONES_PAUSA.forEach((id, i) => {
        const y = 120 + i * 48;
        const activa = i === cursor;
        panel(ctx, CENTRO_X - 120, y, 240, 38,
          { borde: activa ? '#ffd166' : '#4a4a66', grosor: activa ? 4 : 2 });
        texto(ctx, NOMBRES[id], CENTRO_X, y + 19, { tamano: 18, color: activa ? '#ffd166' : '#ffffff' });
      });
      ayuda(ctx, `Elegir: Enter, ${tecla(servicios, 0, 'golpe')} / ${tecla(servicios, 1, 'golpe')}`
        + `    Continuar: Escape, ${tecla(servicios, 0, 'patada')} / ${tecla(servicios, 1, 'patada')}`);
    },
  };
}
