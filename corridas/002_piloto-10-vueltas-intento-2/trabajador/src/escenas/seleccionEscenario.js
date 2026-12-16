// Selección de escenario: 4 vistas previas. Recibe la config y la completa.
import { ESCENARIOS } from '../datos/escenarios.js';
import { FICHAS } from '../datos/fichas.js';
import { dibujarTexto } from '../render/texto.js';
import {
  cargarImagenes, centrado, COLOR, crearGuardia, dibujarFondo, dibujarMarco, dibujarPanel, pulso, sistema, sonar,
} from './comun.js';

const IDS = Object.keys(ESCENARIOS);
// Proporción del fondo completo (1024x360): sin recortes que corten letreros.
const VISTA = { w: 300, h: 105 };

export function crearSeleccionEscenario({ audio, recursos, irAPelea, irASeleccionPersonaje }) {
  const guardia = crearGuardia();
  let config = null;
  let cursor = 0;
  let cargas = null;

  function paso(entradas) {
    let columna = cursor % 2;
    let fila = Math.floor(cursor / 2);
    if (pulso(entradas, 'izq') || pulso(entradas, 'der')) columna = 1 - columna;
    if (pulso(entradas, 'arriba') || pulso(entradas, 'abajo')) fila = 1 - fila;
    if (fila * 2 + columna !== cursor) {
      cursor = fila * 2 + columna;
      sonar(audio);
    }
    if (!guardia.lista(entradas)) return;
    if (pulso(entradas, 'patada') || sistema(entradas, 'escape')) {
      sonar(audio);
      irASeleccionPersonaje(config.modo);
    } else if (pulso(entradas, 'golpe') || sistema(entradas, 'enter')) {
      sonar(audio);
      irAPelea({ ...config, escenario: IDS[cursor] });
    }
  }

  function dibujarVista(ctx, id, i) {
    const x = 14 + (i % 2) * 312;
    const y = 58 + Math.floor(i / 2) * 140;
    const activo = i === cursor;
    dibujarPanel(ctx, x, y, VISTA.w, VISTA.h);
    const fondo = cargas?.[i].datos?.fondo;
    if (fondo) {
      ctx.drawImage(fondo, x, y, VISTA.w, VISTA.h);
    } else {
      dibujarTexto(ctx, cargas?.[i].fallo ? 'Sin vista previa' : 'Cargando...', x + VISTA.w / 2, y + 49, { alinear: 'centro' });
    }
    dibujarMarco(ctx, x - 3, y - 3, VISTA.w + 6, VISTA.h + 6, activo ? COLOR.realce : COLOR.borde, 3);
    dibujarTexto(ctx, ESCENARIOS[id].nombre, x + VISTA.w / 2, y + VISTA.h + 9, {
      alinear: 'centro', color: activo ? COLOR.realce : COLOR.tenue,
    });
  }

  return {
    nombre: 'seleccion-escenario',
    entrar(params) {
      config = { modo: 'versus', p1: 'cobalto', p2: 'tonelada', cpu: null, ...params };
      cursor = Math.max(0, IDS.indexOf(config.escenario));
      guardia.reiniciar();
      cargas ??= IDS.map((escenario) => cargarImagenes(recursos, { personajes: [], escenario }));
    },
    paso,
    render(ctx) {
      dibujarFondo(ctx);
      centrado(ctx, 'ELIGE ESCENARIO', 10, { escala: 2, color: COLOR.realce });
      const rival = config.cpu ? `CPU ${FICHAS[config.p2].nombre}` : FICHAS[config.p2].nombre;
      centrado(ctx, `${FICHAS[config.p1].nombre}  VS  ${rival}`, 33);
      IDS.forEach((id, i) => dibujarVista(ctx, id, i));
      centrado(ctx, 'GOLPE O ENTER: PELEAR   PATADA O ESC: VOLVER', 346, { color: COLOR.tenue });
    },
    estado: () => ({
      listo: Boolean(cargas?.every((c) => c.datos)),
      fallo: cargas?.find((c) => c.fallo)?.fallo ?? null,
      cursor,
      escenario: IDS[cursor],
      config: config && { ...config },
    }),
  };
}
