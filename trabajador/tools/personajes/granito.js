// Granito: muy alto, hombreras; gris piedra/ocre. Diseño original (CC0).
export default {
  id: 'granito',
  orden: 5,
  manga: 'sin',
  medidas: {
    torso: 32, muslo: 23, espinilla: 23, brazo: 18, antebrazo: 17,
    cintura: 8.5, pecho: 12.5, hombro: 7, cadera: 4.5, cuello: 4, grosorCuello: 4.5,
    cabezaAdelante: 4, alturaHombro: 0.78, bajaGuardia: 0.22,
    cabezaAncho: 8.5, cabezaAlto: 9,
    grosorMuslo: 7, grosorRodilla: 5, grosorTobillo: 4, grosorHombro: 6, grosorCodo: 4.8, grosorMuneca: 4,
    puno: 6, bota: 4.6, pie: 8,
  },
  paleta: {
    piel: '#a9795a', pelo: '#3d3a40', ropa: '#8d8f93', pantalon: '#6b6660', detalle: '#c8912f',
    bota: '#57545a', guante: '#a4a19a', efecto: '#e9b44c',
  },
  // Guardia pesada: erguido, puños bajos y separados.
  guardia: { cad: [0, 0.91], inc: 5, mf: [0.56, 0.1], mt: [0.18, 0.5], pf: [0.34, 0], pt: [-0.38, 0] },
  // Golpe contra el suelo.
  efectoEspecial: 'impacto',
  especial: [
    { cad: [-4, 0.9], inc: -10, cab: 6, mf: [0.25, -0.95], mt: [0.05, -0.95], pf: [0.34, 0], pt: [-0.38, 0] },
    { cad: [-8, 0.46], inc: 38, cab: -20, cara: 'grito', mf: [0.6, 0.85], mt: [0.55, 0.85], pf: [0.42, 0], pt: [-0.45, 0], fx: 2 },
    { cad: [-8, 0.44], inc: 42, cab: -22, cara: 'grito', mf: [0.62, 0.86], mt: [0.56, 0.86], pf: [0.42, 0], pt: [-0.45, 0], fx: 3 },
    { cad: [-4, 0.7], inc: 20, mf: [0.6, 0.4], mt: [0.4, 0.45], pf: [0.38, 0], pt: [-0.4, 0] },
  ],
  // Ajustes de pose por animación y cuadro: torso más atrás para que el brazo se vea estirado.
  ajustes: {
    golpe: { 1: { cad: [-4, 0.84], inc: 7, mf: [1.0, 0] } },
    golpe_agachado: { 1: { cad: [-7, 0.46], inc: 15, mf: [1.0, 0.02] } },
  },
  pintar: {
    cabeza(g, { e, m }) {
      const c = e.cabeza;
      // cabeza rapada con banda ocre y barbilla cuadrada
      g.poligono([c.en(-8.5, 0), c.en(-8.5, -6), c.en(-3, -10), c.en(4, -10), c.en(8, -6.5), c.en(-3, -6), c.en(-5, 1)], m.pelo);
      g.capsula(c.en(-8, -5), c.en(8.5, -5.5), 1.4, 1.4, m.detalle);
      g.capsula(c.en(1, 8), c.en(6, 7.5), 2, 2.2, m.pelo);
    },
    // placa de piedra en el pecho
    torso(g, { e, m }) {
      g.poligono([e.enTorso(0.3, 1), e.enTorso(0.34, 9), e.enTorso(0.8, 11), e.enTorso(0.82, 1)], m.detalle, 1);
      g.linea(e.enTorso(0.55, 2), e.enTorso(0.57, 9), m.detalle[0]);
      g.linea(e.enTorso(0.34, 5), e.enTorso(0.78, 6), m.detalle[0]);
    },
    // hombrera de roca (en ambos brazos)
    brazo(g, { e, m, brazo }) {
      const h = [brazo.raiz[0], brazo.raiz[1] - 1];
      g.elipse(h, 8, 6, e.inc, m.ropa);
      g.poligono([[h[0] - 6, h[1] - 3], [h[0] - 4, h[1] - 9], [h[0] + 1, h[1] - 5]], m.ropa, 2);
      g.linea([h[0] - 7, h[1] + 3], [h[0] + 6, h[1] + 3], m.detalle[1]);
      g.linea([h[0] - 1, h[1] - 4], [h[0] + 2, h[1]], m.ropa[0]);
    },
  },
};
