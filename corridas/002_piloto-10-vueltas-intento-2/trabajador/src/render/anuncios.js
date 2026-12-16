// Anuncios centrados de la pelea. Solo lee el estado de rounds.
import { ALTO_GLIFO, dibujarTexto } from './texto.js';

const ANCHO = 640;
const ALTO = 360;
const ESCALA = 8;

const COLORES = {
  FIGHT: '#ffd23f',
  KO: '#ff4d3d',
  'DOBLE KO': '#ff4d3d',
  TIEMPO: '#5ad1ff',
  EMPATE: '#c9d1d9',
};

export function dibujarAnuncio(ctx, r) {
  if (!r.anuncio) return;
  dibujarTexto(ctx, r.anuncio, ANCHO / 2, (ALTO - ALTO_GLIFO * ESCALA) / 2, {
    escala: ESCALA,
    color: COLORES[r.anuncio] ?? '#ffffff',
    alinear: 'centro',
    contorno: '#101018',
  });
}
