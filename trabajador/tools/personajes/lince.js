// Lince: encorvado, orejeras con orejas en punta, cola corta y garras; morado/plata. Diseño original (CC0).
export default {
  id: 'lince',
  orden: 6,
  manga: 'corta',
  medidas: {
    torso: 25, muslo: 19, espinilla: 20, brazo: 18, antebrazo: 17,
    cintura: 5, pecho: 9.5, hombro: 5, cadera: 3, cuello: 2, grosorCuello: 3,
    cabezaAdelante: 8, alturaHombro: 0.8, bajaGuardia: 0.3,
    cabezaAncho: 8, cabezaAlto: 8.5,
    grosorMuslo: 6, grosorRodilla: 3.4, grosorTobillo: 2.4, grosorHombro: 4.4, grosorCodo: 3, grosorMuneca: 3.4,
    puno: 4.4, bota: 3.2, pie: 8,
  },
  paleta: {
    piel: '#c98f72', pelo: '#d5d8e6', ropa: '#7a3fa8', pantalon: '#3b2a5c', detalle: '#c3c9d8',
    bota: '#8f94ab', guante: '#a9aec4', efecto: '#d9b8ff',
  },
  // Guardia felina: muy encorvado, agazapado, garras adelantadas y bajas.
  guardia: { cad: [-5, 0.72], inc: 36, cab: -30, mf: [0.68, 0.34], mt: [0.34, 0.55], pf: [0.42, 0], pt: [-0.4, 0] },
  efectoEspecial: 'zarpas',
  // Zarpazo: recoge la garra por encima, salta al frente y rasga hacia abajo.
  especial: [
    { cad: [-9, 0.62], inc: 20, cab: -16, mf: [-0.3, -0.55], mt: [0.5, 0.3], pf: [0.34, 0], pt: [-0.5, 0] },
    { cad: [6, 0.68], inc: 34, cab: -26, cara: 'grito', mf: [0.95, -0.2], mt: [-0.5, 0.2], pf: [0.75, 0], pt: [-0.55, 0.05], fx: 2 },
    { cad: [9, 0.62], inc: 42, cab: -32, cara: 'grito', mf: [0.95, 0.25], mt: [-0.6, 0.05], pf: [0.8, 0], pt: [-0.6, 0.08], fx: 3 },
    { cad: [0, 0.68], inc: 34, mf: [0.6, 0.6], mt: [0.2, 0.55], pf: [0.55, 0], pt: [-0.45, 0] },
  ],
  ajustes: {
    golpe: { 1: { cad: [4, 0.76], inc: 24, cab: -18, mf: [1.0, -0.04] } },
    patada: { 1: { cad: [9, 0.78], pf: [1.3, 0.68] } },
    patada_agachada: { 1: { cad: [3, 0.3], pf: [1.32, 0.02] } },
    agacharse: { 1: { cad: [-6, 0.38], inc: 46, cab: -38 } },
    caer: { 3: { cad: [6, 0.1], inc: -91, cab: 0, mf: [0.6, 0.2], mt: [-0.45, 0.2], pf: [1.2, 0], pt: [1.0, 0] } },
    victoria: { 2: { inc: 4, mf: [0.6, -0.7] }, 3: { inc: 6, mf: [0.55, -0.75] } },
  },
  accesorios: { orejeras: { color: 'detalle', radio: 4.5 } },
  pintar: {
    // cola corta erizada y mechón de la nuca
    detras(g, { e, m }) {
      const a = e.enTorso(0.08, -3), b = [a[0] - 11, a[1] - 3], c = [a[0] - 15, a[1] - 13];
      g.capsula(a, b, 3, 3.6, m.ropa);
      g.capsula(b, c, 3.6, 2.4, m.ropa);
      g.poligono([[c[0] - 3, c[1] + 2], [c[0] - 3, c[1] - 6], [c[0] + 3, c[1]]], m.detalle, 1);
    },
    cabeza(g, { e, m }) {
      const c = e.cabeza;
      // pelo en picos hacia atrás y patillas largas
      g.poligono([c.en(-4, -8), c.en(-15, -6), c.en(-9, -3), c.en(-16, 2), c.en(-8, 2), c.en(-12, 8), c.en(-4, 5)], m.pelo, 1);
      g.poligono([c.en(-5, -6), c.en(0, -9), c.en(7, -8), c.en(9, -5), c.en(2, -5)], m.pelo, 1);
    },
    torso(g, { e, m }) {
      g.capsula(e.enTorso(0.42, -5), e.enTorso(0.42, 6), 1.6, 1.6, m.detalle);
      g.poligono([e.enTorso(0.95, 2), e.enTorso(0.95, 9), e.enTorso(0.62, 7)], m.detalle, 1);
    },
    // tres garras de metal en cada mano
    brazo(g, { m, brazo }) {
      const [x, y] = brazo.mano;
      const dx = x - brazo.raiz[0], dy = y - brazo.raiz[1], d = Math.hypot(dx, dy) || 1;
      const u = [dx / d, dy / d], v = [-u[1], u[0]];
      const q = (a, l) => [x + u[0] * a + v[0] * l, Math.min(101, y + u[1] * a + v[1] * l)];
      for (const l of [-3, 0, 3]) g.capsula(q(2, l), q(9, l * 1.5), 1.2, 0.5, m.detalle);
    },
  },
};
