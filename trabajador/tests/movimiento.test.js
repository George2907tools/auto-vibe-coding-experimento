import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  ANCHO_ESCENARIO, SUELO, GRAVEDAD, DISTANCIA_MAXIMA, ANCHO_PANTALLA, CAMARA_MAX,
  ARRIBA, ABAJO, IZQ, DER,
} from '../src/core/constantes.js';
import { crearPelea, pasoPelea } from '../src/core/pelea.js';
import { hurtbox, cajaEmpuje, seSolapan, cajaMundo } from '../src/core/cajas.js';
import { crearRng, aleatorio, enteroAleatorio } from '../src/core/rng.js';
import { PERSONAJES, obtenerPersonaje } from '../src/data/personajes.js';

const IDS = PERSONAJES.map((p) => p.id);
const nueva = (p1 = 'brasa', p2 = 'tundra', semilla = 7) =>
  crearPelea({ p1, p2, escenario: 'mercado', semilla });

function avanzar(estado, p1 = 0, p2 = 0, ticks = 1) {
  const eventos = [];
  for (let i = 0; i < ticks; i++) eventos.push(...pasoPelea(estado, { p1, p2 }));
  return eventos;
}

function colocar(estado, x1, x2) {
  estado.luchadores[0].x = x1;
  estado.luchadores[1].x = x2;
  avanzar(estado);
}

const distancia = (e) => Math.abs(e.luchadores[1].x - e.luchadores[0].x);

test('los 8 personajes caminan en ambos sentidos a su velocidad', () => {
  assert.equal(IDS.length, 8);
  for (const id of IDS) {
    const { velocidad } = obtenerPersonaje(id).estadisticas;
    for (const jugador of [0, 1]) {
      for (const [bit, signo] of [[DER, 1], [IZQ, -1]]) {
        const e = jugador === 0 ? nueva(id, 'brasa') : nueva('brasa', id);
        const x0 = e.luchadores[jugador].x;
        avanzar(e, jugador === 0 ? bit : 0, jugador === 1 ? bit : 0, 20);
        const l = e.luchadores[jugador];
        assert.ok(Math.abs(l.x - x0 - signo * velocidad * 20) < 1e-9, `${id} ${jugador} ${signo}`);
        assert.equal(l.estado, 'caminar');
        assert.equal(l.anim, 'caminar');
        assert.equal(l.y, SUELO);
      }
    }
  }
});

test('izquierda y derecha a la vez no mueven; al soltar vuelve a reposo', () => {
  const e = nueva();
  const x0 = e.luchadores[0].x;
  avanzar(e, IZQ | DER, 0, 10);
  assert.equal(e.luchadores[0].x, x0);
  avanzar(e, DER, 0, 5);
  avanzar(e);
  assert.equal(e.luchadores[0].estado, 'reposo');
  assert.equal(e.luchadores[0].vx, 0);
});

test('los 8 saltan y aterrizan exactamente en SUELO; la altura depende del salto', () => {
  const alturas = [];
  for (const id of IDS) {
    const { salto } = obtenerPersonaje(id).estadisticas;
    const e = nueva(id, 'brasa');
    const l = e.luchadores[0];
    const eventos = avanzar(e, ARRIBA);
    assert.equal(l.estado, 'saltar');
    assert.equal(l.anim, 'saltar');
    let minima = l.y;
    let ticks = 1;
    while (!l.enSuelo && ticks < 200) {
      eventos.push(...avanzar(e));
      minima = Math.min(minima, l.y);
      ticks++;
    }
    assert.equal(l.y, SUELO);
    assert.equal(l.vy, 0);
    assert.equal(l.estado, 'reposo');
    assert.deepEqual(eventos.map((ev) => ev.tipo), ['salto', 'aterrizaje']);
    const teorica = (salto * salto) / (2 * GRAVEDAD);
    assert.ok(Math.abs(SUELO - minima - teorica) <= salto, `${id}: ${SUELO - minima} vs ${teorica}`);
    alturas.push([salto, SUELO - minima]);
  }
  alturas.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < alturas.length; i++) {
    if (alturas[i][0] > alturas[i - 1][0]) assert.ok(alturas[i][1] > alturas[i - 1][1]);
  }
});

test('salto direccional avanza y no admite control en el aire', () => {
  const e = nueva('voltio', 'brasa');
  const l = e.luchadores[0];
  const x0 = l.x;
  avanzar(e, ARRIBA | IZQ);
  const vx = l.vx;
  assert.ok(vx < 0);
  avanzar(e, DER, 0, 5);
  assert.equal(l.vx, vx);
  assert.ok(l.x < x0);
});

test('agacharse baja la hurtbox y no permite caminar', () => {
  for (const id of IDS) {
    const e = nueva(id, 'brasa');
    const l = e.luchadores[0];
    const dePie = hurtbox(l);
    const x0 = l.x;
    avanzar(e, ABAJO | DER, 0, 10);
    const agachado = hurtbox(l);
    assert.equal(l.estado, 'agacharse');
    assert.equal(l.x, x0);
    assert.ok(agachado.alto < dePie.alto);
    assert.ok(agachado.y > dePie.y);
    assert.equal(agachado.y + agachado.alto, SUELO);
    assert.equal(l.cuadro, 1); // se queda en el último cuadro
    avanzar(e);
    assert.equal(l.estado, 'reposo');
    assert.equal(hurtbox(l).alto, dePie.alto);
  }
});

test('cuadro sigue las duraciones y crearPelea admite otras', () => {
  const e = nueva();
  const l = e.luchadores[0];
  const vistos = [];
  for (let i = 0; i < 40; i++) {
    avanzar(e, DER);
    vistos.push(l.cuadro);
  }
  assert.deepEqual(vistos.slice(0, 13), [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2]);
  assert.equal(vistos[36], 0); // bucle de 36 ticks
  const otra = crearPelea({ p1: 'brasa', p2: 'tundra', duraciones: { caminar: [1, 1, 1, 1, 1, 1] } });
  avanzar(otra, DER, 0, 3);
  assert.equal(otra.luchadores[0].cuadro, 2);
});

test('al cruzar por encima del rival, ambos voltean', () => {
  for (const id of ['brasa', 'voltio', 'marea', 'lince', 'ceiba', 'obsidiana']) {
    const e = nueva(id, 'brasa');
    colocar(e, 430, 500);
    const [a, b] = e.luchadores;
    assert.equal(a.mira, 1);
    assert.equal(b.mira, -1);
    avanzar(e, ARRIBA | DER);
    let ticks = 0;
    while (!a.enSuelo && ticks++ < 200) avanzar(e);
    avanzar(e);
    assert.ok(a.x > b.x, `${id} no cruzó: ${a.x} ${b.x}`);
    assert.equal(a.mira, -1);
    assert.equal(b.mira, 1);
  }
});

test('caminando uno contra otro no se atraviesan, tampoco contra las paredes', () => {
  for (const id of IDS) {
    const e = nueva(id, 'granito');
    avanzar(e, DER, IZQ, 200);
    const [a, b] = e.luchadores;
    assert.ok(a.x < b.x);
    assert.ok(!seSolapan(cajaEmpuje(a), cajaEmpuje(b)));

    for (const pared of ['izquierda', 'derecha']) {
      const p = nueva(id, 'granito');
      if (pared === 'izquierda') colocar(p, 100, 200);
      else colocar(p, 760, 860);
      const bits = pared === 'izquierda' ? [IZQ, IZQ] : [DER, DER];
      avanzar(p, ...bits, 500);
      const [c, d] = p.luchadores;
      assert.ok(c.x < d.x);
      assert.ok(!seSolapan(cajaEmpuje(c), cajaEmpuje(d)), `${id} ${pared}`);
      assert.ok(cajaEmpuje(c).x >= 0 && cajaEmpuje(d).x + cajaEmpuje(d).ancho <= ANCHO_ESCENARIO);
    }
  }
});

test('aterrizar sobre el rival acorralado los separa sin salir del escenario', () => {
  const e = nueva('marea', 'brasa');
  colocar(e, 100, 20);
  const [a, b] = e.luchadores;
  avanzar(e, ARRIBA | IZQ);
  for (let i = 0; i < 100; i++) avanzar(e, 0, 0);
  assert.ok(!seSolapan(cajaEmpuje(a), cajaEmpuje(b)));
  assert.ok(cajaEmpuje(a).x >= 0 && cajaEmpuje(b).x >= 0);
});

test('cajas: espejo y solape', () => {
  assert.deepEqual(cajaMundo([20, -70, 30, 14], 100, 320, 1), { x: 120, y: 250, ancho: 30, alto: 14 });
  assert.deepEqual(cajaMundo([20, -70, 30, 14], 100, 320, -1), { x: 50, y: 250, ancho: 30, alto: 14 });
  const a = { x: 0, y: 0, ancho: 10, alto: 10 };
  assert.ok(seSolapan(a, { x: 9, y: 9, ancho: 5, alto: 5 }));
  assert.ok(!seSolapan(a, { x: 10, y: 0, ancho: 5, alto: 5 }));
});

function partida(semilla, ticks, revisar) {
  const azar = crearRng(semilla);
  const e = nueva(IDS[enteroAleatorio(azar, 8)], IDS[enteroAleatorio(azar, 8)], semilla);
  const entradas = { p1: 0, p2: 0 };
  for (let i = 0; i < ticks; i++) {
    for (const k of ['p1', 'p2']) if (aleatorio(azar) < 0.08) entradas[k] = enteroAleatorio(azar, 128);
    pasoPelea(e, entradas);
    revisar?.(e, i);
  }
  return e;
}

test('estrés: invariantes durante miles de ticks con entradas pseudoaleatorias', () => {
  for (let semilla = 1; semilla <= 40; semilla++) {
    partida(semilla, 3000, (e, i) => {
      const donde = `semilla ${semilla} tick ${i}`;
      const [a, b] = e.luchadores;
      for (const l of e.luchadores) {
        const medio = obtenerPersonaje(l.id).cuerpo.ancho / 2;
        assert.ok(l.x >= medio - 1e-9 && l.x <= ANCHO_ESCENARIO - medio + 1e-9, donde);
        assert.ok(l.y <= SUELO && l.y > 100, donde);
        assert.equal(l.enSuelo, l.y === SUELO, donde);
        const enPantalla = l.x - e.camara.x;
        assert.ok(enPantalla >= medio - 1e-9 && enPantalla <= ANCHO_PANTALLA - medio + 1e-9, donde);
      }
      assert.ok(distancia(e) <= DISTANCIA_MAXIMA + 1e-9, donde);
      assert.ok(e.camara.x >= 0 && e.camara.x <= CAMARA_MAX, donde);
      const ca = cajaEmpuje(a);
      const cb = cajaEmpuje(b);
      const hundido = Math.min(ca.x + ca.ancho, cb.x + cb.ancho) - Math.max(ca.x, cb.x);
      assert.ok(!seSolapan(ca, cb) || hundido < 1e-6, donde);
    });
  }
});

test('determinismo: misma semilla y entradas dan estado idéntico, también tras pasar por JSON', () => {
  assert.deepEqual(partida(99, 2000), partida(99, 2000));
  const e = partida(5, 500);
  const copia = JSON.parse(JSON.stringify(e));
  assert.deepEqual(copia, e);
  avanzar(e, ARRIBA | DER, IZQ, 100);
  avanzar(copia, ARRIBA | DER, IZQ, 100);
  assert.deepEqual(copia, e);
  const r1 = crearRng(3);
  const r2 = crearRng(3);
  assert.deepEqual([aleatorio(r1), aleatorio(r1)], [aleatorio(r2), aleatorio(r2)]);
});

test('core y datos sin DOM, reloj real ni Math.random', () => {
  const carpeta = new URL('../src/core/', import.meta.url);
  const archivos = readdirSync(carpeta).filter((f) => f.endsWith('.js')).map((f) => new URL(f, carpeta));
  archivos.push(new URL('../src/data/personajes.js', import.meta.url));
  for (const archivo of archivos) {
    const codigo = readFileSync(archivo, 'utf8');
    assert.doesNotMatch(codigo, /\b(window|document|localStorage|performance)\b|Date\.now|Math\.random/, String(archivo));
  }
});
