// Opciones guardadas (hoy, la dificultad del Arcade). El volumen lo guarda el motor de audio y los
// controles, el teclado.
export const CLAVE_OPCIONES = 'rudos.opciones.v1';
export const DIFICULTADES = Object.freeze(['facil', 'normal', 'dificil']);
export const NOMBRES_DIFICULTAD = Object.freeze({ facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' });

/** `predeterminada` (la de la URL) vale mientras el jugador no elija una. */
export function crearOpciones(almacen, predeterminada = 'normal') {
  let dificultad = DIFICULTADES.includes(predeterminada) ? predeterminada : 'normal';
  try {
    const guardada = JSON.parse(almacen.getItem(CLAVE_OPCIONES))?.dificultad;
    if (DIFICULTADES.includes(guardada)) dificultad = guardada;
  } catch { /* sin almacén o datos corruptos */ }
  return {
    dificultad: () => dificultad,
    fijarDificultad(valor) {
      if (!DIFICULTADES.includes(valor)) return;
      dificultad = valor;
      try { almacen.setItem(CLAVE_OPCIONES, JSON.stringify({ dificultad })); } catch { /* solo esta sesión */ }
    },
  };
}
