// M2.6: secuencias de especiales, costo de energía, proyectiles, bloqueo y combos.
// Todo se ejecuta con entradas tick a tick, como las produce el teclado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearPelea, pasoPelea } from '../src/core/pelea.js';
import { ABAJO, IZQ, DER, GOLPE, PATADA, ANCHO_PANTALLA, SUELO } from '../src/core/constantes.js';
import { seSolapan } from '../src/core/cajas.js';
import { calcularDanio, CADENA_MAXIMA } from '../src/core/combate.js';
import { duracionTotal, MOVIMIENTOS } from '../src/data/movimientos.js';
import { PERSONAJES, obtenerPersonaje } from '../src/data/personajes.js';
import { dibujarEfectos } from '../src/render/efectos.js';

const TODOS = PERSONAJES.flatMap((p) => p.especiales.map((e) => ({ ...e, p: p.id })));
const BOTON = { golpe: GOLPE, patada: PATADA };

/** Teclas de una dirección según hacia dónde mira. */
const tecla = (nombre, mira) => (nombre === 'abajo' ? ABAJO
  : (nombre === 'adelante') === (mira > 0) ? DER : IZQ);

/** Entradas tick a tick de una secuencia: 3 ticks por dirección, soltando entre medias. */
function guion(secuencia, mira, { pulso = 3, pausa = 1, antesBoton = 1 } = {}) {
  const ticks = [];
  secuencia.slice(0, -1).forEach((d, i) => {
    if (i) ticks.push(...Array(pausa).fill(0));
    ticks.push(...Array(pulso).fill(tecla(d, mira)));
  });
  ticks.push(...Array(antesBoton).fill(0), BOTON[secuencia.at(-1)]);
  return ticks;
}

/** Pelea con `p` como jugador `j`, a `distancia` del rival, con la energía llena. */
function pelea(p, { j = 0, rival = 'brasa', distancia = 300, energia = 100 } = {}) {
  const ids = j === 0 ? [p, rival] : [rival, p];
  const e = crearPelea({ p1: ids[0], p2: ids[1] });
  e.luchadores[0].x = 480 - distancia / 2;
  e.luchadores[1].x = 480 + distancia / 2;
  e.luchadores[j].energia = energia;
  return e;
}

function paso(e, j, propio = 0, rival = 0) {
  const bits = [rival, rival];
  bits[j] = propio;
  bits[1 - j] = rival;
  return pasoPelea(e, { p1: bits[0], p2: bits[1] });
}

function ejecutar(e, j, ticks) {
  const eventos = [];
  for (const b of ticks) eventos.push(...paso(e, j, b));
  return eventos;
}
const reposar = (e, j, n, rival = 0) => {
  const eventos = [];
  for (let i = 0; i < n; i++) eventos.push(...paso(e, j, 0, typeof rival === 'function' ? rival(e) : rival));
  return eventos;
};
const especiales = (eventos) => eventos.filter((v) => v.tipo === 'especial').map((v) => v.especial);
const atras = (j) => (j === 0 ? IZQ : DER); // tecla "atrás" del jugador j

test('hay 15 especiales y sus datos cumplen el contrato', () => {
  assert.equal(TODOS.length, 15);
  const manifest = JSON.parse(readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  for (const { p, id, costo } of TODOS) {
    const m = MOVIMIENTOS[p][id];
    assert.ok(['proyectil', 'embestida', 'onda', 'barrida', 'salto', 'area'].includes(m.tipo), id);
    assert.ok(['alto', 'bajo', 'medio'].includes(m.altura), id);
    for (const c of ['arranque', 'activo', 'recuperacion', 'danio', 'alcance']) assert.ok(m[c] > 0, `${id}.${c}`);
    assert.equal(m.costoEnergia, costo, id);
    // Sin derribo, el aturdimiento no permite enlazar el golpe más rápido.
    if (!m.derriba) assert.ok(m.aturdimiento < m.recuperacion + 4, `${id} enlaza`);
    assert.equal(manifest.personajes[p].animaciones.especial.cuadros, 4);
  }
  for (const { especiales: [libre, caro] } of PERSONAJES) {
    if (!caro) continue;
    const [a, b] = [libre, caro].map((x) => Object.values(MOVIMIENTOS).find((m) => m[x.id])[x.id]);
    assert.equal(libre.costo, 0);
    assert.ok(caro.costo > 0 && b.danio > a.danio && a.tipo !== b.tipo, caro.id);
  }
});

test('los 15 especiales salen con su secuencia, mirando a ambos lados, y hacen daño', () => {
  for (const { p, id, secuencia, costo } of TODOS) {
    for (const j of [0, 1]) {
      const m = MOVIMIENTOS[p][id];
      const e = pelea(p, { j, distancia: m.tipo === 'proyectil' ? 300 : 90 });
      const vida = e.luchadores[1 - j].vida;
      const eventos = ejecutar(e, j, guion(secuencia, j === 0 ? 1 : -1));
      assert.deepEqual(especiales(eventos), [id], `${id} j${j}`);
      const l = e.luchadores[j];
      assert.equal(l.ataque.id, id);
      assert.equal(l.anim, 'especial');
      assert.equal(l.energia, 100 - costo, id);
      const cuadros = new Set();
      for (let t = 0; t < 120; t++) {
        eventos.push(...paso(e, j));
        if (e.luchadores[j].estado === 'especial') cuadros.add(e.luchadores[j].cuadro);
      }
      const golpe = eventos.find((v) => v.tipo === 'golpe');
      assert.equal(golpe?.ataque, id, `${id} j${j} no conectó`);
      assert.equal(vida - e.luchadores[1 - j].vida, calcularDanio(m.danio, p, 'brasa', 1), id);
      assert.deepEqual([...cuadros].sort(), [0, 1, 2, 3], `${id} cuadros`);
      assert.equal(e.luchadores[j].ataque, null);
      assert.equal(e.luchadores[j].enSuelo, true);
    }
  }
});

test('acepta diagonales y teclas traslapadas', () => {
  const casos = [
    ['brasa', 'puno_igneo', [ABAJO, ABAJO, ABAJO | DER, ABAJO | DER, DER, DER, DER | GOLPE]],
    ['brasa', 'puno_igneo', [ABAJO, ABAJO, ABAJO | DER, DER, GOLPE]],
    ['brasa', 'puno_igneo', [ABAJO, ABAJO, 0, 0, DER, DER, DER | GOLPE]],
    ['brasa', 'remolino_ardiente', [ABAJO, ABAJO | IZQ, IZQ, IZQ | PATADA]],
    ['tundra', 'embestida_glaciar', [IZQ, IZQ, IZQ, DER, DER | GOLPE]],
    ['marea', 'resaca', [IZQ, IZQ | ABAJO, ABAJO, ABAJO | DER, DER, DER | GOLPE]],
    ['lince', 'zarpazo', [DER, DER, ABAJO, ABAJO, ABAJO | DER, ABAJO | DER | GOLPE]],
    ['lince', 'zarpazo', [DER, DER | ABAJO, DER, DER | GOLPE]],
    ['granito', 'puno_sismico', [ABAJO, ABAJO, 0, ABAJO, ABAJO | GOLPE]],
  ];
  for (const [p, id, ticks] of casos) {
    assert.deepEqual(especiales(ejecutar(pelea(p), 0, ticks)), [id], `${p} ${ticks}`);
  }
});

test('las ventanas admiten pulsaciones humanas', () => {
  // 4 ticks por tecla y 2 de cambio; botón 5 ticks después.
  for (const { p, secuencia, id } of TODOS) {
    const e = pelea(p);
    const ticks = guion(secuencia, 1, { pulso: 4, pausa: 2, antesBoton: 4 });
    assert.deepEqual(especiales(ejecutar(e, 0, ticks)), [id], id);
  }
});

test('secuencia incompleta, tardía o desordenada no produce especial', () => {
  for (const { p, id, secuencia } of TODOS) {
    const dirs = secuencia.slice(0, -1);
    const boton = secuencia.at(-1);
    const fallos = {
      sinPrimera: guion(secuencia.slice(1), 1),
      sinUltima: guion([...dirs.slice(0, -1), boton], 1),
      botonTarde: guion(secuencia, 1, { antesBoton: 12 }),
      direccionesLentas: guion(secuencia, 1, { pausa: 22 }),
      // ↓↓ no depende del lado.
      ...(dirs.some((d) => d !== 'abajo') && { otroLado: guion(secuencia, -1) }),
    };
    for (const [caso, ticks] of Object.entries(fallos)) {
      // Con ↓↓ quitar una deja un solo ↓: tampoco debe bastar.
      assert.ok(!especiales(ejecutar(pelea(p), 0, ticks)).includes(id), `${id} ${caso}`);
    }
  }
  const desorden = [DER, DER, 0, ABAJO, ABAJO, 0, GOLPE];
  assert.deepEqual(especiales(ejecutar(pelea('brasa'), 0, desorden)), []);
  // ↓↓ exige soltar: mantener abajo no cuenta dos veces.
  assert.deepEqual(especiales(ejecutar(pelea('granito'), 0, [...Array(12).fill(ABAJO), ABAJO | GOLPE])), []);
});

test('sin energía sale el ataque normal y no se descuenta nada', () => {
  for (const { p, id, secuencia, costo } of TODOS.filter((x) => x.costo)) {
    const e = pelea(p, { energia: costo - 1 });
    const eventos = ejecutar(e, 0, guion(secuencia, 1));
    assert.deepEqual(especiales(eventos), [], id);
    assert.equal(eventos.find((v) => v.tipo === 'ataque')?.ataque, secuencia.at(-1), id);
    assert.equal(e.luchadores[0].energia, costo - 1);
  }
});

test('el búfer forma parte del estado y sobrevive a JSON', () => {
  const e = pelea('brasa');
  ejecutar(e, 0, [ABAJO, ABAJO, DER]);
  assert.ok(e.luchadores[0].direcciones.length >= 2);
  const copia = JSON.parse(JSON.stringify(e));
  assert.deepEqual(copia, e);
  assert.deepEqual(especiales(paso(copia, 0, DER | GOLPE)), ['puno_igneo']);
});

test('un solo proyectil por jugador; con uno en vuelo sale el golpe normal', () => {
  const sec = obtenerPersonaje('obsidiana').especiales[0].secuencia;
  const e = pelea('obsidiana', { distancia: 540 });
  ejecutar(e, 0, guion(sec, 1));
  reposar(e, 0, 32);
  assert.equal(e.proyectiles.length, 1);
  const eventos = ejecutar(e, 0, guion(sec, 1));
  assert.deepEqual(especiales(eventos), []);
  assert.equal(eventos.find((v) => v.tipo === 'ataque')?.ataque, 'golpe');
  assert.equal(e.proyectiles.length, 1);
});

test('dos proyectiles que chocan se anulan sin dañar', () => {
  const e = pelea('brasa', { rival: 'brasa', distancia: 400 });
  const a = guion(['abajo', 'adelante', 'golpe'], 1);
  const b = guion(['abajo', 'adelante', 'golpe'], -1);
  const eventos = [];
  a.forEach((bits, i) => eventos.push(...pasoPelea(e, { p1: bits, p2: b[i] })));
  eventos.push(...reposar(e, 0, 90));
  assert.equal(eventos.filter((v) => v.tipo === 'choque').length, 1);
  assert.equal(e.proyectiles.length, 0);
  for (const l of e.luchadores) assert.equal(l.vida, l.vidaMaxima);
});

test('el proyectil desaparece al salir de la pantalla', () => {
  const e = pelea('brasa', { distancia: 100 });
  // El rival salta por encima: lo colocamos detrás para que el proyectil no tenga blanco.
  ejecutar(e, 0, guion(['abajo', 'adelante', 'golpe'], 1));
  reposar(e, 0, 7);
  e.luchadores[1].x = e.luchadores[0].x - 100;
  let visto = 0;
  for (let t = 0; t < 120; t++) {
    paso(e, 0);
    for (const p of e.proyectiles) {
      visto++;
      assert.ok(p.x - p.ancho / 2 < e.camara.x + ANCHO_PANTALLA && p.x + p.ancho / 2 > e.camara.x);
    }
  }
  assert.ok(visto > 10);
  assert.equal(e.proyectiles.length, 0);
});

test('los proyectiles se borran al terminar el round', () => {
  const e = crearPelea({ p1: 'brasa', p2: 'tundra', rounds: true });
  while (e.round.fase !== 'pelea') pasoPelea(e, {});
  ejecutar(e, 0, guion(['abajo', 'adelante', 'golpe'], 1));
  reposar(e, 0, 10);
  assert.equal(e.proyectiles.length, 1);
  e.round.tiempo = 1;
  paso(e, 0);
  assert.equal(e.round.fase, 'ko');
  assert.equal(e.proyectiles.length, 0);
});

test('bloqueados: 15 % de daño, también los proyectiles', () => {
  for (const { p, id, secuencia } of TODOS) {
    const m = MOVIMIENTOS[p][id];
    const e = pelea(p, { distancia: m.tipo === 'proyectil' ? 220 : 90 });
    const guardia = atras(1) | (m.altura === 'bajo' ? ABAJO : 0);
    const eventos = [];
    for (const bits of guion(secuencia, 1)) eventos.push(...paso(e, 0, bits));
    eventos.push(...reposar(e, 0, 100, guardia));
    assert.ok(eventos.some((v) => v.tipo === 'bloqueo' && v.ataque === id), `${id} no se bloqueó`);
    assert.ok(!eventos.some((v) => v.tipo === 'golpe'), id);
    const rival = e.luchadores[1];
    const esperado = Math.round(calcularDanio(m.danio, p, 'brasa', 1) * 0.15);
    assert.equal(rival.vidaMaxima - rival.vida, esperado, id);
    assert.ok(esperado > 0);
  }
});

test('el daño bloqueado no causa KO', () => {
  const e = pelea('brasa', { distancia: 220 });
  e.luchadores[1].vida = 3;
  ejecutar(e, 0, guion(['abajo', 'adelante', 'golpe'], 1));
  reposar(e, 0, 60, atras(1));
  assert.equal(e.luchadores[1].vida, 1);
});

/** Remata golpe, golpe, patada con el primer especial que se pueda. */
function rematar(p, id) {
  const e = pelea(p, { distancia: (obtenerPersonaje(p).cuerpo.ancho + 42) / 2 });
  const { secuencia } = obtenerPersonaje(p).especiales.find((x) => x.id === id);
  const eventos = [];
  const hasta = (cadena) => {
    for (let t = 0; t < 30; t++) {
      const a = e.luchadores[0].ataque;
      if (a?.conecto && a.cadena === cadena) return;
      eventos.push(...paso(e, 0));
    }
  };
  eventos.push(...paso(e, 0, GOLPE));
  hasta(1);
  eventos.push(...ejecutar(e, 0, guion(secuencia, 1, { pulso: 1, pausa: 0, antesBoton: 0 })));
  eventos.push(...reposar(e, 0, 60));
  return { e, eventos };
}

test('un golpe que conecta se cancela en especial y cuenta como combo', () => {
  const { eventos } = rematar('brasa', 'puno_igneo');
  assert.deepEqual(especiales(eventos), ['puno_igneo']);
  assert.deepEqual(eventos.filter((v) => v.tipo === 'golpe').map((v) => v.combo), [1, 2]);
});

test('sin combos infinitos: machacando especiales y golpes nunca se pasa de 4', () => {
  for (const { p, secuencia, id } of TODOS) {
    const e = pelea(p, { distancia: 60 });
    e.luchadores[1].x = 930;
    e.luchadores[0].x = 930 - (obtenerPersonaje(p).cuerpo.ancho + 42) / 2;
    const ciclo = [GOLPE, 0, 0, 0, 0, 0, 0, 0, ...guion(secuencia, 1, { pulso: 1, pausa: 1 }), 0, 0, 0];
    for (let t = 0; t < 1200; t++) {
      e.luchadores[0].energia = 100;
      e.luchadores[1].vida = 1000;
      const eventos = paso(e, 0, ciclo[t % ciclo.length]);
      for (const v of eventos) if (v.tipo === 'golpe') assert.ok(v.combo <= CADENA_MAXIMA, id);
    }
  }
});

test('simetría: el mismo especial de cada lado deja el mismo resultado', () => {
  for (const { p, secuencia, id } of TODOS) {
    const e = crearPelea({ p1: p, p2: p });
    for (const l of e.luchadores) l.energia = 100;
    e.luchadores[0].x = 430;
    e.luchadores[1].x = 530;
    const a = guion(secuencia, 1);
    const b = guion(secuencia, -1);
    for (let t = 0; t < 120; t++) {
      pasoPelea(e, { p1: a[t] ?? 0, p2: b[t] ?? 0 });
      const [x, y] = e.luchadores;
      assert.deepEqual([x.vida, x.estado, x.energia], [y.vida, y.estado, y.energia], `${id} tick ${t}`);
      assert.ok(Math.abs(x.x + y.x - 960) < 1e-6, `${id} tick ${t}`);
    }
  }
});

test('determinismo con especiales y proyectiles', () => {
  const nueva = () => crearPelea({ p1: 'obsidiana', p2: 'ceiba', semilla: 4 });
  const lista = [];
  for (let n = 0; n < 40; n++) {
    const a = guion(obtenerPersonaje('obsidiana').especiales[n % 2].secuencia, 1);
    const b = guion(obtenerPersonaje('ceiba').especiales[(n >> 1) % 2].secuencia, -1);
    for (let t = 0; t < 45 + (n % 7); t++) lista.push({ p1: a[t] ?? 0, p2: b[t] ?? 0 });
  }
  const e = nueva();
  let copia = nueva();
  const vistos = new Set();
  let conProyectil = 0;
  lista.forEach((entradas, t) => {
    e.luchadores.forEach((l) => { l.energia = 100; l.vida = l.vidaMaxima; });
    copia.luchadores.forEach((l) => { l.energia = 100; l.vida = l.vidaMaxima; });
    if (e.proyectiles.length) conProyectil++;
    if (t % 11 === 0) copia = JSON.parse(JSON.stringify(copia));
    const eventos = pasoPelea(e, entradas);
    assert.deepEqual(pasoPelea(copia, entradas), eventos);
    especiales(eventos).forEach((id) => vistos.add(id));
  });
  assert.deepEqual(copia, e);
  assert.equal(vistos.size, 4);
  assert.ok(conProyectil > 0);
});

test('cada especial tiene efecto visual propio en su fase activa', () => {
  const firmas = new Set();
  for (const { p, id, secuencia } of TODOS) {
    const llamadas = [];
    const ctx = new Proxy({}, {
      get: (_, n) => (...args) => llamadas.push(`${String(n)}(${args.map(Math.round)})`),
      set: (_, n, v) => { llamadas.push(`${String(n)}=${v}`); return true; },
    });
    const e = pelea(p, { distancia: 400 });
    ejecutar(e, 0, guion(secuencia, 1));
    const m = MOVIMIENTOS[p][id];
    reposar(e, 0, Math.min(m.arranque + 2, duracionTotal(m)));
    dibujarEfectos(ctx, e, 0);
    assert.ok(llamadas.length > 5, id);
    firmas.add(llamadas.join(';'));
  }
  assert.equal(firmas.size, 15);
});

// BUG: dos bordes coincidentes "solapaban" por redondeo de un lado y no del espejo.
test('regresión: bordes que coinciden salvo redondeo no solapan, en ningún sentido', () => {
  const caja = (x) => ({ x, y: 0, ancho: 10, alto: 10 });
  const borde = 0.1 + 0.2; // 0.30000000000000004
  assert.ok(!seSolapan({ x: 0, y: 0, ancho: borde, alto: 10 }, caja(0.3)));
  assert.ok(!seSolapan(caja(0.3), { x: 0, y: 0, ancho: borde, alto: 10 }));
});

// BUG: un derribo dejaba enSuelo=false con y en el suelo durante un tick.
test('regresión: enSuelo y la altura coinciden en el mismo tick del derribo', () => {
  const e = pelea('ceiba', { distancia: 90 });
  let derribado = false;
  for (const bits of [...guion(['abajo', 'atras', 'patada'], 1), ...Array(90).fill(0)]) {
    paso(e, 0, bits);
    for (const l of e.luchadores) assert.equal(l.enSuelo, l.y === SUELO);
    derribado ||= e.luchadores[1].estado === 'caer';
  }
  assert.ok(derribado);
});
