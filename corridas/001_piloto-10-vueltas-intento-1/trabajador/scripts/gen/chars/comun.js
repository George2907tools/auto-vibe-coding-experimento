// Utilidades compartidas por los modulos de personaje y de efectos. Rampas de color = [sombra, base, luz].
import { hex } from '../raster.js';

export const rampa = (a, b, c) => [hex(a), hex(b), hex(c)];
export const RAD = Math.PI / 180;
/** Vector unitario para un angulo medido desde "abajo" (0 = abajo, +90 = adelante). */
export const dirAbajo = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];
