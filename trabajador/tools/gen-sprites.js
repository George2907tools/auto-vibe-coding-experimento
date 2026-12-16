// Generador determinista de sprites: un esqueleto paramétrico + un archivo por personaje
// en tools/personajes/<id>.js (formato en tools/personajes/LEEME.md).
// Uso: node tools/gen-sprites.js                                  (escribe assets/sprites)
//      node tools/gen-sprites.js --solo <id> --previa <ruta.png>  (solo vista previa, no toca assets)
//
// Convención de pies: el ancla (64,104) es la línea del suelo; en las poses de suelo el píxel
// opaco más bajo (contorno incluido) está en la fila 103 del cuadro. Las animaciones con
// `aire: true` (saltar, ataque_aereo) no se ajustan al suelo.
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { codificarPNG } from './lib/png.js';
import { Grupo, Lienzo, material, oscurecer, CONTORNO, ACCESORIOS, EFECTOS } from './lib/dibujo.js';
import { crearAnimaciones } from './lib/poses.js';

export const CUADRO = { ancho: 128, alto: 112 };
export const ANCLA = { x: 64, y: 104 };
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAD = Math.PI / 180;

const suma = (a, b) => [a[0] + b[0], a[1] + b[1]];
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** IK de dos huesos. `pref` indica hacia dónde se dobla la articulación. */
function ik(a, destino, l1, l2, pref) {
  let dx = destino[0] - a[0], dy = destino[1] - a[1];
  const d = Math.hypot(dx, dy) || 0.001;
  const dc = limitar(d, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.01);
  dx /= d; dy /= d;
  const x = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const lado = -dy * pref[0] + dx * pref[1] >= 0 ? 1 : -1;
  return {
    codo: [a[0] + dx * x - dy * h * lado, a[1] + dy * x + dx * h * lado],
    fin: [a[0] + dx * dc, a[1] + dy * dc],
  };
}

function materiales(def) {
  const m = {};
  for (const [k, v] of Object.entries(def.paleta)) m[k] = material(v);
  return m;
}

function esqueleto(def, pose) {
  const md = def.medidas;
  const pierna = md.muslo + md.espinilla;
  const brazo = md.brazo + md.antebrazo;
  const suelo = ANCLA.y - 1 - md.bota;
  const inc = pose.inc * RAD;
  const eje = [Math.sin(inc), -Math.cos(inc)]; // cadera -> pecho
  const lado = [Math.cos(inc), Math.sin(inc)]; // hacia el frente del torso
  const tumbado = Math.abs(pose.inc) > 60;
  const cadera = [ANCLA.x + pose.cad[0], suelo - Math.max(pose.cad[1] * pierna, md.cintura - md.bota) + (pose.resp ?? 0)];
  const pecho = suma(cadera, [eje[0] * md.torso, eje[1] * md.torso]);
  const enTorso = (t, u) => [cadera[0] + eje[0] * md.torso * t + lado[0] * u, cadera[1] + eje[1] * md.torso * t + lado[1] * u];

  const extremidadPierna = (delante, tobillo) => {
    const raiz = suma(cadera, [delante ? md.cadera : -md.cadera, 0]);
    const destino = [
      limitar(ANCLA.x + tobillo[0] * pierna, md.bota + 3, CUADRO.ancho - md.pie - md.bota - 3),
      suelo - tobillo[1] * pierna,
    ];
    const r = ik(raiz, destino, md.muslo, md.espinilla, tumbado ? [0, -1] : [1, -0.6]);
    const sx = r.fin[0] - r.codo[0], sy = r.fin[1] - r.codo[1], l = Math.hypot(sx, sy) || 1;
    // En apoyo el pie va plano; en el aire sigue a la espinilla.
    let punta = tobillo[1] <= 0.03 ? [1, 0] : [sy / l, -sx / l];
    if (tumbado && tobillo[1] <= 0.03) punta = [0.25, -0.97];
    return { raiz, rodilla: r.codo, tobillo: r.fin, punta };
  };
  const extremidadBrazo = (delante, mano) => {
    const raiz = enTorso(md.alturaHombro ?? 0.9, delante ? md.hombro : -md.hombro);
    // Personajes de cabeza hundida bajan la guardia para que se vea la cara.
    const enGuardia = mano[0] >= 0.3 && mano[0] <= 0.65 && mano[1] > -0.15 && mano[1] < 0.2;
    if (enGuardia) mano = [mano[0], mano[1] + (md.bajaGuardia ?? 0)];
    const destino = [
      limitar(raiz[0] + mano[0] * brazo, md.puno + 3, CUADRO.ancho - md.puno - 4),
      limitar(raiz[1] + mano[1] * brazo, md.puno + 3, ANCLA.y - 2 - md.puno),
    ];
    const pref = mano[1] < -0.6 ? [1, 0.2] : [-0.5, 1];
    const r = ik(raiz, destino, md.brazo, md.antebrazo, pref);
    return { raiz, codo: r.codo, mano: r.fin };
  };

  const angCabeza = (pose.inc * (tumbado ? 1 : 0.45) + pose.cab) * RAD;
  const cuello = enTorso(1, md.cabezaAdelante ?? 1.5);
  const ejeCab = [Math.sin(angCabeza), -Math.cos(angCabeza)];
  const centro = suma(cuello, [ejeCab[0] * (md.cuello + md.cabezaAlto * 0.75), ejeCab[1] * (md.cuello + md.cabezaAlto * 0.75)]);
  centro[0] = limitar(centro[0], md.cabezaAncho + 6, CUADRO.ancho - md.cabezaAncho - 6);
  centro[1] = limitar(centro[1], md.cabezaAlto + 5, ANCLA.y - 2 - md.cabezaAncho);

  return {
    cadera, pecho, eje, lado, enTorso, inc, tumbado, pose, md,
    cabeza: {
      centro, cuello, ang: angCabeza,
      // coordenadas locales de cabeza: u hacia la cara, v hacia abajo
      en: (u, v) => [
        centro[0] + u * Math.cos(angCabeza) - v * Math.sin(angCabeza),
        centro[1] + u * Math.sin(angCabeza) + v * Math.cos(angCabeza),
      ],
    },
    piernaF: extremidadPierna(true, pose.pf),
    piernaT: extremidadPierna(false, pose.pt),
    brazoF: extremidadBrazo(true, pose.mf),
    brazoT: extremidadBrazo(false, pose.mt),
  };
}

function dibujarPierna(g, def, m, e, pierna) {
  const md = def.medidas;
  const ancho = def.accesorios?.pantalonAncho;
  const tela = m[ancho?.color ?? 'pantalon'];
  const extra = ancho ? ancho.extra ?? 3 : 0;
  g.capsula(pierna.raiz, pierna.rodilla, md.grosorMuslo + extra * 0.4, md.grosorRodilla + extra, tela);
  g.capsula(pierna.rodilla, ancho ? mezcla(pierna.rodilla, pierna.tobillo, 0.72) : pierna.tobillo, md.grosorRodilla + extra, md.grosorTobillo + extra * 0.8, tela);
  // bota: caña + pie
  const cana = mezcla(pierna.tobillo, pierna.rodilla, 0.34);
  g.capsula(cana, pierna.tobillo, md.bota + 0.4, md.bota, m.bota);
  const punta = suma(pierna.tobillo, [pierna.punta[0] * md.pie, pierna.punta[1] * md.pie]);
  g.capsula(pierna.tobillo, punta, md.bota, md.bota - 0.7, m.bota);
  def.pintar?.pierna?.(g, { e, m, pierna });
}

function dibujarBrazo(g, def, m, e, brazo) {
  const md = def.medidas;
  const manga = def.manga === 'larga' || def.manga === 'corta' ? m.ropa : m.piel;
  const antebrazo = def.manga === 'larga' ? m.ropa : m.piel;
  g.capsula(brazo.raiz, brazo.codo, md.grosorHombro, md.grosorCodo, manga);
  g.capsula(brazo.codo, brazo.mano, md.grosorCodo, md.grosorMuneca, antebrazo);
  g.capsula(mezcla(brazo.codo, brazo.mano, 0.62), brazo.mano, md.grosorMuneca + 0.6, md.grosorMuneca + 0.6, m.guante);
  g.elipse(brazo.mano, md.puno, md.puno, 0, m.guante);
  def.pintar?.brazo?.(g, { e, m, brazo });
}

function dibujarTorso(g, def, m, e) {
  const md = def.medidas;
  g.elipse(e.cadera, md.cintura + 1, md.cintura * 0.85, e.inc, m.pantalon);
  g.capsula(e.enTorso(0.14, 0), e.enTorso(0.74, 0.5), md.cintura, md.pecho, m.ropa);
  g.capsula(e.enTorso(0.82, -md.hombro + 1), e.enTorso(0.82, md.hombro - 1), md.pecho * 0.62, md.pecho * 0.62, m.ropa);
  // cinturón
  g.capsula(e.enTorso(0.12, -md.cintura + 1.5), e.enTorso(0.12, md.cintura - 1.5), 2, 2, m.detalle);
  g.capsula(e.enTorso(0.9, 1), e.cabeza.en(0, md.cabezaAlto * 0.6), md.grosorCuello, md.grosorCuello, m.piel);
  def.pintar?.torso?.(g, { e, m });
}

function dibujarCara(g, def, m, e) {
  const md = def.medidas, c = e.cabeza, rx = md.cabezaAncho, ry = md.cabezaAlto;
  const tinta = CONTORNO, blanco = [250, 248, 240];
  g.elipse(c.centro, rx, ry, c.ang, m.piel);
  g.capsula(c.en(rx * 0.75, 0.5), c.en(rx + 0.6, 1.8), 1.6, 1.4, m.piel); // nariz
  g.elipse(c.en(-rx * 0.25, 0.8), 2, 2.6, c.ang, m.piel); // oreja
  const ex = rx * 0.45, cara = e.pose.cara;
  if (cara === 'ko' || cara === 'dolor') {
    g.linea(c.en(ex - 1.5, -2), c.en(ex + 1.5, 0.5), tinta);
    if (cara === 'ko') g.linea(c.en(ex - 1.5, 0.5), c.en(ex + 1.5, -2), tinta);
  } else if (cara === 'feliz') {
    g.linea(c.en(ex - 1.5, -0.5), c.en(ex, -2), tinta);
    g.linea(c.en(ex, -2), c.en(ex + 1.5, -0.5), tinta);
  } else {
    for (let v = -2; v <= 0; v++) {
      g.punto(c.en(ex - 0.8, v), blanco);
      g.punto(c.en(ex + 0.4, v), v < 0 ? tinta : blanco);
      g.punto(c.en(ex + 1.4, v), tinta);
    }
  }
  g.linea(c.en(ex - 2, -3.6 - (cara === 'dolor' ? 1 : 0)), c.en(ex + 2.4, cara === 'grito' ? -2.6 : -3.6), tinta); // ceja
  const boca = ry * 0.55;
  if (cara === 'grito' || cara === 'dolor') {
    for (let u = 0; u < 3; u++) for (let v = 0; v < 2; v++) g.punto(c.en(rx * 0.25 + u, boca + v), [96, 28, 40]);
  } else {
    g.linea(c.en(rx * 0.2, boca), c.en(rx * 0.65, cara === 'feliz' ? boca - 1 : boca), tinta);
  }
}

function dibujarEfecto(lienzo, def, e) {
  const nivel = e.pose.fx;
  if (!nivel) return;
  const tipo = e.pose.efecto ?? def.efectoEspecial ?? 'orbe';
  if (!EFECTOS[tipo]) throw new Error(`${def.id}: efecto desconocido ${tipo}`);
  const mat = material(def.paleta.efecto);
  const g = new Grupo(CUADRO.ancho, CUADRO.alto);
  EFECTOS[tipo](g, { e, mat, nivel });
  lienzo.componer(g, mat[0]);
}

function dibujarAccesorios(grupo, def, m, e, capa) {
  for (const [nombre, op] of Object.entries(def.accesorios ?? {})) {
    const acc = ACCESORIOS[nombre];
    if (!acc) throw new Error(`${def.id}: accesorio desconocido ${nombre}`);
    if (acc.capa === capa && acc.pintar) grupo((g) => acc.pintar(g, e, m[op.color ?? 'detalle'], op));
  }
}

/** Devuelve el RGBA de un cuadro (CUADRO.ancho x CUADRO.alto). */
export function dibujarCuadro(def, pose, aire = false) {
  const m = materiales(def);
  const atras = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, oscurecer(v)]));
  const e = esqueleto(def, pose);
  const lienzo = new Lienzo(CUADRO.ancho, CUADRO.alto);
  const grupo = (fn) => {
    const g = new Grupo(CUADRO.ancho, CUADRO.alto);
    fn(g);
    lienzo.componer(g);
  };
  dibujarAccesorios(grupo, def, m, e, 'fondo');
  grupo((g) => dibujarBrazo(g, def, atras, e, e.brazoT));
  grupo((g) => dibujarPierna(g, def, atras, e, e.piernaT));
  if (def.pintar?.detras) grupo((g) => def.pintar.detras(g, { e, m }));
  grupo((g) => dibujarTorso(g, def, m, e));
  grupo((g) => dibujarPierna(g, def, m, e, e.piernaF));
  grupo((g) => dibujarCara(g, def, m, e));
  if (def.pintar?.cabeza) grupo((g) => def.pintar.cabeza(g, { e, m }));
  dibujarAccesorios(grupo, def, m, e, 'cabeza');
  grupo((g) => dibujarBrazo(g, def, m, e, e.brazoF));
  dibujarEfecto(lienzo, def, e);
  return aire ? lienzo.rgba : apoyar(lienzo.rgba);
}

/** Desplaza en vertical para que el píxel más bajo quede en la fila 103. */
function apoyar(rgba) {
  const fila = CUADRO.ancho * 4;
  let bajo = CUADRO.alto - 1;
  while (bajo > 0 && !rgba.subarray(bajo * fila, (bajo + 1) * fila).some((v) => v)) bajo--;
  const dy = ANCLA.y - 1 - bajo;
  if (!dy) return rgba;
  const out = new Uint8Array(rgba.length);
  for (let y = 0; y < CUADRO.alto; y++) {
    const o = y - dy;
    if (o >= 0 && o < CUADRO.alto) out.set(rgba.subarray(o * fila, (o + 1) * fila), y * fila);
  }
  return out;
}

const DIR_PERSONAJES = path.join(RAIZ, 'tools', 'personajes');
const cargar = async (id) => (await import(pathToFileURL(path.join(DIR_PERSONAJES, `${id}.js`)).href)).default;

export async function cargarPersonajes() {
  const defs = [];
  for (const f of readdirSync(DIR_PERSONAJES).filter((n) => n.endsWith('.js')).sort()) {
    defs.push(await cargar(f.slice(0, -3)));
  }
  return defs.sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
}

export function generarHoja(def) {
  const ANIMACIONES = crearAnimaciones(def);
  const columnas = Math.max(...ANIMACIONES.map((a) => a.poses.length));
  const ancho = columnas * CUADRO.ancho, alto = ANIMACIONES.length * CUADRO.alto;
  const rgba = new Uint8Array(ancho * alto * 4);
  const animaciones = {};
  ANIMACIONES.forEach((anim, fila) => {
    anim.poses.forEach((pose, col) => {
      const cuadro = dibujarCuadro(def, pose, anim.aire);
      for (let y = 0; y < CUADRO.alto; y++) {
        rgba.set(cuadro.subarray(y * CUADRO.ancho * 4, (y + 1) * CUADRO.ancho * 4),
          ((fila * CUADRO.alto + y) * ancho + col * CUADRO.ancho) * 4);
      }
    });
    animaciones[anim.nombre] = { fila, cuadros: anim.poses.length, duracion: anim.duracion, bucle: anim.bucle };
  });
  return { ancho, alto, rgba, animaciones };
}

async function generar(destino = path.join(RAIZ, 'assets', 'sprites')) {
  mkdirSync(destino, { recursive: true });
  const manifest = { version: 1, cuadro: CUADRO, ancla: ANCLA, personajes: {} };
  for (const def of await cargarPersonajes()) {
    const hoja = generarHoja(def);
    writeFileSync(path.join(destino, `${def.id}.png`), codificarPNG(hoja.ancho, hoja.alto, hoja.rgba));
    manifest.personajes[def.id] = { hoja: `${def.id}.png`, animaciones: hoja.animaciones };
  }
  writeFileSync(path.join(destino, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
  return manifest;
}

/** Vista previa rotulada ×2 de un solo personaje; importa únicamente su archivo. */
export async function previa(id, ruta) {
  const { muestrario } = await import('./gen-muestrario.js');
  const def = await cargar(id);
  const hoja = generarHoja(def);
  const l = muestrario(hoja, hoja.animaciones, CUADRO, ANCLA);
  mkdirSync(path.dirname(path.resolve(ruta)), { recursive: true });
  writeFileSync(ruta, codificarPNG(l.ancho, l.alto, l.rgba));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? undefined : process.argv[i + 1]; };
  const id = arg('--solo'), ruta = arg('--previa');
  if (process.argv.length > 2) {
    if (!id || !ruta) throw new Error('Uso: node tools/gen-sprites.js --solo <id> --previa <ruta.png>');
    await previa(id, ruta);
    console.log(`Vista previa de ${id}: ${ruta}`);
  } else {
    const m = await generar();
    console.log(`Generados: ${Object.keys(m.personajes).join(', ')}`);
  }
}
