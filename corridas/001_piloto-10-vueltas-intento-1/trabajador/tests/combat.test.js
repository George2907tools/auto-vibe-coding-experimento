// Matriz de T-10 (M2.2, M2.3): cada celda, con los 8 personajes como atacante y defensor y en ambas orientaciones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pasoMatch, crearMatch } from '../src/engine/match.js';
import { GOLPES, ORDEN_GOLPES, golpeDe, duracionGolpe, frameDeGolpe, faseDeGolpe } from '../src/data/moves.js';
import { PERSONAJES, personajePorId } from '../src/data/characters.js';
import { medioDe } from '../src/engine/physics.js';
import { LIMITES } from '../src/data/stages.js';
import { IDS, DATOS, CUERPOS, E, NADA, BAJOS, COLUMNAS, montar, paso, intercambio, entradaAtaque, sostener } from './_combate.js';

// 'h' golpea, 'b' bloqueado, '-' sin contacto (pasa por debajo)
const MATRIZ = {
  highPunch: ['h', 'b', 'h', 'h', 'h'],
  punch: ['h', 'b', 'h', 'b', 'h'],
  kick: ['h', 'b', 'h', 'b', 'h'],
  crouchKick: ['h', 'h', 'h', 'b', '-'],
  crouchPunch: ['h', 'h', 'h', 'b', '-'],
  jumpKick: ['h', 'b', 'h', 'h', 'h'],
};
const ORIENTACIONES = [[0, true], [1, false], [0, false], [1, true]];
const danoEsperado = (id, golpe) => Math.round(golpeDe(id, golpe).dano * personajePorId(id).stats.dano);

/** Alturas del defensor en el aire a las que se busca contacto. */
const ALTURAS = [5, 15, 25, 35, 45, 55, 65, 75, 85, 95];

function comprobar(r, atacante, golpe, esperado, contexto) {
  assert.equal(r.impactos.length, 1, `${contexto}: ${r.impactos.length} impactos`);
  const [ev] = r.impactos;
  const g = golpeDe(atacante, golpe);
  assert.equal(ev.tipo, esperado === 'b' ? 'block' : 'hit', contexto);
  assert.equal(ev.golpe, golpe, contexto);
  const dano = esperado === 'b' ? 0 : danoEsperado(atacante, golpe);
  assert.equal(ev.dano, dano, contexto);
  assert.equal(r.d.vida, r.d.stats.vida - dano, contexto);
  if (esperado === 'b') assert.deepEqual([r.d.estado, r.d.reloj], ['block', g.bloqueo], contexto);
  else if (golpe === 'crouchKick' || r.enAireAlGolpe) assert.equal(r.d.estado, 'launch', contexto);
  else assert.deepEqual([r.d.estado, r.d.reloj], ['hit', g.aturdimiento], contexto);
  assert.equal(r.m.congelado, g.pausa, contexto);
}

for (const [golpe, fila] of Object.entries(MATRIZ)) {
  COLUMNAS.forEach((columna, c) => {
    const esperado = fila[c];
    test(`matriz ${golpe} x ${columna} => ${{ h: 'golpea', b: 'bloqueado', '-': 'sin contacto' }[esperado]} (64 cruces, ambas orientaciones)`, () => {
      for (const a of IDS) {
        for (const d of IDS) {
          for (const [quien, izq] of ORIENTACIONES) {
            const ctx = `${golpe} ${a}>${d} ${columna} p${quien + 1} ${izq ? 'izq' : 'der'}`;
            if (columna !== 'aire') {
              // cuatro momentos distintos de la respiracion de idle
              for (const espera of [8, 15, 23, 30]) comprobar(intercambio(a, d, golpe, columna, { quien, izq, espera }), a, golpe, esperado, `${ctx} espera ${espera}`);
              continue;
            }
            let contactos = 0;
            for (const altura of esperado === '-' ? [60, 75, 90, 110] : ALTURAS) {
              const r = intercambio(a, d, golpe, columna, { quien, izq, altura, alturaAtacante: altura });
              if (esperado === '-') {
                assert.deepEqual(r.impactos, [], `${ctx} altura ${altura}`);
                assert.equal(r.d.vida, r.d.stats.vida, ctx);
              } else if (r.impactos.length) {
                contactos++;
                r.enAireAlGolpe = true;
                comprobar(r, a, golpe, 'h', `${ctx} altura ${altura}`); // nunca hay bloqueo aereo
              }
            }
            if (esperado !== '-') assert.ok(contactos > 0, `${ctx}: ninguna altura da contacto`);
          }
        }
      }
    });
  });
}

test('highPunch alcanza la cabeza del agachado (bloqueando o no) con los 8 personajes', () => {
  for (const a of IDS) {
    for (const d of IDS) {
      const r = intercambio(a, d, 'highPunch', 'agachadoBloqueando');
      assert.equal(r.impactos[0]?.tipo, 'hit', `${a}>${d}`);
      assert.equal(r.d.estado, 'hit');
    }
  }
});

test('datos: seis golpes, fases y frames del sprite coherentes para los 8 personajes', () => {
  assert.deepEqual([...ORDEN_GOLPES].sort(), ['crouchKick', 'crouchPunch', 'highPunch', 'jumpKick', 'kick', 'punch']);
  assert.deepEqual(Object.values(GOLPES).map((g) => g.altura), ['mid', 'mid', 'high', 'low', 'low', 'air']);
  for (const id of IDS) {
    for (const golpe of ORDEN_GOLPES) {
      const g = golpeDe(id, golpe);
      const frames = DATOS[id].anims[golpe];
      for (const k of ['inicio', 'activo', 'recuperacion', 'dano', 'bloqueo', 'retroceso', 'pausa']) assert.ok(g[k] > 0, `${id} ${golpe} ${k}`);
      const vistos = new Set();
      let anterior = 0;
      for (let t = 0; t < duracionGolpe(g); t++) {
        const i = frameDeGolpe(frames, g, t);
        assert.ok((i >= anterior || golpe === 'jumpKick') && i < frames.length, `${id} ${golpe} t=${t} frame ${i}`);
        anterior = i;
        vistos.add(i);
        assert.equal(frames[i].active, faseDeGolpe(g, t) === 'activo', `${id} ${golpe} t=${t}: el dibujo no coincide con la fase`);
      }
      assert.equal(vistos.size, frames.length, `${id} ${golpe}: se ven todos los frames`);
    }
  }
  assert.equal(new Set(IDS.map((id) => JSON.stringify(ORDEN_GOLPES.map((g) => golpeDe(id, g))))).size, 8, 'cada personaje tiene sus tiempos');
});

test('el motor dibuja el frame de la fase y la hitbox solo existe en la fase activa', async () => {
  const { hitboxDe } = await import('../src/engine/collision.js');
  for (const id of IDS) {
    for (const golpe of ORDEN_GOLPES.filter((g) => g !== 'jumpKick')) {
      const esc = montar(id, 'kaira', { golpe, distancia: 300 });
      const previa = BAJOS.has(golpe) ? E('down') : NADA;
      paso(esc, entradaAtaque(esc, golpe), NADA);
      const g = golpeDe(id, golpe);
      for (let t = 0; t < duracionGolpe(g); t++) {
        assert.equal(esc.a.ataque.t, t, `${id} ${golpe}`);
        assert.equal(Boolean(hitboxDe(esc.a, DATOS[id])), faseDeGolpe(g, t) === 'activo', `${id} ${golpe} t=${t}`);
        paso(esc, previa, NADA);
      }
      assert.equal(esc.a.ataque, null, `${id} ${golpe} termina`);
      assert.equal(esc.a.estado, BAJOS.has(golpe) ? 'crouch' : 'idle');
    }
  }
});

test('mantener el boton no repite; el ataque interrumpe el movimiento y no se puede actuar durante el', () => {
  const esc = montar('kaira', 'tolo', { distancia: 300 });
  const x = esc.a.x;
  let ataques = 0;
  for (let i = 0; i < 120; i++) ataques += paso(esc, E('punch'), NADA).filter((e) => e.tipo === 'ataque').length;
  assert.equal(ataques, 1);
  assert.equal(esc.a.x, x);
  paso(esc, NADA, NADA);
  paso(esc, E('punch'), NADA);
  for (let i = 0; i < 6; i++) {
    paso(esc, E('left', 'up', 'kick'), NADA);
    assert.deepEqual([esc.a.estado, esc.a.ataque.id, esc.a.x, esc.a.altura], ['attack', 'punch', x, 0]);
  }
});

test('un golpe impacta una sola vez aunque las cajas sigan solapadas', () => {
  for (const golpe of ORDEN_GOLPES) {
    const esc = montar('ofira', 'obsidio', { golpe });
    const eventos = [];
    for (let i = 0; i < 100; i++) {
      if (golpe === 'jumpKick' && i < 30) sostener(esc.a, 30);
      esc.d.empuje = null; // se queda al alcance
      eventos.push(...paso(esc, i === 0 ? entradaAtaque(esc, golpe) : BAJOS.has(golpe) ? E('down') : NADA, NADA));
      if (esc.d.estado === 'hit') esc.d.x = esc.a.x + esc.distancia;
    }
    assert.equal(eventos.filter((e) => e.tipo === 'hit').length, 1, golpe);
    assert.equal(eventos.filter((e) => e.tipo === 'whiff').length, 0, golpe);
  }
});

test('whiff: un golpe al aire lo anuncia una sola vez y no cambia la vida', () => {
  const esc = montar('teo', 'kaira', { distancia: 300 });
  const eventos = [];
  for (let i = 0; i < 40; i++) eventos.push(...paso(esc, i ? NADA : E('kick'), NADA));
  assert.equal(eventos.filter((e) => e.tipo === 'whiff').length, 1);
  assert.equal(esc.d.vida, esc.d.stats.vida);
});

test('golpes simultaneos: ambos reciben y no hay ventaja del jugador 1', () => {
  for (const id of IDS) {
    for (const golpe of ['punch', 'kick', 'highPunch']) {
      const esc = montar(id, id, { golpe });
      const eventos = [];
      for (let i = 0; i < 40; i++) {
        const der = i ? NADA : golpe === 'highPunch' ? E('punch', 'left') : E(golpe);
        const izq = i ? NADA : golpe === 'highPunch' ? E('punch', 'right') : E(golpe);
        eventos.push(...pasoMatch(esc.m, izq, der));
      }
      assert.deepEqual(eventos.filter((e) => e.tipo === 'hit').map((e) => e.jugador), [0, 1], `${id} ${golpe}`);
      const [a, b] = esc.m.luchadores;
      assert.equal(a.vida, b.vida, `${id} ${golpe}`);
      assert.ok(a.vida < a.stats.vida);
      assert.ok(Math.abs((a.x + b.x) / 2 - 480) < 1e-6, `${id} ${golpe}: simetria`);
    }
  }
});

test('retroceso: empuja al defensor; contra la pared el retroceso pasa al atacante', () => {
  for (const id of IDS) {
    for (const izq of [true, false]) {
      const libre = montar(id, id, { izq });
      const [ax, dx] = [libre.a.x, libre.d.x];
      for (let i = 0; i < 60; i++) paso(libre, i ? NADA : E('punch'), NADA);
      assert.ok(Math.abs(Math.abs(libre.d.x - dx) - golpeDe(id, 'punch').retroceso) < 1e-6, `${id} libre ${libre.d.x - dx}`);
      assert.equal(libre.a.x, ax);

      const pared = montar(id, id, { izq });
      pared.d.x = izq ? LIMITES.derecha - medioDe(pared.d) : LIMITES.izquierda + medioDe(pared.d);
      pared.a.x = pared.d.x + (izq ? -1 : 1) * pared.distancia;
      const [px, qx] = [pared.a.x, pared.d.x];
      for (let i = 0; i < 60; i++) paso(pared, i ? NADA : E('punch'), NADA);
      assert.ok(Math.abs(pared.d.x - qx) < 1e-6, `${id} pared defensor`);
      assert.ok(Math.abs(Math.abs(pared.a.x - px) - golpeDe(id, 'punch').retroceso) < 1e-6, `${id} pared atacante ${pared.a.x - px}`);
    }
  }
});

test('barrido: derriba; el caido es invulnerable hasta levantarse y recupera el control al terminar getup', () => {
  for (const id of IDS) {
    const esc = montar('kaira', id, { golpe: 'crouchKick' });
    const vistos = [];
    let pasos = 0;
    let vida = null;
    for (; pasos < 240; pasos++) {
      // el atacante sigue pegando al caido
      const ataca = pasos === 0 || (pasos % 30 === 0 && ['down', 'getup'].includes(esc.d.estado));
      paso(esc, ataca ? E('down', 'kick') : E('down'), vida !== null && esc.d.estado !== 'idle' ? E('punch') : NADA);
      if (vistos.at(-1) !== esc.d.estado) vistos.push(esc.d.estado);
      if (esc.d.estado === 'launch') vida ??= esc.d.vida;
      if (vida !== null && esc.d.estado === 'idle') break;
      if (vida !== null) assert.equal(esc.d.vida, vida, `${id}: golpeado estando en ${esc.d.estado}`);
    }
    assert.deepEqual(vistos, ['idle', 'launch', 'down', 'getup', 'idle'], id);
    paso(esc, NADA, E('up'));
    assert.equal(esc.d.estado, 'air', `${id} recupera el control`);
  }
});

test('golpeado en el aire: cae y termina en el suelo', () => {
  for (const id of IDS) {
    const esc = montar('tolo', id, { columna: 'aire' });
    for (let i = 0; i < 12 && esc.d.estado !== 'launch'; i++) {
      sostener(esc.d, 30);
      paso(esc, i ? NADA : E('kick'), NADA);
    }
    assert.equal(esc.d.estado, 'launch', id);
    for (let i = 0; i < 90; i++) paso(esc, NADA, E('punch', 'up'));
    assert.equal(esc.d.altura, 0);
    assert.ok(['down', 'getup', 'idle', 'air'].includes(esc.d.estado));
  }
});

test('vida 0: nunca negativa, evento ko y queda en el suelo', () => {
  for (const golpe of ['punch', 'crouchKick']) {
    const esc = montar('obsidio', 'kaira', { golpe });
    esc.d.vida = 1;
    const eventos = [];
    for (let i = 0; i < 300; i++) {
      // al caido se le intenta mover: no puede
      eventos.push(...paso(esc, i ? NADA : entradaAtaque(esc, golpe), esc.d.vida === 0 ? E(i % 7 ? 'up' : 'punch') : NADA));
    }
    assert.equal(esc.d.vida, 0);
    assert.equal(eventos.filter((e) => e.tipo === 'ko').length, 1, golpe);
    assert.deepEqual([esc.d.estado, esc.d.altura, esc.d.anim], ['ko', 0, 'fall'], golpe);
  }
});

test('bloqueo cuando el rival cruza de lado: "atras" cambia con la posicion', () => {
  for (const izq of [true, false]) {
    for (const [tecla, tipo] of [['antes', 'hit'], ['ahora', 'block']]) {
      const esc = montar('kaira', 'teo', { izq });
      // el atacante pasa al otro lado del defensor
      const viejoAtras = esc.atrasDef;
      esc.a.x = esc.d.x + (izq ? 1 : -1) * esc.distancia;
      esc.a.mirando = -esc.a.mirando;
      paso(esc, NADA, NADA);
      const atras = tecla === 'antes' ? viejoAtras : viejoAtras === 'left' ? 'right' : 'left';
      const eventos = [];
      for (let i = 0; i < 20; i++) eventos.push(...paso(esc, i ? NADA : E('punch'), E(atras)));
      const golpes = eventos.filter((e) => e.tipo === 'hit' || e.tipo === 'block');
      if (tecla === 'ahora') assert.deepEqual(golpes.map((e) => e.tipo), [tipo]);
      else assert.ok(golpes.every((e) => e.tipo === 'hit') , 'la tecla del lado viejo ya no bloquea');
    }
  }
});

test('en guardia no se camina hacia atras; sin ataque cerca, atras camina', () => {
  const esc = montar('kaira', 'teo');
  paso(esc, E('punch'), E('right'));
  const x = esc.d.x;
  paso(esc, NADA, E('right'));
  assert.deepEqual([esc.d.estado, esc.d.x], ['block', x]);
  for (let i = 0; i < 60; i++) paso(esc, NADA, E('right'));
  assert.equal(esc.d.estado, 'walk');
});

test('todos los golpes alcanzan a un rival en contacto en los 64 cruces', () => {
  const fallos = [];
  for (const golpe of ORDEN_GOLPES) {
    for (const a of IDS) {
      for (const d of IDS) {
        const r = intercambio(a, d, golpe, 'pie');
        if (r.impactos[0]?.tipo !== 'hit') fallos.push(`${golpe} ${a}>${d}`);
      }
    }
  }
  assert.deepEqual(fallos, []);
});

test('fuzz con ataques (48000 pasos): nadie atrapado, sin NaN, vida valida y determinista', () => {
  const teclas = ['up', 'down', 'left', 'right', 'punch', 'kick'];
  const correr = (semilla) => {
    let s = semilla;
    const azar = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const huellas = [];
    let golpes = 0;
    for (let partida = 0; partida < 8; partida++) {
      const m = crearMatch({ p1: IDS[partida], p2: IDS[(partida + 3 + semilla) % 8], datos: DATOS });
      let in1 = NADA, in2 = NADA;
      const episodio = [{}, {}]; // cuanto lleva cada uno en el mismo estado ocupado
      const azarInput = (yo, rival) => {
        const acercar = rival.x > yo.x ? 'right' : 'left';
        const r = E(...teclas.filter(() => azar() < 0.18));
        if (azar() < 0.4) Object.assign(r, { left: false, right: false, [acercar]: true });
        return r;
      };
      for (let p = 0; p < 6000; p++) {
        const [a, b] = m.luchadores;
        if (p % 5 === 0) { in1 = azarInput(a, b); in2 = azarInput(b, a); }
        golpes += pasoMatch(m, in1, in2).filter((e) => e.tipo === 'hit').length;
        m.luchadores.forEach((f, i) => {
          if (f.vida < f.stats.vida / 2 && p % 1500 === 1499) f.vida = f.stats.vida;
          for (const k of ['x', 'y', 'altura', 'vx', 'vy', 'frame', 'vida', 'reloj']) assert.ok(Number.isFinite(f[k]), `${k}=${f[k]} paso ${p}`);
          assert.ok(f.vida >= 0);
          assert.ok(f.frame >= 0 && f.frame < m.datos[i].animations[f.anim].frames, `${f.anim} ${f.frame}`);
          assert.ok(f.x - medioDe(f) >= LIMITES.izquierda - 1e-6 && f.x + medioDe(f) <= LIMITES.derecha + 1e-6, `fuera ${f.x}`);
          const e = episodio[i];
          if (['idle', 'walk', 'crouch', 'ko'].includes(f.estado) || e.estado !== f.estado || e.ataque !== f.ataque) Object.assign(e, { estado: f.estado, ataque: f.ataque, n: 0 });
          else if (m.congelado === 0) assert.ok(++e.n < 90, `atrapado en ${f.estado} ${f.anim} paso ${p} partida ${partida}`);
        });
      }
      // sin entradas todos vuelven a estar quietos (salvo el KO)
      for (let p = 0; p < 200; p++) pasoMatch(m, NADA, NADA);
      for (const f of m.luchadores) assert.ok(f.estado === 'idle' || f.estado === 'ko', `queda en ${f.estado}`);
      huellas.push(JSON.stringify(m));
    }
    assert.ok(golpes > 100, `pocos golpes: ${golpes}`);
    return huellas;
  };
  assert.deepEqual(correr(7), correr(7));
});

test('constantes usadas por la matriz: cuerpos de los 8', () => {
  for (const p of PERSONAJES) assert.ok(CUERPOS[p.id].medio >= CUERPOS[p.id].medioAgachado, p.id);
});
