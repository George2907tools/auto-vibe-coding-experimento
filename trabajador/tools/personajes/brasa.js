// Brasa: complexión media, chamarra corta, coleta; rojo/naranja. Diseño original (CC0).
// Guía de definición: tools/personajes/LEEME.md.
export default {
  id: 'brasa',
  orden: 1,
  manga: 'larga',
  efectoEspecial: 'orbe', // especial: puño con orbe (poses comunes)
  medidas: {
    torso: 26, muslo: 20, espinilla: 20, brazo: 16, antebrazo: 15,
    cintura: 6.5, pecho: 9, hombro: 4, cadera: 3, cuello: 2.5, grosorCuello: 3,
    cabezaAncho: 8, cabezaAlto: 9,
    grosorMuslo: 5.5, grosorRodilla: 3.8, grosorTobillo: 3, grosorHombro: 4.6, grosorCodo: 3.4, grosorMuneca: 2.6,
    puno: 4.2, bota: 3.6, pie: 7,
  },
  paleta: {
    piel: '#d99a6c', pelo: '#b8321f', ropa: '#d9402a', pantalon: '#4a3a52', detalle: '#f29b2e',
    bota: '#8c2b22', guante: '#f2a93b', efecto: '#ff8a1f',
  },
  pintar: {
    // coleta que cuelga detrás de la cabeza
    detras(g, { e, m }) {
      const c = e.cabeza;
      const ondea = e.pose.mf[0] > 0.8 || e.pose.inc < -15 ? -5 : 0;
      g.capsula(c.en(-6, -4), c.en(-13, -1 + ondea * 0.5), 3.4, 4, m.pelo);
      g.capsula(c.en(-13, -1 + ondea * 0.5), c.en(-16, 11 + ondea), 4, 1.2, m.pelo);
    },
    cabeza(g, { e, m }) {
      const c = e.cabeza;
      g.poligono([c.en(-9, 3), c.en(-10, -6), c.en(-4, -11.5), c.en(4, -11.5), c.en(10, -7), c.en(7, -5), c.en(1, -6), c.en(-3, -2), c.en(-5, 4)].map((p) => p), m.pelo);
      g.capsula(c.en(-5, -8), c.en(3, -9), 1.8, 1.8, m.pelo);
      g.capsula(c.en(-8.5, -4), c.en(-7, -3), 1.6, 1.6, m.detalle); // liga
    },
    // chamarra corta abierta sobre camiseta, dobladillo y solapa
    torso(g, { e, m }) {
      g.poligono([e.enTorso(0.14, -5.5), e.enTorso(0.14, 6.5), e.enTorso(0.42, 7.5), e.enTorso(0.42, -6.5)], m.pantalon, 0);
      g.capsula(e.enTorso(0.44, -6), e.enTorso(0.44, 7.5), 1.4, 1.4, m.detalle);
      g.poligono([e.enTorso(0.46, 4), e.enTorso(0.46, 7.5), e.enTorso(1.02, 6), e.enTorso(1.02, 0)], m.detalle, 1);
    },
  },
};
