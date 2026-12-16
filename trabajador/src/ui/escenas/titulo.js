// Pantalla de título.
import { crearEntradaMenu } from '../entrada.js';
import { ayuda, fondoMenu, tecla, texto, CENTRO_X } from '../comun.js';

/** Pie de ayuda: Enter vale siempre, así que no se repite entre las teclas de cada jugador. */
function textoAyudaTitulo(servicios) {
  const jugadores = [0, 1].flatMap((i) => {
    const teclas = [tecla(servicios, i, 'golpe'), tecla(servicios, i, 'inicio')].filter((t) => t !== 'Enter');
    return teclas.length ? [`P${i + 1}: ${teclas.join(' o ')}`] : [];
  });
  return ['Enter: empezar', ...jugadores].join('    ');
}

export function crearEscenaTitulo(servicios) {
  const entrada = crearEntradaMenu();
  let ticks = 0;
  return {
    nombre: 'titulo',
    entrar() {},
    salir() {},
    paso(entradas) {
      ticks++;
      if (!entrada.leer(entradas).some((j) => j.confirmar)) return [];
      servicios.ir('menu', {});
      return [{ tipo: 'menu' }];
    },
    dibujar(ctx) {
      fondoMenu(ctx, servicios.recursos, 'azotea', 0.35);
      texto(ctx, 'RUDOS', CENTRO_X, 108, { tamano: 88, color: '#ffd166' });
      texto(ctx, 'PIXEL ARENA', CENTRO_X, 172, { tamano: 28, color: '#ff6b5e' });
      if (ticks % 60 < 42) texto(ctx, 'Pulsa golpe o inicio', CENTRO_X, 270, { tamano: 18 });
      ayuda(ctx, textoAyudaTitulo(servicios));
    },
  };
}
