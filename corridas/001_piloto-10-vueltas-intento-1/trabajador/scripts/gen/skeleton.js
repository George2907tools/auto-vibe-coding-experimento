// Esqueleto 2D por articulaciones -> formas con volumen. Todo se dibuja mirando a la DERECHA.
// Angulos absolutos en grados medidos desde "abajo" (0 = abajo, +90 = adelante/derecha, 180 = arriba).
// Brazo/pierna A = lado cercano al espectador (se dibuja encima); B = lado lejano (mas oscuro, detras).
import {
  Capa, Mascara, elipse, poligono, cadena, capsula, unir, filtrar, restar, tonos, pintar, contorno, oscurecer,
} from './raster.js';

export const CELDA = { w: 160, h: 128, ancla: [80, 120], margen: 2 };
const RAD = Math.PI / 180;
const dirAbajo = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];
const suma = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const CADERA_Y = 65; // y nominal de la cadera antes de apoyar los pies en el suelo

/** Calcula todas las articulaciones de una pose. `oy` = desplazamiento vertical entero (suelo). */
export function juntas(char, pose, oy = 0, aj = null) {
  const d = char.dims;
  const H = [CELDA.ancla[0] + pose.hx, CADERA_Y + oy];
  const t = pose.tor * RAD;
  const up = [Math.sin(t), -Math.cos(t)], fw = [Math.cos(t), Math.sin(t)];
  const P = (v, u) => [H[0] + fw[0] * v + up[0] * u, H[1] + fw[1] * v + up[1] * u];
  const hA = d.hombroA || [0.5, -2.5], hB = d.hombroB || [-1.2, -2.8];
  const S = P(hA[0], d.torso + hA[1]), SB = P(hB[0], d.torso + hB[1]);
  const N = P(d.headV || 0, d.torso + d.neck);
  const hd = pose.hd * RAD;
  const upH = [Math.sin(hd), -Math.cos(hd)], fwH = [Math.cos(hd), Math.sin(hd)];
  const C0 = suma(N, mul(upH, d.head.ry - 1.5));
  const C = [Math.round(C0[0]), Math.round(C0[1])];
  const brazo = (S0, ua, fa, ext = 0) => {
    const E = suma(S0, mul(dirAbajo(ua), d.upperArm));
    const W = suma(E, mul(dirAbajo(fa), d.foreArm + ext));
    const F = suma(W, mul(dirAbajo(fa), d.fistOff));
    return { S: S0, E, W, F, fa, ua };
  };
  const pierna = (H0, th, sh) => {
    const K = suma(H0, mul(dirAbajo(th), d.thigh));
    const A = suma(K, mul(dirAbajo(sh), d.shin));
    return { H: H0, K, A, th, sh };
  };
  const armA = brazo(S, pose.uaA, pose.faA, pose.extA || 0), armB = brazo(SB, pose.uaB, pose.faB);
  const legA = pierna(P(d.caderaA ?? 0, 0), pose.thA, pose.shA), legB = pierna(P(d.caderaB ?? -1.5, 0), pose.thB, pose.shB);
  // plantado (B-007): cada pie apoyado puede bajar o subir su tobillo (`aj`) resolviendo la rodilla
  if (aj) {
    for (const [lado, leg] of [['A', legA], ['B', legB]]) if (aj[lado]) reubicarTobillo(d, leg, aj[lado]);
  }
  const apoyados = aj ? apoyosDe(pose) : '';
  const maxA = Math.max(legA.A[1], legB.A[1]);
  for (const [lado, leg, fp] of [['A', legA, pose.fpA], ['B', legB, pose.fpB]]) {
    leg.plano = apoyados.includes(lado) || leg.A[1] >= maxA - 2.5;
    leg.phi = (leg.plano ? 0 : -leg.sh) + fp;
  }
  return { H, up, fw, P, S, SB, N, C, upH, fwH, hd, armA, armB, legA, legB, tor: pose.tor };
}

/** Pies que la pose declara apoyados ('AB', 'A', 'B' o ''). En el aire (lift) ninguno. */
export const apoyosDe = (pose) => (pose.lift ? '' : pose.apoyo ?? 'AB');

/** Cinematica inversa de dos huesos: mueve el tobillo `dy` px en vertical conservando la x y el sentido de la rodilla. */
function reubicarTobillo(d, leg, dy) {
  const [hx, hy] = leg.H;
  const tx = leg.A[0] - hx, ty = leg.A[1] + dy - hy;
  const a = d.thigh, b = d.shin;
  const real = Math.hypot(tx, ty);
  const dist = lim(real, Math.abs(a - b) + 0.1, a + b - 0.05);
  leg.corto = Math.max(0, real - dist);
  const base = Math.atan2(tx, ty) / RAD;
  const alfa = Math.acos(lim((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1)) / RAD;
  let giro = ((leg.th - leg.sh) % 360 + 540) % 360 - 180;
  giro = giro >= 0 ? 1 : -1;
  leg.th = base + giro * alfa;
  leg.K = suma(leg.H, mul(dirAbajo(leg.th), a));
  const obj = [hx + Math.sin(base * RAD) * dist, hy + Math.cos(base * RAD) * dist];
  leg.sh = Math.atan2(obj[0] - leg.K[0], obj[1] - leg.K[1]) / RAD;
  leg.A = suma(leg.K, mul(dirAbajo(leg.sh), b));
}

// ---------------------------------------------------------------- caras (rejilla en coordenadas locales de la cabeza)
// Cada rejilla: f0 = columna f del primer caracter, u0 = fila u de la primera fila. '.' = nada.
// K ojo oscuro, W blanco del ojo, B ceja, M boca oscura, R interior boca, T dientes, N sombra de nariz, C rubor.
const CARAS = {
  neutral: { f0: 1, u0: 3, filas: [
    '....BBBB..',
    '..........',
    '.....KKK..',
    '.....WKK..',
    '.....WKK..',
    '........N.',
    '.....CC...',
    '..........',
    '......MMM.',
  ] },
  foco: { f0: 1, u0: 3, filas: [
    '....BB....',
    '......BBB.',
    '.....KKK..',
    '.....WKK..',
    '.....WKK..',
    '........N.',
    '..........',
    '.....M....',
    '......MMM.',
  ] },
  grito: { f0: 1, u0: 3, filas: [
    '....BB....',
    '......BBB.',
    '.....KKK..',
    '.....KKK..',
    '..........',
    '........N.',
    '....MMMM..',
    '....MRRM..',
    '....MTTM..',
    '.....MM...',
  ] },
  dolor: { f0: 1, u0: 3, filas: [
    '.....B.B..',
    '....B..BB.',
    '......K.K.',
    '.......K..',
    '......K.K.',
    '........N.',
    '..........',
    '....MMMM..',
    '....MRRM..',
    '.....MM...',
  ] },
  feliz: { f0: 1, u0: 3, filas: [
    '....BBBB..',
    '..........',
    '......K...',
    '.....K.K..',
    '..........',
    '........N.',
    '....C.C...',
    '....M..M..',
    '.....MMM..',
    '......M...',
  ] },
  ko: { f0: 1, u0: 3, filas: [
    '.....B.B..',
    '..........',
    '.....K.K..',
    '......K...',
    '.....K.K..',
    '........N.',
    '..........',
    '....MMM...',
    '....MRM...',
    '.....M....',
  ] },
};

/** Parte de cara: devuelve funcion color(x,y)|null segun la rejilla y la rotacion de la cabeza. */
function pintarCara(capa, J, char, cara, pintados) {
  const caras = char.caras || CARAS;
  const g = caras[cara] || caras.neutral;
  const [Cx, Cy] = J.C;
  const c = Math.cos(J.hd), s = Math.sin(J.hd);
  const pal = char.paleta;
  const colores = { K: pal.ojo, W: pal.blanco, B: pal.ceja, M: pal.boca, R: pal.interiorBoca, T: pal.blanco, N: pal.piel?.[0], C: pal.rubor, ...char.coloresCara };
  for (let y = Cy - 14; y <= Cy + 14; y++) {
    for (let x = Cx - 14; x <= Cx + 14; x++) {
      const px = x + 0.5 - Cx, py = Cy - (y + 0.5);
      const f = px * c + py * s; // py hacia arriba
      const u = -px * s + py * c;
      const j = Math.floor(f) - g.f0, i = g.u0 - Math.floor(u);
      if (i < 0 || i >= g.filas.length || j < 0 || j >= g.filas[i].length) continue;
      const ch = g.filas[i][j];
      if (ch === '.') continue;
      if (capa.alfa(x, y) === 0) continue;
      capa.poner(x, y, colores[ch]);
      pintados.push([x, y, colores[ch]]);
    }
  }
}

// ---------------------------------------------------------------- partes del cuerpo
const mundoLocal = (J, x, y) => {
  // coordenadas (v, u) del torso para un pixel
  const px = x + 0.5 - J.H[0], py = y + 0.5 - J.H[1];
  return [px * J.fw[0] + py * J.fw[1], px * J.up[0] + py * J.up[1]];
};

function torsoMascara(char, J) {
  const pts = char.torso.poli.map(([v, u]) => J.P(v, u));
  return poligono(pts);
}

function piePoligono(char, J, leg) {
  const c = Math.cos(leg.phi * RAD), s = Math.sin(leg.phi * RAD);
  const F = [c, s], D = [-s, c];
  const loc = (f, d) => [leg.A[0] + F[0] * f + D[0] * d, leg.A[1] + F[1] * f + D[1] * d];
  return { m: poligono(char.pie.poli.map(([f, d]) => loc(f, d))), loc, F, D };
}

/** Piernas "humanas": capsulas con pantalon, piel/venda y zapato poligonal. */
export function piernasHumanas({ char, J, add, lejos }) {
  const d = char.dims, pal = char.paleta;
  const masks = {};
  for (const [lado, leg, tinte] of [['B', J.legB, lejos], ['A', J.legA, (r) => r]]) {
    const m = cadena([leg.H, leg.K, leg.A], d.legR);
    masks[lado] = m;
    const color = (x, y, tono, mm) => {
      const t = mm.auxEn(x, y);
      if (t < char.pierna.pantalon) {
        if (t > char.pierna.pantalon - 0.05) return tinte(pal.dobladillo)[tono];
        return tinte(pal.pantalon)[tono];
      }
      if (t > 0.88) return tinte(pal.venda)[tono];
      return tinte(pal.piel)[tono];
    };
    add(lado === 'A' ? 'piernaA' : 'piernaB', 'pierna' + lado, m, color);
    const pie = piePoligono(char, J, leg);
    const colorPie = (x, y, tono) => {
      const px = x + 0.5 - leg.A[0], py = y + 0.5 - leg.A[1];
      const f = px * pie.F[0] + py * pie.F[1], dd = px * pie.D[0] + py * pie.D[1];
      if (dd > char.pie.suela) return tinte(pal.suela)[tono];
      if (f > (char.pie.punteraDesde ?? 6.8) && dd < 2.2) return tinte(pal.puntera)[tono];
      return tinte(pal.zapato)[tono];
    };
    add(lado === 'A' ? 'piernaA' : 'piernaB', 'pie' + lado, pie.m, colorPie);
    leg.pieMask = pie.m;
  }
  return masks;
}

/** Torso "humano": poligono con zonas de ropa (o `char.torso.color` propio). En vista de espalda muestra la costura. */
export function torsoHumano({ char, J, pose, add }) {
  const d = char.dims, pal = char.paleta;
  const mt = torsoMascara(char, J);
  const espalda = pose.vista === 'espalda';
  const colorTorso = (x, y, tono) => {
    const [v, u] = mundoLocal(J, x, y);
    if (char.torso.color) return char.torso.color(u, v, tono, pal, pose);
    const z = char.torso.zonas;
    if (u < z.pantalon) return pal.pantalon[tono];
    if (u < z.faja) return pal.faja[tono];
    if (espalda) {
      if (Math.abs(v - 0.5) < 0.8) return pal.topeBorde[0];
      return u >= z.cuello - 1.4 ? pal.cuello[tono] : pal.top[tono];
    }
    if (u < z.abdomen) return pal.piel[tono];
    if (u >= z.cuello && v > -3.8 && v < 4.2) return pal.piel[tono];
    if (u < z.abdomen + 1.2) return pal.topeBorde[tono];
    if (u >= z.cuello - 1.4) return pal.cuello[tono];
    return pal.top[tono];
  };
  const rc = char.torso.cuelloR || [2.8, 2.6];
  const cuello = capsula(...J.P(0, d.torso - 1), rc[0], ...J.P(0.8 + (d.headV || 0), d.torso + d.neck + 1.5), rc[1]);
  add('torso', 'cuello', cuello, char.paleta.pielCuello || pal.piel, { contorno: null });
  add('torso', 'torso', mt, colorTorso, { opciones: { desenfoque: 3, luz: 0.45, sombra: 0.3 } });
  return mt;
}

/** Brazos "humanos": capsula con venda en el antebrazo y puno redondo. */
export function brazosHumanos({ char, J, pose, add, lejos }) {
  const d = char.dims, pal = char.paleta;
  for (const [lado, arm, tinte, z] of [['B', J.armB, lejos, pose.zB], ['A', J.armA, (r) => r, pose.zA]]) {
    const m = cadena([arm.S, arm.E, arm.W], d.armR);
    const color = (x, y, tono, mm) => (mm.auxEn(x, y) > char.brazo.venda ? tinte(pal.venda)[tono] : tinte(pal.piel)[tono]);
    const slot = z === 'front' ? 'brazo' + lado : 'brazoAtras' + lado;
    add(slot, 'brazo' + lado, m, color);
    const puno = elipse(arm.F[0], arm.F[1], d.fistR, d.fistR);
    const colorPuno = (x, y, tono) => {
      // dos arrugas de nudillos (pixeles oscuros) perpendiculares al antebrazo
      const dir = dirAbajo(arm.fa), per = [dir[1], -dir[0]];
      const px = x + 0.5 - arm.F[0], py = y + 0.5 - arm.F[1];
      const a = px * dir[0] + py * dir[1], b = px * per[0] + py * per[1];
      if (a > 0.6 && Math.abs(b) < 0.6) return tinte(pal.piel)[0];
      return tinte(pal.piel)[tono];
    };
    add(slot, 'puno' + lado, puno, colorPuno, { opciones: { desenfoque: 1 } });
    arm.masc = unir(m, puno);
  }
}

/** Cabeza "humana": craneo + nariz + pelo + oreja + cara. En vista de espalda solo pelo. */
export function cabezaHumana({ char, J, pose, add, partes }) {
  const pal = char.paleta;
  const hr = char.dims.head;
  const [Cx, Cy] = J.C;
  const rot = J.hd;
  const espalda = pose.vista === 'espalda';
  const nariz = elipse(Cx + J.fwH[0] * (hr.rx + 0.2) + J.upH[0] * -2.6, Cy + J.fwH[1] * (hr.rx + 0.2) + J.upH[1] * -2.6, 1.6, 1.7);
  const craneo = elipse(Cx, Cy, hr.rx, hr.ry, rot);
  const cabeza = espalda ? craneo : unir(craneo, nariz);
  const local = (x, y) => {
    const px = x + 0.5 - Cx, py = Cy - (y + 0.5);
    return [px * Math.cos(rot) + py * Math.sin(rot), -px * Math.sin(rot) + py * Math.cos(rot)];
  };
  add('cabeza', 'cabeza', cabeza, pal.piel, { opciones: { desenfoque: 3, luz: 0.5, sombra: 0.28 } });
  const hairVol = elipse(Cx - J.fwH[0] * 1.2 + J.upH[0] * 1.0, Cy - J.fwH[1] * 1.2 + J.upH[1] * 1.0, hr.rx + 1.4, hr.ry + 1.2, rot);
  const pelo = filtrar(hairVol, (x, y) => {
    const [f, u] = local(x, y);
    return espalda ? u > -7 : char.peloRegion(f, u);
  });
  add('cabeza', 'pelo', pelo, pal.pelo, { opciones: { desenfoque: 3, luz: 0.22, sombra: 0.32 }, contorno: pal.contornoPelo });
  if (espalda) return cabeza;
  if (char.oreja) {
    const o = char.oreja;
    const oc = [Cx + J.fwH[0] * o.f + J.upH[0] * o.u, Cy + J.fwH[1] * o.f + J.upH[1] * o.u];
    add('cabeza', 'oreja', elipse(oc[0], oc[1], o.rx, o.ry, rot), pal.piel, { contorno: pal.contornoPiel, opciones: { desenfoque: 1 } });
    const ar = [Cx + J.fwH[0] * o.f + J.upH[0] * (o.u - o.ry - 1.2), Cy + J.fwH[1] * o.f + J.upH[1] * (o.u - o.ry - 1.2)];
    add('cabeza', 'arete', elipse(ar[0], ar[1], 1.4, 1.4), pal.lazo, { contorno: pal.contorno, opciones: { desenfoque: 1 } });
  }
  partes.push({ slot: 'cabeza', nombre: 'cara', cara: pose.face, mask: null });
  return cabeza;
}

/** Construye la lista ordenada de partes. Cada parte: { slot, nombre, mask, color, contorno, opciones }.
 * Cada personaje puede sustituir piernas/torso/brazos/cabeza con `char.partes`. */
export function construirPartes(char, pose, J, ctx = {}) {
  const pal = char.paleta;
  const partes = [];
  const add = (slot, nombre, mask, color, extra = {}) => partes.push({ slot, nombre, mask, color, contorno: pal.contorno, ...extra });
  const c = { char, pose, J, partes, add, pal, lejos: (r) => oscurecer(r, 0.7), ...ctx };
  const hacer = { piernas: piernasHumanas, torso: torsoHumano, brazos: brazosHumanos, cabeza: cabezaHumana, ...char.partes };
  const legMasks = hacer.piernas(c);
  const mt = hacer.torso(c);
  hacer.brazos(c);
  const cabeza = hacer.cabeza(c);

  // ---- accesorios (objetos {tipo,...} del registro generico o funciones propias del personaje)
  for (const acc of char.accesorios || []) {
    const fn = typeof acc === 'function' ? acc : ACCESORIOS[acc.tipo];
    if (!fn) throw new Error(`accesorio desconocido: ${acc.tipo}`);
    for (const p of fn(typeof acc === 'function' ? c : acc, c)) {
      if (p.noApoya && p.mask) p.mask = filtrar(p.mask, (_x, y) => y < CELDA.ancla[1] - 1);
      partes.push({ contorno: pal.contorno, ...p });
    }
  }
  J.mascaras = { torso: mt, cabeza, legA: legMasks.A, legB: legMasks.B };
  return partes;
}

const ORDEN = ['fondo', 'piernaB', 'brazoAtrasB', 'torso', 'postTorso', 'brazoAtrasA', 'piernaA', 'cabeza', 'postCabeza', 'brazoB', 'brazoA', 'frente'];

/** Dibuja las partes por orden de slot. Devuelve los pixeles de cara pintados [x,y,color]. */
export function dibujarPartes(capa, partes, J, char) {
  const orden = [...partes].sort((a, b) => ORDEN.indexOf(a.slot) - ORDEN.indexOf(b.slot));
  // sort estable: Array.prototype.sort es estable en Node >= 11
  const cara = [];
  for (const p of orden) {
    if (p.cara) { pintarCara(capa, J, char, p.cara, cara); continue; }
    if (!p.mask || p.mask.vacia()) continue;
    if (p.contorno) contorno(capa, p.mask, p.contorno);
    pintar(capa, p.mask, tonos(p.mask, p.opciones), p.color);
  }
  return cara;
}

// ---------------------------------------------------------------- accesorios genericos
/** Cinta ondulante con "fisica" simple: angulo base + caida + onda (fase por frame) + inercia del cuello. */
function ruta(raiz, n, largo, base, caida, amp, fase, dirX = -1) {
  const pts = [raiz.slice()];
  let [x, y] = raiz;
  for (let i = 0; i < n; i++) {
    const u = (i + 1) / n;
    const ang = (base + caida * Math.pow(u, 1.3) + amp * Math.sin(fase - 0.95 * i) * Math.pow(u, 0.8)) * RAD;
    x += dirX * Math.cos(ang) * largo;
    y += Math.sin(ang) * largo;
    pts.push([x, y]);
  }
  return pts;
}

function bufanda(cfg, c) {
  const { J, pose, char } = c;
  const pal = char.paleta;
  const vel = c.vel || [0, 0];
  const ine = (lim(-vel[1] * 1.6, -22, 22) - lim(vel[0] * 1.2, -15, 15)) * (pose.ine ?? 1);
  const fase = c.fase || 0;
  const base = J.P(0, char.dims.torso + char.dims.neck - 2.4);
  const anillo = elipse(base[0] + J.fw[0] * 0.3, base[1] + J.fw[1] * 0.3, 6.6, 4.0, pose.tor * RAD);
  const nudo = elipse(...J.P(-5.0, char.dims.torso + char.dims.neck - 3.0), 3.4, 3.4);
  const raiz = J.P(-4.6, char.dims.torso + char.dims.neck - 3.0);
  const cola = (n, largo, r0, r1, extra, cola2) => {
    const pts = ruta(raiz, n, largo, pose.scA + ine + extra, pose.scDroop, pose.scAmp, fase + (cola2 ? 1.7 : 0));
    const rad = pts.map((_, i) => r0 + (r1 - r0) * (i / n));
    return cadena(pts, rad);
  };
  const t1 = cola(cfg.n, cfg.largo, cfg.r0, cfg.r1, 0, false);
  const t2 = cola(Math.round(cfg.n * 0.7), cfg.largo * 0.95, cfg.r0 - 0.4, cfg.r1 - 0.3, 26, true);
  const color = (x, y, tono, mm) => {
    const t = mm.auxEn(x, y);
    if (t > 0.78 && t < 0.88) return pal.bufandaRaya[tono];
    return pal.bufanda[tono];
  };
  const col2 = (r) => (x, y, tono, mm) => {
    const t = mm.auxEn(x, y);
    if (t > 0.74 && t < 0.86) return pal.bufandaRaya[tono];
    return r[tono];
  };
  return [
    { slot: 'fondo', nombre: 'bufandaCola2', mask: t2, color: col2(oscurecer(pal.bufanda, 0.8)), opciones: { desenfoque: 1 } },
    { slot: 'fondo', nombre: 'bufandaCola1', mask: t1, color, opciones: { desenfoque: 1 } },
    { slot: 'postCabeza', nombre: 'bufandaAnillo', mask: unir(anillo, nudo), color: pal.bufanda, opciones: { desenfoque: 2 } },
  ];
}

function trenza(cfg, c) {
  const { J, pose, char } = c;
  const pal = char.paleta;
  const fase = c.fase || 0;
  const raiz = [J.C[0] - J.fwH[0] * 8.2 + J.upH[0] * -3.2, J.C[1] - J.fwH[1] * 8.2 + J.upH[1] * -3.2];
  // angulo medido desde "abajo"; positivo = se balancea hacia atras (-x)
  const pts = [raiz];
  let [x, y] = raiz;
  for (let i = 0; i < cfg.n; i++) {
    const u = (i + 1) / cfg.n;
    const ang = (pose.brA + pose.brAmp * Math.sin(fase - 0.8 * i) * u) * RAD;
    x += -Math.sin(ang) * cfg.largo;
    y += Math.cos(ang) * cfg.largo;
    pts.push([x, y]);
  }
  const rad = pts.map((_, i) => 2.5 - 0.9 * (i / cfg.n));
  const m = cadena(pts, rad);
  const color = (x2, y2, tono, mm) => {
    const t = mm.auxEn(x2, y2);
    if (t > 0.9) return pal.lazo[tono];
    const banda = Math.floor(t * cfg.n * 1.6) % 2;
    return pal.pelo[Math.min(2, tono + banda)];
  };
  const slot = pose.vista === 'espalda' ? 'postCabeza' : 'postTorso';
  return [{ slot, nombre: 'trenza', mask: m, color, opciones: { desenfoque: 1 }, contorno: pal.contornoPelo }];
}

function colaFaja(cfg, c) {
  const { J, pose, char } = c;
  const pal = char.paleta;
  const z = char.torso.zonas;
  const raiz = J.P(-5.2, (z.pantalon + z.faja) / 2);
  const ang = (cfg.ang + (c.fase ? Math.sin(c.fase) * 8 : 0) + pose.tor * -0.5) * RAD;
  const f = (k, a) => [raiz[0] - Math.sin(a) * cfg.largo * k, raiz[1] + Math.cos(a) * cfg.largo * k];
  const m = unir(cadena([raiz, f(1, ang)], [2.0, 1.4]), cadena([raiz, f(0.75, ang + 0.5)], [1.8, 1.2]));
  return [{ slot: 'postTorso', nombre: 'colaFaja', mask: m, color: pal.faja, opciones: { desenfoque: 1 } }];
}

export const ACCESORIOS = { bufanda, trenza, colaFaja };

// ---------------------------------------------------------------- composicion de un frame
const ultimaFilaCuerpo = (partes) => {
  let b = -Infinity;
  for (const p of partes) {
    if (!p.mask || p.slot === 'fondo' || p.noApoya || /bufanda|trenza|colaFaja/.test(p.nombre)) continue;
    const c = p.mask.caja();
    if (c) b = Math.max(b, c[3] + (p.contorno ? 1 : 0)); // exclusivo; el contorno suma una fila
  }
  return b;
};

/**
 * Coloca el personaje en el suelo. `oy` entero deja la fila inferior del cuerpo (no las cintas) en y = ancla.y y,
 * salvo `char.sinPlantar` (solo para demostrar B-007), cada pie declarado apoyado se lleva tambien al suelo.
 * Devuelve { oy, aj } para pasar a juntas/renderizarFrame.
 */
export function apoyar(char, pose) {
  const plantar = !char.sinPlantar;
  const aj = plantar ? { A: 0, B: 0 } : null;
  const pies = plantar ? apoyosDe(pose) : '';
  const suelo = CELDA.ancla[1] + 1; // limite exclusivo de la fila inferior
  let oy = 0;
  for (let it = 0; it < 24; it++) {
    const J = juntas(char, pose, oy, aj);
    const b = ultimaFilaCuerpo(construirPartes(char, pose, J));
    const falta = suelo - b;
    const huecos = [...pies].map((l) => {
      const leg = l === 'A' ? J.legA : J.legB;
      return [l, suelo - (leg.pieMask.caja()[3] + 1), leg.corto || 0];
    });
    // tolerancia de 2 px: algunas piezas (espinilla) sobresalen 1 px bajo la suela; corregir de mas levanta la cadera
    if (falta === 0 && huecos.every(([, g]) => g <= 2)) return { oy: oy - (pose.lift || 0), aj };
    oy += falta;
    for (const [l, g, corto] of huecos) {
      const resto = g - falta;
      if (resto > 2 || resto < 0) aj[l] += resto;
      // la pierna no llega: se baja la cadera y se flexiona la otra
      if (resto > 0 && corto > 0.5) {
        const c = Math.ceil(corto);
        oy += c;
        aj.A -= c; aj.B -= c;
      }
    }
  }
  if (!plantar) throw new Error('apoyar: no converge');
  const J = juntas(char, pose, oy, aj);
  const b = ultimaFilaCuerpo(construirPartes(char, pose, J));
  return { oy: oy + suelo - b - (pose.lift || 0), aj }; // el validador informa el pie que no llegue
}

const REDONDEA = (v) => Math.round(v);
const caja = (x0, y0, x1, y1) => {
  const ax = Math.floor(x0 - CELDA.ancla[0]), ay = Math.floor(y0 - CELDA.ancla[1]);
  return [ax, ay, Math.ceil(x1 - CELDA.ancla[0]) - ax, Math.ceil(y1 - CELDA.ancla[1]) - ay];
};
const cajaMask = (m) => { const c = m.caja(); return c ? caja(...c) : null; };
const cajaPuntos = (pts, pad) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return caja(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad);
};

/** Mascara completa de la extremidad que golpea (D-024), o null si el golpe es con el cuerpo. */
function extremidad(J, h) {
  if (h === 'puñoA') return J.armA.masc;
  if (h === 'puñoB') return J.armB.masc;
  if (h === 'pieA') return unir(J.mascaras.legA, J.legA.pieMask);
  if (h === 'pieB') return unir(J.mascaras.legB, J.legB.pieMask);
  if (h === 'rodillaA') return unir(J.mascaras.legA, J.legA.pieMask);
  if (h === 'arma') return unir(J.armA.masc, J.arma.masc);
  return null;
}

/** Cajas (relativas al ancla, mirando a la derecha) derivadas del esqueleto: D-003 y D-024. */
export function calcularCajas(char, pose, J) {
  const d = char.dims;
  const hurt = [];
  hurt.push(cajaMask(J.mascaras.cabeza));
  hurt.push(cajaMask(J.mascaras.torso));
  const maxA = Math.max(J.legA.A[1], J.legB.A[1]);
  const piernas = [J.legA, J.legB].filter((l) => l.A[1] >= maxA - 14);
  const ms = piernas.map((l) => unir(l === J.legA ? J.mascaras.legA : J.mascaras.legB, l.pieMask));
  const cp = unir(...ms).caja();
  hurt.push(caja(...cp));
  // caja de empuje: ancho limitado alrededor de la cadera
  const bx0 = Math.min(...hurt.map((b) => b[0])), bx1 = Math.max(...hurt.map((b) => b[0] + b[2]));
  const by0 = Math.min(hurt[1][1], hurt[2][1]);
  const cx = Math.round(J.H[0] - CELDA.ancla[0]);
  const ancho = Math.min(bx1 - bx0, d.pushAncho ?? 24);
  const push = [cx - Math.floor(ancho / 2), by0, ancho, 0 - by0];
  let hit = null;
  const pad = d.hitPad;
  if (pose.hit) {
    const lista = Array.isArray(pose.hit) ? pose.hit : [pose.hit];
    const pts = [];
    for (const h of lista) {
      if (h === 'puñoA') pts.push(J.armA.E, J.armA.F);
      else if (h === 'puñoB') pts.push(J.armB.E, J.armB.F);
      else if (h === 'pieA' || h === 'pieB') {
        const leg = h === 'pieA' ? J.legA : J.legB;
        const c = Math.cos(leg.phi * RAD), s = Math.sin(leg.phi * RAD), punta = d.punta ?? 11;
        pts.push(leg.K, leg.A, [leg.A[0] + c * punta, leg.A[1] + s * punta]);
      } else if (h === 'rodillaA') pts.push(J.legA.H, J.legA.K);
      else if (h === 'arma') pts.push(J.armA.F, J.arma.punta);
      else if (h === 'torso' || h === 'cabeza') {
        // golpe con el cuerpo: mitad delantera del torso o la cabeza entera
        const [x0, y0, x1, y1] = J.mascaras[h].caja();
        pts.push([h === 'torso' ? (x0 + x1) / 2 : x0, y0], [x1, y1]);
      } else throw new Error(`hit desconocido: ${h}`);
    }
    hit = cajaPuntos(pts, pad);
    if (pose.activo) {
      for (const h of lista) {
        const m = extremidad(J, h);
        if (m) hurt.push(cajaMask(m));
      }
    }
  }
  return { hurtboxes: hurt, pushbox: push, hitbox: hit };
}

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const espejarCaja = (b) => (b ? [-b[0] - b[2], b[1], b[2], b[3]] : b);

/** Puntos con nombre (relativos al ancla) donde se pueden colgar efectos. */
export function puntoDe(J, nombre) {
  const p = { ancla: CELDA.ancla, punoA: J.armA.F, punoB: J.armB.F, pieA: J.legA.A, rodillaA: J.legA.K, pecho: J.P(8, 16) }[nombre];
  if (!p) throw new Error(`punto desconocido: ${nombre}`);
  return [Math.round(p[0] - CELDA.ancla[0]), Math.round(p[1] - CELDA.ancla[1])];
}

/** Repinta con `claro` los pixeles de contorno que dan al vacio (no cambia la silueta). */
function aclararBorde(capa, borde, claro) {
  const lista = [];
  const { w, h, data } = capa;
  const vacio = (i, j) => i < 0 || j < 0 || i >= w || j >= h || data[(j * w + i) * 4 + 3] === 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4;
    if (!data[k + 3] || data[k] !== borde[0] || data[k + 1] !== borde[1] || data[k + 2] !== borde[2]) continue;
    if (vacio(i + 1, j) || vacio(i - 1, j) || vacio(i, j + 1) || vacio(i, j - 1)) lista.push(k);
  }
  for (const k of lista) data.set(claro, k);
}

/**
 * Renderiza un frame. Devuelve { celda: Uint8Array RGBA 160x128, cajas, J, cara:{pintados,visibles} } o lanza Error
 * si algun pixel opaco cae a menos de `margen` px del borde de la celda (nunca recorta).
 */
export function renderizarFrame(char, pose, { suelo, vel, fase, etiqueta = '' } = {}) {
  const { oy, aj } = suelo ?? apoyar(char, pose);
  const J = juntas(char, pose, oy, aj);
  const partes = construirPartes(char, pose, J, { vel, fase });
  const P = 48; // holgura de trabajo alrededor de la celda para detectar salidas
  const capa = new Capa(CELDA.w + 2 * P, CELDA.h + 2 * P, P, P);
  const pintados = dibujarPartes(capa, partes, J, char);
  const visibles = pintados.filter(([x, y, c]) => {
    const k = ((y + capa.oy) * capa.w + (x + capa.ox)) * 4;
    return capa.data[k] === c[0] && capa.data[k + 1] === c[1] && capa.data[k + 2] === c[2];
  }).length;
  if (char.bordeExterior) aclararBorde(capa, char.paleta.contorno, char.bordeExterior);
  const m = CELDA.margen;
  const fuera = [];
  for (let y = -P; y < CELDA.h + P; y++) {
    for (let x = -P; x < CELDA.w + P; x++) {
      if (capa.alfa(x, y) === 0) continue;
      if (x < m || y < m || x >= CELDA.w - m || y >= CELDA.h - m) fuera.push([x, y]);
    }
  }
  if (fuera.length) {
    const xs = fuera.map((p) => p[0]), ys = fuera.map((p) => p[1]);
    const msg = (`Pose fuera del margen de ${m}px de la celda ${CELDA.w}x${CELDA.h} (${etiqueta}): ${fuera.length} pixeles opacos, ` +
      `x ${Math.min(...xs)}..${Math.max(...xs)}, y ${Math.min(...ys)}..${Math.max(...ys)}`);
    if (process.env.RUDOS_PREVIEW) console.warn('AVISO (solo vista previa):', msg);
    else throw new Error(msg);
  }
  const celda = new Uint8Array(CELDA.w * CELDA.h * 4);
  for (let y = 0; y < CELDA.h; y++) {
    for (let x = 0; x < CELDA.w; x++) {
      // `espejo`: el personaje mira hacia atras (giro); `disolver`: trama ordenada (desaparicion)
      const sx = pose.espejo ? CELDA.w - 1 - x : x;
      if (pose.disolver && BAYER[y & 3][x & 3] < pose.disolver * 16) continue;
      const k = ((y + P) * capa.w + (sx + P)) * 4;
      celda.set(capa.data.subarray(k, k + 4), (y * CELDA.w + x) * 4);
    }
  }
  const cajas = calcularCajas(char, pose, J);
  const apoyados = apoyosDe(pose);
  const pies = {};
  for (const [lado, leg] of [['A', J.legA], ['B', J.legB]]) {
    const [x0, y0, x1, y1] = leg.pieMask.caja();
    const c = caja(x0 - 1, y0 - 1, x1 + 1, y1 + 1); // incluye el contorno
    pies[lado] = { apoyado: apoyados.includes(lado), caja: pose.espejo ? espejarCaja(c) : c };
  }
  if (pose.espejo) {
    cajas.hurtboxes = cajas.hurtboxes.map(espejarCaja);
    cajas.pushbox = espejarCaja(cajas.pushbox);
    cajas.hitbox = espejarCaja(cajas.hitbox);
  }
  return { celda, cajas, pies, J, cara: { pintados: pintados.length, visibles } };
}
