// Escena de pelea: carga los assets, avanza la lógica y la dibuja.
import { cargarPelea } from '../assets/cargador.js';
import { ESCENARIOS } from '../datos/escenarios.js';
import { NIVELES_IA } from '../datos/ia.js';
import { crearIA } from '../ia/ia.js';
import { nombreVisible } from '../datos/fichas.js';
import { MOVIMIENTO } from '../datos/reglas.js';
import { crearPartida, pasoPartida } from '../logica/partida.js';
import { ALTO, ANCHO } from '../motor/lienzo.js';
import { dibujarAnuncio } from '../render/anuncios.js';
import { dibujarPelea } from '../render/dibujarPelea.js';
import { crearEfectos } from '../render/efectos.js';
import { dibujarHud } from '../render/hud.js';
import { cuadroDe } from '../render/sprites.js';

export const POR_DEFECTO = Object.freeze({ p1: 'cobalto', p2: 'tonelada', escenario: 'mercado' });
const MAX_EVENTOS = 200;
/** Ticks en la fase 'fin' (pose del ganador) antes de ofrecer revancha o menú. */
export const ESPERA_FIN_PELEA = 90;

/** Sustituye por el valor por defecto todo identificador que no exista. */
export function elegirPelea({ p1, p2, escenario } = {}) {
  const valido = (tabla, id, respaldo) => (typeof id === 'string' && Object.hasOwn(tabla, id) ? id : respaldo);
  return {
    p1: valido(MOVIMIENTO, p1, POR_DEFECTO.p1),
    p2: valido(MOVIMIENTO, p2, POR_DEFECTO.p2),
    escenario: valido(ESCENARIOS, escenario, POR_DEFECTO.escenario),
  };
}

/** Nivel de la CPU que controla al jugador 2, o null (dos humanos) si no es un nivel. */
export const elegirCpu = (nivel) => (
  typeof nivel === 'string' && Object.hasOwn(NIVELES_IA, nivel) ? nivel : null
);

/**
 * `cpu`: nivel de la IA del jugador 2; `entrar({ cpu })` manda sobre este valor.
 * `energia`: energía inicial de cada jugador. Solo se aplica en modo de pruebas
 * (`prueba`); sin él se ignora, igual que la de reiniciar().
 * `entrar({ semilla })` manda sobre `semilla`. `abrirPausa()` y
 * `terminar({ ganador, nombre, id, config, arcade })` apilan la escena correspondiente.
 * `entrar({ modo, variante2, vidaExtra2, arcade })`: variante y vida del jugador 2
 * (en espejo sin variante explícita J2 usa 'alt').
 */
export function crearEscenaPelea({
  semilla, cajas = false, prueba = false, energia = [], cpu = null, cpu1 = null, vida: vidaPrueba = 1, audio, abrirPausa, terminar,
}) {
  let partida = null;
  let recursos = null;
  let fallo = null;
  const efectos = crearEfectos();
  let eventos = [];
  let opciones = null;
  let ia = null;
  let ia1 = null; // solo pruebas (CPU contra CPU)
  let config = null;
  let arcade = null;
  let generacion = 0; // descarta las cargas de peleas ya abandonadas
  let ticksFin = 0;
  let pausada = false;
  let retenidas = { j1: new Set(), j2: new Set() }; // acciones sin flanco hasta soltarlas

  async function preparar({ p1, p2, escenario }, semillaPelea, { modo, variante2, vidaExtra2 }) {
    const turno = ++generacion;
    try {
      const cargados = await cargarPelea({ personajes: [p1, p2], escenario });
      if (turno !== generacion) return;
      recursos = cargados;
      const luchadores = [p1, p2].map((id) => ({ id, ...recursos.personajes[id].datos.cuerpo }));
      if (variante2) luchadores[1].variante = variante2;
      if (vidaExtra2 !== 1) luchadores[1].vidaExtra = vidaExtra2;
      if (prueba && vidaPrueba > 1) for (const l of luchadores) l.vidaExtra = (l.vidaExtra ?? 1) * vidaPrueba;
      opciones = { modo, semilla: semillaPelea, escenario, luchadores };
      partida = crearPartida(opciones);
      ponerEnergia(energia);
    } catch (error) {
      if (turno !== generacion) return;
      fallo = error.message;
      console.error(error);
    }
  }

  /** Solo con ?prueba=1. Acepta un número (ambos) o un par; lo no numérico se ignora. */
  function ponerEnergia(valores) {
    if (!prueba) return;
    partida.pelea.luchadores.forEach((l, i) => {
      const v = Array.isArray(valores) ? valores[i] : valores;
      if (Number.isFinite(v)) l.energia = Math.min(100, Math.max(0, v));
    });
  }

  function avanzar({ j1, j2 }) {
    if (!partida) return [];
    // Con CPU las teclas del jugador 2 se ignoran.
    const previos = partida.pelea.proyectiles.map((p) => ({ ...p }));
    const nuevos = pasoPartida(partida, ia1 ? ia1.decidir(partida) : j1, ia ? ia.decidir(partida) : j2);
    if (partida.rounds.reiniciar || nuevos.some((e) => e.tipo === 'round_inicio')) efectos.limpiar();
    else {
      efectos.paso();
      efectos.emitir(nuevos, partida.pelea, previos);
    }
    if (nuevos.length) {
      const { tick } = partida.pelea;
      eventos = [...eventos, ...nuevos.map((e) => ({ ...e, tick }))].slice(-MAX_EVENTOS);
    }
    return nuevos;
  }

  /** Tras la pausa, lo que siga abajo no cuenta como pulsación hasta soltarlo. */
  function filtrar(jugador, entrada) {
    if (!entrada?.pulsado) return entrada;
    const bloqueadas = retenidas[jugador];
    if (pausada) {
      for (const [accion, valor] of Object.entries(entrada)) if (valor === true) bloqueadas.add(accion);
    }
    const pulsado = { ...entrada.pulsado };
    for (const accion of bloqueadas) {
      if (!pausada && !entrada[accion]) bloqueadas.delete(accion);
      else pulsado[accion] = false;
    }
    return { ...entrada, pulsado };
  }

  function paso(entradas) {
    const enFin = partida?.rounds.fase === 'fin';
    if (abrirPausa && !enFin && entradas.sistema?.pulsado?.pausa) {
      pausada = true;
      abrirPausa();
      return;
    }
    const j1 = filtrar('j1', entradas.j1);
    const j2 = filtrar('j2', entradas.j2);
    pausada = false;
    if (!partida) return;
    const nuevos = avanzar({ j1, j2 }); // fuera de `audio?.`: sin audio también avanza
    audio?.procesarEventos(nuevos);
    if (partida.rounds.fase !== 'fin') return;
    ticksFin += 1;
    if (ticksFin !== ESPERA_FIN_PELEA) return;
    const { ganador } = partida.rounds;
    const { id = null, variante } = ganador === null ? {} : partida.pelea.luchadores[ganador];
    const nombre = id && nombreVisible(id, variante);
    terminar?.({ ganador, nombre, id, config: { ...config }, arcade });
  }

  function aviso(ctx, texto) {
    ctx.fillStyle = '#1b1035';
    ctx.fillRect(0, 0, ANCHO, ALTO);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px monospace';
    ctx.fillText(texto, ANCHO / 2, ALTO / 2);
  }

  return {
    nombre: 'pelea',
    entrar(params) {
      partida = recursos = fallo = opciones = null;
      eventos = [];
      efectos.reiniciar();
      ticksFin = 0;
      pausada = false;
      retenidas = { j1: new Set(), j2: new Set() };
      const semillaPelea = params?.semilla ?? semilla;
      const elegidos = elegirPelea(params);
      const nivel = elegirCpu(params?.cpu ?? cpu);
      ia = nivel && crearIA({ nivel, jugador: 1, semilla: semillaPelea });
      arcade = params?.arcade ?? null;
      const nivel1 = prueba ? elegirCpu(cpu1) : null;
      ia1 = nivel1 && crearIA({ nivel: nivel1, jugador: 0, semilla: semillaPelea });
      config = {
        modo: params?.modo ?? 'versus',
        ...elegidos,
        cpu: nivel,
        variante2: params?.variante2 ?? (elegidos.p1 === elegidos.p2 ? 'alt' : null),
        vidaExtra2: params?.vidaExtra2 ?? 1,
      };
      preparar(elegidos, semillaPelea, config);
    },
    salir() {
      generacion += 1;
    },
    paso,
    /** Solo para pruebas: partida nueva ya en combate, con los centros en `x` si se dan. */
    reiniciar({ x, energia: nueva = energia, vida, victorias } = {}) {
      if (!prueba || !partida) return false;
      partida = crearPartida(opciones);
      const nada = { pulsado: {} };
      // La preparación va sin la IA, que se reinicia al terminar.
      const cpuActiva = ia;
      ia = null;
      const quieto = { j1: nada, j2: nada };
      while (partida.rounds.fase !== 'combate') avanzar(quieto);
      if (x) partida.pelea.luchadores.forEach((l, i) => { l.x = x[i]; });
      avanzar(quieto); // recoloca cámara y orientación
      // Para forzar un resultado: rounds ya ganados y vida de cada uno.
      if (victorias) partida.rounds.victorias = [...victorias];
      if (vida) partida.pelea.luchadores.forEach((l, i) => { l.vida = vida[i] ?? l.vida; });
      ponerEnergia(nueva);
      eventos = [];
      efectos.reiniciar();
      ticksFin = 0;
      ia = cpuActiva;
      ia?.reiniciar();
      return true;
    },
    render(ctx) {
      if (!partida) {
        aviso(ctx, fallo ? 'Error al cargar la pelea' : 'Cargando...');
        return;
      }
      const { pelea, rounds } = partida;
      dibujarPelea(ctx, pelea, recursos, { cajas, efectos });
      dibujarHud(ctx, pelea.luchadores, rounds, { cpu: ia !== null });
      dibujarAnuncio(ctx, rounds);
    },
    estado() {
      if (!partida) return { listo: false, fallo, cpu: ia?.nivel ?? null, modo: config?.modo ?? null };
      const { pelea, rounds } = partida;
      const {
        fase, numero, victorias, segundos, anuncio, motivo, ganadorRound, ganador, terminada, puedenActuar,
      } = rounds;
      return {
        fase, numero, victorias, segundos, anuncio, motivo, ganadorRound, ganador, terminada, puedenActuar,
        listo: true,
        modo: config.modo,
        cpu: ia?.nivel ?? null,
        cpu1: ia1?.nivel ?? null,
        tick: pelea.tick,
        escenario: pelea.escenario,
        limites: { izq: ESCENARIOS[pelea.escenario].limiteIzq, der: ESCENARIOS[pelea.escenario].limiteDer },
        camara: { x: pelea.camara.x },
        hitstop: pelea.hitstop,
        proyectiles: pelea.proyectiles,
        efectos: efectos.estado(),
        luchadores: pelea.luchadores.map((l) => ({
          ...l,
          variante: l.variante ?? null,
          animacion: cuadroDe(l, recursos.personajes[l.id].datos.animaciones),
        })),
      };
    },
    eventos: () => eventos,
  };
}
