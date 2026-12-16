// Efectos visuales a partir de los eventos de la pelea (chispas, bloqueo, polvo, choque
// de proyectiles y sacudida de cámara). Solo presentación: lee el estado, no lo cambia y
// no usa azar. Avanza con paso(), así que en pausa se queda congelado.
import { PERSONAJES } from '../datos/personajes.js';
import { cajasGolpe, seCruzan } from '../logica/cajas.js';

export const MAX_EFECTOS = 24;
/** Daño a partir del cual un golpe sacude la cámara. */
export const DANIO_FUERTE = 10;
const SACUDIDA = Object.freeze({ fuerte: { ticks: 10, amplitud: 3 }, ko: { ticks: 20, amplitud: 5 } });

/** Animación del atlas de cada tipo de efecto. */
const ANIMACION = Object.freeze({ impacto: 'impacto', bloqueo: 'bloqueo', polvo: 'polvo', choque: 'impacto' });
/** Duración en ticks (la suma de los cuadros del atlas). */
const DURACION = Object.freeze({ impacto: 15, bloqueo: 11, polvo: 20, choque: 15 });
const ESCALA = Object.freeze({ choque: 1.5 });

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Punto del mundo donde `atk` toca a `def`. `proyectil`: el que se gastó en este tick.
 * La caja del cuerpo se calcula aquí porque el golpeado puede quedar ya invulnerable.
 */
export function puntoDeImpacto(atk, def, proyectil) {
  const cuerpo = { x: def.x - def.ancho / 2, y: def.y - def.altoActual, w: def.ancho, h: def.altoActual };
  const dentro = (x, y) => ({
    x: limitar(x, cuerpo.x, cuerpo.x + cuerpo.w),
    y: limitar(y, cuerpo.y, cuerpo.y + cuerpo.h),
  });
  if (proyectil) {
    const frente = proyectil.orientacion === 1 ? cuerpo.x : cuerpo.x + cuerpo.w;
    return dentro(frente, proyectil.y + proyectil.h / 2);
  }
  const ataque = atk.ataque && { ...atk, ataque: { ...atk.ataque, conectado: false, hechos: [] } };
  const cajas = ataque ? cajasGolpe(ataque, PERSONAJES[atk.id].movimientos) : [];
  const g = cajas.find((c) => seCruzan(c, cuerpo));
  if (g) {
    return {
      x: (Math.max(g.x, cuerpo.x) + Math.min(g.x + g.w, cuerpo.x + cuerpo.w)) / 2,
      y: (Math.max(g.y, cuerpo.y) + Math.min(g.y + g.h, cuerpo.y + cuerpo.h)) / 2,
    };
  }
  return dentro(atk.x, def.y - def.altoActual * 0.6);
}

export function crearEfectos({ max = MAX_EFECTOS } = {}) {
  let vivos = [];
  let total;
  let sacudida = null;

  const anadir = (tipo, x, y, orientacion = 1) => {
    total[tipo] += 1;
    vivos.push({ tipo, x, y, orientacion, edad: 0 });
    if (vivos.length > max) vivos.shift();
  };

  const sacudir = ({ ticks, amplitud }) => {
    if (sacudida && sacudida.amplitud > amplitud) return;
    sacudida = { ticks, amplitud, resto: ticks };
  };

  /** Quita lo que está en pantalla (cambio de round). Los totales se conservan. */
  function limpiar() {
    vivos = [];
    sacudida = null;
  }

  function reiniciar() {
    limpiar();
    total = { impacto: 0, bloqueo: 0, polvo: 0, choque: 0 };
  }
  reiniciar();

  return {
    limpiar,
    reiniciar,
    /** `previos`: proyectiles que había antes del tick (para situar sus impactos). */
    emitir(eventos, pelea, previos = []) {
      const gastados = previos.filter((p) => !pelea.proyectiles.some(
        (q) => q.jugador === p.jugador && q.especialId === p.especialId,
      ));
      for (const e of eventos) {
        if (e.tipo === 'golpe' || e.tipo === 'bloqueo') {
          const atk = pelea.luchadores[e.atacante];
          const def = pelea.luchadores[e.defensor];
          const proyectil = gastados.find((p) => p.jugador === e.atacante && p.especialId === e.movimiento);
          const { x, y } = puntoDeImpacto(atk, def, proyectil);
          const haciaDef = proyectil?.orientacion ?? (Math.sign(def.x - atk.x) || atk.orientacion);
          // El arco de bloqueo mira hacia quien atacó.
          if (e.tipo === 'bloqueo') anadir('bloqueo', x, y, -haciaDef);
          else {
            anadir('impacto', x, y, haciaDef);
            if (e.danio >= DANIO_FUERTE) sacudir(SACUDIDA.fuerte);
          }
        } else if (e.tipo === 'aterrizaje') {
          const l = pelea.luchadores[e.jugador];
          anadir('polvo', l.x, 0, l.orientacion);
          // Caer derribado levanta más polvo que aterrizar de un salto.
          if (l.estado === 'caer') {
            anadir('polvo', l.x - 26, 0, -1);
            anadir('polvo', l.x + 26, 0, 1);
          }
        } else if (e.tipo === 'choque_proyectiles') anadir('choque', e.x, e.y);
        else if (e.tipo === 'ko') sacudir(SACUDIDA.ko);
      }
    },
    paso() {
      for (const f of vivos) f.edad += 1;
      vivos = vivos.filter((f) => f.edad < DURACION[f.tipo]);
      if (sacudida && (sacudida.resto -= 1) <= 0) sacudida = null;
    },
    /** Desplazamiento horizontal de la cámara en píxeles (0 sin sacudida). */
    desplazamiento() {
      if (!sacudida) return 0;
      const { resto, ticks, amplitud } = sacudida;
      return (resto % 4 < 2 ? 1 : -1) * Math.max(1, Math.round((amplitud * resto) / ticks));
    },
    /** `recurso`: { atlas, datos } de efectos. El polvo se apoya en el suelo. */
    dibujar(ctx, recurso, camara, sueloY) {
      if (!recurso) return;
      for (const f of vivos) {
        const { cuadros } = recurso.datos.animaciones[ANIMACION[f.tipo]];
        let resto = f.edad;
        const c = cuadros.find((q) => (resto -= q.dur) < 0) ?? cuadros.at(-1);
        const escala = ESCALA[f.tipo] ?? 1;
        ctx.save();
        ctx.translate(Math.round(f.x) - camara, sueloY + Math.round(f.y));
        ctx.scale(f.orientacion * escala, escala);
        const arriba = f.tipo === 'polvo' ? 3 - c.h : -c.h / 2;
        ctx.drawImage(recurso.atlas, c.x, c.y, c.w, c.h, -c.w / 2, arriba, c.w, c.h);
        ctx.restore();
      }
    },
    estado: () => ({ vivos: vivos.length, total: { ...total } }),
  };
}
