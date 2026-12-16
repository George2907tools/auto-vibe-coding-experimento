// Escena de pelea: crea el combate con rounds, lo avanza, lo dibuja y permite reiniciarlo.
import { ANCHO_PANTALLA, GOLPE, PATADA, INICIO } from '../../core/constantes.js';
import { SIS_ENTER, SIS_ESCAPE } from '../../data/controles.js';
import { crearPausa } from './pausa.js';
import { tecla } from '../comun.js';
import { crearIA, NIVELES } from '../../core/ia.js';
import { crearRng } from '../../core/rng.js';
import { crearPelea, pasoPelea } from '../../core/pelea.js';
import { dibujarEscena } from '../../render/escenario.js';
import { crearHud } from '../../render/hud.js';
import { dibujarCajas } from '../../render/cajas-depuracion.js';

/** Ticks que se muestra el resultado antes de que un combate IA contra IA vuelva a empezar. */
const ESPERA_REINICIO_IA = 240;
/** Versus y Arcade: ticks mínimos antes de poder continuar, y ticks para continuar solo. */
const ESPERA_CONFIRMAR = 90;
const ESPERA_RESULTADO = 300;
/** Botones que, tras una pausa, no cuentan hasta que se suelten. */
const BOTONES_ATAQUE = GOLPE | PATADA | INICIO;

// Las duraciones de movimiento son comunes a todos los personajes.
function duracionesDe(manifest, id) {
  const animaciones = manifest?.personajes?.[id]?.animaciones ?? {};
  return Object.fromEntries(Object.entries(animaciones).map(([anim, { duracion }]) => [anim, duracion]));
}

/** Convierte (servicios, datos) del contrato de escenas en las opciones de la pelea. */
function desdeContrato({ recursos, parametros }, datos) {
  const { p1, p2, escenario, ia, semilla } = datos;
  return {
    opciones: { p1, p2, escenario, duraciones: duracionesDe(recursos?.manifest, p1) },
    recursos,
    cajas: parametros?.get?.('cajas') === '1',
    ia,
    semilla,
  };
}

/**
 * Se crea con (servicios, datos) según el contrato de escenas. `datos.modo` 'arcade' o 'versus'
 * pasa a 'resultado' al terminar; 'directo' (predeterminado) permite reiniciar con Inicio.
 * También admite un solo objeto con las opciones de abajo (modo directo).
 *
 * @param opciones las de crearPelea (p1, p2, escenario, duraciones). `cajas` dibuja las de depuración.
 * @param ia nivel de IA de [P1, P2]; null (o un nivel desconocido) deja al jugador en el teclado.
 * @param semilla la del primer combate; cada revancha usa la siguiente.
 */
export function crearEscenaPelea(servicios, datos) {
  const modo = datos?.modo ?? 'directo';
  const {
    opciones, recursos, cajas = false, ia = [], semilla = 1,
  } = datos ? desdeContrato(servicios, datos) : servicios;
  const niveles = [0, 1].map((i) => (Object.hasOwn(NIVELES, ia[i] ?? '') ? ia[i] : null));
  const soloIA = niveles.every(Boolean);
  let semillaCombate = semilla;
  let controladores;
  const crearControladores = () => {
    // Semillas distintas para cada jugador: dos IA del mismo nivel no se imitan.
    controladores = niveles.map((nivel, i) => (
      nivel ? crearIA({ jugador: i, nivel, semilla: semillaCombate * 2 + i }) : null));
  };
  const nuevaPelea = () => {
    crearControladores();
    return crearPelea({ ...opciones, semilla: semillaCombate, rounds: true });
  };
  let estado = nuevaPelea();
  let hud = crearHud();
  // Si una tecla de inicio ya estaba abajo, no cuenta como pulsación nueva.
  let inicioAntes = [true, true];
  let terminadoTicks = 0;
  // Golpe o inicio ya abajo al terminar no cuentan como confirmación.
  let confirmarAntes = [true, true];
  let salio = false;
  let pausa = null;
  let escapeAntes = true;
  let retenidos = [0, 0];

  function pausar(entradas) {
    pausa = crearPausa(servicios);
    pausa.paso(entradas); // lo que ya está abajo no cuenta en el menú
    servicios.audio?.atenuarMusica?.(true);
  }

  function pasoPausa(entradas) {
    const { eventos, accion } = pausa.paso(entradas);
    if (!accion) return eventos;
    pausa = null;
    servicios.audio?.atenuarMusica?.(false);
    if (accion === 'salir') {
      salio = true;
      servicios.ir('menu', {});
    } else {
      // Ni lo sostenido ni lo pulsado en el menú ataca al volver.
      retenidos = [entradas.p1 & BOTONES_ATAQUE, entradas.p2 & BOTONES_ATAQUE];
      inicioAntes = [true, true];
      confirmarAntes = [true, true];
      escapeAntes = true;
    }
    return eventos;
  }

  /** Versus y Arcade: tras ver el resultado un momento, pasa a la pantalla de resultado. */
  function cerrar(teclas) {
    const abajo = teclas.map((bits) => (bits & (GOLPE | INICIO)) !== 0);
    const pulsado = abajo.some((a, i) => a && !confirmarAntes[i] && (soloIA || !niveles[i]));
    confirmarAntes = abajo;
    if (salio) return;
    if (terminadoTicks >= ESPERA_RESULTADO || (pulsado && terminadoTicks >= ESPERA_CONFIRMAR)) {
      salio = true;
      servicios.ir('resultado', { ...datos, ganador: estado.round.ganador });
    }
  }

  function reiniciar() {
    const { rng } = estado;
    semillaCombate++;
    estado = nuevaPelea();
    estado.rng = rng;
    hud = crearHud();
    terminadoTicks = 0;
  }

  return {
    nombre: 'pelea',
    entrar() {},
    salir() {
      if (pausa) servicios.audio?.atenuarMusica?.(false);
    },
    ui: () => ({ pausa: pausa?.ui() ?? null }),
    /** Estado del combate actual (cambia al reiniciar). */
    get estado() {
      return estado;
    },
    /** Nivel de IA de cada jugador (null si es humano). */
    get ia() {
      return { p1: niveles[0], p2: niveles[1] };
    },
    /** Deja el azar del combate y el de las IA como al empezar con la semilla `n`. */
    fijarSemilla(n) {
      semillaCombate = n;
      estado.rng = crearRng(n);
      crearControladores();
    },
    paso(entradas) {
      if (pausa) return pasoPausa(entradas);
      retenidos = [retenidos[0] & entradas.p1, retenidos[1] & entradas.p2];
      const teclas = [entradas.p1 & ~retenidos[0], entradas.p2 & ~retenidos[1]];
      const enter = ((entradas.sistema ?? 0) & SIS_ENTER) !== 0;
      const escape = ((entradas.sistema ?? 0) & SIS_ESCAPE) !== 0;
      const escapePulsado = escape && !escapeAntes;
      escapeAntes = escape;
      const inicio = teclas.map((bits) => (bits & INICIO) !== 0);
      // Contra la IA solo reinicia el humano; en IA contra IA vale cualquier tecla de inicio.
      const pulsado = inicio.some((abajo, i) => abajo && !inicioAntes[i] && (soloIA || !niveles[i]));
      inicioAntes = inicio;
      // Con el combate terminado, Inicio continúa o reinicia: ya no pausa.
      if ((escapePulsado || (pulsado && !soloIA)) && estado.round.fase !== 'terminado') {
        pausar(entradas);
        return [{ tipo: 'menu' }];
      }
      if (estado.round.fase === 'terminado') {
        terminadoTicks++;
        if (modo !== 'directo') cerrar(enter ? [teclas[0] | INICIO, teclas[1]] : teclas);
        else if (pulsado || (soloIA && terminadoTicks >= ESPERA_REINICIO_IA)) {
          reiniciar();
          return [];
        }
      }
      // La IA solo ve el estado de la pelea: las teclas no le llegan.
      const [p1, p2] = controladores.map((c, i) => (c ? c.decidir(estado) : teclas[i]));
      return pasoPelea(estado, { p1, p2 });
    },
    dibujar(ctx) {
      dibujarEscena(ctx, estado, recursos);
      if (cajas) dibujarCajas(ctx, estado);
      hud.dibujar(ctx, estado);
      if (estado.round.fase === 'terminado') {
        // Tapa el aviso genérico del HUD y muestra las teclas reales.
        ctx.fillStyle = '#08080f';
        ctx.fillRect(0, 180, ANCHO_PANTALLA, 26);
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        const par = (accion) => `${tecla(servicios, 0, accion)} / ${tecla(servicios, 1, accion)}`;
        ctx.fillText(modo === 'directo' ? `Pulsa ${par('inicio')} para reiniciar`
          : `Continuar: Enter, ${par('golpe')}`, ANCHO_PANTALLA / 2, 193);
      }
      pausa?.dibujar(ctx);
    },
  };
}
