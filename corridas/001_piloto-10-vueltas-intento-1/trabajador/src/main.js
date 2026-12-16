// Arranque: escalado, pantalla de carga, carga de assets y bucle de paso fijo.
import { createLoop } from './core/loop.js';
import { createPerf } from './core/perf.js';
import { cargarAssets } from './core/loader.js';
import { ajustarCanvas, dibujarCargando, dibujarError } from './render/renderer.js';
import { crearEscenaPrueba, esDemo } from './ui/escenaPrueba.js';
import { crearEscenaJuego } from './ui/escenaJuego.js';
import { crearAjustes } from './ui/settings.js';
import { crearTeclado } from './input/keyboard.js';
import { instalarTestApi } from './testapi.js';

async function arrancar(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const escalar = () => {
    ajustarCanvas(canvas, window);
    ctx.imageSmoothingEnabled = false;
  };
  escalar();
  window.addEventListener('resize', escalar);

  const perf = createPerf();
  let escena = null;
  let loop = null;
  let fallo = null;
  const nombrar = (nombre) => { canvas.dataset.escena = nombre; };
  const ajustes = crearAjustes({ obtenerAlmacen: () => window.localStorage });
  const teclado = crearTeclado({ ventana: window, documento: document, controles: ajustes.controles });
  instalarTestApi(window, {
    scene: () => canvas.dataset.escena,
    steps: () => loop?.pasos ?? 0,
    state: () => escena?.estado() ?? null,
    perf: () => perf.stats(),
    perfReset: () => perf.reset(),
    error: () => fallo && { ...fallo },
    // Teclas configurables (la pantalla de controles llega en T-16).
    controles: () => ajustes.copia(),
    reasignar: (grupo, accion, code, opciones) => ajustes.reasignar(grupo, accion, code, opciones),
    restaurarControles: () => ajustes.restaurar(),
  });

  nombrar('cargando');
  dibujarCargando(ctx, 0);
  let assets;
  try {
    assets = await cargarAssets({
      progreso: (hechos, total) => { if (!fallo) dibujarCargando(ctx, hechos / total); },
    });
  } catch (e) {
    fallo = { archivo: e.archivo ?? '(desconocido)', motivo: e.motivo ?? e.message };
    dibujarError(ctx, fallo.archivo, fallo.motivo);
    nombrar('error');
    return;
  }

  const { search } = window.location;
  const crearEscena = esDemo(search) ? crearEscenaPrueba : crearEscenaJuego;
  escena = crearEscena({ assets, search });
  loop = createLoop({
    update: () => escena.update(teclado.muestrear()),
    render: () => escena.render(ctx),
    now: () => performance.now(),
    requestFrame: (cb) => window.requestAnimationFrame(cb),
    cancelFrame: (id) => window.cancelAnimationFrame(id),
    alMedir: (m) => perf.add(m),
  });
  // Al ocultar o mostrar la pestana se olvida el tiempo pasado: no hay salto al volver.
  document.addEventListener('visibilitychange', () => loop.reiniciar());
  nombrar(escena.nombre);
  loop.start();
}

arrancar(document.getElementById('game'));
