// Selección de personaje: en Versus eligen los dos; en Arcade solo J1 y se empieza
// la escalera (no hay selección de escenario).
import { BARRAS, FICHAS, ORDEN } from '../datos/fichas.js';
import { dibujarTexto } from '../render/texto.js';
import {
  cargarImagenes, centrado, COLOR, crearGuardia, dibujarFondo, dibujarMarco, dibujarPanel, sistema, sonar,
} from './comun.js';

const COLUMNAS = 4;
const CARTA = { x: 16, y: 28, w: 148, h: 122, pasoX: 153, pasoY: 126 };
const JUGADORES = ['j1', 'j2'];

export function crearSeleccionPersonaje({
  audio, ajustes, recursos, irASeleccionEscenario, irAArcade, irAMenu,
}) {
  const guardia = crearGuardia();
  let modo = 'versus';
  let cursores = [0, 1];
  let confirmados = [false, false];
  let carga = null;
  let tick = 0;

  const dificultad = () => {
    const fuente = typeof ajustes === 'function' ? ajustes() : ajustes;
    return fuente?.leer?.().dificultad ?? 'normal';
  };

  function mover(jugador, pulsado) {
    let columna = cursores[jugador] % COLUMNAS;
    let fila = Math.floor(cursores[jugador] / COLUMNAS);
    const filas = ORDEN.length / COLUMNAS;
    columna = (columna + Number(pulsado.der) - Number(pulsado.izq) + COLUMNAS) % COLUMNAS;
    fila = (fila + Number(pulsado.abajo) - Number(pulsado.arriba) + filas) % filas;
    const nuevo = fila * COLUMNAS + columna;
    if (nuevo === cursores[jugador]) return;
    cursores[jugador] = nuevo;
    sonar(audio);
  }

  function terminar() {
    const p1 = ORDEN[cursores[0]];
    if (modo === 'arcade') irAArcade(p1);
    else irASeleccionEscenario({ modo, p1, p2: ORDEN[cursores[1]], escenario: null, cpu: null });
  }

  function volver() {
    sonar(audio);
    irAMenu();
  }

  function paso(entradas) {
    tick += 1;
    const humanos = modo === 'arcade' ? 1 : 2;
    for (let i = 0; i < humanos; i += 1) {
      if (!confirmados[i]) mover(i, entradas[JUGADORES[i]].pulsado);
    }
    if (!guardia.lista(entradas)) return;
    if (sistema(entradas, 'escape')) {
      const ultimo = confirmados.lastIndexOf(true);
      if (ultimo < 0) return volver();
      confirmados[ultimo] = false;
      return sonar(audio);
    }
    for (let i = 0; i < humanos; i += 1) {
      const { pulsado } = entradas[JUGADORES[i]];
      if (pulsado.patada) {
        if (!confirmados[i]) return volver();
        confirmados[i] = false;
        sonar(audio);
      } else if (pulsado.golpe && !confirmados[i]) {
        confirmados[i] = true;
        sonar(audio);
      }
    }
    if (sistema(entradas, 'enter')) {
      const libre = confirmados.slice(0, humanos).indexOf(false);
      if (libre >= 0) {
        confirmados[libre] = true;
        sonar(audio);
      }
    }
    if (confirmados.slice(0, humanos).every(Boolean)) terminar();
  }

  /** En Versus, si los dos apuntan al mismo, J2 se ve con la variante 'alt'. */
  const espejo = () => modo === 'versus' && cursores[0] === cursores[1];

  function dibujarRetrato(ctx, id, cx, pies, variante) {
    const sprite = carga?.datos?.personajes[id];
    if (!sprite) return;
    const { atlas, datos } = sprite;
    const { cuadros } = datos.animaciones.reposo;
    let resto = tick % cuadros.reduce((suma, c) => suma + c.dur, 0);
    const { x, y } = cuadros.find((c) => (resto -= c.dur) < 0) ?? cuadros[0];
    const { w, h } = datos.cuadro;
    ctx.drawImage(sprite.variantes?.[variante] ?? atlas, x, y, w, h, cx - datos.ancla.x, pies - datos.ancla.y, w, h);
  }

  function dibujarCarta(ctx, id, i) {
    const x = CARTA.x + (i % COLUMNAS) * CARTA.pasoX;
    const y = CARTA.y + Math.floor(i / COLUMNAS) * CARTA.pasoY;
    dibujarPanel(ctx, x, y, CARTA.w, CARTA.h);
    if (espejo() && cursores[0] === i) {
      dibujarRetrato(ctx, id, x + CARTA.w / 2 - 32, y + 108);
      dibujarRetrato(ctx, id, x + CARTA.w / 2 + 32, y + 108, 'alt');
    } else dibujarRetrato(ctx, id, x + CARTA.w / 2, y + 108);
    dibujarTexto(ctx, FICHAS[id].nombre, x + CARTA.w / 2, y + 111, { alinear: 'centro', contorno: true });
    const humanos = modo === 'arcade' ? 1 : 2;
    for (let j = 0; j < humanos; j += 1) {
      if (cursores[j] !== i) continue;
      const color = COLOR[JUGADORES[j]];
      // El borde inferior de J2 no sube: taparía el nombre.
      dibujarMarco(ctx, x + j * 3, y + j * 3, CARTA.w - j * 6, CARTA.h - j * 3, color, 3);
      dibujarTexto(ctx, `${j + 1}P${confirmados[j] ? ' OK' : ''}`, j ? x + CARTA.w - 8 : x + 8, y + 9, {
        escala: 2, color, contorno: true, alinear: j ? 'derecha' : 'izquierda',
      });
    }
  }

  function dibujarFicha(ctx, j) {
    const x = j ? 324 : 6;
    const color = COLOR[JUGADORES[j]];
    dibujarPanel(ctx, x, 280, 310, 66, color);
    if (j === 1 && modo === 'arcade') {
      const cx = x + 155;
      dibujarTexto(ctx, `RIVAL: CPU ${dificultad()}`, cx, 294, { escala: 2, color, alinear: 'centro' });
      dibujarTexto(ctx, '4 rivales y el jefe final', cx, 324, { alinear: 'centro', color: COLOR.tenue });
      return;
    }
    const ficha = FICHAS[ORDEN[cursores[j]]];
    dibujarTexto(ctx, ficha.nombre, x + 8, 285, { escala: 2, color });
    dibujarTexto(ctx, confirmados[j] ? '¡LISTO!' : `J${j + 1}`, x + 302, 285, {
      escala: 2, alinear: 'derecha', color: confirmados[j] ? COLOR.realce : color,
    });
    dibujarTexto(ctx, ficha.estilo, x + 8, 303, { color: COLOR.tenue });
    BARRAS.forEach(([clave, etiqueta, min, max], k) => {
      const bx = x + 8 + (k % 2) * 154;
      const by = 315 + Math.floor(k / 2) * 10;
      const valor = ficha.stats[clave];
      const lleno = Math.max(0.05, Math.min(1, (valor - min) / (max - min)));
      dibujarTexto(ctx, etiqueta, bx, by);
      ctx.fillStyle = COLOR.fondo;
      ctx.fillRect(bx + 46, by, 66, 7);
      ctx.fillStyle = color;
      ctx.fillRect(bx + 46, by, Math.round(66 * lleno), 7);
      const cifra = clave === 'vida' ? String(valor) : valor.toFixed(clave === 'velocidad' || clave === 'salto' ? 1 : 2);
      dibujarTexto(ctx, cifra, bx + 142, by, { alinear: 'derecha' });
    });
  }

  return {
    nombre: 'seleccion-personaje',
    entrar(params) {
      const nuevo = (typeof params === 'string' ? params : params?.modo) === 'arcade' ? 'arcade' : 'versus';
      modo = nuevo;
      confirmados = [false, false];
      guardia.reiniciar();
      carga ??= cargarImagenes(recursos, { personajes: [...ORDEN], escenario: 'mercado' });
    },
    paso,
    render(ctx) {
      dibujarFondo(ctx);
      centrado(ctx, `${modo === 'arcade' ? 'ARCADE' : 'VERSUS'}: ELIGE LUCHADOR`, 8, { escala: 2, color: COLOR.realce });
      ORDEN.forEach((id, i) => dibujarCarta(ctx, id, i));
      dibujarFicha(ctx, 0);
      dibujarFicha(ctx, 1);
      centrado(ctx, carga?.fallo ? 'ERROR AL CARGAR LOS SPRITES' : 'GOLPE O ENTER: ELEGIR   PATADA O ESC: VOLVER', 350, { color: COLOR.tenue });
    },
    estado: () => ({
      modo,
      listo: Boolean(carga?.datos),
      fallo: carga?.fallo ?? null,
      cursores: [ORDEN[cursores[0]], modo === 'arcade' ? null : ORDEN[cursores[1]]],
      confirmados: [...confirmados],
      varianteJ2: espejo() ? 'alt' : null,
    }),
  };
}
