// KAIRA: danza de viento. Usa las piezas humanas y las poses base (poses.js).
import { hex } from '../raster.js';
import { rampa } from './comun.js';
import { ANIMACIONES, ajustar } from '../poses.js';

// Rafaga Alisio: las manos empujan el proyectil de aire (fx-kaira-rafaga)
const special = ajustar(ANIMACIONES.special, (p) => (p.f >= 2 ? { fx: { id: 'kaira-rafaga', frame: p.f - 2, en: 'punoA' } } : {}));

export default {
  id: 'kaira',
  animaciones: { ...ANIMACIONES, special, punch: ajustar(ANIMACIONES.punch, (p) => (p.hit ? { uaA: p.uaA - 12 } : {})) },
  nombre: 'KAIRA',
  dims: {
    thigh: 25, shin: 24, torso: 28, neck: 3, head: { rx: 10, ry: 11 },
    upperArm: 15, foreArm: 13, fistOff: 2.2, fistR: 3.5,
    legR: [5.5, 4.6, 3.3], armR: [3.5, 3.0, 2.5], hitPad: 3,
  },
  paleta: {
    piel: rampa('#8a4f35', '#c47d4f', '#ecaa76'),
    pelo: rampa('#10162b', '#26335c', '#5069a8'),
    top: rampa('#a8461c', '#ee8a2a', '#ffc65c'),
    topeBorde: rampa('#5e2418', '#8f351f', '#c4562e'),
    cuello: rampa('#b49a68', '#e9d6a2', '#fff3cc'),
    pantalon: rampa('#1b2244', '#33468a', '#5c78c6'),
    dobladillo: rampa('#b49a68', '#e9d6a2', '#fff3cc'),
    faja: rampa('#7c1a2a', '#d23a46', '#ff8078'),
    venda: rampa('#b49a68', '#e9d6a2', '#fff3cc'),
    zapato: rampa('#9d9380', '#e8e1cf', '#ffffff'),
    puntera: rampa('#6e2420', '#c8453c', '#ff8672'),
    suela: rampa('#120e1a', '#271f33', '#3c3250'),
    bufanda: rampa('#127446', '#2cbe6c', '#7af4a6'),
    bufandaRaya: rampa('#b2a572', '#ece0b0', '#fffce6'),
    lazo: rampa('#a8431a', '#f08a2c', '#ffcb66'),
    ojo: hex('#1a1220'), blanco: hex('#f8f4ee'), ceja: hex('#141a30'), boca: hex('#5a1a26'),
    interiorBoca: hex('#d6455a'), rubor: hex('#e0856a'),
    contorno: hex('#150f1f'), contornoPelo: hex('#0a0d1c'), contornoPiel: hex('#4a2418'),
  },
  torso: {
    // poligono en coordenadas locales (v adelante, u arriba desde la cadera)
    poli: [[-5.5, 0], [-6.4, 6], [-5.4, 13], [-7.0, 20], [-6.4, 26], [-3.2, 29.5], [2.6, 29.5], [5.6, 26.6], [7.4, 21], [6.6, 17], [4.8, 12.5], [5.8, 5], [5.6, 0]],
    zonas: { pantalon: 9.5, faja: 13, abdomen: 17, cuello: 26.8 },
  },
  pierna: { pantalon: 0.72 },
  pie: { poli: [[-3.6, -4.4], [2.4, -5.0], [5.2, -3.4], [9.6, -0.8], [11.4, 1.6], [11.3, 3.8], [-3.8, 4.0]], suela: 2.0 },
  brazo: { venda: 0.62 },
  // region de pelo en coordenadas locales de la cabeza (f adelante, u arriba)
  peloRegion: (f, u) => u >= 6.6 - 0.36 * f || (f < -1.4 && u > -8) || (f < 1.8 && u >= 1.2 && u < 5),
  oreja: { f: 0.2, u: -2.0, rx: 1.7, ry: 2.4 },
  accesorios: [
    { tipo: 'bufanda', n: 10, largo: 5.2, r0: 3.5, r1: 2.3 },
    { tipo: 'trenza', n: 6, largo: 4.4 },
    { tipo: 'colaFaja', ang: 22, largo: 9 },
  ],
};
