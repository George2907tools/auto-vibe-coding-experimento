// Gancho de pruebas window.__rudos, solo con ?prueba=1.
//
// escena() y estado() son de la escena SUPERIOR: con la pausa abierta devuelven
// 'pausa' y { seleccion, opcion, opciones, armado }; con opciones o fin de pelea
// encima, los de esas escenas. pelea() y eventos() siguen leyendo la pelea de
// debajo (pelea() es null si no hay pelea en la pila). reiniciar() solo actúa
// cuando la pelea es la escena superior.

// Copia sin funciones ni referencias vivas al estado del juego.
const copia = (valor) => JSON.parse(JSON.stringify(valor ?? null));

export function instalarPrueba({
  parametros, ventana, semilla, gestor, bucle, controles, audio, ajustes, pelea,
}) {
  if (parametros.get('prueba') !== '1') return;
  ventana.__rudos = Object.freeze({
    semilla,
    escena: () => gestor.nombre(),
    estado: () => copia(gestor.estado()),
    pelea: () => (gestor.nombres().includes('pelea') ? copia(pelea.estado()) : null),
    eventos: () => copia(gestor.nombres().includes('pelea') ? pelea.eventos() : []),
    audio: () => copia({ ...audio.estado(), nivel: audio.nivel() }),
    ajustes: () => copia(ajustes.leer()),
    reiniciar: (opciones) => gestor.actual()?.reiniciar?.(opciones) ?? false,
    metricas: () => bucle.metricas(),
    reiniciarMetricas: () => bucle.reiniciarMetricas(),
    controles: Object.freeze({
      leer: () => controles.leer(),
      reasignar: (jugador, accion, code) => controles.reasignar(jugador, accion, code),
      restaurar: () => controles.restaurar(),
    }),
  });
}
