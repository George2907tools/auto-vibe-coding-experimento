// Modo Arcade (PLAN 4.3): escalera de 4 rivales por semilla y el jefe. Puro, sin
// estado global: cada crearArcade empieza de cero.
import { ORDEN, FICHAS } from '../datos/fichas.js';
import { crearRng } from './rng.js';

export const JEFE = 'obsidiano';
export const ESCENARIO_JEFE = 'eclipse';
export const NOMBRE_SOMBRA = 'Obsidiano Sombra';
export const VIDA_SOMBRA = 1.1;
export const PELEAS_ARCADE = 5;
const ESCENARIOS_NORMALES = ['mercado', 'azotea', 'volcan'];

function barajar(lista, rng) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function crearArcade({ jugador, semilla = 1, dificultad = 'normal' }) {
  if (!ORDEN.includes(jugador)) throw new Error(`Personaje desconocido: ${jugador}`);
  const rng = crearRng(semilla);
  const rivales = barajar(ORDEN.filter((id) => id !== jugador && id !== JEFE), rng).slice(0, PELEAS_ARCADE - 1);
  const escenarios = barajar(ESCENARIOS_NORMALES, rng);
  // La cuarta pelea repite escenario, pero nunca el de la tercera.
  escenarios.push(escenarios[Math.floor(rng() * 2)]);
  const sombra = jugador === JEFE;
  const peleas = [...rivales, JEFE].map((rival, i) => {
    const jefe = i === PELEAS_ARCADE - 1;
    return Object.freeze({
      rival,
      nombre: jefe && sombra ? NOMBRE_SOMBRA : FICHAS[rival].nombre,
      jefe,
      escenario: jefe ? ESCENARIO_JEFE : escenarios[i],
      cpu: jefe && dificultad === 'facil' ? 'normal' : dificultad,
      variante2: jefe && sombra ? 'sombra' : (rival === jugador ? 'alt' : null),
      vidaExtra2: jefe && sombra ? VIDA_SOMBRA : 1,
    });
  });
  let indice = 0;
  let fase = 'pelea';

  return {
    jugador,
    semilla,
    dificultad,
    escalera: () => peleas.map((p) => ({ ...p })),
    /** Pelea actual (indice 0..4), o null si la escalera está completada. */
    configActual() {
      if (fase === 'completado') return null;
      const { rival, escenario, cpu, variante2, vidaExtra2 } = peleas[indice];
      return {
        modo: 'arcade', p1: jugador, p2: rival, escenario, cpu, variante2, vidaExtra2,
        indice, total: PELEAS_ARCADE,
      };
    },
    /** 0 gana el jugador; 1 o null (empate) no avanza. Devuelve la fase. */
    registrarResultado(ganador) {
      if (fase !== 'pelea') return fase;
      if (ganador !== 0) fase = 'continuar';
      else if (indice === PELEAS_ARCADE - 1) fase = 'completado';
      else indice += 1;
      return fase;
    },
    /** Sale de "¿Continuar?" para repetir la misma pelea. */
    continuar() {
      if (fase === 'continuar') fase = 'pelea';
      return fase;
    },
    estado: () => ({ jugador, indice, total: PELEAS_ARCADE, fase }),
  };
}
