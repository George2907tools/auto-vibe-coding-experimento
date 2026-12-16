// Marea: ligera, cinta larga, acrobacia aérea; turquesa/arena. Diseño original (CC0).
// Guía de definición: tools/personajes/LEEME.md.
export default {
  id: 'marea',
  orden: 4,
  manga: 'sin',
  medidas: {
    torso: 22, muslo: 19, espinilla: 19, brazo: 15, antebrazo: 14,
    cintura: 4.2, pecho: 7, hombro: 3, cadera: 3.8, cuello: 3, grosorCuello: 2.3,
    cabezaAncho: 7.5, cabezaAlto: 8.5,
    grosorMuslo: 5, grosorRodilla: 3, grosorTobillo: 2.3, grosorHombro: 3.4, grosorCodo: 2.5, grosorMuneca: 2,
    puno: 3.4, bota: 2.8, pie: 6.5,
  },
  paleta: {
    piel: '#c98c62', pelo: '#23404a', ropa: '#1fb5ad', pantalon: '#e3c58f', detalle: '#3fe0cf',
    bota: '#178a88', guante: '#e3c58f', efecto: '#6ff0e0',
  },
  // Guardia de acróbata: mano trasera alzada sobre la cabeza, palma delantera extendida, apoyo abierto.
  guardia: { cad: [0, 0.84], inc: 7, mf: [0.82, 0.22], mt: [-0.5, -0.88], pf: [0.46, 0], pt: [-0.4, 0] },
  efectoEspecial: 'barrida', // giro: la pierna pasa de atrás hacia delante con estela circular
  especial: [
    { cad: [-3, 0.66], inc: 30, mf: [-0.35, 0.3], mt: [0.5, 0.25], pf: [0.35, 0], pt: [-0.45, 0], fx: 1 },
    { cad: [2, 0.88], inc: 38, cab: -26, cara: 'grito', mf: [0.85, 0.3], mt: [-0.8, -0.35], pf: [0.1, 0], pt: [-1.05, 0.8], fx: 2 },
    { cad: [6, 0.86], inc: -36, cab: 22, cara: 'grito', mf: [0.45, -0.7], mt: [-0.95, -0.05], pf: [1.25, 0.74], pt: [-0.08, 0], fx: 3 },
    { cad: [1, 0.72], inc: 12, mf: [0.85, 0.05], mt: [-0.85, -0.2], pf: [0.55, 0], pt: [-0.45, 0] },
  ],
  accesorios: { cintaLarga: { color: 'detalle', largo: 36 } },
  ajustes: {
    patada: { 1: { pf: [1.25, 0.78] } },
    caer: { 3: { cad: [6, 0.1], inc: -91, mf: [0.6, 0.18], mt: [-0.35, 0.18], pf: [1.15, 0], pt: [0.95, 0] } },
  },
  pintar: {
    // moño alto y flequillo, con la cinta atada a la frente
    cabeza(g, { e, m }) {
      const c = e.cabeza;
      g.poligono([c.en(-8, 2), c.en(-8.5, -5), c.en(-3, -9.5), c.en(4, -9.5), c.en(8.5, -5), c.en(3, -5), c.en(-3, -3), c.en(-4, 3)], m.pelo);
      g.elipse(c.en(-4, -11.5), 4.2, 3.8, 0, m.pelo);
      g.capsula(c.en(-8, -4), c.en(8, -5), 1.3, 1.3, m.detalle);
    },
    torso(g, { e, m }) {
      g.capsula(e.enTorso(0.16, -4.5), e.enTorso(0.16, 5), 2.2, 2.2, m.detalle);
    },
    // pantalón bombacho ceñido al tobillo
    pierna(g, { m, pierna }) {
      const { rodilla: r, tobillo: t } = pierna;
      const q = (k) => [r[0] + (t[0] - r[0]) * k, r[1] + (t[1] - r[1]) * k];
      g.capsula(r, q(0.6), 3.6, 5, m.pantalon);
      g.capsula(q(0.6), q(0.82), 5, 2.4, m.pantalon);
    },
  },
};
