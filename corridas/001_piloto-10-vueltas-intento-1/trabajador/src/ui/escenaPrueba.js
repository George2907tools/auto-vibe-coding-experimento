// Demo automatica de T-07 (se sustituye en M4): un escenario, dos personajes animados y la camara en vaiven.
// Se activa con ?auto=1 o indicando una animacion. Parametros URL: escenario, p1, p2, anim (ambos), anim1, anim2.
import { CAMARA, escenarioPorId, ESCENARIOS } from '../data/stages.js';
import { dibujarFondo, dibujarLuchador } from '../render/renderer.js';
import { duracionPasos, indiceFrame } from '../render/sprites.js';

const VELOCIDAD_CAMARA = 2; // px por paso logico
const PAUSA_REPETICION = 30; // pasos que una animacion sin bucle se queda en su ultimo frame antes de repetirse

/** Lee y valida los parametros; un valor desconocido se cambia por el de defecto. */
export function leerParametros(search, personajes, animaciones) {
  const q = new URLSearchParams(search);
  const elegir = (valor, validos, defecto) => (validos.includes(valor) ? valor : defecto);
  return {
    escenario: elegir(q.get('escenario'), ESCENARIOS.map((e) => e.id), ESCENARIOS[0].id),
    p1: elegir(q.get('p1'), personajes, personajes[0]),
    p2: elegir(q.get('p2'), personajes, personajes[1] ?? personajes[0]),
    anim1: elegir(q.get('anim1') ?? q.get('anim'), animaciones, 'walk'),
    anim2: elegir(q.get('anim2') ?? q.get('anim'), animaciones, 'idle'),
  };
}

/** La demo automatica (sin teclado) se usa para medir fps y para ver animaciones sueltas. */
export function esDemo(search) {
  const q = new URLSearchParams(search);
  return q.get('auto') === '1' || ['anim', 'anim1', 'anim2'].some((k) => q.has(k));
}

/** Camara en vaiven entre los limites, empezando en el centro. */
export function camaraEn(pasos) {
  const rango = CAMARA.max - CAMARA.min;
  const t = (pasos * VELOCIDAD_CAMARA + rango / 2) % (2 * rango);
  return CAMARA.min + (t <= rango ? t : 2 * rango - t);
}

export function pasosDeAnimacion(info, pasos) {
  return info.loop ? pasos : pasos % (duracionPasos(info) + PAUSA_REPETICION);
}

export function crearEscenaPrueba({ assets, search }) {
  const ids = Object.keys(assets.personajes);
  const animaciones = Object.keys(assets.personajes[ids[0]].animaciones);
  const params = leerParametros(search, ids, animaciones);
  const escenario = escenarioPorId(params.escenario);
  let pasos = 0;

  const luchadores = () => [
    { id: params.p1, anim: params.anim1, desplazamiento: 150, mirando: 1 },
    { id: params.p2, anim: params.anim2, desplazamiento: 330, mirando: -1 },
  ].map((l) => {
    const info = assets.personajes[l.id].animaciones[l.anim];
    const local = pasosDeAnimacion(info, pasos);
    return { id: l.id, anim: l.anim, pasos: local, frame: indiceFrame(info, local), x: camaraEn(pasos) + l.desplazamiento, mirando: l.mirando };
  });

  return {
    nombre: 'prueba',
    update() { pasos++; },
    render(ctx) {
      const camara = camaraEn(pasos);
      dibujarFondo(ctx, escenario, assets.capas, camara);
      for (const l of luchadores()) dibujarLuchador(ctx, assets.personajes[l.id], l, camara);
    },
    estado: () => ({ modo: 'auto', escenario: params.escenario, camara: camaraEn(pasos), pasos, luchadores: luchadores() }),
  };
}
