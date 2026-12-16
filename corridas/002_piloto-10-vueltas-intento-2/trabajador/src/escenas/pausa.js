// Menú de pausa, apilado sobre la pelea: al ser la escena superior, la pelea no avanza.
import { dibujarTexto } from '../render/texto.js';

const OPCIONES = ['Continuar', 'Opciones', 'Salir al menú'];
const SOSTENIBLES = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada', 'enter', 'escape', 'pausa'];

export function crearPausa({ gestor, abrirOpciones, irAMenu, audio }) {
  let seleccion = 0;
  let armado = false; // exige soltar todo antes de aceptar pulsaciones

  function elegir() {
    audio?.efecto('menu');
    if (seleccion === 0) gestor.quitar();
    else if (seleccion === 1) {
      armado = false;
      abrirOpciones();
    } else irAMenu();
  }

  return {
    nombre: 'pausa',
    entrar() {
      seleccion = 0;
      armado = false;
    },
    paso({ j1, j2, sistema }) {
      const fuentes = [j1, j2, sistema].filter(Boolean);
      if (!armado) {
        armado = !fuentes.some((f) => SOSTENIBLES.some((a) => f[a]));
        return;
      }
      const pulso = (a) => fuentes.some((f) => f.pulsado?.[a]);
      if (pulso('escape') || pulso('pausa') || pulso('patada')) {
        audio?.efecto('menu');
        gestor.quitar();
      } else if (pulso('golpe') || pulso('enter')) {
        elegir();
      } else if (pulso('arriba') || pulso('abajo')) {
        seleccion = (seleccion + (pulso('abajo') ? 1 : OPCIONES.length - 1)) % OPCIONES.length;
        audio?.efecto('menu');
      }
    },
    render(ctx) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = '#1b1530';
      ctx.fillRect(150, 80, 340, 200);
      dibujarTexto(ctx, 'Pausa', 320, 100, { escala: 4, alinear: 'centro', color: '#ffd23f', contorno: true });
      OPCIONES.forEach((texto, i) => {
        const activa = i === seleccion;
        dibujarTexto(ctx, activa ? `> ${texto} <` : texto, 320, 155 + i * 30, {
          escala: 2, alinear: 'centro', color: activa ? '#ffd23f' : '#ffffff', contorno: true,
        });
      });
      dibujarTexto(ctx, 'Golpe o Enter: elegir. Patada o Escape: continuar', 320, 258, { alinear: 'centro', color: '#b8b0d0' });
    },
    estado: () => ({ seleccion, opcion: OPCIONES[seleccion], opciones: [...OPCIONES], armado }),
  };
}
