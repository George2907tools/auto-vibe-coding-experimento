// Cámara horizontal: sigue el punto medio sin salirse del escenario.
import { VISTA_ANCHO } from '../datos/reglas.js';

export function posicionCamara(a, b, escenario, vista = VISTA_ANCHO) {
  const centro = (a.x + b.x) / 2;
  return Math.min(escenario.ancho - vista, Math.max(0, centro - vista / 2));
}
