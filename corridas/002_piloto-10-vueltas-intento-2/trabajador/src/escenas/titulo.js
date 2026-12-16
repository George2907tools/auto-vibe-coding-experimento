// Pantalla de título: cualquier tecla lleva al menú principal.
import { centrado, COLOR, crearGuardia, dibujarFondo, pulso, sistema, sonar } from './comun.js';

export function crearTitulo({ audio, irAMenu }) {
  const guardia = crearGuardia();
  let tick = 0;

  return {
    nombre: 'titulo',
    entrar() {
      tick = 0;
      guardia.reiniciar();
    },
    paso(entradas) {
      tick += 1;
      if (!guardia.lista(entradas)) return;
      const tecla = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada'].some((a) => pulso(entradas, a))
        || ['enter', 'escape', 'pausa', 'cualquiera'].some((t) => sistema(entradas, t));
      if (!tecla) return;
      sonar(audio);
      irAMenu();
    },
    render(ctx) {
      dibujarFondo(ctx);
      centrado(ctx, 'RUDOS', 90, { escala: 10, color: COLOR.realce, contorno: '#7a1f3d' });
      centrado(ctx, 'PIXEL ARENA', 180, { escala: 4, contorno: true });
      if (tick % 60 < 40) centrado(ctx, 'PULSA UNA TECLA', 280, { escala: 2, color: COLOR.j1 });
    },
    estado: () => ({ listo: true }),
  };
}
