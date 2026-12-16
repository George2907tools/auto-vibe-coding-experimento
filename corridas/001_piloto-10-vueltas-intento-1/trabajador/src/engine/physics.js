// Fisica de los cuerpos: velocidades, salto, empuje entre luchadores y limites. Modulo puro.
// Unidades: pixeles y pasos logicos (60 por segundo). `altura` es la distancia de los pies al suelo.
import { LIMITES, VISTA } from '../data/stages.js';

export const PASOS_POR_SEGUNDO = 60;
export const FISICA = Object.freeze({
  caminar: 130, // px/s hacia delante con vel = 1
  factorAtras: 0.75,
  saltoHorizontal: 190, // px/s en salto adelante o atras con vel = 1
  alturaSalto: 110, // px con salto = 1
  gravedad: 0.5, // px/paso^2
  piesRecogidos: 35, // en el aire la caja de empuje empieza esta distancia por encima de los pies
  empujeAire: 8, // px/paso maximos de separacion si alguno esta en el aire (evita tirones)
  margenPantalla: 40,
  holgura: 5, // px que se anaden por lado a la caja de empuje: con la del sprite a secas los dibujos se enciman
  margenCabeza: 1, // px libres entre el frente de la cabeza en idle y el centro del contacto (B-013)
  separacionMax: VISTA.ancho - 2 * 40,
});

export const velocidadCaminar = (stats) => (FISICA.caminar * stats.vel) / PASOS_POR_SEGUNDO;
export const velocidadSalto = (stats) => (FISICA.saltoHorizontal * stats.vel) / PASOS_POR_SEGUNDO;
export const impulsoSalto = (stats) => Math.sqrt(2 * FISICA.gravedad * FISICA.alturaSalto * stats.salto);

/** Lo que la cabeza de la pose idle sobresale por delante del ancla (todas las fases). */
export const frenteCabeza = (datos) => Math.max(...datos.anims.idle.map((f) => f.hurtboxes[0][0] + f.hurtboxes[0][2]));

/** Medidas estables del cuerpo a partir de los datos del sprite (no cambian frame a frame: sin vibraciones). */
export function cuerpoDesde(datos) {
  const caja = (anim, i) => datos.anims[anim].at(i).pushbox;
  const base = caja('idle', 0)[2] / 2 + FISICA.holgura;
  return {
    // De pie, dos cuerpos en contacto dejan las cabezas separadas; agachado se conserva el ancho del cuerpo.
    medio: Math.max(base, frenteCabeza(datos) + FISICA.margenCabeza),
    medioAgachado: caja('crouch', -1)[2] / 2 + FISICA.holgura,
    alto: caja('idle', 0)[3],
    altoAgachado: caja('crouch', -1)[3],
    altoAire: caja('jump', 1)[3],
  };
}

export const agachado = (f) => f.estado === 'crouch' || f.postura === 'agachado';
export const enAire = (f) => f.estado === 'air' || f.estado === 'launch';
/** Semiancho vigente de la caja de empuje. */
export const medioDe = (f) => (agachado(f) ? f.cuerpo.medioAgachado : f.cuerpo.medio);

/** Intervalo vertical [abajo, arriba] que ocupa el cuerpo, medido desde el suelo. */
export function tramoVertical(f) {
  if (enAire(f)) return [f.altura + FISICA.piesRecogidos, f.altura + f.cuerpo.altoAire];
  return [0, agachado(f) || f.estado === 'down' || f.estado === 'ko' ? f.cuerpo.altoAgachado : f.cuerpo.alto];
}

/** Los limites del escenario se aplican al borde del cuerpo, no a su centro: asi el dibujo no queda cortado. */
export function limitar(x, medio) {
  return Math.min(LIMITES.derecha - medio, Math.max(LIMITES.izquierda + medio, x));
}

/**
 * Ninguno puede alejarse tanto que no quepan los dos en la vista. Solo se recorta el movimiento de quien
 * se estaba alejando (nadie es arrastrado). `antes` son las posiciones del paso anterior.
 */
export function limitarSeparacion(a, b, antes) {
  const exceso = Math.abs(a.x - b.x) - FISICA.separacionMax;
  if (exceso <= 0) return;
  const sa = a.x < b.x ? -1 : 1; // sentido "alejarse" de a
  const ma = Math.max(0, (a.x - antes[0]) * sa);
  const mb = Math.max(0, (b.x - antes[1]) * -sa);
  const total = ma + mb;
  const parteA = total > 0 ? ma / total : 0.5;
  a.x -= sa * exceso * parteA;
  b.x += sa * exceso * (1 - parteA);
}

/**
 * Separa las cajas de empuje si se solapan. `lado` (1: b a la derecha de a) desempata cuando coinciden.
 * Si uno esta contra una pared, el otro recibe toda la separacion.
 */
export function empujar(a, b, lado) {
  const [a0, a1] = tramoVertical(a);
  const [b0, b1] = tramoVertical(b);
  if (a0 >= b1 || b0 >= a1) return;
  const ma = medioDe(a);
  const mb = medioDe(b);
  let falta = ma + mb - Math.abs(b.x - a.x);
  if (falta <= 0) return;
  if (enAire(a) || enAire(b)) falta = Math.min(falta, FISICA.empujeAire);
  const dir = Math.sign(b.x - a.x) || lado;
  const xa = a.x - (dir * falta) / 2;
  const xb = b.x + (dir * falta) / 2;
  const sobraA = xa - limitar(xa, ma);
  const sobraB = xb - limitar(xb, mb);
  a.x = limitar(xa - sobraB, ma);
  b.x = limitar(xb - sobraA, mb);
}

/**
 * Retroceso pendiente de `f` (un cuarto de lo que falta por paso). Lo que la pared no le deja recorrer
 * lo recorre el rival en sentido contrario.
 */
export function aplicarRetroceso(f, rival) {
  if (!f.empuje) return;
  const { dir, resto } = f.empuje;
  const d = Math.min(resto, Math.max(1, resto / 4));
  const x = limitar(f.x + dir * d, medioDe(f));
  const sobra = d - Math.abs(x - f.x);
  f.x = x;
  if (sobra > 1e-9) rival.x = limitar(rival.x - dir * sobra, medioDe(rival));
  f.empuje = resto - d > 1e-9 ? { dir, resto: resto - d } : null;
}
