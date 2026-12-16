// Impactos, bloqueo, daño, retroceso, derribo y estados (PLAN 5.3 y 5.4).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PERSONAJES } from '../src/datos/personajes.js';
import { HITSTOP } from '../src/datos/reglas.js';
import { calcularDanio } from '../src/logica/combate.js';
import { ESCENARIOS } from '../src/datos/escenarios.js';
import { crearPelea, pasoPelea, reiniciarRound } from '../src/logica/pelea.js';
import { crearRng } from '../src/logica/rng.js';

const IDS = Object.keys(PERSONAJES);
const BASICOS = ['golpe', 'patada', 'golpe_agachado', 'patada_agachada', 'ataque_aereo'];
const dp = (id) => ({ id, ...JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url))).cuerpo });
const e = (t = {}, pulsar = []) => ({
  arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false,
  ...t, pulsado: Object.fromEntries(pulsar.map((k) => [k, true])),
});

/** Pelea con J1 en x1 y J2 en x2, mirándose. */
function nueva(x1 = 480, x2 = 540, i = 'cobalto', j = 'cobalto') {
  const p = crearPelea({ semilla: 3, escenario: 'mercado', luchadores: [dp(i), dp(j)] });
  const [a, b] = p.luchadores;
  a.x = x1;
  b.x = x2;
  a.orientacion = x2 >= x1 ? 1 : -1;
  b.orientacion = -a.orientacion;
  return p;
}

const BOTONES = {
  golpe: [{}, 'golpe'], patada: [{}, 'patada'],
  golpe_agachado: [{ abajo: true }, 'golpe'], patada_agachada: [{ abajo: true }, 'patada'],
};

/** J[k] ejecuta `mov`; J[1-k] mantiene `teclas`. Devuelve los eventos de 60 ticks. */
function atacar(p, mov, teclas = {}, k = 0, ticks = 60) {
  const eventos = [];
  const [tAtk, boton] = BOTONES[mov] ?? [{}, 'golpe'];
  const atk = p.luchadores[k];
  if (mov === 'ataque_aereo') Object.assign(atk, { estado: 'saltar', y: -45, vy: 1, vx: 0 });
  for (let t = 0; t < ticks; t++) {
    const entradas = [null, null];
    entradas[k] = e(tAtk, t === 0 ? [boton] : []);
    entradas[1 - k] = e(typeof teclas === 'function' ? teclas(t) : teclas);
    eventos.push(...pasoPelea(p, ...entradas));
  }
  return eventos.filter((v) => v.tipo !== 'aterrizaje');
}

const ALTURA = { golpe: 'medio', patada: 'medio', golpe_agachado: 'bajo', patada_agachada: 'bajo', ataque_aereo: 'alto' };
const BLOQUEA = { alto: { pie: true, agachado: false }, medio: { pie: true, agachado: true }, bajo: { pie: false, agachado: true } };

test('todas las combinaciones de altura y bloqueo, con ambas orientaciones', () => {
  for (const mov of BASICOS) {
    assert.equal(PERSONAJES.cobalto.movimientos[mov].altura, ALTURA[mov]);
    for (const k of [0, 1]) {
      for (const lado of [1, -1]) {
        for (const postura of ['nada', 'pie', 'agachado']) {
          const p = nueva(500 - 30 * lado, 500 + 30 * lado);
          const def = p.luchadores[1 - k];
          const atras = def.orientacion === 1 ? 'izq' : 'der';
          const teclas = postura === 'nada' ? {} : { [atras]: true, abajo: postura === 'agachado' };
          // Retrocede justo antes de la fase activa: antes se saldría del alcance.
          const desde = PERSONAJES.cobalto.movimientos[mov].arranque - 1;
          const eventos = atacar(p, mov, (t) => (t >= desde ? teclas : {}), k);
          const bloquea = postura !== 'nada' && BLOQUEA[ALTURA[mov]][postura];
          const caso = `${mov} J${k + 1} lado ${lado} ${postura}`;
          assert.equal(eventos.length, 1, `${caso}: ${JSON.stringify(eventos)}`);
          assert.equal(eventos[0].tipo, bloquea ? 'bloqueo' : 'golpe', caso);
          assert.deepEqual([eventos[0].atacante, eventos[0].defensor, eventos[0].movimiento], [k, 1 - k, mov]);
          assert.equal(def.vida, def.vidaMax - (bloquea ? 0 : PERSONAJES.cobalto.movimientos[mov].danio), caso);
          assert.equal(p.luchadores[k].vida, p.luchadores[k].vidaMax);
        }
      }
    }
  }
});

test('no se bloquea atacando, en el aire ni de espaldas', () => {
  const p = nueva();
  p.luchadores[1].estado = 'saltar';
  p.luchadores[1].y = -40;
  p.luchadores[1].vy = -3;
  assert.equal(atacar(p, 'patada', { der: true })[0].tipo, 'golpe');
  const q = nueva();
  pasoPelea(q, e({}, ['golpe']), e({ der: true }, ['patada']));
  assert.ok(atacarHasta(q, { der: true }).every((v) => v.tipo === 'golpe'));
});
function atacarHasta(p, t2) {
  const eventos = [];
  for (let t = 0; t < 40; t++) eventos.push(...pasoPelea(p, e(), e(t2)));
  return eventos;
}

test('golpe mutuo en el mismo tick: ambos reciben daño', () => {
  const p = nueva();
  const eventos = [...pasoPelea(p, e({}, ['golpe']), e({}, ['golpe']))];
  for (let t = 0; t < 40; t++) eventos.push(...pasoPelea(p, e(), e()));
  assert.deepEqual(eventos.map((v) => [v.tipo, v.atacante]), [['golpe', 0], ['golpe', 1]]);
  const [a, b] = p.luchadores;
  assert.equal(a.vida, b.vida);
  assert.equal(a.vida, a.vidaMax - 55);
});

test('doble KO en el mismo tick', () => {
  const p = nueva();
  p.luchadores.forEach((l) => (l.vida = 1));
  const eventos = [...pasoPelea(p, e({}, ['golpe']), e({}, ['golpe']))];
  for (let t = 0; t < 40; t++) eventos.push(...pasoPelea(p, e(), e()));
  assert.deepEqual(eventos.filter((v) => v.tipo === 'ko').map((v) => v.jugador).sort(), [0, 1]);
});

test('cada ataque impacta una sola vez y dos cuerpos quietos nunca se dañan', () => {
  const p = nueva(480, 538);
  for (let t = 0; t < 300; t++) assert.deepEqual(pasoPelea(p, e({ der: true }), e({ izq: true })), []);
  assert.equal(p.luchadores[0].vida, 1000);
  for (const mov of BASICOS) assert.equal(atacar(nueva(), mov).length, 1, mov);
});

test('retroceso, aturdimiento, hitstop y recuperación', () => {
  const p = nueva();
  const [, b] = p.luchadores;
  let t = 0;
  let eventos = pasoPelea(p, e({}, ['patada']), e());
  while (!eventos.length) {
    eventos = pasoPelea(p, e(), e());
    assert.ok(++t < 30);
  }
  assert.equal(p.hitstop, HITSTOP.golpe);
  assert.equal(b.estado, 'recibir_golpe');
  const x = b.x;
  for (let i = 0; i < HITSTOP.golpe; i++) pasoPelea(p, e(), e());
  assert.equal(b.x, x, 'congelado durante el hitstop');
  // Aturdido: ni camina ni ataca.
  let ocupados = 0;
  while (b.estado === 'recibir_golpe') {
    pasoPelea(p, e(), e({ der: true }, ['golpe']));
    assert.ok(++ocupados < 40);
  }
  assert.equal(ocupados, PERSONAJES.cobalto.movimientos.patada.aturdimiento.golpe);
  assert.ok(b.x > x + 20, `retroceso ${b.x - x}`);
  assert.deepEqual(eventos[0].energia, PERSONAJES.cobalto.movimientos.patada.energia);
});

test('un botón pulsado durante el hitstop sale al terminar', () => {
  const p = nueva();
  while (!pasoPelea(p, e({}, ['golpe']), e()).length);
  pasoPelea(p, e(), e());
  const q = p.luchadores[0];
  q.ataque = null;
  q.estado = 'reposo';
  pasoPelea(p, e({}, ['patada']), e());
  while (p.hitstop) pasoPelea(p, e(), e());
  pasoPelea(p, e(), e());
  assert.equal(q.estado, 'patada');
});

test('en la esquina el retroceso pasa al atacante', () => {
  for (const [pared, sentido] of [[ESCENARIOS.mercado.limiteDer, 1], [ESCENARIOS.mercado.limiteIzq, -1]]) {
    const p = nueva(pared - sentido * 58, pared);
    const [a, b] = p.luchadores;
    atacar(p, 'patada');
    assert.equal(b.x, pared);
    assert.ok(Math.abs(b.x - a.x) > 58 + 15, `atacante separado ${Math.abs(b.x - a.x)}`);
  }
  // Cerca de la pared pero sin tocarla: el sobrante también rebota al atacante.
  const pared = ESCENARIOS.mercado.limiteDer;
  const p = nueva(pared - 66, pared - 8);
  atacar(p, 'patada');
  assert.equal(p.luchadores[1].x, pared);
  assert.ok(p.luchadores[0].x < pared - 70);
});

test('el daño usa los multiplicadores de atacante y defensor', () => {
  assert.equal(calcularDanio(75, { id: 'tonelada' }, { id: 'ocote' }), Math.round((75 * 1.25) / 0.9));
});

test('derribo sin KO: cae, se levanta invulnerable y vuelve a actuar', () => {
  const p = nueva();
  const [, b] = p.luchadores;
  const vistos = [];
  atacar(p, 'patada_agachada', {}, 0, 25);
  assert.equal(b.estado, 'caer');
  for (let t = 0; t < 120 && b.estado !== 'reposo'; t++) {
    pasoPelea(p, e(), e());
    if (b.estado === 'caer' || b.estado === 'levantarse') {
      const vida = b.vida;
      p.luchadores[0].ataque = null;
      p.luchadores[0].estado = 'reposo';
      p.luchadores[0].x = b.x - 50;
      pasoPelea(p, e({}, ['patada']), e());
      assert.equal(b.vida, vida, 'un derribado no recibe golpes');
    }
    if (vistos.at(-1) !== b.estado) vistos.push(b.estado);
  }
  assert.deepEqual(vistos, ['caer', 'levantarse', 'reposo']);
});

test('KO en el aire termina tendido en el suelo y permanece', () => {
  const p = nueva();
  const [, b] = p.luchadores;
  Object.assign(b, { estado: 'saltar', y: -30, vy: -5, vida: 1 });
  const eventos = atacar(p, 'patada', {}, 0, 200);
  assert.deepEqual(eventos.map((v) => v.tipo), ['golpe', 'ko']);
  assert.equal(eventos[0].danio, 1);
  assert.equal(eventos[1].jugador, 1);
  assert.deepEqual([b.vida, b.estado, b.y], [0, 'caer', 0]);
});

test('reiniciarRound restaura vida y posiciones y conserva lo indicado', () => {
  const p = nueva();
  p.luchadores[1].vida = 1;
  atacar(p, 'patada');
  p.hitstop = 3;
  reiniciarRound(p, [{ energiaBarra: 40 }]);
  const [a, b] = p.luchadores;
  assert.deepEqual([a.x, b.x, a.vida, b.vida, b.estado, b.ataque, b.empujeX, p.hitstop], [412, 612, 1000, 1000, 'reposo', null, 0, 0]);
  assert.equal(a.energiaBarra, 40);
});

test('ignorarEntradas no deja acciones atascadas con teclas mantenidas', () => {
  const p = nueva(412, 612);
  const mantenida = e({ der: true, abajo: false, golpe: true }, ['golpe']);
  for (let t = 0; t < 30; t++) pasoPelea(p, mantenida, mantenida, { ignorarEntradas: true });
  assert.deepEqual(p.luchadores.map((l) => [l.estado, l.x]), [['reposo', 412], ['reposo', 612]]);
  pasoPelea(p, e({ golpe: true }), e());
  assert.equal(p.luchadores[0].estado, 'reposo');
});

test('cifra de golpes para el KO (64 parejas, media de golpe y patada)', (t) => {
  const cifras = [];
  for (const i of IDS) {
    for (const j of IDS) {
      const movs = PERSONAJES[i].movimientos;
      const media = BASICOS.reduce((s, m) => s + calcularDanio(movs[m].danio, { id: i }, { id: j }), 0) / BASICOS.length;
      cifras.push(Math.ceil(PERSONAJES[j].vida / media));
    }
  }
  const media = cifras.reduce((a, b) => a + b) / cifras.length;
  t.diagnostic(`golpes para KO: mínimo ${Math.min(...cifras)}, media ${media.toFixed(1)}, máximo ${Math.max(...cifras)}`);
  assert.ok(media >= 12 && media <= 20);
  assert.ok(Math.min(...cifras) >= 10 && Math.max(...cifras) <= 24);
});

test('fuzz sembrado: nadie sale del escenario ni queda atrapado', () => {
  const vistos = new Set();
  let n = 0;
  for (const i of IDS) {
    for (const j of IDS) {
      const azar = crearRng(500 + n++);
      const p = nueva(412, 612, i, j);
      const teclas = [{}, {}];
      const edad = [0, 0];
      for (let t = 0; t < 2000; t++) {
        const entradas = [0, 1].map((k) => {
          if (azar() < 0.1) {
            const hacia = p.luchadores[1 - k].x > p.luchadores[k].x ? 'der' : 'izq';
            const dir = azar() < 0.6 ? hacia : azar() < 0.5 ? 'izq' : 'der';
            teclas[k] = { [dir]: azar() < 0.8, arriba: azar() < 0.15, abajo: azar() < 0.25 };
          }
          return e(teclas[k], [azar() < 0.06 && 'golpe', azar() < 0.06 && 'patada'].filter(Boolean));
        });
        const congelado = p.hitstop > 0;
        pasoPelea(p, ...entradas);
        p.luchadores.forEach((l, k) => {
          const c = `${i} vs ${j} tick ${t} ${l.estado}`;
          vistos.add(l.estado);
          assert.ok(Number.isFinite(l.x) && l.x >= ESCENARIOS.mercado.limiteIzq && l.x <= ESCENARIOS.mercado.limiteDer && l.y <= 0 && l.y > -200, `${c} x=${l.x} y=${l.y}`);
          assert.ok(l.vida >= 0 && l.vida <= l.vidaMax, c);
          if (['reposo', 'caminar', 'agacharse'].includes(l.estado) || l.vida === 0) edad[k] = 0;
          else if (!congelado && l.estado !== 'saltar') assert.ok(++edad[k] < 400, `atrapado: ${c}`);
          assert.ok(l.tickEstado < 2000, c);
        });
        if (p.luchadores.some((l) => l.vida === 0 && l.y === 0) && azar() < 0.02) reiniciarRound(p);
      }
    }
  }
  for (const estado of [...BASICOS, 'bloqueo', 'bloqueo_agachado', 'recibir_golpe', 'caer', 'levantarse']) {
    assert.ok(vistos.has(estado), `el fuzz no llegó a ${estado}`);
  }
});
