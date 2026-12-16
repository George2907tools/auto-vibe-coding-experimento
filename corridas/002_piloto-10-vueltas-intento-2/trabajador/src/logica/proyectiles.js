// Proyectiles (PLAN 5.2). Lógica pura. La lista es un arreglo plano dentro del estado.
// Reglas: uno activo por jugador; dos de jugadores distintos que se tocan se anulan ambos;
// golpear al lanzador no retira su proyectil. La resolución del impacto la hace combate.
import { seCruzan } from './cajas.js';

export const LIMITES = Object.freeze({ min: 0, max: 1024 });

export const crearProyectiles = () => [];

export const puedeLanzar = (lista, jugador) => !lista.some((p) => p.jugador === jugador);

/** Crea el proyectil del especial. Devuelve null si no tiene o si el jugador ya tiene uno. */
export function lanzar(lista, jugador, luchador, especial) {
  const datos = especial.proyectil;
  if (!datos || !puedeLanzar(lista, jugador)) return null;
  const { caja, vel, vida, sprite } = datos;
  const dir = luchador.orientacion;
  const p = {
    jugador,
    especialId: especial.id,
    sprite,
    x: dir === 1 ? luchador.x + caja.x : luchador.x - caja.x - caja.w,
    y: luchador.y + caja.y,
    w: caja.w,
    h: caja.h,
    orientacion: dir,
    vel,
    vida,
    tick: 0,
    danio: especial.danio,
    danioBloqueo: especial.danioBloqueo,
    altura: especial.altura,
    retroceso: { ...especial.retroceso },
    aturdimiento: { ...especial.aturdimiento },
    derriba: especial.derriba,
    energia: { ...especial.energia },
  };
  lista.push(p);
  return p;
}

/** Caja de golpe en coordenadas de mundo. */
export const cajaDe = (p) => ({ x: p.x, y: p.y, w: p.w, h: p.h });

export function quitar(lista, p) {
  const i = lista.indexOf(p);
  if (i >= 0) lista.splice(i, 1);
}

/** Mueve un tick y retira los agotados o completamente fuera de `limites`. */
export function avanzar(lista, limites = LIMITES) {
  for (let i = lista.length - 1; i >= 0; i -= 1) {
    const p = lista[i];
    p.x += p.vel * p.orientacion;
    p.vida -= 1;
    p.tick += 1;
    if (p.vida <= 0 || p.x + p.w < limites.min || p.x > limites.max) lista.splice(i, 1);
  }
}

/** Anula los pares enemigos que se cruzan. Devuelve eventos con el punto medio. */
export function chocar(lista) {
  const eventos = [];
  for (const a of [...lista]) {
    const b = lista.find((o) => o.jugador !== a.jugador && seCruzan(cajaDe(a), cajaDe(o)));
    if (!b || !lista.includes(a)) continue;
    eventos.push({
      tipo: 'choque_proyectiles',
      x: (a.x + a.w / 2 + b.x + b.w / 2) / 2,
      y: (a.y + a.h / 2 + b.y + b.h / 2) / 2,
    });
    quitar(lista, a);
    quitar(lista, b);
  }
  return eventos;
}

/**
 * Qué pasa al tocar a un defensor (el proyectil siempre se gasta: llamar a quitar):
 *  'anulado'  postura de contraataque activa: sin daño y sin respuesta.
 *  'armadura' se aplica el daño sin aturdimiento ni empuje; combate resta 1 de armadura.
 *  'impacto'  resolución normal (bloqueo según `altura`).
 */
export function encuentro({ armadura = 0, contraActiva = false } = {}) {
  if (contraActiva) return 'anulado';
  return armadura > 0 ? 'armadura' : 'impacto';
}

/** Al terminar el round. */
export function vaciar(lista) {
  lista.length = 0;
}
