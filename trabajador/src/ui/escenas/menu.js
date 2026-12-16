// Menú principal: solo las entradas que ya funcionan.
import { crearEntradaMenu } from '../entrada.js';
import { ayuda, eje, fondoMenu, panel, tecla, texto, CENTRO_X } from '../comun.js';

const OPCIONES_MENU = Object.freeze([
  Object.freeze({ modo: 'arcade', nombre: 'Arcade', detalle: '1 jugador: 7 rivales hasta el jefe' }),
  Object.freeze({ modo: 'versus', nombre: 'Versus', detalle: '2 jugadores en el mismo teclado' }),
  Object.freeze({ modo: 'opciones', nombre: 'Opciones', detalle: 'Volumen, dificultad y controles' }),
]);

export function crearEscenaMenu(servicios, datos = {}) {
  const entrada = crearEntradaMenu();
  let cursor = Math.max(0, OPCIONES_MENU.findIndex((o) => o.modo === datos.modo));
  return {
    nombre: 'menu',
    entrar() {},
    salir() {},
    ui: () => ({ cursor, opciones: OPCIONES_MENU.map((o) => o.modo) }),
    paso(entradas) {
      const jugadores = entrada.leer(entradas);
      const hubo = (boton) => jugadores.some((j) => j[boton]);
      if (hubo('confirmar')) {
        const { modo } = OPCIONES_MENU[cursor];
        if (modo === 'opciones') servicios.ir('opciones', {});
        else servicios.ir('seleccion', { modo });
      } else if (hubo('volver')) {
        servicios.ir('titulo', {});
      } else {
        const paso = (hubo('abajo') ? 1 : 0) - (hubo('arriba') ? 1 : 0);
        if (!paso) return [];
        cursor = (cursor + paso + OPCIONES_MENU.length) % OPCIONES_MENU.length;
      }
      return [{ tipo: 'menu' }];
    },
    dibujar(ctx) {
      fondoMenu(ctx, servicios.recursos, 'templo');
      texto(ctx, 'MENÚ', CENTRO_X, 52, { tamano: 36, color: '#ffd166' });
      OPCIONES_MENU.forEach((opcion, i) => {
        const y = 92 + i * 74;
        const activa = i === cursor;
        panel(ctx, CENTRO_X - 170, y, 340, 62,
          { borde: activa ? '#ffd166' : '#4a4a66', grosor: activa ? 4 : 2 });
        texto(ctx, opcion.nombre, CENTRO_X, y + 22, { tamano: 24, color: activa ? '#ffd166' : '#ffffff' });
        texto(ctx, opcion.detalle, CENTRO_X, y + 47, { tamano: 11, color: '#b8b8d0' });
      });
      ayuda(ctx, `Mover: ${eje(servicios, 0, 'arriba', 'abajo')} o ${eje(servicios, 1, 'arriba', 'abajo')}`,
        `Elegir: Enter, ${tecla(servicios, 0, 'golpe')} / ${tecla(servicios, 1, 'golpe')}`
        + `    Volver: Escape, ${tecla(servicios, 0, 'patada')} / ${tecla(servicios, 1, 'patada')}`);
    },
  };
}
