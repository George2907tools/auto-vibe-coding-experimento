// Opciones: volumen, dificultad y reasignación de teclas de ambos jugadores.
import { dibujarTexto } from '../render/texto.js';
import { ACCIONES, JUGADORES } from '../motor/controles.js';
import { DIFICULTADES } from '../motor/ajustes.js';

const FILAS = ['musica', 'efectos', 'dificultad', ...ACCIONES, 'restaurar', 'volver'];
const SOSTENIBLES = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada', 'enter', 'escape', 'pausa'];
const NOMBRE_ACCION = { arriba: 'Arriba', abajo: 'Abajo', izq: 'Izquierda', der: 'Derecha', golpe: 'Golpe', patada: 'Patada' };
const NOMBRE_DIFICULTAD = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
const NOMBRE_JUGADOR = { j1: 'Jugador 1', j2: 'Jugador 2' };
const NOMBRE_TECLA = {
  ArrowUp: 'Flecha arriba', ArrowDown: 'Flecha abajo', ArrowLeft: 'Flecha izq', ArrowRight: 'Flecha der',
  Space: 'Espacio', ShiftLeft: 'Mayús izq', ShiftRight: 'Mayús der', ControlLeft: 'Ctrl izq',
  ControlRight: 'Ctrl der', AltLeft: 'Alt izq', AltRight: 'Alt der', Backspace: 'Retroceso', Tab: 'Tab',
  CapsLock: 'Bloq mayús', Comma: 'Coma', Period: 'Punto', Slash: 'Diagonal', Minus: 'Guion',
};

export function nombreTecla(code) {
  const texto = NOMBRE_TECLA[code]
    ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
  return texto.slice(0, 13);
}

export function crearOpciones({ gestor, ajustes, controles, audio, enPausa = false, ventana = globalThis.window }) {
  let seleccion = 0;
  let columna = 0;
  let capturando = null; // { jugador, accion }
  let aviso = '';
  let armado = false; // exige soltar todo antes de aceptar pulsaciones

  function capturar(e) {
    if (!capturando) return;
    e.preventDefault();
    if (e.repeat) return;
    armado = false; // esta tecla no debe actuar además sobre el menú
    if (e.code === 'Escape') {
      capturando = null;
      aviso = '';
      return;
    }
    const r = controles.reasignar(capturando.jugador, capturando.accion, e.code);
    if (r.ok) {
      capturando = null;
      aviso = '';
      audio?.efecto('menu');
    } else if (r.motivo === 'conflicto') {
      aviso = `${nombreTecla(e.code)} ya la usa ${NOMBRE_JUGADOR[r.con.jugador]}: ${NOMBRE_ACCION[r.con.accion]}`;
    } else if (r.motivo === 'sistema') {
      aviso = `${nombreTecla(e.code)} está reservada para el juego`;
    } else {
      aviso = 'Esa tecla no se puede usar';
    }
  }

  function salir() {
    ventana?.removeEventListener('keydown', capturar);
    capturando = null;
  }

  function volver() {
    salir();
    gestor.quitar();
  }

  function ajustar(fila, sentido) {
    const actual = ajustes.leer();
    if (fila === 'dificultad') {
      const i = DIFICULTADES.indexOf(actual.dificultad) + sentido + DIFICULTADES.length;
      ajustes.cambiar({ dificultad: DIFICULTADES[i % DIFICULTADES.length] });
    } else {
      ajustes.cambiar({ [fila]: actual[fila] + sentido * 0.1 });
    }
  }

  function confirmar(fila) {
    if (fila === 'volver') volver();
    else if (fila === 'restaurar') {
      controles.restaurar();
      aviso = 'Controles restaurados';
    } else if (ACCIONES.includes(fila)) {
      capturando = { jugador: JUGADORES[columna], accion: fila };
      aviso = '';
      armado = false;
    } else if (fila === 'dificultad') ajustar(fila, 1);
  }

  function texto(ctx, contenido, x, y, activa, alinear = 'centro') {
    dibujarTexto(ctx, activa ? `> ${contenido} <` : contenido, x, y, {
      escala: 2, alinear, color: activa ? '#ffd23f' : '#ffffff', contorno: true,
    });
  }

  return {
    nombre: 'opciones',
    entrar() {
      seleccion = 0;
      columna = 0;
      capturando = null;
      aviso = '';
      armado = false;
      ventana?.addEventListener('keydown', capturar);
    },
    salir,
    paso({ j1, j2, sistema }) {
      const fuentes = [j1, j2, sistema].filter(Boolean);
      if (capturando) return;
      if (!armado) {
        armado = !fuentes.some((f) => SOSTENIBLES.some((a) => f[a]));
        return;
      }
      const pulso = (a) => fuentes.some((f) => f.pulsado?.[a]);
      const fila = FILAS[seleccion];
      if (pulso('escape') || pulso('patada')) {
        audio?.efecto('menu');
        volver();
      } else if (pulso('golpe') || pulso('enter')) {
        audio?.efecto('menu');
        confirmar(fila);
      } else if (pulso('arriba') || pulso('abajo')) {
        seleccion = (seleccion + (pulso('abajo') ? 1 : FILAS.length - 1)) % FILAS.length;
        aviso = '';
        audio?.efecto('menu');
      } else if (pulso('izq') || pulso('der')) {
        const sentido = pulso('der') ? 1 : -1;
        if (ACCIONES.includes(fila)) columna = sentido > 0 ? 1 : 0;
        else if (fila !== 'restaurar' && fila !== 'volver') ajustar(fila, sentido);
        else return;
        audio?.efecto('menu');
      }
    },
    render(ctx) {
      const valores = ajustes.leer();
      const mapa = controles.leer();
      const fila = FILAS[seleccion];
      ctx.fillStyle = '#1b1530';
      ctx.fillRect(0, 0, 640, 360);
      dibujarTexto(ctx, 'Opciones', 320, 10, { escala: 3, alinear: 'centro', color: '#ffd23f', contorno: true });

      const general = [
        ['musica', 'Música', `${Math.round(valores.musica * 100)}%`],
        ['efectos', 'Efectos', `${Math.round(valores.efectos * 100)}%`],
        ['dificultad', 'Dificultad', NOMBRE_DIFICULTAD[valores.dificultad]],
      ];
      general.forEach(([id, etiqueta, valor], i) => {
        const y = 40 + i * 19;
        texto(ctx, etiqueta, 130, y, false, 'izquierda');
        texto(ctx, valor, 430, y, fila === id);
      });
      if (enPausa) {
        dibujarTexto(ctx, 'Se aplica desde la próxima pelea', 320, 98, { alinear: 'centro', color: '#8fd8ff' });
      }

      JUGADORES.forEach((j, c) => texto(ctx, NOMBRE_JUGADOR[j], 300 + c * 200, 113, false));
      ACCIONES.forEach((accion, i) => {
        const y = 134 + i * 18;
        texto(ctx, NOMBRE_ACCION[accion], 60, y, false, 'izquierda');
        JUGADORES.forEach((j, c) => {
          const activa = fila === accion && columna === c;
          const espera = capturando?.jugador === j && capturando.accion === accion;
          texto(ctx, espera ? '...' : nombreTecla(mapa[j][accion]), 300 + c * 200, y, activa);
        });
      });
      texto(ctx, 'Restaurar controles', 320, 250, fila === 'restaurar');
      texto(ctx, 'Volver', 320, 272, fila === 'volver');

      if (capturando) {
        dibujarTexto(ctx, `Pulsa una tecla para ${NOMBRE_ACCION[capturando.accion]}, ${NOMBRE_JUGADOR[capturando.jugador]}`,
          320, 300, { alinear: 'centro', color: '#8fd8ff' });
      }
      if (aviso) dibujarTexto(ctx, aviso, 320, 314, { alinear: 'centro', color: '#ff7a7a' });
      dibujarTexto(ctx, capturando ? 'Escape: cancelar'
        : 'Arriba/abajo: mover. Izq/der: cambiar. Golpe o Enter: elegir. Patada o Escape: volver',
      320, 340, { alinear: 'centro', color: '#b8b0d0' });
    },
    estado: () => ({
      seleccion,
      fila: FILAS[seleccion],
      columna: JUGADORES[columna],
      capturando: capturando && { ...capturando },
      aviso,
      enPausa,
      armado,
      ajustes: ajustes.leer(),
      controles: controles.leer(),
    }),
  };
}
