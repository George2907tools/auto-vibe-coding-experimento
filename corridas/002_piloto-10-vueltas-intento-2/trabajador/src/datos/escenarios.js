// Los 4 escenarios. Todos comparten medidas; limiteIzq/limiteDer acotan el centro
// de cada luchador.
const ANCHO_ESCENARIO = 1024;
// Distancia mínima del centro de un luchador a cada borde: agachado o tendido no se recorta.
const MARGEN_BORDE = 64;
const MEDIDAS = {
  ancho: ANCHO_ESCENARIO,
  limiteIzq: MARGEN_BORDE,
  limiteDer: ANCHO_ESCENARIO - MARGEN_BORDE,
  inicio: [412, 612],
};

export const ESCENARIOS = Object.freeze({
  mercado: { id: 'mercado', nombre: 'Mercado del Puerto', ...MEDIDAS },
  azotea: { id: 'azotea', nombre: 'Azotea de Neón', ...MEDIDAS },
  volcan: { id: 'volcan', nombre: 'Templo del Volcán', ...MEDIDAS },
  eclipse: { id: 'eclipse', nombre: 'Arena del Eclipse', ...MEDIDAS },
});
