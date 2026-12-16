// Efectos de los especiales y proyectiles, dibujados por código. Solo lee el estado.
// Cada efecto se dibuja con el origen en los pies (o en el centro del proyectil) y
// mirando a la derecha; `t` son los ticks, para animar sin estado propio.
import { MOVIMIENTOS } from '../data/movimientos.js';

const TAU = Math.PI * 2;

function circulo(ctx, x, y, radio, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radio, 0, TAU);
  ctx.fill();
}

function poligono(ctx, color, puntos) {
  ctx.fillStyle = color;
  ctx.beginPath();
  puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

function linea(ctx, color, grosor, puntos) {
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor;
  ctx.beginPath();
  puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function arco(ctx, color, grosor, x, y, rx, ry, desde, hasta) {
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, desde, hasta);
  ctx.stroke();
}

// Proyectiles: origen en su centro.
const PROYECTILES = {
  puno_igneo(ctx, t) {
    for (let i = 4; i >= 1; i--) {
      circulo(ctx, -i * 9, Math.sin(t + i) * 3, 10 - i * 1.6, 'rgba(255, 90, 20, 0.7)');
    }
    circulo(ctx, 0, 0, 13, '#ff4d1a');
    circulo(ctx, 2, 0, 9, '#ffa21f');
    circulo(ctx, 4, 0, 5, '#fff3b0');
  },
  semilla_estallante(ctx, t) {
    ctx.save();
    ctx.rotate(t * 0.25);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(TAU / 8);
      poligono(ctx, '#57c23a', [[10, -5], [22, 0], [10, 5]]);
    }
    circulo(ctx, 0, 0, 13, '#7a4a1f');
    circulo(ctx, 0, 0, 7, t % 8 < 4 ? '#d8ff6a' : '#8fe03a');
    ctx.restore();
  },
  esquirla_negra(ctx, t) {
    for (let i = 1; i <= 3; i++) {
      linea(ctx, 'rgba(255, 40, 190, 0.6)', 2,
        [[-14 - i * 6, (i - 2) * 6], [-34 - i * 8 - (t % 3) * 3, (i - 2) * 6]]);
    }
    poligono(ctx, '#ff2fc0', [[22, 0], [-6, -9], [-20, 0], [-6, 9]]);
    poligono(ctx, '#140014', [[16, 0], [-5, -5], [-14, 0], [-5, 5]]);
  },
};

// Cuerpo a cuerpo: origen en los pies; `p` es el avance de la fase activa (0 a 1).
const EFECTOS = {
  remolino_ardiente(ctx, t) {
    for (let i = 0; i < 4; i++) {
      const giro = t * 0.6 + i * 1.7;
      arco(ctx, ['#ffe08a', '#ffa21f', '#ff5a14', '#d92b0b'][i], 6 - i, 0, -16 - i * 20,
        34 + i * 11, 10, giro, giro + 4.2);
    }
  },
  embestida_glaciar(ctx, t) {
    for (let i = 0; i < 6; i++) {
      const y = -14 - i * 11;
      linea(ctx, 'rgba(200, 240, 255, 0.85)', 3, [[-30 - ((t * 7 + i * 13) % 40), y], [-8, y]]);
    }
    poligono(ctx, 'rgba(150, 215, 255, 0.85)', [[34, -76], [64, -42], [34, -8], [44, -42]]);
    linea(ctx, '#ffffff', 2, [[34, -76], [64, -42], [34, -8]]);
  },
  avalancha(ctx, t) {
    for (let i = 0; i < 16; i++) {
      const x = 28 + ((i * 47) % 115);
      const y = -134 + ((i * 31 + t * 11) % 126);
      const r = 6 + (i % 4) * 3;
      const roca = [[x - r, y - 2], [x - r * 0.3, y - r], [x + r * 0.8, y - r * 0.6], [x + r, y + r * 0.4],
        [x + r * 0.1, y + r], [x - r * 0.8, y + r * 0.6]];
      linea(ctx, 'rgba(180, 225, 255, 0.7)', 2, [[x, y - r * 2.6], [x, y - r]]);
      poligono(ctx, i % 3 ? '#eaf8ff' : '#8fc8ee', roca);
      linea(ctx, '#3f6f99', 1.5, [...roca, roca[0]]);
    }
    for (let x = 34; x <= 140; x += 21) circulo(ctx, x, -4, 12, 'rgba(234, 248, 255, 0.9)');
  },
  patada_relampago(ctx, t) {
    for (const dy of [-62, -48, -36]) {
      linea(ctx, '#ffe524', 3, [[-70, dy], [-48, dy + (t % 2 ? 7 : -7)], [-28, dy - 4], [-4, dy]]);
    }
    linea(ctx, '#ffffff', 2, [[36, -68], [54, -55], [44, -50], [66, -36]]);
  },
  descarga_total(ctx, t) {
    circulo(ctx, 0, -52, 62, 'rgba(255, 230, 40, 0.18)');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + (t % 4) * 0.2;
      const punto = (r, d) => [Math.cos(a + d) * r * 1.5, -52 + Math.sin(a + d) * r * 0.9];
      const puntos = [punto(22, 0), punto(38, 0.22), punto(46, -0.12), punto(60, 0.08)];
      linea(ctx, '#ffd400', 5, puntos);
      linea(ctx, '#ffffff', 2, puntos);
    }
  },
  ola_giratoria(ctx, t) {
    for (let i = 0; i < 3; i++) {
      const giro = t * 0.45 + i * (TAU / 3);
      arco(ctx, '#2fd8c8', 8, 8, -40, 40, 34, giro, giro + 1.4);
      arco(ctx, '#e6fffb', 2, 8, -40, 45, 39, giro, giro + 1.4);
    }
  },
  resaca(ctx, t, p) {
    // La ola nace lejos y vuelve hacia el luchador: arrastra.
    const cresta = 160 - p * 100;
    poligono(ctx, 'rgba(30, 170, 190, 0.75)',
      [[18, 0], [cresta - 30, -12], [cresta, -38], [cresta + 16, -28], [170, 0]]);
    linea(ctx, '#e6fffb', 3, [[cresta - 14, -30], [cresta, -38], [cresta + 16, -28]]);
    for (let x = 36; x < 165; x += 24) circulo(ctx, x - ((t * 3) % 20), -5, 3, '#e6fffb');
  },
  puno_sismico(ctx, t, p) {
    const frente = 60 + p * 120;
    linea(ctx, '#2b1d12', 4, [[14, -2], [frente * 0.3, -6], [frente * 0.55, -1], [frente, -4]]);
    for (let x = 34; x < frente; x += 24) {
      const h = 12 + ((x * 7 + t * 3) % 14);
      poligono(ctx, '#c99a4e', [[x - 9, 0], [x, -h], [x + 9, 0]]);
      poligono(ctx, '#8d8a86', [[x, -h], [x + 9, 0], [x + 2, 0]]);
    }
  },
  zarpazo(ctx) {
    for (let i = 0; i < 3; i++) {
      const dx = i * 11;
      poligono(ctx, '#c77dff', [[26 + dx, -84], [58 + dx, -48], [42 + dx, -8], [48 + dx, -46]]);
      linea(ctx, '#ffffff', 2, [[28 + dx, -82], [53 + dx, -46], [43 + dx, -12]]);
    }
  },
  salto_felino(ctx) {
    for (let i = 1; i <= 4; i++) {
      circulo(ctx, -i * 17, -34 - i * 7, 14 - i * 2.4, `rgba(190, 110, 255, ${0.7 - i * 0.13})`);
    }
    for (const dy of [0, 10, 20]) {
      linea(ctx, '#e9d8ff', 3, [[30, -44 + dy], [52, -30 + dy], [62, -14 + dy]]);
    }
  },
  raiz_barredora(ctx, t, p) {
    const largo = 40 + Math.min(1, p * 2) * 55;
    const puntos = [];
    for (let x = 0; x <= largo; x += 9) puntos.push([x + 8, -8 + Math.sin(x / 9 + t * 0.5) * 5]);
    linea(ctx, '#5b3a1a', 8, puntos);
    linea(ctx, '#9b6a34', 3, puntos);
    for (let x = 20; x < largo; x += 20) {
      poligono(ctx, '#4fbf3a', [[x, -10], [x + 8, -22], [x + 14, -12]]);
    }
  },
  eclipse(ctx, t, p) {
    const r = 60 + p * 55;
    ctx.save();
    ctx.translate(0, -60);
    circulo(ctx, 0, 0, r, 'rgba(20, 0, 24, 0.4)');
    arco(ctx, '#ff2fc0', 5, 0, 0, r, r * 0.62, 0, TAU);
    arco(ctx, '#140014', 9, 0, 0, r * 0.8, r * 0.5, t * 0.3, t * 0.3 + 4.5);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - t * 0.08;
      poligono(ctx, '#ff7ad9', [[Math.cos(a) * r, Math.sin(a) * r * 0.62],
        [Math.cos(a + 0.1) * (r + 14), Math.sin(a + 0.1) * (r + 14) * 0.62],
        [Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r * 0.62]]);
    }
    circulo(ctx, 0, -r * 0.72, 16, '#ff2fc0');
    circulo(ctx, 5, -r * 0.74, 14, '#140014');
    ctx.restore();
  },
};

/** Destello en las manos mientras se prepara un proyectil. */
const COLORES_CARGA = {
  puno_igneo: '#ffa21f', semilla_estallante: '#8fe03a', esquirla_negra: '#ff2fc0',
};

function conOrigen(ctx, x, y, mira, dibujo) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (mira < 0) ctx.scale(-1, 1);
  dibujo();
  ctx.restore();
}

export function dibujarEfectos(ctx, estado, camaraX) {
  for (const l of estado.luchadores) {
    if (l.estado !== 'especial' || !l.ataque) continue;
    const { id, tick } = l.ataque;
    const m = MOVIMIENTOS[l.id][id];
    conOrigen(ctx, l.x - camaraX, l.y, l.mira, () => {
      if (EFECTOS[id]) {
        if (tick >= m.arranque && tick < m.arranque + m.activo) {
          EFECTOS[id](ctx, tick, (tick - m.arranque) / m.activo);
        }
      } else if (tick < m.arranque) {
        const { dx, dy } = m.proyectil;
        circulo(ctx, dx - 10, dy, 3 + (tick / m.arranque) * 7, COLORES_CARGA[id]);
      }
    });
  }
  for (const p of estado.proyectiles) {
    conOrigen(ctx, p.x - camaraX, p.y, Math.sign(p.vx), () => PROYECTILES[p.especial](ctx, estado.tick));
  }
}
