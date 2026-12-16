// Datos de los 4 escenarios. Modulo ES puro: lo importan el juego (navegador), el generador y las pruebas (Node).
// Coordenadas: mundo de 960x270, vista de 480x270, camara en x de 0 a 480. Los pies se dibujan en y = SUELO_Y.
// Cada capa mide 960x270 y se dibuja en x = -round(camara * parallax), de atras hacia delante.

export const MUNDO = { ancho: 960, alto: 270 };
export const VISTA = { ancho: 480, alto: 270 };
export const CAMARA = { min: 0, max: MUNDO.ancho - VISTA.ancho };
export const SUELO_Y = 250;
export const LIMITES = { izquierda: 24, derecha: MUNDO.ancho - 24 };

const PARALLAX = { cielo: 0.1, lejos: 0.3, medio: 0.6, suelo: 1 };

function escenario(id, nombre) {
  return {
    id,
    nombre,
    suelo: SUELO_Y,
    limites: { ...LIMITES },
    capas: Object.entries(PARALLAX).map(([capa, parallax]) => ({ id: capa, archivo: `backgrounds/${id}-${capa}.png`, parallax })),
  };
}

export const ESCENARIOS = [
  escenario('mercado', 'Mercado Flotante del Lirio'),
  escenario('azotea', 'Azotea de Ciudad Brea'),
  escenario('cantera', 'Cantera de los Ecos'),
  escenario('ciudadela', 'Ciudadela de Obsidiana'),
];

export const escenarioPorId = (id) => ESCENARIOS.find((e) => e.id === id) ?? null;
