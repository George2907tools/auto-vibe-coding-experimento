// Elección del cuadro de animación y dibujo desde el atlas.

// |vy| por debajo de este valor se dibuja como la cima del salto.
const VY_CIMA = 3;

function indiceDeSalto(l) {
  if (l.tickEstado < 4) return 0; // despegue
  if (l.vy < -VY_CIMA) return 1; // subida
  return l.vy > VY_CIMA ? 3 : 2; // bajada o cima
}

/** Índice del cuadro que corresponde al tick `t` de una animación. */
function indicePorTiempo(cuadros, t, bucle) {
  const total = cuadros.reduce((suma, c) => suma + c.dur, 0);
  let resto = bucle ? t % total : Math.min(t, total - 1);
  return cuadros.findIndex((c) => (resto -= c.dur) < 0);
}

/**
 * Cuadro de un ataque según su fase: el primero es la anticipación, el último la
 * recuperación y los intermedios se reparten la fase activa.
 */
function indiceDeAtaque(l, n) {
  const { arranque, activo } = l.ataque;
  if (l.tickEstado < arranque) return 0;
  if (l.tickEstado >= arranque + activo) return n - 1;
  const medios = Math.max(1, n - 2);
  return 1 + Math.min(medios - 1, Math.floor(((l.tickEstado - arranque) * medios) / activo));
}

/**
 * { nombre, indice } para el estado del luchador. Caminar hacia atrás
 * reproduce la animación al revés. Función pura.
 */
export function cuadroDe(l, animaciones) {
  const nombre = l.estado;
  const { cuadros, bucle } = animaciones[nombre];
  if (nombre === 'saltar') return { nombre, indice: indiceDeSalto(l) };
  // Especiales: la animación corre por tiempo, desde su desfase.
  if (l.ataque?.especial) return { nombre, indice: indicePorTiempo(cuadros, l.ataque.desfaseAnim + l.tickEstado, false) };
  if (l.ataque) return { nombre, indice: indiceDeAtaque(l, cuadros.length) };
  let t = l.tickEstado;
  if (nombre === 'caminar' && l.vx * l.orientacion < 0) {
    const total = cuadros.reduce((suma, c) => suma + c.dur, 0);
    t = total - 1 - (t % total);
  }
  return { nombre, indice: indicePorTiempo(cuadros, t, bucle) };
}

/** Dibuja al luchador con su ancla en (px, py), espejado si mira a la izquierda. */
export function dibujarLuchador(ctx, { atlas: base, datos, variantes }, luchador, px, py) {
  const atlas = variantes?.[luchador.variante] ?? base;
  const { nombre, indice } = cuadroDe(luchador, datos.animaciones);
  const { x, y } = datos.animaciones[nombre].cuadros[indice];
  const { w, h } = datos.cuadro;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(luchador.orientacion, 1);
  ctx.drawImage(atlas, x, y, w, h, -datos.ancla.x, -datos.ancla.y, w, h);
  ctx.restore();
}
