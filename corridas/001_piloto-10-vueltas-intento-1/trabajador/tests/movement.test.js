// Movimiento, salto, volteo, empuje y limites con los datos reales de los 8 personajes (M1.3, M1.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { crearMatch, pasoMatch, DISTANCIA_INICIAL } from '../src/engine/match.js';
import { FISICA, enAire, medioDe, velocidadCaminar } from '../src/engine/physics.js';
import { PERSONAJES } from '../src/data/characters.js';
import { LIMITES, SUELO_Y, VISTA, CAMARA } from '../src/data/stages.js';
import { inputVacio } from '../src/input/bindings.js';

const IDS = PERSONAJES.map((p) => p.id);
const DATOS = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url), 'utf8'))]));
const stats = (id) => PERSONAJES.find((p) => p.id === id).stats;

const E = (...a) => ({ ...inputVacio(), ...Object.fromEntries(a.map((k) => [k, true])) });
const nada = E();
const crear = (p1 = 'kaira', p2 = 'tolo') => crearMatch({ p1, p2, datos: DATOS });

/** Invariantes que deben cumplirse en todo paso. */
function verificar(m) {
  const [a, b] = m.luchadores;
  m.luchadores.forEach((f, i) => {
    for (const k of ['x', 'y', 'altura', 'vx', 'vy', 'frame', 'animPasos']) assert.ok(Number.isFinite(f[k]), `${k}=${f[k]} en paso ${m.paso}`);
    assert.ok(f.x - medioDe(f) >= LIMITES.izquierda - 1e-6 && f.x + medioDe(f) <= LIMITES.derecha + 1e-6, `fuera del escenario: ${f.x} paso ${m.paso}`);
    assert.ok(f.x - m.camara >= LIMITES.izquierda - 1e-6 && f.x - m.camara <= VISTA.ancho - LIMITES.izquierda + 1e-6,
      `fuera de pantalla: ${f.x - m.camara} paso ${m.paso}`);
    assert.ok(f.y <= SUELO_Y && f.y === SUELO_Y - f.altura && f.altura >= 0);
    assert.ok(f.mirando === 1 || f.mirando === -1);
    assert.ok(f.frame >= 0 && f.frame < m.datos[i].animations[f.anim].frames);
  });
  assert.ok(m.camara >= CAMARA.min && m.camara <= CAMARA.max);
  const d = Math.abs(a.x - b.x);
  assert.ok(d <= FISICA.separacionMax + 1e-6, `separacion ${d} paso ${m.paso}`);
  // Con un golpe recien encajado (pausa de impacto) el cuerpo crecido se separa al reanudar.
  if (!enAire(a) && !enAire(b) && !m.congelado && !a.reaccion && !b.reaccion) {
    assert.ok(d >= medioDe(a) + medioDe(b) - 1e-6, `encimados: ${d} paso ${m.paso}`);
    // Atacando o golpeado se conserva la orientacion.
    const libre = (f) => ['idle', 'walk', 'crouch'].includes(f.estado);
    if (libre(a)) assert.equal(a.mirando, Math.sign(b.x - a.x), `orientacion paso ${m.paso}`);
    if (libre(b)) assert.equal(b.mirando, Math.sign(a.x - b.x), `orientacion paso ${m.paso}`);
  }
}

function avanzar(m, n, a = nada, b = nada) {
  for (let i = 0; i < n; i++) { pasoMatch(m, a, b); verificar(m); }
  return m;
}

test('los 8 personajes: nombre, estilo, frase y estadisticas distintas', () => {
  assert.equal(PERSONAJES.length, 8);
  assert.equal(new Set(PERSONAJES.map((p) => Object.values(p.stats).join())).size, 8);
  for (const p of PERSONAJES) assert.ok(p.nombre && p.estilo && p.frase && p.stats.vida > 0, p.id);
});

test('caminar adelante y atras a la velocidad de cada personaje', () => {
  for (const id of IDS) {
    const m = crear(id, id);
    const f = m.luchadores[0];
    const x0 = f.x;
    avanzar(m, 30, E('left')); // atras
    assert.ok(Math.abs((x0 - f.x) - 30 * velocidadCaminar(stats(id)) * FISICA.factorAtras) < 1e-6, id);
    assert.deepEqual([f.estado, f.anim, f.atras, f.mirando], ['walk', 'walk', true, 1]);
    const x1 = f.x;
    avanzar(m, 30, E('right'));
    assert.ok(Math.abs((f.x - x1) - 30 * velocidadCaminar(stats(id))) < 1e-6, id);
    assert.equal(f.atras, false);
    avanzar(m, 1);
    assert.deepEqual([f.estado, f.anim, f.vx], ['idle', 'idle', 0]);
  }
});

test('agacharse y levantarse: no se mueve y sus cajas bajan', () => {
  for (const id of IDS) {
    const m = crear(id, id);
    const f = m.luchadores[0];
    const x0 = f.x;
    avanzar(m, 20, E('down', 'right'));
    assert.deepEqual([f.estado, f.anim, f.x], ['crouch', 'crouch', x0]);
    const techo = (anim, i) => Math.min(...DATOS[id].anims[anim].at(i).hurtboxes.map((c) => c[1]));
    assert.ok(techo(f.anim, f.frame) > techo('idle', 0) + 10, `${id}: la hurtbox baja`);
    assert.ok(f.cuerpo.altoAgachado < f.cuerpo.alto);
    avanzar(m, 1);
    assert.equal(f.estado, 'idle');
  }
});

/** Salta y devuelve { apice, pasos, dx }. */
function saltar(id, ...direccion) {
  const m = crear(id, id);
  const f = m.luchadores[0];
  const x0 = f.x;
  let apice = 0;
  let pasos = 1;
  const eventos = pasoMatch(m, E('up', ...direccion), nada).map((e) => e.tipo);
  assert.deepEqual(eventos, ['salto']);
  while (f.estado === 'air') {
    apice = Math.max(apice, f.altura);
    pasoMatch(m, nada, nada);
    verificar(m);
    assert.ok(++pasos < 200);
  }
  return { apice, pasos, dx: f.x - x0 };
}

test('salto vertical, adelante y atras segun el salto de cada personaje', () => {
  for (const id of IDS) {
    const v = saltar(id);
    assert.ok(Math.abs(v.apice - FISICA.alturaSalto * stats(id).salto) < 0.1, `${id}: apice ${v.apice}`);
    assert.equal(v.dx, 0, id);
    assert.ok(saltar(id, 'right').dx > 40, `${id}: adelante`);
    assert.ok(saltar(id, 'left').dx < -40, `${id}: atras`);
  }
  assert.ok(saltar('kaira').apice > saltar('tuerca').apice + 30);
});

test('en el aire no se cambia de direccion, no se agacha ni se re-salta', () => {
  const m = crear();
  const f = m.luchadores[0];
  const x0 = f.x;
  const referencia = saltar('kaira', 'left');
  pasoMatch(m, E('up', 'left'), nada);
  let pasos = 1;
  while (f.estado === 'air') {
    pasoMatch(m, pasos % 2 ? E('right', 'down') : E('right', 'up'), nada);
    verificar(m);
    pasos++;
  }
  assert.equal(x0, 480 - DISTANCIA_INICIAL / 2);
  assert.equal(pasos, referencia.pasos);
  assert.ok(Math.abs((f.x - x0) - referencia.dx) < 1e-6);
});

test('todos pueden saltar sobre cualquiera: se cruzan, conservan orientacion en el aire y voltean al caer', () => {
  for (const p1 of IDS) {
    for (const p2 of IDS) {
      const m = crear(p1, p2);
      const [a, b] = m.luchadores;
      while (b.x - a.x > 70) avanzar(m, 1, E('right'));
      avanzar(m, 1, E('up', 'right'));
      while (a.estado === 'air') {
        assert.equal(a.mirando, 1, `${p1}>${p2}: en el aire conserva orientacion`);
        avanzar(m, 1);
        if (a.estado !== 'air') break;
      }
      avanzar(m, 2);
      assert.ok(a.x > b.x, `${p1} no paso sobre ${p2}`);
      assert.deepEqual([a.mirando, b.mirando], [-1, 1], `${p1}>${p2}`);
    }
  }
});

test('los cuerpos se empujan y no se enciman', () => {
  for (const id of IDS) {
    const m = crear(id, id);
    const [a, b] = m.luchadores;
    avanzar(m, 150, E('right'));
    assert.ok(Math.abs((b.x - a.x) - 2 * a.cuerpo.medio) < 1e-6, id);
    assert.ok(b.x > 570, `${id}: empuja`);
    const x = b.x;
    avanzar(m, 30, E('right'), E('left'));
    assert.ok(Math.abs(b.x - x) < 1, `${id}: fuerzas opuestas`);
  }
});

test('contra las esquinas: empujando nadie atraviesa la pared', () => {
  for (const [dir, pared, s] of [['left', LIMITES.izquierda, 1], ['right', LIMITES.derecha, -1]]) {
    const m = crear();
    avanzar(m, 600, E(dir), E(dir));
    const xs = m.luchadores.map((f) => f.x);
    assert.ok(m.luchadores.some((f) => f.x === pared + s * f.cuerpo.medio), `${dir}: ${xs}`);
    assert.ok(Math.abs(Math.abs(xs[0] - xs[1]) - (m.luchadores[0].cuerpo.medio + m.luchadores[1].cuerpo.medio)) < 1e-6, `${xs}`);
  }
});

test('caer sobre el rival (tambien arrinconado) separa sin atravesar paredes ni vibrar', () => {
  for (const pared of ['left', 'right']) {
    for (const salto of [[], [pared]]) {
      for (const distancia of [46, 55, 70, 110]) {
        const m = crear('tuerca', 'obsidio');
        const [a, b] = m.luchadores;
        const s = pared === 'left' ? 1 : -1; // hacia dentro
        b.x = (pared === 'left' ? LIMITES.izquierda : LIMITES.derecha) + s * b.cuerpo.medio;
        a.x = b.x + s * distancia;
        a.mirando = -s;
        b.mirando = s;
        m.lado = -s;
        m.camara = pared === 'left' ? CAMARA.min : CAMARA.max;
        avanzar(m, 1);
        avanzar(m, 1, E('up', ...salto));
        while (a.estado === 'air') pasoMatch(m, nada, nada);
        verificar(m);
        avanzar(m, 20);
        const fijo = [a.x, b.x];
        avanzar(m, 60);
        assert.deepEqual([a.x, b.x], fijo, `${pared} ${salto} ${distancia}: vibra`);
      }
    }
  }
});

test('regresion B-011 y B-012: en la esquina los cuerpos quedan separados y dentro del escenario con todo su ancho', () => {
  for (const id of IDS) {
    const m = avanzar(crear('kaira', id), 700, E('left'), E('left'));
    const [a, b] = m.luchadores;
    const anchos = [a, b].map((f) => DATOS[f.id].anims.idle[0].pushbox[2]);
    assert.ok(Math.abs(a.x - b.x) >= (anchos[0] + anchos[1]) / 2 + 10 - 1e-6, `${id}: encimados ${Math.abs(a.x - b.x)}`);
    for (const f of [a, b]) assert.ok(f.x - m.camara >= 40, `${id}: ${f.id} a ${f.x - m.camara} px del borde`);
  }
});

test('justo encima del rival (misma x): se separan sin tirones', () => {
  const m = crear();
  const [a, b] = m.luchadores;
  a.x = b.x = 480;
  Object.assign(a, { estado: 'air', anim: 'jump', altura: 120, y: SUELO_Y - 120, vy: 0 });
  const previo = [a.x, b.x];
  while (a.estado === 'air') {
    pasoMatch(m, nada, nada);
    if (a.estado === 'air') {
      assert.ok(Math.abs(a.x - previo[0]) <= FISICA.empujeAire / 2 + 1e-6 && Math.abs(b.x - previo[1]) <= FISICA.empujeAire / 2 + 1e-6);
    }
    previo[0] = a.x;
    previo[1] = b.x;
  }
  verificar(m);
  assert.ok(a.x < b.x);
});

test('limite de pantalla: en bordes opuestos ninguno puede alejarse mas', () => {
  const m = crear();
  const [a, b] = m.luchadores;
  avanzar(m, 200, E('left'), E('right'));
  assert.ok(Math.abs((b.x - a.x) - FISICA.separacionMax) < 1e-6);
  const fijo = [a.x, b.x, m.camara];
  avanzar(m, 60, E('left'), E('right'));
  [a.x, b.x, m.camara].forEach((v, i) => assert.ok(Math.abs(v - fijo[i]) < 1e-6));
  // Si solo uno se aleja, el otro no es arrastrado.
  const xb = b.x;
  avanzar(m, 60, E('left'));
  assert.equal(b.x, xb);
  avanzar(m, 90, E('up', 'left'));
  assert.equal(b.x, xb, 'tampoco saltando');
  // Si el otro lo sigue, el primero puede avanzar hasta la pared.
  avanzar(m, 600, E('left'), E('left'));
  assert.equal(a.x, LIMITES.izquierda + a.cuerpo.medio);
  assert.equal(m.camara, CAMARA.min);
});

function mulberry32(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 40 partidas de 1000 pasos con entradas aleatorias mantenidas. Devuelve la traza y lo que se llego a cubrir. */
function fuzz(semilla) {
  const azar = mulberry32(semilla);
  const traza = [];
  const visto = { pared: 0, pantalla: 0, cruces: 0, contacto: 0, ambosEnAire: 0 };
  for (let partida = 0; partida < 40; partida++) {
    const m = crear(IDS[Math.floor(azar() * 8)], IDS[Math.floor(azar() * 8)]);
    const [a, b] = m.luchadores;
    // Cada partida tiene una querencia distinta para llegar a esquinas y a la separacion maxima.
    const sesgo = [['left', 'left'], ['right', 'right'], ['left', 'right'], [null, null]][partida % 4];
    const nuevo = (i) => {
      const e = E(...['up', 'down', 'left', 'right', 'punch', 'kick'].filter((k) => azar() < (k === 'up' ? 0.15 : 0.22)));
      // Sin sesgo fijo (null) buscan al rival: asi hay contactos, saltos por encima y cruces.
      const hacia = sesgo[i] ?? (m.luchadores[1 - i].x > m.luchadores[i].x ? 'right' : 'left');
      if (azar() < 0.55) e[hacia] = true;
      if (e.left && e.right) e.left = e.right = false;
      if (e.up && e.down) e.up = e.down = false;
      return e;
    };
    const entradas = [nada, nada];
    const restan = [0, 0];
    let orden = Math.sign(b.x - a.x);
    for (let paso = 0; paso < 1000; paso++) {
      for (let i = 0; i < 2; i++) {
        if (restan[i]-- <= 0) { entradas[i] = nuevo(i); restan[i] = Math.floor(azar() * 40); }
      }
      pasoMatch(m, entradas[0], entradas[1]);
      verificar(m);
      if (a.x === LIMITES.izquierda + a.cuerpo.medio || a.x === LIMITES.derecha - a.cuerpo.medio) visto.pared++;
      if (Math.abs(a.x - b.x) > FISICA.separacionMax - 1e-6) visto.pantalla++;
      if (Math.abs(a.x - b.x) <= a.cuerpo.medio + b.cuerpo.medio + 1e-6) visto.contacto++;
      if (a.estado === 'air' && b.estado === 'air') visto.ambosEnAire++;
      const ahora = Math.sign(b.x - a.x);
      if (ahora && ahora !== orden) { visto.cruces++; orden = ahora; }
      traza.push(a.x, a.y, b.x, b.y, m.camara);
    }
  }
  return { traza, visto };
}

test('fuzz: 40000 pasos con semilla fija respetan limites y separacion; es determinista', () => {
  const uno = fuzz(20260009);
  assert.equal(uno.traza.length, 40000 * 5);
  for (const [k, v] of Object.entries(uno.visto)) assert.ok(v > 20, `el fuzz no cubrio ${k} (${v})`);
  console.log(`cobertura del fuzz: ${JSON.stringify(uno.visto)}`);
  assert.deepEqual(fuzz(20260009).traza, uno.traza);
  assert.notDeepEqual(fuzz(7).traza, uno.traza);
});

test('el estado es serializable y una copia evoluciona igual', () => {
  const m = avanzar(crear(), 30, E('right'), E('up'));
  const copia = structuredClone({ ...m });
  Object.defineProperty(copia, 'datos', { value: m.datos });
  for (const x of [m, copia]) avanzar(x, 90, E('up', 'right'), E('down'));
  assert.equal(JSON.stringify(copia), JSON.stringify(m));
});
