// Opciones: volumen, dificultad del Arcade y controles. Se usa como escena del gestor (desde el
// menú) y dentro de la pausa, pasando `datos.alCerrar`.
import { ACCIONES, JUGADORES } from '../../data/controles.js';
import { DIFICULTADES, NOMBRES_DIFICULTAD } from '../../data/opciones.js';
import { ANCHO_PANTALLA, ALTO_PANTALLA } from '../../core/constantes.js';
import { crearEntradaMenu } from '../entrada.js';
import { ayuda, fondoMenu, nombreTecla, panel, teclasDe, texto, COLORES_JUGADOR, CENTRO_X } from '../comun.js';

const FILAS_OPCIONES = Object.freeze(['musica', 'efectos', 'dificultad', 'controles1', 'controles2', 'volver']);
const FILAS_CONTROLES = Object.freeze([...ACCIONES, 'restaurar', 'volver']);
const NOMBRES_ACCION = {
  arriba: 'Arriba', abajo: 'Abajo', izq: 'Izquierda', der: 'Derecha',
  golpe: 'Golpe', patada: 'Patada', inicio: 'Inicio / pausa',
};

export function crearEscenaOpciones(servicios, datos = {}) {
  const entrada = crearEntradaMenu();
  const cerrar = datos.alCerrar ?? (() => servicios.ir('menu', { modo: 'opciones' }));
  let jugador = null; // null: lista principal; 0 o 1: controles de ese jugador
  let cursor = 0;
  let esperando = null; // acción que espera su nueva tecla
  let mensaje = '';

  const filas = () => (jugador === null ? FILAS_OPCIONES : FILAS_CONTROLES);
  const volumen = (bus) => Math.round((servicios.audio?.leerVolumen(bus) ?? 0) * 10);

  function capturar(accion) {
    const { teclado } = servicios;
    if (!teclado) return;
    esperando = accion;
    mensaje = '';
    teclado.capturar((codigo) => {
      esperando = null;
      if (codigo === 'Escape') {
        mensaje = 'Cambio cancelado';
        return;
      }
      const r = teclado.reasignar(JUGADORES[jugador], accion, codigo);
      mensaje = r.ok ? `${NOMBRES_ACCION[accion]}: ahora es ${nombreTecla(codigo)}`
        : `${nombreTecla(codigo)}: ${r.motivo}`;
    });
  }

  function salirDeControles() {
    cursor = FILAS_OPCIONES.indexOf(`controles${jugador + 1}`);
    jugador = null;
    mensaje = '';
  }

  /** Izquierda o derecha sobre la fila actual; devuelve los eventos de sonido. */
  function ajustar(delta) {
    const fila = filas()[cursor];
    if (fila === 'musica' || fila === 'efectos') {
      servicios.audio?.volumen(fila, Math.min(10, Math.max(0, volumen(fila) + delta)) / 10);
      // El ajuste de efectos suena como muestra del volumen nuevo.
      return [{ tipo: fila === 'efectos' ? 'golpe' : 'menu' }];
    }
    if (fila === 'dificultad' && servicios.opciones) {
      const i = DIFICULTADES.indexOf(servicios.opciones.dificultad());
      const total = DIFICULTADES.length;
      servicios.opciones.fijarDificultad(DIFICULTADES[(i + delta + total) % total]);
      return [{ tipo: 'menu' }];
    }
    return [];
  }

  function confirmar() {
    const fila = filas()[cursor];
    if (jugador === null) {
      if (fila === 'volver') cerrar();
      else if (fila === 'dificultad') return ajustar(1);
      else if (fila.startsWith('controles')) {
        jugador = fila === 'controles1' ? 0 : 1;
        cursor = 0;
      } else return [];
    } else if (fila === 'volver') salirDeControles();
    else if (fila === 'restaurar') {
      servicios.teclado?.restaurar();
      mensaje = 'Controles predeterminados restaurados';
    } else capturar(fila);
    return [{ tipo: 'menu' }];
  }

  function etiqueta(fila) {
    if (fila === 'musica') return ['Música', `< ${volumen(fila) * 10} % >`];
    if (fila === 'efectos') return ['Efectos', `< ${volumen(fila) * 10} % >`];
    if (fila === 'dificultad') {
      return ['Dificultad Arcade', `< ${NOMBRES_DIFICULTAD[servicios.opciones?.dificultad() ?? 'normal']} >`];
    }
    if (fila === 'controles1') return ['Controles P1', ''];
    if (fila === 'controles2') return ['Controles P2', ''];
    if (fila === 'restaurar') return ['Restaurar predeterminados (P1 y P2)', ''];
    if (fila === 'volver') return ['Volver', ''];
    return [NOMBRES_ACCION[fila],
      esperando === fila ? 'pulsa una tecla...' : teclasDe(servicios, jugador, fila)];
  }

  function lineasAyuda() {
    if (esperando) return ['Pulsa la nueva tecla    Escape: cancelar'];
    const par = (a, b) => [0, 1]
      .map((j) => `${teclasDe(servicios, j, a, 1)}/${teclasDe(servicios, j, b, 1)}`).join(' o ');
    const boton = (accion) => [0, 1].map((j) => teclasDe(servicios, j, accion, 1)).join(' / ');
    const ajuste = jugador === null ? `    Ajustar: ${par('izq', 'der')}` : '';
    return [`Mover: ${par('arriba', 'abajo')}${ajuste}`,
      `Elegir: Enter, ${boton('golpe')}    Volver: Escape, ${boton('patada')}`];
  }

  return {
    nombre: 'opciones',
    entrar() {},
    salir() {
      servicios.teclado?.capturar(null);
    },
    ui: () => ({
      jugador,
      cursor,
      fila: filas()[cursor],
      esperando,
      mensaje,
      dificultad: servicios.opciones?.dificultad() ?? null,
    }),
    paso(entradas) {
      const mandos = entrada.leer(entradas);
      if (esperando) return [];
      const hubo = (boton) => mandos.some((m) => m[boton]);
      if (hubo('confirmar')) return confirmar();
      if (hubo('volver')) {
        if (jugador === null) cerrar();
        else salirDeControles();
        return [{ tipo: 'menu' }];
      }
      const paso = (hubo('abajo') ? 1 : 0) - (hubo('arriba') ? 1 : 0);
      if (paso) {
        cursor = (cursor + paso + filas().length) % filas().length;
        return [{ tipo: 'menu' }];
      }
      const delta = (hubo('der') ? 1 : 0) - (hubo('izq') ? 1 : 0);
      return delta ? ajustar(delta) : [];
    },
    dibujar(ctx) {
      // Dentro de la pausa, la pelea ya está dibujada debajo.
      if (datos.alCerrar) {
        ctx.fillStyle = 'rgba(8, 6, 18, 0.85)';
        ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);
      } else fondoMenu(ctx, servicios.recursos, 'templo', 0.75);
      const titulo = jugador === null ? 'OPCIONES' : `CONTROLES P${jugador + 1}`;
      texto(ctx, titulo, CENTRO_X, 28,
        { tamano: 24, color: jugador === null ? '#ffd166' : COLORES_JUGADOR[jugador] });
      const alto = jugador === null ? 34 : 26;
      filas().forEach((fila, i) => {
        const y = 52 + i * alto;
        const activa = i === cursor;
        const color = activa ? '#ffd166' : '#ffffff';
        panel(ctx, CENTRO_X - 200, y, 400, alto - 4, { borde: activa ? '#ffd166' : '#4a4a66' });
        const [nombre, valor] = etiqueta(fila);
        const medio = y + (alto - 4) / 2;
        texto(ctx, nombre, CENTRO_X - 188, medio, { tamano: 13, alineado: 'left', color });
        texto(ctx, valor, CENTRO_X + 188, medio, { tamano: 13, alineado: 'right', color });
      });
      if (mensaje) texto(ctx, mensaje, CENTRO_X, 298, { tamano: 12, color: '#8fd0ff' });
      ayuda(ctx, ...lineasAyuda());
    },
  };
}
