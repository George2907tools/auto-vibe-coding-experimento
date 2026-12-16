// Carga del manifest, las hojas de sprites y los fondos.

export const ESCENARIOS = Object.freeze(['mercado', 'puerto', 'templo', 'azotea']);

const RUTA_MANIFEST = 'assets/sprites/manifest.json';

class ErrorCarga extends Error {
  constructor(archivos) {
    super(`No se pudo cargar: ${archivos.join(', ')}`);
    this.name = 'ErrorCarga';
    this.archivos = archivos;
  }
}

function cargarImagen(ruta) {
  return new Promise((resolve, reject) => {
    const imagen = new Image();
    imagen.onload = () => resolve(imagen);
    imagen.onerror = () => reject(new ErrorCarga([ruta]));
    imagen.src = ruta;
  });
}

async function cargarManifest() {
  try {
    const respuesta = await fetch(RUTA_MANIFEST);
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const manifest = await respuesta.json();
    if (!manifest.personajes || !manifest.cuadro || !manifest.ancla) throw new Error('incompleto');
    return manifest;
  } catch {
    throw new ErrorCarga([RUTA_MANIFEST]);
  }
}

/** Resuelve con { manifest, hojas: {id: Image}, fondos: {id: Image} }. */
export async function cargarRecursos() {
  const manifest = await cargarManifest();
  const pendientes = [
    ...Object.entries(manifest.personajes).map(([id, p]) => ['hojas', id, `assets/sprites/${p.hoja}`]),
    ...ESCENARIOS.map((id) => ['fondos', id, `assets/fondos/${id}.png`]),
  ];
  const recursos = { manifest, hojas: {}, fondos: {} };
  const resultados = await Promise.allSettled(pendientes.map(async ([grupo, id, ruta]) => {
    recursos[grupo][id] = await cargarImagen(ruta);
  }));
  const fallidos = resultados.flatMap((r, i) => (r.status === 'rejected' ? [pendientes[i][2]] : []));
  if (fallidos.length) throw new ErrorCarga(fallidos);
  return recursos;
}

/** Mensaje de error visible dentro del propio juego. */
export function dibujarErrorCarga(ctx, error) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = '#1b1430';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 20px monospace';
  const archivos = error.archivos ?? [String(error.message ?? error)];
  const inicio = height / 2 - (archivos.length * 16) / 2 - 24;
  ctx.fillText('No se pudo cargar el juego', width / 2, inicio);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px monospace';
  archivos.forEach((archivo, i) => ctx.fillText(archivo, width / 2, inicio + 32 + i * 16));
}
