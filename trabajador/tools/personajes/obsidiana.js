// Obsidiana: jefe final, alto y de hombros muy anchos, capa, cuello alto y máscara con
// cuernos de obsidiana; negro/magenta. Diseño original (CC0).
// Guía de definición: tools/personajes/LEEME.md.

// punto intermedio
const entre = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export default {
  id: 'obsidiana',
  orden: 8,
  manga: 'larga',
  medidas: {
    torso: 30, muslo: 21, espinilla: 22, brazo: 18, antebrazo: 17,
    cintura: 7.5, pecho: 13.5, hombro: 10, cadera: 4, cuello: 4.5, grosorCuello: 4,
    cabezaAdelante: 2, alturaHombro: 0.77,
    cabezaAncho: 8, cabezaAlto: 8.5,
    grosorMuslo: 6.5, grosorRodilla: 4.6, grosorTobillo: 3.6, grosorHombro: 6.4, grosorCodo: 4.6, grosorMuneca: 3.6,
    puno: 5.4, bota: 4.6, pie: 8,
  },
  paleta: {
    piel: '#b9a3b4', pelo: '#e6dcea', ropa: '#2e2440', pantalon: '#221b30', detalle: '#e0258f',
    bota: '#3d2f55', guante: '#c01d7c', efecto: '#ff3fc0', forro: '#781a62',
  },
  // Guardia altiva: erguido, mentón arriba, una mano tendida al frente y la otra caída atrás.
  guardia: { cad: [0, 0.93], inc: -1, cab: -5, mf: [0.68, 0.16], mt: [-0.3, 0.72], pf: [0.26, 0], pt: [-0.34, 0] },
  accesorios: {
    capa: { color: 'forro', largo: 66, ancho: 26 },
    mascara: { color: 'pelo', completa: true, ojos: [255, 40, 190] },
  },
  // Proyección oscura: alza la mano, lanza el brazo al frente y sostiene la esfera.
  efectoEspecial: 'oscuro',
  especial: [
    { cad: [-5, 0.88], inc: -8, cab: -4, mf: [-0.1, -0.85], mt: [-0.55, 0.3], pf: [0.34, 0], pt: [-0.42, 0], fx: 1 },
    { cad: [-2, 0.82], inc: 9, cara: 'grito', mf: [0.88, 0.08], mt: [-0.7, -0.15], pf: [0.48, 0], pt: [-0.46, 0], fx: 2 },
    { cad: [-2, 0.81], inc: 11, cara: 'grito', mf: [0.9, 0.04], mt: [-0.72, -0.3], pf: [0.5, 0], pt: [-0.46, 0], fx: 3 },
    { cad: [-1, 0.9], inc: 2, mf: [0.7, 0.2], mt: [-0.4, 0.6], pf: [0.34, 0], pt: [-0.38, 0] },
  ],
  ajustes: {
    golpe: { 1: { cad: [2, 0.86], inc: 12, mf: [1.0, 0.0] } },
    patada: { 1: { cad: [0, 0.9], pf: [1.15, 0.74] } },
    golpe_agachado: { 1: { cad: [0, 0.46], inc: 20, mf: [1.0, 0.08] } },
    // Último cuadro: tendido boca arriba, máscara a la vista y brazos pegados al suelo.
    caer: { 3: { cad: [9, 0.1], inc: -91, cab: 0, mf: [0.95, 0.25], mt: [0.2, 0.25], pf: [1.1, 0.06], pt: [0.9, 0] } },
  },
  pintar: {
    // cuello alto en punta; tendido, la capa queda extendida bajo y detrás del cuerpo
    detras(g, { e, m }) {
      if (e.tumbado) {
        const h = e.enTorso(0.95, 0), c = e.cadera;
        // Ya en reposo en el suelo (último cuadro, torso horizontal): la capa yace plana.
        const enReposo = e.inc <= -Math.PI / 2;
        const pts = enReposo ? [
          [h[0] - 16, 101], [h[0] - 9, 95], [h[0] + 6, 92], [c[0] - 2, 94],
          [c[0] + 14, 91], [c[0] + 30, 95], [c[0] + 46, 101],
        ] : [
          [h[0] - 8, 101], [h[0] - 2, c[1] - 17], [h[0] + 10, c[1] - 25], [c[0] - 4, c[1] - 18],
          [c[0] + 12, c[1] - 22], [c[0] + 26, c[1] - 8], [c[0] + 46, 101],
        ];
        g.poligono(pts, m.forro, 1);
        for (let i = 1; i < pts.length - 1; i++) g.capsula(pts[i], pts[i + 1], 1.3, 1.3, m.detalle);
        return;
      }
      const c = e.cabeza;
      g.poligono([e.enTorso(0.86, -12), c.en(-13, -5), c.en(-6, 3), c.en(0, 8), e.enTorso(0.92, 2)], m.forro, 1);
      g.capsula(e.enTorso(0.86, -12), c.en(-13, -5), 1.2, 1, m.detalle);
    },
    // cuernos de obsidiana hacia arriba y atrás, con filo magenta
    cabeza(g, { e, m }) {
      const c = e.cabeza;
      g.poligono([c.en(-8.5, 1), c.en(-8.5, -6), c.en(-3, -9.5), c.en(5, -9), c.en(8.5, -5), c.en(-1, -4), c.en(-3, 4)], m.ropa, 1);
      g.poligono([c.en(-8, -3), c.en(-12, -14), c.en(-3, -8)], m.ropa, 2);
      g.poligono([c.en(1, -8), c.en(6, -16), c.en(8, -6)], m.ropa, 2);
      g.linea(c.en(-11, -13), c.en(-6, -7), m.detalle[1]);
      g.linea(c.en(6, -14), c.en(7, -8), m.detalle[1]);
      g.capsula(c.en(-7, -6), c.en(8, -6), 0.9, 0.9, m.detalle);
    },
    // peto con gema, ribetes magenta y broche de la capa
    torso(g, { e, m }) {
      g.poligono([e.enTorso(0.92, -5), e.enTorso(0.92, 10), e.enTorso(0.56, 5)], m.forro, 1);
      g.poligono([e.enTorso(0.82, 3), e.enTorso(0.72, 7), e.enTorso(0.6, 4), e.enTorso(0.72, 1)], m.detalle, 2);
      g.capsula(e.enTorso(0.56, 5), e.enTorso(0.16, 2), 1, 1, m.detalle);
      g.capsula(e.enTorso(0.96, -8), e.enTorso(0.96, 9), 1.2, 1.2, m.detalle);
    },
    // hombreras anchas en punta (ambos brazos)
    brazo(g, { e, m, brazo }) {
      const [x, y] = brazo.raiz;
      const d = brazo === e.brazoF ? 1 : -1;
      const s = e.tumbado ? 0.25 : 0.8;
      g.elipse([x, y - 1], 8.5, 5.5, e.inc, m.ropa);
      g.poligono([[x - d * 2, y - 5 * s], [x + d * 10, y - 11 * s], [x + d * 8, y + 1]], m.ropa, 2);
      g.linea([x + d * 9, y - 11 * s], [x + d * 7, y], m.detalle[1]);
      g.capsula([x - 7, y + 3], [x + 7, y + 3], 0.9, 0.9, m.detalle);
      // brazalete
      const a = entre(brazo.codo, brazo.mano, 0.35);
      g.capsula(a, entre(brazo.codo, brazo.mano, 0.5), 4.8, 4.8, m.bota);
    },
    pierna(g, { m, pierna }) {
      g.elipse(pierna.rodilla, 3.4, 3.4, 0, m.detalle);
    },
  },
};
