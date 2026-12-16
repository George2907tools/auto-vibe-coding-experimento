// Gestor de escenas (docs/ARQUITECTURA.md, sección 8): una activa a la vez; `ir` se aplica al
// terminar el tick para que ninguna escena cambie a mitad de su propio paso.

const musicaDe = (nombre) => (nombre === 'pelea' ? 'pelea' : 'menu');

export function crearGestor({ escenas, servicios = {}, audio = null }) {
  let escena = null;
  let datos = null;
  let pendiente = null;
  let enPaso = false;

  const propios = { ...servicios, ir };

  function cambiar() {
    while (pendiente) {
      const { nombre, datos: nuevos } = pendiente;
      pendiente = null;
      escena?.salir?.();
      datos = nuevos;
      escena = escenas[nombre](propios, nuevos);
      escena.entrar?.();
      audio?.musica(musicaDe(nombre));
    }
  }

  function ir(nombre, nuevos = {}) {
    if (!Object.hasOwn(escenas, nombre)) throw new Error(`Escena desconocida: ${nombre}`);
    pendiente = { nombre, datos: nuevos };
    // Fuera de un tick (arranque) se aplica de inmediato.
    if (!enPaso) cambiar();
  }

  return {
    ir,
    paso(entradas) {
      if (!escena) return [];
      enPaso = true;
      let eventos;
      try {
        eventos = escena.paso(entradas) ?? [];
      } finally {
        enPaso = false;
      }
      if (eventos.length) audio?.eventos(eventos);
      cambiar();
      return eventos;
    },
    dibujar(ctx) {
      escena?.dibujar(ctx);
    },
    get nombre() {
      return escena?.nombre ?? null;
    },
    get datos() {
      return datos;
    },
    get escena() {
      return escena;
    },
  };
}
