// Orquesta un tick de pelea. Lógica pura y determinista.
import { ESCENARIOS } from '../datos/escenarios.js';
import { movEspecial } from '../datos/especiales.js';
import { posicionCamara } from './camara.js';
import { resolverImpactos } from './combate.js';
import { crearBuffer, registrar, vaciar as vaciarBuffer } from './comandos.js';
import { empujar, limitarAlEscenario, limitarSeparacion, limitesDe } from './fisica.js';
import { crearLuchador, mirarAlRival, NEUTRA, pasoLuchador } from './luchador.js';
import { avanzar, chocar, crearProyectiles, lanzar, vaciar as vaciarProyectiles } from './proyectiles.js';
import { crearRng } from './rng.js';

export function crearPelea({ semilla, escenario = 'mercado', luchadores }) {
  const datos = ESCENARIOS[escenario];
  if (!datos) throw new Error(`Escenario desconocido: ${escenario}`);
  const [a, b] = [
    crearLuchador(luchadores[0], datos.inicio[0], 1),
    crearLuchador(luchadores[1], datos.inicio[1], -1),
  ];
  return {
    tick: 0,
    semilla,
    escenario,
    rng: crearRng(semilla),
    hitstop: 0,
    luchadores: [a, b],
    camara: { x: posicionCamara(a, b, datos) },
    buffers: [crearBuffer(), crearBuffer()],
    proyectiles: crearProyectiles(),
  };
}

/**
 * Deja a los dos como al empezar un round (vida completa, posiciones iniciales,
 * sin ataques ni aturdimiento). `conservar[i]` se copia sobre el luchador i
 * después del reinicio (p. ej. { energia: 40 }). Conserva tick y azar.
 */
export function reiniciarRound(estado, conservar = []) {
  const datos = ESCENARIOS[estado.escenario];
  estado.luchadores.forEach((l, i) => {
    Object.assign(l, crearLuchador(l, datos.inicio[i], i === 0 ? 1 : -1), conservar[i]);
  });
  estado.hitstop = 0;
  estado.buffers.forEach(vaciarBuffer);
  vaciarProyectiles(estado.proyectiles);
  estado.camara.x = posicionCamara(...estado.luchadores, datos);
}

/** Si el aturdido choca contra el borde mientras retrocede, el impulso pasa al rival. */
function pasarRetroceso(l, rival, escenario) {
  if (!l.empujeX || l.aturdido <= 0 || l.empujeRemoto) return;
  const { min, max } = limitesDe(l, escenario);
  if ((l.x >= min || l.empujeX > 0) && (l.x <= max || l.empujeX < 0)) return;
  rival.empujeX = -l.empujeX;
  l.empujeX = 0;
}

/**
 * Avanza un tick. Muta el estado y devuelve los eventos ocurridos.
 * Con `ignorarEntradas` (anuncios) los dos reciben entrada neutra: la física, los
 * ataques en curso y los derribos siguen, pero no se aceptan órdenes.
 * Con `sinImpactos` (round ya decidido) los ataques en curso no conectan.
 */
export function pasoPelea(estado, entradaJ1, entradaJ2, { ignorarEntradas = false, sinImpactos = false } = {}) {
  const escenario = ESCENARIOS[estado.escenario];
  const [a, b] = estado.luchadores;
  const entradas = ignorarEntradas ? [NEUTRA, NEUTRA] : [entradaJ1, entradaJ2];
  const eventos = [];
  estado.tick += 1;
  if (ignorarEntradas) a.pendiente = b.pendiente = null;
  // El búfer de secuencias se registra cada tick, también durante el hitstop.
  estado.luchadores.forEach((l, i) => {
    if (ignorarEntradas) vaciarBuffer(estado.buffers[i]);
    else registrar(estado.buffers[i], entradas[i], l.orientacion);
  });

  if (estado.hitstop > 0) {
    // Congelado: solo se recuerdan los botones para el siguiente tick.
    estado.hitstop -= 1;
    estado.luchadores.forEach((l, i) => {
      const p = entradas[i].pulsado;
      l.pendiente = p?.patada ? 'patada' : p?.golpe ? 'golpe' : l.pendiente;
    });
    return eventos;
  }

  for (const l of estado.luchadores) {
    if (l.avisoCombo && (l.avisoCombo.ticks -= 1) <= 0) l.avisoCombo = null;
  }

  const xPreviaA = a.x;
  const xPreviaB = b.x;
  const contexto = (i) => ({ buffer: estado.buffers[i], proyectiles: estado.proyectiles });
  pasoLuchador(a, entradas[0], 0, eventos, contexto(0));
  pasoLuchador(b, entradas[1], 1, eventos, contexto(1));
  pasarRetroceso(a, b, escenario);
  pasarRetroceso(b, a, escenario);
  limitarAlEscenario(a, escenario);
  limitarAlEscenario(b, escenario);
  limitarSeparacion(a, b, xPreviaA, xPreviaB);
  empujar(a, b, escenario);
  mirarAlRival(a, b);
  mirarAlRival(b, a);
  if (!sinImpactos) {
    avanzar(estado.proyectiles, { min: 0, max: escenario.ancho });
    // Cada proyectil nace en el primer tick activo de su especial.
    estado.luchadores.forEach((l, i) => {
      if (l.ataque?.especial && l.tickEstado === l.ataque.arranque) {
        lanzar(estado.proyectiles, i, l, movEspecial(l.ataque));
      }
    });
    eventos.push(...chocar(estado.proyectiles));
    resolverImpactos(estado, escenario, eventos);
  } else vaciarProyectiles(estado.proyectiles);

  estado.camara.x = posicionCamara(a, b, escenario);
  return eventos;
}
