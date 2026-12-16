// Voltio: delgado y alto, cresta, kickboxing veloz; amarillo/negro. Diseño original (CC0).
// Guía de definición: tools/personajes/LEEME.md.
export default {
  id: 'voltio',
  orden: 3,
  manga: 'sin',
  medidas: {
    torso: 26, muslo: 23, espinilla: 23, brazo: 17, antebrazo: 17,
    cintura: 4.5, pecho: 7, hombro: 3.5, cadera: 2.5, cuello: 3.5, grosorCuello: 2.4,
    cabezaAncho: 7, cabezaAlto: 8,
    grosorMuslo: 4.4, grosorRodilla: 2.8, grosorTobillo: 2.3, grosorHombro: 3.6, grosorCodo: 2.6, grosorMuneca: 2.1,
    puno: 4.8, bota: 3, pie: 8,
  },
  paleta: {
    piel: '#b97a50', pelo: '#ffe135', ropa: '#24222c', pantalon: '#f5c816', detalle: '#ffe135',
    bota: '#2b2933', guante: '#f5c816', efecto: '#fff36b',
  },
  // Guardia de kickboxing: erguido, puños altos a la altura de la barbilla, apoyo estrecho de puntas.
  guardia: { cad: [0, 0.93], inc: 3, mf: [0.42, -0.24], mt: [0.34, -0.12], pf: [0.24, 0], pt: [-0.22, 0] },
  efectoEspecial: 'barrida', // patada extendida con arco eléctrico en el pie
  especial: [
    { cad: [-5, 0.9], inc: -10, mf: [0.4, -0.15], mt: [0.1, 0.1], pf: [0.3, 0.55], pt: [-0.2, 0], fx: 1 },
    { cad: [4, 0.9], inc: -34, cab: 22, cara: 'grito', mf: [0.3, 0.35], mt: [-0.7, 0.05], pf: [1.08, 0.82], pt: [-0.08, 0], fx: 2 },
    { cad: [7, 0.9], inc: -38, cab: 25, cara: 'grito', mf: [0.2, 0.4], mt: [-0.75, -0.05], pf: [1.12, 0.88], pt: [-0.04, 0], fx: 3 },
    { cad: [0, 0.91], inc: -8, mf: [0.45, -0.1], mt: [0.1, 0.1], pf: [0.5, 0.35], pt: [-0.18, 0] },
  ],
  accesorios: { cresta: { color: 'pelo', alto: 11 } },
  ajustes: {
    caer: { 3: { cad: [2, 0.1], inc: -91, mf: [0.6, 0.18], mt: [-0.4, 0.18] } },
  },
  pintar: {
    // franja de rayo en zigzag sobre la camiseta negra y cintura ancha
    torso(g, { e, m }) {
      g.poligono([e.enTorso(0.92, 1), e.enTorso(0.92, 5), e.enTorso(0.66, 2), e.enTorso(0.68, 6), e.enTorso(0.3, 0), e.enTorso(0.56, 1), e.enTorso(0.54, -3)], m.detalle, 1);
      g.capsula(e.enTorso(0.14, -4.5), e.enTorso(0.14, 5), 2, 2, m.pantalon);
    },
    // vendas negras en el tobillo (espinilleras cortas)
    pierna(g, { m, pierna }) {
      const q = (t) => [pierna.tobillo[0] + (pierna.rodilla[0] - pierna.tobillo[0]) * t, pierna.tobillo[1] + (pierna.rodilla[1] - pierna.tobillo[1]) * t];
      g.capsula(q(0.08), q(0.52), 2.9, 3.4, m.bota);
      g.capsula(q(0.5), q(0.52), 3.6, 3.6, m.detalle);
    },
  },
};
