// Selección de escenario (solo Versus). Cualquiera de los dos jugadores puede elegir.
import { DATOS_ESCENARIOS } from '../../data/escenarios.js';
import { crearEntradaMenu } from '../entrada.js';
import { leerSemilla } from './seleccion.js';
import { ayuda, eje, fondoMenu, tecla, texto, CENTRO_X } from '../comun.js';

const COLUMNAS = 2;

export function crearEscenaEscenarios(servicios, datos = {}) {
  const entrada = crearEntradaMenu();
  const total = DATOS_ESCENARIOS.length;
  let cursor = 0;

  return {
    nombre: 'escenarios',
    entrar() {},
    salir() {},
    ui: () => ({ cursor, escenarios: DATOS_ESCENARIOS.map((e) => e.id) }),
    paso(entradas) {
      const jugadores = entrada.leer(entradas);
      const hubo = (boton) => jugadores.some((j) => j[boton]);
      const { p1, p2 } = datos;
      if (hubo('confirmar')) {
        servicios.ir('pelea', {
          modo: 'versus', p1, p2, escenario: DATOS_ESCENARIOS[cursor].id,
          ia: [null, null], semilla: leerSemilla(servicios.parametros),
        });
      } else if (hubo('volver')) {
        servicios.ir('seleccion', { modo: 'versus', p1, p2 });
      } else if (hubo('izq') || hubo('der')) {
        cursor ^= 1; // misma fila, otra columna
      } else if (hubo('arriba') || hubo('abajo')) {
        cursor = (cursor + COLUMNAS) % total;
      } else {
        return [];
      }
      return [{ tipo: 'menu' }];
    },
    dibujar(ctx) {
      fondoMenu(ctx, servicios.recursos, DATOS_ESCENARIOS[cursor].id, 0.75);
      texto(ctx, 'ELIGE ESCENARIO', CENTRO_X, 20, { tamano: 22, color: '#ffd166' });
      DATOS_ESCENARIOS.forEach((escenario, i) => {
        const x = 80 + (i % COLUMNAS) * 256;
        const y = 40 + Math.floor(i / COLUMNAS) * 142;
        const imagen = servicios.recursos?.fondos?.[escenario.id];
        if (imagen) ctx.drawImage(imagen, 160, 0, 640, 360, x, y, 224, 126);
        const activo = i === cursor;
        ctx.lineWidth = activo ? 4 : 2;
        ctx.strokeStyle = activo ? '#ffd166' : '#4a4a66';
        ctx.strokeRect(x, y, 224, 126);
        texto(ctx, escenario.nombre, x + 112, y + 112,
          { tamano: 16, color: activo ? '#ffd166' : '#ffffff' });
      });
      ayuda(ctx, `Mover: ${eje(servicios, 0, 'izq', 'der')} ${eje(servicios, 0, 'arriba', 'abajo')}`
        + ` o ${eje(servicios, 1, 'izq', 'der')} ${eje(servicios, 1, 'arriba', 'abajo')}`,
      `Elegir: Enter, ${tecla(servicios, 0, 'golpe')} / ${tecla(servicios, 1, 'golpe')}`
        + `    Volver: Escape, ${tecla(servicios, 0, 'patada')} / ${tecla(servicios, 1, 'patada')}`);
    },
  };
}
