// Pantalla de resultado (Versus y Arcade) y utilidades de dibujo de las pantallas del Arcade.
// Teclas (cualquiera de los dos): arriba/abajo o izq/der eligen; golpe o inicio confirma.
import { ANCHO_PANTALLA, ALTO_PANTALLA } from '../../core/constantes.js';
import { avanzar, esUltima, nivelActual } from '../../core/arcade.js';
import { obtenerPersonaje } from '../../data/personajes.js';
import { hojaDe } from '../../render/sprites.js';
import { crearEntradaMenu } from '../entrada.js';
import { ayuda, eje, tecla } from '../comun.js';

/** Ticks sin aceptar órdenes al entrar: aporrear los botones del combate no salta la pantalla. */
export const ESPERA_PANTALLA = 30;

export function texto(ctx, cadena, x, y, tamano, color = '#ffffff') {
  ctx.font = `bold ${tamano}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, Math.round(tamano / 7));
  ctx.strokeStyle = '#000000';
  ctx.strokeText(cadena, x, y);
  ctx.fillStyle = color;
  ctx.fillText(cadena, x, y);
}

export function dibujarFondo(ctx, recursos, escenario) {
  ctx.fillStyle = '#141024';
  ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);
  const fondo = recursos.fondos?.[escenario];
  if (fondo) ctx.drawImage(fondo, -160, 0);
  ctx.fillStyle = 'rgba(8, 8, 16, 0.7)';
  ctx.fillRect(0, 0, ANCHO_PANTALLA, ALTO_PANTALLA);
}

/** Retrato: primer cuadro de `anim`, ampliado y con los pies en (x, y). */
export function dibujarRetrato(ctx, recursos, id, x, y, { escala = 2, alterno = false, anim = 'reposo' } = {}) {
  const hoja = recursos.hojas?.[id];
  if (!hoja) return;
  const { cuadro, ancla, personajes } = recursos.manifest;
  const { fila, cuadros } = personajes[id].animaciones[anim];
  const columna = anim === 'victoria' ? cuadros - 1 : 0;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(hojaDe(hoja, alterno), columna * cuadro.ancho, fila * cuadro.alto, cuadro.ancho,
    cuadro.alto, x - ancla.x * escala, y - ancla.y * escala, cuadro.ancho * escala, cuadro.alto * escala);
}

function opcionesDe(datos, servicios) {
  const { modo, ganador, arcade, ...pelea } = datos;
  const revancha = () => {
    const nuevos = { ...pelea, modo, arcade, semilla: (datos.semilla ?? 1) + 1 };
    // Reintentar en Arcade usa la dificultad vigente.
    if (arcade && servicios.opciones) {
      nuevos.arcade = { ...arcade, dificultad: servicios.opciones.dificultad() };
      nuevos.ia = [pelea.ia?.[0] ?? null, nivelActual(nuevos.arcade)];
    }
    return ['pelea', nuevos];
  };
  const menu = { texto: 'Menú', destino: () => ['menu', {}] };
  if (modo === 'arcade') {
    if (ganador !== 0) return [{ texto: 'Reintentar', destino: revancha }, menu];
    return [{
      texto: 'Continuar',
      destino: () => (esUltima(arcade)
        ? ['final', { jugador: arcade.jugador }]
        : ['escalera', { arcade: avanzar(arcade) }]),
    }];
  }
  return [
    { texto: 'Revancha', destino: revancha },
    { texto: 'Cambiar personajes', destino: () => ['seleccion', { modo: 'versus', p1: datos.p1, p2: datos.p2 }] },
    menu,
  ];
}

export function crearEscenaResultado(servicios, datos) {
  const entrada = crearEntradaMenu();
  const opciones = opcionesDe(datos, servicios);
  const { ganador } = datos;
  const idGanador = ganador === 'empate' ? null : [datos.p1, datos.p2][ganador];
  let elegida = 0;
  let ticks = 0;
  let salio = false;

  return {
    nombre: 'resultado',
    get opciones() {
      return opciones.map((o) => o.texto);
    },
    get elegida() {
      return elegida;
    },
    entrar() {},
    salir() {},
    paso(entradas) {
      const mandos = entrada.leer(entradas);
      if (salio || ++ticks <= ESPERA_PANTALLA) return [];
      const eventos = [];
      for (const m of mandos) {
        const delta = (m.abajo || m.der ? 1 : 0) - (m.arriba || m.izq ? 1 : 0);
        if (delta && opciones.length > 1) {
          elegida = (elegida + delta + opciones.length) % opciones.length;
          eventos.push({ tipo: 'menu' });
        }
      }
      if (mandos.some((m) => m.confirmar)) {
        salio = true;
        eventos.push({ tipo: 'menu' });
        servicios.ir(...opciones[elegida].destino());
      }
      return eventos;
    },
    dibujar(ctx) {
      const { recursos } = servicios;
      const centro = ANCHO_PANTALLA / 2;
      ctx.save();
      dibujarFondo(ctx, recursos, datos.escenario);
      if (idGanador) {
        const p = obtenerPersonaje(idGanador);
        const alterno = ganador === 1 && datos.p1 === datos.p2;
        texto(ctx, `Gana ${p.nombre} (P${ganador + 1})`, centro, 32, 28, '#ffd166');
        dibujarRetrato(ctx, recursos, idGanador, centro, 230, { alterno, anim: 'victoria', escala: 1.5 });
        texto(ctx, `«${p.frase}»`, centro, 254, 14);
      } else {
        texto(ctx, 'Empate', centro, 120, 48, '#ffd166');
        texto(ctx, 'Nadie se llevó la arena esta vez.', centro, 180, 14);
      }
      opciones.forEach((o, i) => texto(ctx, i === elegida ? `> ${o.texto} <` : o.texto, centro,
        284 + i * 22, 16, i === elegida ? '#6ee7ff' : '#c8c8d8'));
      const mover = opciones.length > 1
        ? `Mover: ${eje(servicios, 0, 'arriba', 'abajo')} o ${eje(servicios, 1, 'arriba', 'abajo')}    ` : '';
      ayuda(ctx, `${mover}Elegir: Enter, ${tecla(servicios, 0, 'golpe')} / ${tecla(servicios, 1, 'golpe')}`);
      ctx.restore();
    },
  };
}
