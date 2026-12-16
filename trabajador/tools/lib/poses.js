// Poses compartidas por todos los personajes, en unidades relativas a sus medidas:
//   cad: [x en px desde el ancla, altura de cadera en largos de pierna]
//   inc: inclinación del torso en grados (positivo = hacia delante)
//   mf/mt: mano delantera/trasera respecto a su hombro, en largos de brazo (+x delante, +y abajo)
//   pf/pt: tobillo delantero/trasero [x desde el ancla, elevación], en largos de pierna
//   cab: inclinación extra de la cabeza (grados); cara: 'normal'|'dolor'|'grito'|'feliz'|'ko'
//   fx: intensidad (0..3) del efecto del especial; efecto: tipo (ver EFECTOS en dibujo.js)
//   resp: px que bajan cadera, torso, cabeza y brazos (respiración); los pies no se mueven

const GUARDIA = {
  cad: [0, 0.9], inc: 8, cab: 0, cara: 'normal', fx: 0,
  mf: [0.56, -0.02], mt: [0.4, 0.12], pf: [0.3, 0], pt: [-0.32, 0],
};
const p = (cambios, base = GUARDIA) => ({ ...base, ...cambios });

const AGACHADO = p({ cad: [-3, 0.46], inc: 24, cab: -12, mf: [0.52, -0.1], mt: [0.34, 0.06], pf: [0.4, 0], pt: [-0.38, 0] });

const reposo = [
  p({ cad: [0, 0.92] }),
  p({ cad: [0, 0.92], resp: 2, mf: [0.56, 0.01], mt: [0.4, 0.14] }),
  p({ cad: [0, 0.92], resp: 4, mf: [0.55, 0.05], mt: [0.39, 0.18] }),
  p({ cad: [0, 0.92], resp: 2, mf: [0.6, -0.01], mt: [0.43, 0.12] }),
];

const caminar = [0, 1, 2, 3, 4, 5].map((i) => {
  const f = (i / 6) * Math.PI * 2;
  return p({
    cad: [0, 0.88 + 0.025 * Math.abs(Math.sin(f))],
    mf: [0.54 - 0.07 * Math.cos(f), 0.0],
    mt: [0.4 + 0.09 * Math.cos(f), 0.13],
    pf: [0.02 + 0.33 * Math.cos(f), Math.max(0, -Math.sin(f)) * 0.17],
    pt: [-0.06 - 0.33 * Math.cos(f), Math.max(0, Math.sin(f)) * 0.17],
  });
});

const BASE = [
  { nombre: 'reposo', duracion: [8, 8, 8, 8], bucle: true, poses: reposo },
  { nombre: 'caminar', duracion: [6, 6, 6, 6, 6, 6], bucle: true, poses: caminar },
  {
    nombre: 'saltar', duracion: [4, 24, 8], bucle: false, aire: true,
    poses: [
      p({ cad: [0, 0.68], inc: 18, mf: [0.3, 0.55], mt: [-0.25, 0.6] }),
      p({ cad: [0, 0.86], inc: 6, mf: [0.55, -0.35], mt: [0.1, -0.2], pf: [0.3, 0.42], pt: [-0.2, 0.3] }),
      p({ cad: [0, 0.9], inc: 2, mf: [0.6, -0.05], mt: [-0.35, 0.1], pf: [0.25, 0.14], pt: [-0.28, 0.2] }),
    ],
  },
  {
    nombre: 'agacharse', duracion: [3, 3], bucle: false,
    poses: [p({ cad: [-2, 0.66], inc: 18, pf: [0.37, 0], pt: [-0.36, 0] }), AGACHADO],
  },
  {
    nombre: 'golpe', duracion: [3, 3, 8], bucle: false,
    poses: [
      p({ cad: [-2, 0.88], inc: 3, mf: [0.12, 0.3], mt: [0.5, 0.0] }),
      p({ cad: [8, 0.84], inc: 17, cara: 'grito', mf: [1.0, 0.04], mt: [0.18, 0.24], pf: [0.46, 0], pt: [-0.3, 0] }),
      p({ cad: [3, 0.87], inc: 12, mf: [0.72, 0.1], mt: [0.34, 0.14], pf: [0.38, 0], pt: [-0.32, 0] }),
    ],
  },
  {
    nombre: 'patada', duracion: [5, 4, 11], bucle: false,
    poses: [
      p({ cad: [-3, 0.91], inc: -6, mf: [0.45, 0.05], mt: [0.25, 0.2], pf: [0.22, 0.52], pt: [-0.16, 0] }),
      p({ cad: [6, 0.9], inc: -24, cab: 14, cara: 'grito', mf: [0.45, 0.25], mt: [-0.55, 0.3], pf: [1.15, 0.78], pt: [-0.12, 0] }),
      p({ cad: [0, 0.9], inc: -10, mf: [0.5, 0.08], mt: [0.0, 0.3], pf: [0.55, 0.38], pt: [-0.18, 0] }),
    ],
  },
  {
    nombre: 'especial', duracion: [6, 6, 6, 10], bucle: false,
    poses: [
      p({ cad: [-6, 0.78], inc: -2, mf: [-0.15, 0.42], mt: [-0.3, 0.34], fx: 1, pf: [0.36, 0], pt: [-0.42, 0] }),
      p({ cad: [6, 0.76], inc: 18, cara: 'grito', mf: [0.95, 0.12], mt: [0.82, 0.3], fx: 2, pf: [0.52, 0], pt: [-0.4, 0] }),
      p({ cad: [8, 0.74], inc: 21, cara: 'grito', mf: [1.0, 0.06], mt: [0.9, 0.24], fx: 3, pf: [0.55, 0], pt: [-0.4, 0] }),
      p({ cad: [2, 0.84], inc: 10, mf: [0.68, 0.14], mt: [0.42, 0.24], fx: 0, pf: [0.4, 0], pt: [-0.36, 0] }),
    ],
  },
  {
    nombre: 'recibir_golpe', duracion: [6, 8], bucle: false,
    poses: [
      p({ cad: [-7, 0.87], inc: -18, cab: -18, cara: 'dolor', mf: [0.35, 0.5], mt: [-0.5, 0.35] }),
      p({ cad: [-10, 0.8], inc: -28, cab: -24, cara: 'dolor', mf: [0.5, 0.2], mt: [-0.65, 0.1], pf: [0.2, 0], pt: [-0.42, 0] }),
    ],
  },
  {
    nombre: 'caer', duracion: [6, 8, 8, 24], bucle: false,
    poses: [
      p({ cad: [-6, 0.8], inc: -32, cab: -14, cara: 'dolor', mf: [0.7, -0.3], mt: [-0.6, -0.1], pf: [0.38, 0.05], pt: [-0.25, 0] }),
      p({ cad: [0, 0.55], inc: -58, cab: -8, cara: 'dolor', mf: [0.55, -0.55], mt: [-0.55, 0.35], pf: [0.66, 0.34], pt: [0.25, 0.1] }),
      p({ cad: [4, 0.24], inc: -80, cara: 'ko', mf: [0.25, -0.5], mt: [-0.5, 0.15], pf: [0.8, 0.26], pt: [0.55, 0] }),
      p({ cad: [6, 0.1], inc: -90, cara: 'ko', mf: [0.5, 0.14], mt: [-0.35, 0.14], pf: [1.05, 0], pt: [0.85, 0] }),
    ],
  },
  {
    nombre: 'victoria', duracion: [8, 8, 8, 24], bucle: false,
    poses: [
      p({ cad: [0, 0.9], inc: 2, cara: 'feliz', mf: [0.35, 0.45], mt: [-0.1, 0.75], pf: [0.22, 0], pt: [-0.24, 0] }),
      p({ cad: [0, 0.94], inc: -2, cara: 'feliz', mf: [0.6, -0.15], mt: [-0.18, 0.72], pf: [0.2, 0], pt: [-0.22, 0] }),
      p({ cad: [0, 0.96], inc: -5, cara: 'feliz', mf: [0.45, -0.82], mt: [-0.2, 0.7], pf: [0.18, 0], pt: [-0.22, 0] }),
      p({ cad: [0, 0.93], inc: -4, cara: 'feliz', mf: [0.3, -0.9], mt: [0.1, 0.6], pf: [0.2, 0], pt: [-0.22, 0] }),
    ],
  },
  {
    nombre: 'bloqueo_pie', duracion: [3, 6], bucle: false,
    poses: [
      p({ cad: [-3, 0.88], inc: 0, mf: [0.56, -0.3], mt: [0.72, -0.12] }),
      p({ cad: [-5, 0.85], inc: -6, cab: 10, mf: [0.46, -0.44], mt: [0.68, -0.24] }),
    ],
  },
  {
    nombre: 'bloqueo_agachado', duracion: [3, 6], bucle: false,
    poses: [
      p({ inc: 16, mf: [0.58, -0.3], mt: [0.72, -0.1] }, AGACHADO),
      p({ cad: [-6, 0.44], inc: 8, cab: 0, mf: [0.46, -0.45], mt: [0.68, -0.22] }, AGACHADO),
    ],
  },
  {
    nombre: 'golpe_agachado', duracion: [4, 3, 8], bucle: false,
    poses: [
      p({ mf: [0.1, 0.25] }, AGACHADO),
      p({ cad: [6, 0.46], inc: 28, cara: 'grito', mf: [1.0, 0.1], mt: [0.25, 0.2] }, AGACHADO),
      p({ cad: [1, 0.46], mf: [0.72, 0.05] }, AGACHADO),
    ],
  },
  {
    nombre: 'patada_agachada', duracion: [6, 4, 12], bucle: false,
    poses: [
      p({ cad: [-6, 0.4], inc: 12, pf: [0.34, 0.14], pt: [-0.3, 0] }, AGACHADO),
      p({ cad: [-2, 0.3], inc: -22, cab: 16, cara: 'grito', mf: [0.5, 0.2], mt: [-0.55, 0.45], pf: [1.15, 0.02], pt: [-0.28, 0] }, AGACHADO),
      p({ cad: [-4, 0.38], inc: 2, mt: [0.0, 0.45], pf: [0.66, 0], pt: [-0.32, 0] }, AGACHADO),
    ],
  },
  {
    nombre: 'ataque_aereo', duracion: [5, 8, 5], bucle: false, aire: true,
    poses: [
      p({ cad: [-2, 0.86], inc: -4, mf: [0.45, -0.3], mt: [-0.1, -0.3], pf: [0.25, 0.5], pt: [-0.3, 0.35] }),
      p({ cad: [2, 0.88], inc: -20, cab: 18, cara: 'grito', mf: [0.6, 0.2], mt: [-0.6, -0.15], pf: [1.0, 0.18], pt: [-0.34, 0.42] }),
      p({ cad: [0, 0.88], inc: 4, mf: [0.6, 0.1], mt: [-0.3, 0.1], pf: [0.5, 0.22], pt: [-0.3, 0.25] }),
    ],
  },
];

// Cuánto de la postura propia (def.guardia) hereda cada cuadro: diferencia con la guardia común
// multiplicada por el peso. Los cuadros activos conservan intacto el miembro que ataca.
const TODO = { cad: 1, inc: 1, cab: 1, mf: 1, mt: 1, pf: 1, pt: 1 };
const PREPARA = { cad: 0.6, inc: 0.6, cab: 0.6, mf: 0.7, mt: 0.7, pf: 0.5, pt: 0.5 };
const BRAZOS = { mf: 0.5, mt: 0.5 };
const PESOS = {
  reposo: () => TODO,
  caminar: () => TODO,
  saltar: () => BRAZOS,
  agacharse: (i) => (i === 0 ? PREPARA : BRAZOS),
  golpe: (i) => (i === 1 ? { mt: 0.7 } : PREPARA),
  patada: (i) => (i === 1 ? { mt: 0.4 } : BRAZOS),
  bloqueo_pie: () => ({ mf: 0.3, mt: 0.3, pf: 0.7, pt: 0.7 }),
  bloqueo_agachado: () => ({ mf: 0.3, mt: 0.3 }),
  golpe_agachado: (i) => (i === 1 ? { mt: 0.5 } : BRAZOS),
  patada_agachada: () => BRAZOS,
  ataque_aereo: () => ({ mf: 0.3, mt: 0.3 }),
};

const desviar = (valor, propio, comun, w) => (Array.isArray(valor)
  ? valor.map((v, k) => v + (propio[k] - comun[k]) * w)
  : valor + (propio - comun) * w);

/** Animaciones de un personaje: guardia propia, especial propio y ajustes por cuadro. */
export function crearAnimaciones(def = {}) {
  const guardia = { ...GUARDIA, ...def.guardia };
  return BASE.map((anim) => {
    const propias = anim.nombre === 'especial' ? def.especial : undefined;
    if (propias && propias.length !== anim.duracion.length) {
      throw new Error(`${def.id}: especial necesita ${anim.duracion.length} cuadros`);
    }
    const poses = (propias ? propias.map((c) => ({ ...guardia, ...c })) : anim.poses).map((pose, i) => {
      const nueva = { ...pose };
      if (!propias) {
        for (const [k, w] of Object.entries(PESOS[anim.nombre]?.(i) ?? {})) {
          nueva[k] = desviar(pose[k], guardia[k], GUARDIA[k], w);
        }
      }
      return { ...nueva, ...def.ajustes?.[anim.nombre]?.[i] };
    });
    return { ...anim, poses };
  });
}
