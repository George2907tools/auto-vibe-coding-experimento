// Canvas lógico de 640x360 con escalado nítido.

export const ANCHO = 640;
export const ALTO = 360;

/**
 * Tamaño CSS del canvas. Usa un factor entero en píxeles físicos cuando cabe;
 * si la ventana es menor que 640x360, ajusta con factor fraccionario.
 */
export function calcularEscala(anchoVentana, altoVentana, dpr = 1) {
  const maximo = Math.min((anchoVentana * dpr) / ANCHO, (altoVentana * dpr) / ALTO);
  const escala = maximo >= 1 ? Math.floor(maximo) : maximo;
  return { escala, ancho: (ANCHO * escala) / dpr, alto: (ALTO * escala) / dpr };
}

export function crearLienzo(canvas, ventana = window) {
  canvas.width = ANCHO;
  canvas.height = ALTO;
  canvas.style.imageRendering = 'pixelated';
  const ctx = canvas.getContext('2d');

  function ajustar() {
    const { ancho, alto } = calcularEscala(ventana.innerWidth, ventana.innerHeight, ventana.devicePixelRatio || 1);
    canvas.style.width = `${ancho}px`;
    canvas.style.height = `${alto}px`;
    ctx.imageSmoothingEnabled = false;
  }
  ventana.addEventListener('resize', ajustar);
  ajustar();

  return { canvas, ctx, ancho: ANCHO, alto: ALTO, ajustar };
}
