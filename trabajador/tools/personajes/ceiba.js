// Ceiba: capoeira; melena en copa de árbol, pantalón ancho y faja con puntas; verde selva/café. Diseño original (CC0).
export default {
  id: 'ceiba',
  orden: 7,
  manga: 'sin',
  medidas: {
    torso: 25, muslo: 21, espinilla: 21, brazo: 16, antebrazo: 15,
    cintura: 5.5, pecho: 9, hombro: 4.5, cadera: 3.5, cuello: 3, grosorCuello: 3,
    cabezaAncho: 8, cabezaAlto: 9,
    grosorMuslo: 6, grosorRodilla: 4.4, grosorTobillo: 3, grosorHombro: 4.4, grosorCodo: 3.2, grosorMuneca: 2.5,
    puno: 4, bota: 3, pie: 7.5,
  },
  paleta: {
    piel: '#8a5a3b', pelo: '#4a2f1e', ropa: '#2f8a4c', pantalon: '#2c6a3a', detalle: '#c79a55',
    bota: '#8a5a3b', guante: '#a87b45', efecto: '#9be06a',
  },
  // Ginga: paso muy abierto, un brazo cruzado al frente y el otro extendido atrás.
  guardia: { cad: [0, 0.81], inc: 14, cab: -8, mf: [0.62, 0.22], mt: [-0.62, 0.14], pf: [0.54, 0], pt: [-0.54, 0] },
  efectoEspecial: 'barrida',
  // Raíz Barredora: mano al suelo y pierna extendida que barre a ras.
  especial: [
    { cad: [-5, 0.5], inc: 30, cab: -18, mf: [0.6, 0.1], mt: [-0.5, 0.5], pf: [0.35, 0.05], pt: [-0.5, 0], fx: 1 },
    { cad: [-6, 0.3], inc: -30, cab: 22, cara: 'grito', mf: [0.45, -0.1], mt: [-0.6, 0.75], pf: [1.15, 0.05], pt: [-0.35, 0], fx: 2 },
    { cad: [-4, 0.28], inc: -34, cab: 24, cara: 'grito', mf: [0.55, -0.2], mt: [-0.65, 0.75], pf: [1.22, 0.02], pt: [-0.35, 0], fx: 3 },
    { cad: [-3, 0.52], inc: 12, mf: [0.6, 0.2], mt: [-0.45, 0.4], pf: [0.6, 0], pt: [-0.45, 0] },
  ],
  ajustes: {
    golpe: { 1: { mf: [1.0, -0.02], mt: [-0.55, 0.2] } },
    caer: { 3: { cad: [6, 0.1], inc: -91, cab: 0, mf: [0.55, 0.18], mt: [-0.4, 0.18], pf: [1.1, 0], pt: [0.92, 0] } },
  },
  accesorios: { pantalonAncho: { color: 'pantalon', extra: 2.6 } },
  pintar: {
    // puntas de la faja colgando por detrás
    detras(g, { e, m }) {
      const a = e.enTorso(0.16, -5);
      const y = (v) => Math.min(100, v);
      g.capsula(a, [a[0] - 9, y(a[1] + 7)], 2, 2.4, m.detalle);
      g.capsula([a[0] - 9, y(a[1] + 7)], [a[0] - 16, y(a[1] + 17)], 2.4, 1.2, m.detalle);
      g.capsula(a, [a[0] - 13, y(a[1] + 1)], 2, 1.4, m.detalle);
    },
    // copa de rizos alta y redonda, con banda café
    cabeza(g, { e, m }) {
      const c = e.cabeza;
      for (const [x, y, r] of [[-7, -3, 5], [-7, -9, 5.5], [-2, -13, 6], [5, -12, 5.5], [8, -8, 3.6]]) {
        g.elipse(c.en(x, y), r, r, 0, m.pelo);
      }
      g.capsula(c.en(-9, -4), c.en(8.5, -6), 1.5, 1.5, m.detalle);
    },
    torso(g, { e, m }) {
      g.capsula(e.enTorso(0.17, -5), e.enTorso(0.17, 6), 2.4, 2.4, m.detalle);
      g.linea(e.enTorso(0.98, -1), e.enTorso(0.5, 6), m.detalle[1]);
    },
  },
};
