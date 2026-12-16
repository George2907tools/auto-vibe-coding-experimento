// Marcador: nombres, vida, energía, rounds ganados, cronómetro y ganador final.
// Solo lee el estado.
import { nombreVisible } from '../datos/fichas.js';
import { ENERGIA_MAX } from '../logica/energia.js';
import { VICTORIAS_PARA_GANAR } from '../logica/rounds.js';
import { dibujarTexto, escalaQueCabe } from './texto.js';

const ANCHO = 640;
const MARGEN = 8;
const PANEL = 270;
const BARRA = 258;
const COLOR_LADO = ['#ff5a4d', '#4da6ff'];
const CONTORNO = '#05050a';

function caja(ctx, x, y, w, h, relleno) {
  ctx.fillStyle = CONTORNO;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = relleno;
  ctx.fillRect(x, y, w, h);
}

/** La parte llena queda pegada al centro de la pantalla en los dos lados. */
function barra(ctx, x, y, w, h, proporcion, lado, fondo, color) {
  caja(ctx, x, y, w, h, fondo);
  const lleno = Math.ceil(w * Math.min(1, Math.max(0, proporcion)));
  if (!lleno) return;
  ctx.fillStyle = color;
  ctx.fillRect(lado === 0 ? x + w - lleno : x, y, lleno, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(lado === 0 ? x + w - lleno : x, y, lleno, 2);
}

function panel(ctx, l, victorias, lado, cpu) {
  const x = lado === 0 ? MARGEN : ANCHO - MARGEN - PANEL;
  const xBarra = x + (PANEL - BARRA) / 2;
  const fuera = lado === 0 ? xBarra : xBarra + BARRA;
  const alinear = lado === 0 ? 'izquierda' : 'derecha';
  const sentido = lado === 0 ? 1 : -1;

  ctx.fillStyle = 'rgba(8, 8, 16, 0.72)';
  ctx.fillRect(x, 4, PANEL, 54);
  const rotulo = cpu ? 'CPU' : `${lado + 1}P`;
  // El rótulo CPU sale 4 px hacia el borde del panel para no pegarse a un nombre largo.
  dibujarTexto(ctx, rotulo, cpu ? fuera - sentido * 4 : fuera, 9, { escala: 2, color: COLOR_LADO[lado], alinear, contorno: CONTORNO });
  dibujarTexto(ctx, nombreVisible(l.id, l.variante), fuera + sentido * (cpu ? 38 : 30), 9, { escala: 2, alinear, contorno: CONTORNO });

  const vida = l.vida / l.vidaMax;
  barra(ctx, xBarra, 28, BARRA, 12, vida, lado, '#5a1620', vida > 0.3 ? '#ffd23f' : '#ff6b35');
  const llena = l.energia >= ENERGIA_MAX / 2;
  barra(ctx, lado === 0 ? xBarra + BARRA - 180 : xBarra, 46, 180, 7, l.energia / ENERGIA_MAX, lado, '#14243f', llena ? '#5af2c8' : '#3f8cff');

  // Rounds ganados, junto al borde del lado del centro.
  for (let i = 0; i < VICTORIAS_PARA_GANAR; i += 1) {
    const cx = lado === 0 ? xBarra + BARRA - 10 - i * 16 : xBarra + i * 16;
    caja(ctx, cx, 11, 10, 10, i < victorias ? '#ffd23f' : '#3a3a4a');
  }
}

function cronometro(ctx, rounds) {
  ctx.fillStyle = 'rgba(8, 8, 16, 0.72)';
  ctx.fillRect(ANCHO / 2 - 36, 4, 72, 54);
  dibujarTexto(ctx, String(rounds.segundos).padStart(2, '0'), ANCHO / 2, 11, {
    escala: 4, color: rounds.segundos <= 10 ? '#ff4d3d' : '#ffffff', alinear: 'centro', contorno: CONTORNO,
  });
  dibujarTexto(ctx, `ROUND ${rounds.numero}`, ANCHO / 2, 46, { alinear: 'centro', color: '#c9d1d9', contorno: CONTORNO });
}

/** `cpu`: el jugador 2 lo controla la computadora. */
export function dibujarHud(ctx, luchadores, rounds, { cpu = false } = {}) {
  luchadores.forEach((l, i) => panel(ctx, l, rounds.victorias[i], i, cpu && i === 1));
  cronometro(ctx, rounds);
  luchadores.forEach((l, i) => {
    if (!l.avisoCombo) return;
    dibujarTexto(ctx, `${l.avisoCombo.golpes} GOLPES`, i === 0 ? MARGEN + 6 : ANCHO - MARGEN - 6, 66, {
      escala: 3, color: '#ffd23f', alinear: i === 0 ? 'izquierda' : 'derecha', contorno: CONTORNO,
    });
  });
  if (rounds.fase !== 'fin' || rounds.ganador === null) return;
  const { id, variante } = luchadores[rounds.ganador];
  const nombre = nombreVisible(id, variante);
  dibujarTexto(ctx, nombre, ANCHO / 2, 84, {
    escala: escalaQueCabe(nombre, ANCHO - 2 * MARGEN, 6), color: COLOR_LADO[rounds.ganador], alinear: 'centro', contorno: CONTORNO,
  });
  dibujarTexto(ctx, '¡VICTORIA!', ANCHO / 2, 138, { escala: 4, color: '#ffd23f', alinear: 'centro', contorno: CONTORNO });
}
