// Tundra: ancho y bajo, barba; azul hielo/blanco. Diseño original (CC0).
export default {
  id: 'tundra',
  orden: 2,
  manga: 'corta',
  medidas: {
    torso: 27, muslo: 16, espinilla: 16, brazo: 16, antebrazo: 15,
    cintura: 12, pecho: 14.5, hombro: 8, cadera: 6, cuello: 3, grosorCuello: 5,
    cabezaAdelante: 5, alturaHombro: 0.72, bajaGuardia: 0.3,
    cabezaAncho: 9, cabezaAlto: 9,
    grosorMuslo: 8, grosorRodilla: 6, grosorTobillo: 5, grosorHombro: 7, grosorCodo: 5.4, grosorMuneca: 4.2,
    puno: 6, bota: 5, pie: 8,
  },
  paleta: {
    piel: '#e8ae8e', pelo: '#e4eef7', ropa: '#4f9fd6', pantalon: '#2f4a78', detalle: '#dff2ff',
    bota: '#c9d8e8', guante: '#2c6fb0', efecto: '#7fe4ff',
  },
  // Guardia de luchador: baja, ancha, inclinada y con las manos abiertas al frente.
  guardia: { cad: [-2, 0.82], inc: 17, cab: -8, mf: [0.62, 0.16], mt: [0.5, 0.3], pf: [0.4, 0], pt: [-0.42, 0] },
  // Embestida de hombro.
  efectoEspecial: 'estela',
  especial: [
    { cad: [-12, 0.72], inc: 6, mf: [0.1, 0.55], mt: [-0.45, 0.35], pf: [0.3, 0], pt: [-0.55, 0] },
    { cad: [6, 0.72], inc: 48, cab: -30, cara: 'grito', mf: [-0.05, 0.6], mt: [-0.7, 0.15], pf: [0.75, 0], pt: [-0.6, 0.05], fx: 2 },
    { cad: [12, 0.7], inc: 54, cab: -34, cara: 'grito', mf: [0.0, 0.62], mt: [-0.75, 0.05], pf: [0.8, 0], pt: [-0.7, 0.1], fx: 3 },
    { cad: [3, 0.8], inc: 24, mf: [0.5, 0.3], mt: [0.2, 0.4], pf: [0.5, 0], pt: [-0.45, 0] },
  ],
  ajustes: {
    // Piernas cortas: el tobillo va más lejos en la patada para que la pierna quede estirada.
    patada: { 1: { pf: [1.45, 0.8] } },
    // Último cuadro: tendido y estirado, con brazos pegados al suelo.
    caer: { 3: { cad: [8, 0.1], inc: -92, cab: 0, mf: [0.75, 0.3], mt: [-0.55, 0.3], pf: [1.5, 0], pt: [1.3, 0] } },
  },
  pintar: {
    cabeza(g, { e, m }) {
      const c = e.cabeza;
      // gorro
      g.poligono([c.en(-9.5, -3), c.en(-8, -9), c.en(-2, -11.5), c.en(5, -10.5), c.en(9.5, -5), c.en(9.5, -3.5)], m.ropa);
      g.capsula(c.en(-9, -4), c.en(9, -5), 1.8, 1.8, m.detalle);
      g.elipse(c.en(-3, -11.5), 3, 3, 0, m.detalle);
      // barba ancha y bigote
      g.poligono([c.en(-6, 0), c.en(-1, 4), c.en(5, 3), c.en(11, 3), c.en(10, 10), c.en(4, 16), c.en(-3, 12)], m.pelo);
      g.capsula(c.en(-5, 3), c.en(3, 10), 3.4, 4, m.pelo);
      g.capsula(c.en(3, 3.5), c.en(10, 4.5), 1.8, 1.4, m.pelo);
      g.linea(c.en(4, 6), c.en(8, 6), [120, 60, 70]);
      g.linea(c.en(1, 9), c.en(3, 13), m.pelo[0]);
      g.linea(c.en(6, 9), c.en(6, 13), m.pelo[0]);
    },
    // cuello de piel y franja blanca
    torso(g, { e, m }) {
      g.capsula(e.enTorso(0.98, -9), e.enTorso(0.98, 9), 3.2, 3.2, m.detalle);
      g.capsula(e.enTorso(0.4, -10), e.enTorso(0.4, 11), 2, 2, m.detalle);
    },
    pierna(g, { m, pierna }) {
      const c = [pierna.tobillo[0] * 0.66 + pierna.rodilla[0] * 0.34, pierna.tobillo[1] * 0.66 + pierna.rodilla[1] * 0.34];
      g.elipse(c, 6, 2.6, 0, m.detalle);
    },
  },
};
