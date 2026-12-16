// HUD de la pelea: barras, cronómetro, rounds, combos y textos grandes. Solo lee el estado.
import { ANCHO_PANTALLA, ALTO_PANTALLA, ENERGIA_MAXIMA, HZ } from '../core/constantes.js';
import { VICTORIAS_PARA_GANAR } from '../core/round.js';
import { obtenerPersonaje } from '../data/personajes.js';

const COLORES_JUGADOR = ['#ffd166', '#6ee7ff'];
const PANEL = 'rgba(8, 8, 16, 0.78)';
const ANCHO_BARRA = 250;
const COMBO_VISIBLE = HZ; // ticks que el contador permanece tras terminar el combo
const CENTRO = ANCHO_PANTALLA / 2;

function texto(ctx, cadena, x, y, tamano, color = '#ffffff', alineado = 'center') {
  ctx.font = `bold ${tamano}px monospace`;
  ctx.textAlign = alineado;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, Math.round(tamano / 7));
  ctx.strokeStyle = '#000000';
  ctx.strokeText(cadena, x, y);
  ctx.fillStyle = color;
  ctx.fillText(cadena, x, y);
}

/** Barra que se vacía hacia el borde exterior de la pantalla. */
function barra(ctx, x, y, ancho, alto, fraccion, color, desdeDerecha) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(x - 2, y - 2, ancho + 4, alto + 4);
  ctx.fillStyle = '#4a1620';
  ctx.fillRect(x, y, ancho, alto);
  const lleno = Math.ceil(ancho * Math.min(1, Math.max(0, fraccion)));
  ctx.fillStyle = color;
  ctx.fillRect(desdeDerecha ? x + ancho - lleno : x, y, lleno, alto);
}

function dibujarJugador(ctx, l, i, victorias) {
  const derecha = i === 1;
  const x = derecha ? ANCHO_PANTALLA - 10 - ANCHO_BARRA : 10;
  const borde = derecha ? x + ANCHO_BARRA : x;
  ctx.fillStyle = PANEL;
  ctx.fillRect(x - 6, 4, ANCHO_BARRA + 12, 50);

  const nombre = obtenerPersonaje(l.id).nombre;
  texto(ctx, derecha ? `${nombre} P2` : `P1 ${nombre}`, borde, 14, 12, COLORES_JUGADOR[i],
    derecha ? 'right' : 'left');
  const vida = l.vida / l.vidaMaxima;
  barra(ctx, x, 24, ANCHO_BARRA, 13, vida, vida > 0.3 ? '#5be36b' : '#ff5a4f', !derecha);
  const energia = l.energia / ENERGIA_MAXIMA;
  barra(ctx, derecha ? x + ANCHO_BARRA - 150 : x, 43, 150, 6, energia,
    energia >= 1 ? '#ffe45c' : '#4aa8ff', derecha);

  // Marcas de rounds ganados, junto al cronómetro.
  for (let n = 0; n < VICTORIAS_PARA_GANAR; n++) {
    ctx.beginPath();
    ctx.arc(derecha ? x + 8 + n * 16 : x + ANCHO_BARRA - 8 - n * 16, 14, 5, 0, Math.PI * 2);
    ctx.fillStyle = n < victorias ? '#ffd166' : '#2b2b38';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
}

function dibujarCronometro(ctx, tiempo) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(CENTRO - 28, 4, 56, 40);
  const segundos = Math.ceil(tiempo / HZ);
  texto(ctx, String(segundos), CENTRO, 25, 28, segundos <= 10 ? '#ff5a4f' : '#ffffff');
}

/** Franja oscura con un texto grande y, opcionalmente, una línea debajo. */
function cartel(ctx, titulo, subtitulo, color = '#ffffff') {
  const tamano = titulo.length > 14 ? 34 : 56;
  const y = ALTO_PANTALLA * 0.4;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, y - 40, ANCHO_PANTALLA, subtitulo ? 108 : 80);
  texto(ctx, titulo, CENTRO, y, tamano, color);
  if (subtitulo) texto(ctx, subtitulo, CENTRO, y + 48, 16);
}

function nombreDe(luchadores, i) {
  return `${obtenerPersonaje(luchadores[i].id).nombre} (P${i + 1})`;
}

function dibujarSecuencia(ctx, { round, luchadores }) {
  const { fase, numero, motivo, ganador, ganadoresRound } = round;
  if (fase === 'anuncio') cartel(ctx, `Round ${numero}`);
  else if (fase === 'fight') cartel(ctx, 'Fight', null, '#ffd166');
  else if (fase === 'ko') {
    const doble = motivo === 'ko' && ganadoresRound.length === 2;
    cartel(ctx, motivo === 'tiempo' ? 'Tiempo' : doble ? 'Doble KO' : 'KO', null, '#ff6b5e');
  } else if (fase === 'resultado') {
    cartel(ctx, ganadoresRound.length === 2 ? 'Empate'
      : `${nombreDe(luchadores, ganadoresRound[0])} gana el round`);
  } else if (fase === 'terminado') {
    cartel(ctx, ganador === 'empate' ? 'Empate' : `Gana ${nombreDe(luchadores, ganador)}`,
      'Pulsa Inicio para reiniciar', '#ffd166');
  }
}

/** El HUD recuerda el último combo de cada jugador para que se pueda leer. */
export function crearHud() {
  const combos = [null, null];
  let numeroRound = null;

  function dibujarCombos(ctx, estado) {
    estado.luchadores.forEach((l, i) => {
      if (l.combo >= 2) combos[i] = { golpes: l.combo, hasta: estado.tick + COMBO_VISIBLE };
      const combo = combos[i];
      if (!combo || estado.tick > combo.hasta) return;
      texto(ctx, `${combo.golpes} GOLPES`, i === 0 ? 14 : ANCHO_PANTALLA - 14, 76, 20,
        COLORES_JUGADOR[i], i === 0 ? 'left' : 'right');
    });
  }

  return {
    dibujar(ctx, estado) {
      const { round } = estado;
      if (round.numero !== numeroRound) {
        numeroRound = round.numero;
        combos.fill(null);
      }
      ctx.save();
      estado.luchadores.forEach((l, i) => dibujarJugador(ctx, l, i, round.victorias[i]));
      dibujarCronometro(ctx, round.tiempo);
      dibujarCombos(ctx, estado);
      dibujarSecuencia(ctx, estado);
      ctx.restore();
    },
  };
}
