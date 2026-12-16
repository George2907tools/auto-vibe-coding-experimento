// Cámara horizontal: centrada entre los dos luchadores y acotada al escenario.
import { ANCHO_PANTALLA, CAMARA_MAX } from './constantes.js';

export function calcularCamara(a, b) {
  const centro = (a.x + b.x) / 2;
  return { x: Math.min(CAMARA_MAX, Math.max(0, centro - ANCHO_PANTALLA / 2)) };
}
