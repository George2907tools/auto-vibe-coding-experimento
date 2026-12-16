// Selección de personaje. Versus: cada jugador mueve su cursor; Arcade: solo elige P1.
import { crearArcade } from '../../core/arcade.js';
import { PERSONAJES } from '../../data/personajes.js';
import { crearEntradaMenu } from '../entrada.js';
import { ayuda, eje, fondoMenu, panel, tecla, texto, COLORES_JUGADOR, CENTRO_X } from '../comun.js';

const DIFICULTADES = ['facil', 'normal', 'dificil'];
const SIMBOLOS = { adelante: '→', atras: '←', abajo: '↓', arriba: '↑' };
const ESTADISTICAS = [
  ['vida', 'Vida'], ['velocidad', 'Velocidad'], ['salto', 'Salto'], ['fuerza', 'Fuerza'],
  ['defensa', 'Defensa'],
];
const MAXIMOS = Object.fromEntries(ESTADISTICAS.map(([clave]) => [clave,
  Math.max(...PERSONAJES.map((p) => p.estadisticas[clave]))]));

/** Flechas (mirando a la derecha) y, entre corchetes, la tecla real del botón de ese jugador. */
export const secuenciaTexto = (secuencia, servicios, jugador = 0) => secuencia
  .map((s) => SIMBOLOS[s] ?? `[${tecla(servicios, jugador, s)}]`).join(' ');

export function leerSemilla(parametros) {
  return Number.parseInt(parametros?.get('semilla'), 10) || (Date.now() % 1000000) + 1;
}

export function leerDificultad(parametros) {
  const valor = parametros?.get('dificultad');
  return DIFICULTADES.includes(valor) ? valor : 'normal';
}

export function crearEscenaSeleccion(servicios, datos = {}) {
  const modo = datos.modo === 'arcade' ? 'arcade' : 'versus';
  const lista = PERSONAJES.filter((p) => modo === 'versus' || !p.jefe);
  const entrada = crearEntradaMenu();
  const indiceDe = (id, defecto) => {
    const i = lista.findIndex((p) => p.id === id);
    return i < 0 ? defecto : i;
  };
  const cursores = modo === 'versus'
    ? [indiceDe(datos.p1, 0), indiceDe(datos.p2, 1)]
    : [indiceDe(datos.p1, 0)];
  const confirmados = cursores.map(() => false);
  let ticks = 0;

  function terminar() {
    if (modo === 'arcade') {
      const arcade = crearArcade({
        jugador: lista[cursores[0]].id,
        dificultad: servicios.opciones?.dificultad() ?? leerDificultad(servicios.parametros),
        semilla: leerSemilla(servicios.parametros),
        indice: 0,
      });
      servicios.ir('escalera', { arcade });
    } else {
      servicios.ir('escenarios', { modo, p1: lista[cursores[0]].id, p2: lista[cursores[1]].id });
    }
  }

  function dibujarRetrato(ctx, p, x, y) {
    const { manifest, hojas } = servicios.recursos ?? {};
    if (!hojas?.[p.id]) return;
    // Recorte de cabeza y torso del primer cuadro de reposo.
    const { cuadro, ancla, personajes } = manifest;
    const fila = personajes[p.id].animaciones.reposo.fila;
    const sy = Math.max(0, ancla.y - p.cuerpo.alto - 6);
    ctx.drawImage(hojas[p.id], ancla.x - 34, fila * cuadro.alto + sy, 68, 60, x, y, 68, 60);
  }

  function dibujarCuerpo(ctx, p, x, y, mira) {
    const { manifest, hojas } = servicios.recursos ?? {};
    if (!hojas?.[p.id]) return;
    const { cuadro, ancla, personajes } = manifest;
    const anim = personajes[p.id].animaciones.reposo;
    const columna = Math.floor(ticks / anim.duracion[0]) % anim.cuadros;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mira, 1);
    ctx.drawImage(hojas[p.id], columna * cuadro.ancho, anim.fila * cuadro.alto, cuadro.ancho,
      cuadro.alto, -ancla.x, -ancla.y, cuadro.ancho, cuadro.alto);
    ctx.restore();
  }

  function dibujarFicha(ctx, jugador, x, y) {
    const p = lista[cursores[jugador]];
    const color = COLORES_JUGADOR[jugador];
    const listo = confirmados[jugador];
    panel(ctx, x, y, 308, 200, { borde: color, grosor: listo ? 4 : 2 });
    const izquierda = { alineado: 'left' };
    texto(ctx, `P${jugador + 1}  ${p.nombre}`, x + 10, y + 15, { ...izquierda, tamano: 17, color });
    if (listo) texto(ctx, 'LISTO', x + 298, y + 15, { alineado: 'right', tamano: 14, color: '#5be36b' });
    texto(ctx, p.estilo, x + 10, y + 33, { ...izquierda, tamano: 11, color: '#b8b8d0' });
    ESTADISTICAS.forEach(([clave, etiqueta], i) => {
      const fy = y + 50 + i * 14;
      texto(ctx, etiqueta, x + 10, fy, { ...izquierda, tamano: 10 });
      ctx.fillStyle = '#2b2b38';
      ctx.fillRect(x + 76, fy - 4, 118, 8);
      ctx.fillStyle = color;
      ctx.fillRect(x + 76, fy - 4, Math.round(118 * p.estadisticas[clave] / MAXIMOS[clave]), 8);
    });
    dibujarCuerpo(ctx, p, x + 250, y + 120, jugador === 0 ? 1 : -1);
    p.especiales.forEach((e, i) => {
      const fy = y + 132 + i * 34;
      texto(ctx, e.nombre, x + 10, fy, { ...izquierda, tamano: 11, color: '#ffd166' });
      texto(ctx, secuenciaTexto(e.secuencia, servicios, jugador), x + 10, fy + 15, { ...izquierda, tamano: 14 });
      texto(ctx, e.costo ? `Energía ${e.costo}` : 'Sin costo', x + 298, fy + 15,
        { alineado: 'right', tamano: 10, color: '#8fd0ff' });
    });
  }

  function lineaAyuda(jugador) {
    return `P${jugador + 1}: ${eje(servicios, jugador, 'izq', 'der')} mover · `
      + `${tecla(servicios, jugador, 'golpe')} elegir · ${tecla(servicios, jugador, 'patada')} volver`;
  }

  return {
    nombre: 'seleccion',
    entrar() {},
    salir() {},
    ui: () => ({
      modo,
      personajes: lista.map((p) => p.id),
      cursores: [...cursores],
      elegidos: cursores.map((c) => lista[c].id),
      confirmados: [...confirmados],
    }),
    paso(entradas) {
      ticks++;
      const teclas = entrada.leer(entradas);
      const eventos = [];
      for (let j = 0; j < cursores.length; j++) {
        const t = teclas[j];
        if (t.volver) {
          if (!confirmados[j]) {
            servicios.ir('menu', { modo });
            return [{ tipo: 'menu' }];
          }
          confirmados[j] = false;
        } else if (confirmados[j]) {
          continue;
        } else if (t.confirmar) {
          confirmados[j] = true;
        } else if (t.izq !== t.der) {
          cursores[j] = (cursores[j] + (t.der ? 1 : -1) + lista.length) % lista.length;
        } else {
          continue;
        }
        eventos.push({ tipo: 'menu' });
      }
      if (confirmados.every(Boolean)) terminar();
      return eventos;
    },
    dibujar(ctx) {
      fondoMenu(ctx, servicios.recursos, 'puerto', 0.7);
      texto(ctx, 'ELIGE LUCHADOR', CENTRO_X, 17, { tamano: 20, color: '#ffd166' });
      const inicio = CENTRO_X - (lista.length * 78 - 6) / 2;
      lista.forEach((p, i) => {
        const x = inicio + i * 78;
        panel(ctx, x, 34, 72, 80);
        dibujarRetrato(ctx, p, x + 2, 36);
        texto(ctx, p.nombre, x + 36, 105, { tamano: 10 });
        cursores.forEach((c, j) => {
          if (c !== i) return;
          // Con los dos cursores en la misma casilla, el de P2 va por dentro.
          const margen = j === 1 && cursores[0] === i ? 4 : 0;
          ctx.lineWidth = 3;
          ctx.strokeStyle = COLORES_JUGADOR[j];
          ctx.strokeRect(x + margen, 34 + margen, 72 - 2 * margen, 80 - 2 * margen);
          texto(ctx, `P${j + 1}`, x + (j ? 61 : 11), 41, { tamano: 10, color: COLORES_JUGADOR[j] });
        });
      });
      if (modo === 'versus') {
        dibujarFicha(ctx, 0, 8, 127);
        dibujarFicha(ctx, 1, 324, 127);
        ayuda(ctx, lineaAyuda(0), lineaAyuda(1));
      } else {
        dibujarFicha(ctx, 0, CENTRO_X - 154, 122);
        ayuda(ctx, lineaAyuda(0), 'Enter: elegir · Escape: volver · flechas mirando a la derecha');
      }
    },
  };
}
