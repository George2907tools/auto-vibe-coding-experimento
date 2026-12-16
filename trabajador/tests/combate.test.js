import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ANIMACIONES, ANCHO_ESCENARIO, SUELO, ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA,
  DISTANCIA_MAXIMA, ENERGIA_MAXIMA,
} from '../src/core/constantes.js';
import { crearPelea, pasoPelea } from '../src/core/pelea.js';
import { hurtbox, cajaEmpuje, seSolapan, cajaMundo } from '../src/core/cajas.js';
import { calcularDanio, hitbox } from '../src/core/combate.js';
import { crearRng, enteroAleatorio } from '../src/core/rng.js';
import { MOVIMIENTOS, COMUNES, duracionTotal } from '../src/data/movimientos.js';
import { PERSONAJES, obtenerPersonaje } from '../src/data/personajes.js';
import { decodificarPNG } from '../tools/lib/png.js';

const IDS = PERSONAJES.map((p) => p.id);
const ATAQUES = Object.keys(COMUNES);
const manifest = JSON.parse(readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));

/** Pelea con los cuerpos pegados (o a `extra` px más), p1 a la izquierda. */
function frente(p1 = 'brasa', p2 = 'tundra', { extra = 0, x } = {}) {
  const e = crearPelea({ p1, p2, semilla: 3 });
  const [a, b] = e.luchadores;
  const d = (obtenerPersonaje(p1).cuerpo.ancho + obtenerPersonaje(p2).cuerpo.ancho) / 2 + extra;
  a.x = x ?? 450;
  b.x = a.x + d;
  return e;
}
const paso = (e, p1 = 0, p2 = 0) => pasoPelea(e, { p1, p2 });
function correr(e, n, f = () => [0, 0]) {
  const eventos = [];
  for (let t = 0; t < n; t++) eventos.push(...paso(e, ...f(t, e, eventos)));
  return eventos;
}
const golpes = (eventos) => eventos.filter((v) => v.tipo === 'golpe');
const bloqueos = (eventos) => eventos.filter((v) => v.tipo === 'bloqueo');
const BOTON = {
  golpe: GOLPE, patada: PATADA, golpe_agachado: ABAJO | GOLPE, patada_agachada: ABAJO | PATADA,
};

test('fases de cada ataque = duración de su animación (manifest y constantes)', () => {
  for (const id of IDS) {
    for (const mov of ATAQUES) {
      const m = MOVIMIENTOS[id][mov];
      const suma = manifest.personajes[id].animaciones[mov].duracion.reduce((s, d) => s + d, 0);
      assert.equal(duracionTotal(m), suma, `${id}.${mov}`);
    }
  }
  for (const [anim, { duracion, bucle }] of Object.entries(ANIMACIONES)) {
    assert.deepEqual(manifest.personajes.brasa.animaciones[anim].duracion, duracion, anim);
    assert.equal(manifest.personajes.brasa.animaciones[anim].bucle, bucle, anim);
  }
});

test('cada hitbox solapa píxeles del cuadro de impacto y no se adelanta al dibujo', () => {
  const { ancho: cw, alto: ch } = manifest.cuadro;
  const { x: ax, y: ay } = manifest.ancla;
  for (const id of IDS) {
    const hoja = decodificarPNG(readFileSync(new URL(
      `../assets/sprites/${manifest.personajes[id].hoja}`, import.meta.url)));
    for (const mov of ATAQUES) {
      const { fila } = manifest.personajes[id].animaciones[mov];
      const [x, y, w, h] = MOVIMIENTOS[id][mov].cajas.golpe[0];
      let opacos = 0;
      let borde = -Infinity;
      for (let py = 0; py < ch; py++) {
        for (let px = 0; px < cw; px++) {
          if (hoja.rgba[((fila * ch + py) * hoja.ancho + cw + px) * 4 + 3] < 128) continue;
          const rx = px - ax;
          const ry = py - ay;
          if (ry >= y && ry < y + h) borde = Math.max(borde, rx + 1);
          if (rx >= x && rx < x + w && ry >= y && ry < y + h) opacos++;
        }
      }
      assert.ok(opacos >= 30, `${id}.${mov}: ${opacos} píxeles`);
      assert.ok(x + w - borde <= 6, `${id}.${mov}: se adelanta ${x + w - borde} px`);
    }
  }
});

test('matriz 8x8: los ataques desde el suelo conectan a distancia de contacto, con ambos jugadores', () => {
  const suelo = Object.keys(BOTON);
  const filas = [`atacante\\rival  ${IDS.map((i) => i.slice(0, 6).padEnd(7)).join('')}`
    + `  (orden por celda: ${suelo.join(', ')}; X = conecta)`];
  const fallos = [];
  for (const a of IDS) {
    let fila = a.padEnd(16);
    for (const b of IDS) {
      let celda = '';
      for (const mov of suelo) {
        let ok = true;
        for (const j of [0, 1]) {
          const e = j === 0 ? frente(a, b) : frente(b, a);
          const bits = [0, 0];
          bits[j] = BOTON[mov];
          const ev = golpes(correr(e, 30, () => bits));
          ok &&= ev.length === 1 && ev[0].atacante === j && ev[0].ataque === mov;
        }
        celda += ok ? 'X' : '.';
        if (!ok) fallos.push(`${a} ${mov} ${b}`);
      }
      fila += celda.padEnd(7);
    }
    filas.push(fila);
  }
  console.log(filas.join('\n'));
  assert.deepEqual(fallos, []);
});

test('la hitbox solo está activa en sus ticks y un ataque impacta una vez', () => {
  for (const mov of Object.keys(BOTON)) {
    const e = frente('brasa', 'tundra', { extra: 200 });
    const m = MOVIMIENTOS.brasa[mov];
    const activos = [];
    for (let t = 0; t < duracionTotal(m) + 3; t++) {
      paso(e, t === 0 ? BOTON[mov] : 0);
      if (hitbox(e.luchadores[0])) activos.push(t);
    }
    assert.deepEqual(activos, Array.from({ length: m.activo }, (_, i) => m.arranque + i), mov);
    assert.equal(e.luchadores[0].ataque, null);
  }
});

test('se ataca al pulsar, no al mantener; el búfer encadena un golpe tras otro', () => {
  const e = frente('brasa', 'tundra', { extra: 200 });
  const ev = correr(e, 100, () => [GOLPE, 0]);
  assert.equal(ev.filter((v) => v.tipo === 'ataque').length, 1);
  const f = frente('brasa', 'tundra', { extra: 200 });
  const ev2 = correr(f, 60, (t) => [t === 0 || t === 9 ? GOLPE : 0, 0]);
  assert.equal(ev2.filter((v) => v.tipo === 'ataque').length, 2);
});

test('ataque aéreo: alto, uno por salto, se corta al aterrizar', () => {
  for (const id of IDS) {
    let conectado = false;
    for (let espera = 1; espera < 60 && !conectado; espera++) {
      const e = frente(id, 'brasa', { extra: 10 });
      const ev = correr(e, 90, (t) => [t === 0 ? ARRIBA : t === espera ? PATADA : 0, 0]);
      conectado = golpes(ev).some((v) => v.ataque === 'ataque_aereo');
    }
    assert.ok(conectado, id);
  }
  const e = frente('marea', 'brasa', { extra: 250 });
  const ev = correr(e, 90, (t) => [t === 0 ? ARRIBA : t % 4 === 2 && t < 45 ? GOLPE : 0, 0]);
  assert.equal(ev.filter((v) => v.tipo === 'ataque').length, 1);
  assert.equal(e.luchadores[0].ataque, null);
  assert.equal(e.luchadores[0].estado, 'reposo');
});

test('bloqueo según la altura: pie detiene altos, agachado detiene bajos', () => {
  for (const j of [0, 1]) {
    for (const mov of Object.keys(BOTON)) {
      for (const agachado of [false, true]) {
        const e = frente('brasa', 'brasa');
        const d = 1 - j;
        const atras = d === 1 ? DER : IZQ;
        const bits = [0, 0];
        bits[j] = BOTON[mov];
        bits[d] = atras | (agachado ? ABAJO : 0);
        const ev = correr(e, 7, () => bits); // hasta el impacto
        ev.push(...correr(e, 4, () => bits));
        const debe = (MOVIMIENTOS.brasa[mov].altura === 'bajo') === agachado;
        assert.equal(bloqueos(ev).length, debe ? 1 : 0, `${mov} agachado=${agachado} j=${j}`);
        assert.equal(golpes(ev).length, debe ? 0 : 1, `${mov} agachado=${agachado} j=${j}`);
        if (debe) {
          assert.equal(e.luchadores[d].vida, e.luchadores[d].vidaMaxima);
          assert.equal(e.luchadores[d].estado, agachado ? 'bloqueo_agachado' : 'bloqueo_pie');
          assert.equal(e.luchadores[j].combo, 0);
        }
      }
    }
  }
});

test('caminar hacia atrás sigue funcionando sin amenaza; con ataque cerca se pone en guardia', () => {
  const e = frente('brasa', 'brasa', { extra: 60 });
  const x = e.luchadores[1].x;
  correr(e, 10, () => [0, DER]);
  assert.ok(e.luchadores[1].x > x);
  assert.equal(e.luchadores[1].estado, 'caminar');
  correr(e, 3, (t) => [t === 0 ? GOLPE : 0, DER]);
  assert.equal(e.luchadores[1].estado, 'bloqueo_pie');
  correr(e, 30, () => [0, DER]);
  assert.equal(e.luchadores[1].estado, 'caminar');
});

test('no se bloquea atacando ni en el aire; el golpeado en el aire cae y se levanta', () => {
  const e = frente('brasa', 'brasa');
  const ev = correr(e, 20, (t) => [t === 0 ? GOLPE : 0, t === 0 ? DER | PATADA : DER]);
  assert.equal(bloqueos(ev).length, 0);
  assert.equal(golpes(ev)[0].defensor, 1);

  const f = frente('brasa', 'brasa');
  f.luchadores[1].enSuelo = false;
  f.luchadores[1].estado = 'saltar';
  f.luchadores[1].y = SUELO - 20;
  f.luchadores[1].vy = -3;
  const ev2 = correr(f, 8, (t) => [t === 0 ? GOLPE : 0, DER]);
  assert.equal(golpes(ev2).length, 1);
  assert.equal(f.luchadores[1].estado, 'caer');
  correr(f, 100);
  assert.equal(f.luchadores[1].y, SUELO);
  assert.equal(f.luchadores[1].enSuelo, true);
  assert.equal(f.luchadores[1].estado, 'reposo');
});

test('daño con fuerza, defensa y escalado; vida nunca negativa; energía con tope', () => {
  assert.equal(calcularDanio(40, 'brasa', 'brasa', 1), 40);
  assert.equal(calcularDanio(70, 'tundra', 'voltio', 1), Math.round(70 * 1.25 / 0.85));
  assert.equal(calcularDanio(100, 'brasa', 'brasa', 2), 100);
  assert.equal(calcularDanio(100, 'brasa', 'brasa', 3), 80);
  assert.equal(calcularDanio(100, 'brasa', 'brasa', 9), 70);
  const e = frente('brasa', 'brasa');
  e.luchadores[1].vida = 5;
  e.luchadores[0].energia = 98;
  correr(e, 60, (t) => [t === 0 ? GOLPE : 0, 0]);
  assert.equal(e.luchadores[1].vida, 0);
  assert.equal(e.luchadores[0].energia, ENERGIA_MAXIMA);
  assert.equal(e.luchadores[1].energia, COMUNES.golpe.energiaAlRecibir);
  assert.equal(e.luchadores[1].estado, 'caer');
});

test('aturdimiento distinto al recibir y al bloquear; el retroceso decae y se detiene', () => {
  const libreEn = (guardia) => {
    const e = frente('brasa', 'brasa');
    let t = 0;
    let impacto = null;
    for (; t < 80; t++) {
      const ev = paso(e, t === 0 ? GOLPE : 0, guardia ? DER : 0);
      if (ev.some((v) => v.tipo === 'golpe' || v.tipo === 'bloqueo')) impacto = t;
      else if (impacto !== null && e.luchadores[1].aturdimiento === 0) break;
    }
    correr(e, 30);
    assert.equal(e.luchadores[1].empuje, 0);
    return t - impacto;
  };
  assert.equal(libreEn(false), COMUNES.golpe.aturdimiento);
  assert.equal(libreEn(true), COMUNES.golpe.aturdimientoBloqueo);
});

test('contra la pared el retroceso pasa al atacante', () => {
  for (const j of [0, 1]) {
    const e = frente('brasa', 'brasa');
    const [a, b] = e.luchadores;
    if (j === 0) { b.x = ANCHO_ESCENARIO - 21; a.x = b.x - 42; }
    else { a.x = 21; b.x = 63; }
    const atk = e.luchadores[j];
    const def = e.luchadores[1 - j];
    const x = atk.x;
    const xd = def.x;
    correr(e, 40, (t) => (j === 0 ? [t === 0 ? PATADA : 0, 0] : [0, t === 0 ? PATADA : 0]));
    assert.equal(def.x, xd);
    assert.ok(Math.abs(atk.x - x) > 10, `${j}: ${atk.x - x}`);
  }
});

/** Atacante: golpe, golpe, patada. El rival mantiene atrás desde el primer impacto. */
function cadena(a, b, retraso) {
  const e = frente(a, b);
  const plan = [GOLPE, GOLPE, PATADA];
  let siguiente = 1;
  let pulsarEn = -1;
  let tocado = false;
  const eventos = [];
  for (let t = 0; t < 90; t++) {
    const p1 = t === 0 ? plan[0] : t === pulsarEn ? plan[siguiente++] : 0;
    const ev = paso(e, p1, tocado ? DER : 0);
    for (const v of ev) {
      if (v.tipo === 'golpe') {
        tocado = true;
        if (siguiente < plan.length) pulsarEn = t + retraso;
      }
    }
    eventos.push(...ev);
  }
  return eventos;
}

test('cadena golpe, golpe, patada verdadera para los 64 cruces y varios ritmos de pulsación', () => {
  for (const a of IDS) {
    for (const b of IDS) {
      for (const retraso of [1, 4, 8]) {
        const ev = cadena(a, b, retraso);
        assert.deepEqual(golpes(ev).map((v) => v.combo), [1, 2, 3], `${a} vs ${b} +${retraso}`);
        assert.equal(bloqueos(ev).length, 0, `${a} vs ${b}`);
      }
    }
  }
});

test('límite de cadena: golpe se repite una vez, máximo 4, patada no cancela', () => {
  const machacar = (botones) => {
    const e = frente('brasa', 'brasa');
    let i = 0;
    const usados = [];
    let inicioCombo = 0;
    for (let t = 0; t < 40; t++) {
      const pulsar = t % 2 === 0;
      const ev = paso(e, pulsar ? botones[Math.min(i, botones.length - 1)] : 0);
      // Solo cuenta la primera cadena: termina cuando empieza un ataque sin cancelar.
      if (usados.length && ev.some((v) => v.tipo === 'ataque') && e.luchadores[0].ataque.cadena === 1) break;
      for (const v of ev) {
        if (v.tipo === 'ataque') { i++; usados.push(v.ataque); }
        if (v.tipo === 'golpe') inicioCombo = Math.max(inicioCombo, v.combo);
      }
    }
    return { usados, inicioCombo };
  };
  assert.deepEqual(machacar([GOLPE]).usados, ['golpe', 'golpe']);
  assert.deepEqual(machacar([PATADA, GOLPE]).usados, ['patada']);
  const largo = machacar([GOLPE, GOLPE, ABAJO | GOLPE, ABAJO | GOLPE, PATADA]);
  assert.equal(largo.usados.length, 4);
  assert.equal(largo.inicioCombo, 4);
});

test('sin combos infinitos: machacando botones nunca pasa de 4 y el rival puede escapar', () => {
  const patrones = [[GOLPE], [ABAJO | GOLPE], [PATADA], [GOLPE, ABAJO | GOLPE], [GOLPE, GOLPE, PATADA]];
  for (const a of IDS) {
    for (const botones of patrones) {
      for (const ritmo of [2, 3, 8, 15]) {
        for (const guardia of [false, true]) {
          const e = frente(a, 'obsidiana', { x: 880 });
          e.luchadores[1].x = ANCHO_ESCENARIO - 30;
          e.luchadores[0].x = e.luchadores[1].x - 30 - obtenerPersonaje(a).cuerpo.ancho / 2;
          let tocado = false;
          const ev = correr(e, 300, (t, _, previos) => {
            tocado ||= previos.some((v) => v.tipo === 'golpe');
            const bit = t % ritmo === 0 ? botones[(t / ritmo) % botones.length] : 0;
            return [bit, guardia && tocado ? DER : 0];
          });
          assert.ok(golpes(ev).every((v) => v.combo <= 4), `${a} ${botones} ${ritmo}`);
          if (guardia && botones.every((b) => !(b & ABAJO))) {
            const primerBloqueo = ev.findIndex((v) => v.tipo === 'bloqueo');
            const antes = ev.slice(0, primerBloqueo < 0 ? ev.length : primerBloqueo);
            assert.ok(golpes(antes).length <= 4, `${a} ${botones} ${ritmo}: sin escape`);
          }
        }
      }
    }
  }
});

test('el combo vuelve a 0 cuando el rival se recupera', () => {
  const e = frente();
  correr(e, 8, (t) => [t === 0 ? GOLPE : 0, 0]);
  assert.equal(e.luchadores[0].combo, 1);
  correr(e, 30);
  assert.equal(e.luchadores[0].combo, 0);
});

test('simultaneidad: el intercambio de golpes es simétrico y ambos se aplican', () => {
  for (const mov of Object.keys(BOTON)) {
    const e = frente('brasa', 'brasa');
    const ev = correr(e, 40, (t) => (t === 0 ? [BOTON[mov], BOTON[mov]] : [0, 0]));
    assert.equal(golpes(ev).length, 2, mov);
    const [a, b] = e.luchadores;
    assert.equal(a.vida, b.vida);
    assert.equal(a.energia, b.energia);
    assert.ok(Math.abs((a.x + b.x) - (450 + 492)) < 1e-9);
  }
});

const espejoBits = (b) => (b & ~(IZQ | DER)) | (b & IZQ ? DER : 0) | (b & DER ? IZQ : 0);

/** Entradas pseudoaleatorias con semilla, mantenidas unos ticks. */
function guion(semilla, n) {
  const rng = crearRng(semilla);
  const sorteo = () => {
    const dir = [0, IZQ, DER, DER, IZQ, ABAJO, ARRIBA, ABAJO | IZQ, ABAJO | DER, ARRIBA | DER];
    const boton = [0, 0, 0, GOLPE, PATADA];
    return dir[enteroAleatorio(rng, dir.length)] | boton[enteroAleatorio(rng, boton.length)];
  };
  const salida = [];
  let actual = [0, 0];
  for (let t = 0; t < n; t++) {
    actual = actual.map((v) => (enteroAleatorio(rng, 5) === 0 ? sorteo() : v));
    salida.push([...actual]);
  }
  return salida;
}

test('intercambiar jugadores da el resultado espejado (ningún favor al p1)', () => {
  for (let semilla = 1; semilla <= 40; semilla++) {
    const a = IDS[semilla % 8];
    const b = IDS[(semilla * 3 + 1) % 8];
    const e = crearPelea({ p1: a, p2: b });
    const f = crearPelea({ p1: b, p2: a });
    for (const [t, [p1, p2]] of guion(semilla, 600).entries()) {
      paso(e, p1, p2);
      paso(f, espejoBits(p2), espejoBits(p1));
      for (const i of [0, 1]) {
        const l = e.luchadores[i];
        const m = f.luchadores[1 - i];
        const donde = `semilla ${semilla} tick ${t} j${i}`;
        assert.ok(Math.abs(l.x + m.x - ANCHO_ESCENARIO) < 1e-6, `${donde} x`);
        assert.equal(l.y, m.y, `${donde} y`);
        assert.equal(l.vida, m.vida, `${donde} vida`);
        assert.equal(l.energia, m.energia, `${donde} energia`);
        assert.equal(l.estado, m.estado, `${donde} estado`);
        assert.equal(l.combo, m.combo, `${donde} combo`);
      }
    }
  }
});

test('determinismo y estado JSON puro con combate', () => {
  const g = guion(99, 1500);
  const nueva = () => crearPelea({ p1: 'lince', p2: 'granito', semilla: 5 });
  const e = nueva();
  let f = nueva();
  for (const [t, [p1, p2]] of g.entries()) {
    const a = paso(e, p1, p2);
    if (t % 37 === 0) f = JSON.parse(JSON.stringify(f));
    assert.deepEqual(paso(f, p1, p2), a);
  }
  assert.deepEqual(f, e);
  assert.deepEqual(JSON.parse(JSON.stringify(e)), e);
});

test('estrés: invariantes con entradas aleatorias, con y sin rounds', () => {
  const totales = { golpe: 0, bloqueo: 0, ko: 0 };
  for (let semilla = 1; semilla <= 120; semilla++) {
    const rounds = semilla % 3 === 0;
    const e = crearPelea({ p1: IDS[semilla % 8], p2: IDS[(semilla >> 3) % 8], semilla, rounds });
    for (const [p1, p2] of guion(semilla + 1000, rounds ? 4000 : 1500)) {
      for (const v of paso(e, p1, p2)) if (v.tipo in totales) totales[v.tipo]++;
      for (const l of e.luchadores) {
        const { ancho } = obtenerPersonaje(l.id).cuerpo;
        assert.ok(l.vida >= 0 && l.vida <= l.vidaMaxima && Number.isInteger(l.vida));
        assert.ok(l.energia >= 0 && l.energia <= ENERGIA_MAXIMA);
        assert.ok(l.x >= ancho / 2 - 1e-9 && l.x <= ANCHO_ESCENARIO - ancho / 2 + 1e-9, `x ${l.x}`);
        assert.ok(l.y <= SUELO && l.y > 0);
        assert.ok(l.aturdimiento >= 0 && l.combo >= 0 && l.combo <= 12);
        assert.ok(l.anim in ANIMACIONES, l.anim);
        assert.ok(l.cuadro < ANIMACIONES[l.anim].duracion.length);
      }
      const [a, b] = e.luchadores;
      assert.ok(Math.abs(a.x - b.x) <= DISTANCIA_MAXIMA + 8, `distancia ${Math.abs(a.x - b.x)}`);
    }
  }
  console.log('estrés:', JSON.stringify(totales));
  assert.ok(totales.golpe > 200 && totales.bloqueo > 20);
});

test('las hurtbox de ataques y guardia agachados usan la altura agachada', () => {
  const e = frente();
  const [a] = e.luchadores;
  for (const estado of ['golpe_agachado', 'patada_agachada', 'bloqueo_agachado']) {
    a.estado = estado;
    assert.equal(hurtbox(a).alto, obtenerPersonaje(a.id).cuerpo.altoAgachado);
  }
  assert.ok(seSolapan(cajaMundo([0, 0, 2, 2], 0, 0, 1), cajaMundo([1, 1, 2, 2], 0, 0, 1)));
});

test('regresión: golpear a un agachado no deja las cajas de empuje solapadas', () => {
  const e = frente('brasa', 'brasa');
  const [a, b] = e.luchadores;
  correr(e, 3, () => [0, ABAJO]);
  // Atacante en el aire, justo por encima de la caja agachada pero no de la de pie.
  Object.assign(a, { enSuelo: false, estado: 'ataque_aereo', anim: 'ataque_aereo', y: 270, vy: 0 });
  a.x = b.x - 30;
  a.ataque = { id: 'ataque_aereo', tick: 5, conecto: false, tocado: null, cadena: 1, repetido: false };
  const ev = paso(e, 0, ABAJO);
  assert.equal(golpes(ev).length, 1);
  const [ca, cb] = e.luchadores.map(cajaEmpuje);
  const hundido = Math.min(ca.x + ca.ancho, cb.x + cb.ancho) - Math.max(ca.x, cb.x);
  assert.ok(!seSolapan(ca, cb) || hundido < 1e-6, `hundido ${hundido}`);
});
