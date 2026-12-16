// Carga de assets a partir de assets/manifest.json. Solo baja lo que se le pide.

import { prepararVariantes } from '../render/paletas.js';

const BASE = new URL('../../assets/', import.meta.url);

async function leerJson(ruta) {
  const respuesta = await fetch(new URL(ruta, BASE));
  if (!respuesta.ok) throw new Error(`No se pudo leer ${ruta}: HTTP ${respuesta.status}`);
  return respuesta.json();
}

function leerImagen(ruta) {
  return new Promise((resolver, rechazar) => {
    const imagen = new Image();
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => rechazar(new Error(`No se pudo cargar la imagen ${ruta}`));
    imagen.src = new URL(ruta, BASE).href;
  });
}

/** Devuelve { fondo, personajes: { id: { atlas, datos } }, efectos }. */
export async function cargarPelea({ personajes, escenario }) {
  const manifiesto = await leerJson('manifest.json');
  const cargarPersonaje = async (id) => {
    const rutas = manifiesto.personajes[id];
    const [atlas, datos] = await Promise.all([leerImagen(rutas.atlas), leerJson(rutas.datos)]);
    return [id, { atlas, datos, variantes: prepararVariantes(atlas, id) }];
  };
  const [fondo, lista, atlas, datos] = await Promise.all([
    leerImagen(manifiesto.fondos[escenario]),
    Promise.all([...new Set(personajes)].map(cargarPersonaje)),
    leerImagen(manifiesto.efectos.atlas),
    leerJson(manifiesto.efectos.datos),
  ]);
  return { fondo, personajes: Object.fromEntries(lista), efectos: { atlas, datos } };
}
