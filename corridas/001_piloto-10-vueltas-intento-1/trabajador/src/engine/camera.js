// Camara: sigue el punto medio con suavidad, sin salir del escenario ni dejar fuera a ningun luchador. Modulo puro.
import { CAMARA, VISTA } from '../data/stages.js';
import { FISICA } from './physics.js';

export const SUAVIZADO = 0.15;

const acotar = (v, min, max) => Math.min(max, Math.max(min, v));

export function objetivoCamara(x1, x2) {
  return acotar((x1 + x2) / 2 - VISTA.ancho / 2, CAMARA.min, CAMARA.max);
}

export function seguirCamara(camara, x1, x2) {
  const objetivo = objetivoCamara(x1, x2);
  let c = camara + (objetivo - camara) * SUAVIZADO;
  if (Math.abs(objetivo - c) < 0.5) c = objetivo;
  // El suavizado nunca puede dejar a alguien a menos del margen del borde de la pantalla...
  const min = Math.max(x1, x2) - (VISTA.ancho - FISICA.margenPantalla);
  const max = Math.min(x1, x2) - FISICA.margenPantalla;
  c = acotar(c, min, max);
  // ...salvo en los extremos del escenario, donde manda el borde del mundo.
  return acotar(c, CAMARA.min, CAMARA.max);
}
