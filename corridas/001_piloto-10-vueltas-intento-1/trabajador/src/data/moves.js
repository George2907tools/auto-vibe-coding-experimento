// Golpes normales (T-10). Tiempos en pasos logicos (60 por segundo). Modulo puro.
// altura: 'mid' (se bloquea de pie o agachado), 'high' y 'air' (solo de pie), 'low' (solo agachado) - D-014/D-020.
// retroceso: px que recorre el defensor (o el atacante, si el defensor esta contra la pared).

const golpe = (datos) => Object.freeze({ derriba: false, chip: 0, fuerte: false, ...datos });

export const GOLPES = Object.freeze({
  punch: golpe({ nombre: 'Golpe', altura: 'mid', inicio: 5, activo: 4, recuperacion: 9, dano: 40, aturdimiento: 16, bloqueo: 10, retroceso: 12, pausa: 5 }),
  kick: golpe({ nombre: 'Patada', altura: 'mid', inicio: 9, activo: 5, recuperacion: 15, dano: 70, aturdimiento: 21, bloqueo: 14, retroceso: 20, pausa: 7, fuerte: true }),
  highPunch: golpe({ nombre: 'Golpe alto', altura: 'high', inicio: 18, activo: 6, recuperacion: 20, dano: 90, aturdimiento: 26, bloqueo: 16, retroceso: 22, pausa: 9, fuerte: true }),
  crouchPunch: golpe({ nombre: 'Golpe bajo', altura: 'low', inicio: 5, activo: 4, recuperacion: 10, dano: 35, aturdimiento: 15, bloqueo: 9, retroceso: 10, pausa: 5 }),
  crouchKick: golpe({ nombre: 'Barrido', altura: 'low', inicio: 10, activo: 5, recuperacion: 22, dano: 65, aturdimiento: 0, bloqueo: 14, retroceso: 16, pausa: 8, fuerte: true, derriba: true }),
  jumpKick: golpe({ nombre: 'Patada aerea', altura: 'air', inicio: 6, activo: 16, recuperacion: 8, dano: 65, aturdimiento: 20, bloqueo: 14, retroceso: 16, pausa: 7, fuerte: true }),
});

export const ORDEN_GOLPES = Object.freeze(Object.keys(GOLPES));

// Variaciones por personaje: sumas en pasos (o px) sobre la tabla base. '*' vale para todos sus golpes.
export const VARIACIONES = Object.freeze({
  kaira: { kick: { inicio: -2, recuperacion: -3 }, jumpKick: { activo: 3 } },
  tolo: { '*': { inicio: 2, recuperacion: 3, retroceso: 6, pausa: 2 } },
  teo: { punch: { inicio: -1, recuperacion: -3 }, crouchPunch: { inicio: -1, recuperacion: -3 }, highPunch: { inicio: -2 } },
  ofira: { crouchPunch: { inicio: -1, activo: 1 }, crouchKick: { inicio: -2, activo: 2 } },
  ceiba: { '*': { recuperacion: -2, bloqueo: -2, retroceso: 4 } },
  ascua: { '*': { aturdimiento: 2 }, kick: { inicio: -1 } },
  tuerca: { '*': { inicio: 2, activo: 2 } },
  obsidio: { '*': { inicio: 1, retroceso: 3, pausa: 2 } },
});

const cache = new Map();

/** Datos finales de un golpe para un personaje. El dano aun no lleva el multiplicador `dano`. */
export function golpeDe(personaje, id) {
  const clave = `${personaje}/${id}`;
  let g = cache.get(clave);
  if (g) return g;
  const base = GOLPES[id];
  if (!base) throw new Error(`golpe desconocido: ${id}`);
  const v = VARIACIONES[personaje] ?? {};
  const final = { ...base, id };
  for (const cambios of [v['*'], v[id]]) {
    for (const [k, d] of Object.entries(cambios ?? {})) {
      if (k === 'aturdimiento' && base.derriba) continue;
      final[k] += d;
    }
  }
  g = Object.freeze(final);
  cache.set(clave, g);
  return g;
}

export const duracionGolpe = (g) => g.inicio + g.activo + g.recuperacion;

/**
 * Frame del sprite que corresponde al paso `t` del golpe: los frames previos a los activos cubren el inicio,
 * los activos la fase activa y el resto la recuperacion. `frames` es el arreglo de datos.anims[id].
 */
export function frameDeGolpe(frames, g, t) {
  const primero = frames.findIndex((f) => f.active);
  const ultimo = frames.findLastIndex((f) => f.active);
  const tramo = (desde, hasta, i, n) => desde + Math.min(hasta - desde - 1, Math.floor((i * (hasta - desde)) / n));
  if (t < g.inicio) return tramo(0, primero, t, g.inicio);
  if (t < g.inicio + g.activo) return tramo(primero, ultimo + 1, t - g.inicio, g.activo);
  // Sin frames propios de recuperacion (patada aerea) se recoge la pierna con el primer frame.
  if (ultimo === frames.length - 1) return 0;
  return tramo(ultimo + 1, frames.length, t - g.inicio - g.activo, g.recuperacion);
}

export const faseDeGolpe = (g, t) => (t < g.inicio ? 'inicio' : t < g.inicio + g.activo ? 'activo' : 'recuperacion');
