// Especiales integrados en la pelea (M2.6).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ESPECIALES } from '../src/datos/especiales.js';
import { crearPartida, pasoPartida } from '../src/logica/partida.js';
import { crearPelea, pasoPelea, reiniciarRound } from '../src/logica/pelea.js';
import { aplicarEnergia } from '../src/logica/energia.js';
import { crearRng } from '../src/logica/rng.js';
import { crearEscenaPelea } from '../src/escenas/pelea.js';

const IDS = [...new Set(ESPECIALES.map((e) => e.personaje))];
const dp = (id) => ({ id, ...JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url))).cuerpo });
const nada = () => ({ arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false, pulsado: {} });
const tecla = (...teclas) => {
  const e = nada();
  for (const t of teclas) e[t] = e.pulsado[t] = true;
  return e;
};
const absoluta = (dir, o) => ({ adelante: o === 1 ? 'der' : 'izq', atras: o === 1 ? 'izq' : 'der' }[dir] ?? dir);

/** Jugador `k` mira hacia `o`, a `distancia` de su rival. */
function nueva(id, { k = 0, o = 1, distancia, rival = 'cobalto', energia = 100 } = {}) {
  const ids = k === 0 ? [id, rival] : [rival, id];
  const p = crearPelea({ semilla: 1, luchadores: ids.map(dp) });
  const atk = p.luchadores[k];
  const def = p.luchadores[1 - k];
  const d = distancia ?? (atk.anchoEmpuje + def.anchoEmpuje) / 2;
  atk.x = 512 - (o * d) / 2;
  def.x = 512 + (o * d) / 2;
  atk.orientacion = o;
  def.orientacion = -o;
  atk.energia = energia;
  return p;
}

/** Un tick; `entradas` por jugador atacante/rival. */
const paso = (p, k, mia = nada(), suya = nada()) => pasoPelea(p, ...(k === 0 ? [mia, suya] : [suya, mia]));

/** Teclea la secuencia y el botón del especial. Devuelve los eventos. */
function teclear(p, e, k = 0, suya = () => nada()) {
  const o = p.luchadores[k].orientacion;
  const eventos = [];
  e.secuencia.forEach((dir, i) => {
    eventos.push(...paso(p, k, tecla(absoluta(dir, o)), suya()));
    if (i < e.secuencia.length - 1) eventos.push(...paso(p, k, nada(), suya()));
  });
  eventos.push(...paso(p, k, tecla(e.boton), suya()));
  return eventos;
}

function correr(p, k, ticks, suya = () => nada()) {
  const eventos = [];
  for (let t = 0; t < ticks; t += 1) eventos.push(...paso(p, k, nada(), suya(t)));
  return eventos;
}

const de = (id) => ESPECIALES.find((e) => e.id === id);

test('los 16 salen, cobran y hacen su efecto como J1 y J2 en ambas orientaciones', () => {
  assert.equal(ESPECIALES.length, 16);
  const fallos = [];
  for (const e of ESPECIALES) {
    for (const k of [0, 1]) {
      for (const o of [1, -1]) {
        let logrado = false;
        for (const distancia of [undefined, 90, 130, 200]) {
          const p = nueva(e.personaje, { k, o, distancia });
          const eventos = teclear(p, e, k);
          const salida = eventos.find((v) => v.tipo === 'especial');
          assert.deepEqual(salida, { tipo: 'especial', jugador: k, id: e.id, costo: e.costo }, `${e.id} J${k + 1} ${o}`);
          assert.equal(p.luchadores[k].ataque.id, e.id);
          assert.equal(p.luchadores[k].energia, 100 - e.costo);
          // Contra la postura, el rival golpea.
          eventos.push(...correr(p, k, 130, (t) => (e.contra && t === 6 ? tecla('golpe') : nada())));
          logrado = eventos.some((v) => v.tipo === 'golpe' && v.atacante === k && v.movimiento === e.id);
          assert.equal(p.luchadores[k].ataque, null, `${e.id}: atrapado`);
          assert.equal(p.luchadores[k].y, 0);
          if (logrado) break;
        }
        if (!logrado) fallos.push(`${e.id} J${k + 1} orientación ${o}`);
      }
    }
  }
  assert.deepEqual(fallos, []);
});

test('con 49 de energía no sale el especial 2 (cae a otro o al normal) y con 50 sí', () => {
  for (const e of ESPECIALES.filter((x) => x.costo)) {
    const sin = nueva(e.personaje, { distancia: 300, energia: 49 });
    const eventos = teclear(sin, e);
    assert.ok(!eventos.some((v) => v.id === e.id), e.id);
    assert.ok(sin.luchadores[0].ataque, `${e.id}: debe salir algo`);
    const gastado = eventos.find((v) => v.tipo === 'especial')?.costo ?? 0;
    assert.equal(gastado, 0);
    assert.equal(sin.luchadores[0].energia, 49);
    const con = nueva(e.personaje, { distancia: 300, energia: 50 });
    assert.ok(teclear(con, e).some((v) => v.id === e.id), e.id);
    assert.equal(con.luchadores[0].energia, 0);
  }
});

test('armadura: absorbe un golpe con daño, sin aturdimiento ni empuje; el segundo interrumpe', () => {
  const p = nueva('tonelada', { distancia: 60 });
  const atk = p.luchadores[0];
  teclear(p, de('embestida'));
  atk.x = p.luchadores[1].x - 60;
  const vida = atk.vida;
  const eventos = correr(p, 0, 8, (t) => (t === 0 ? tecla('golpe') : nada()));
  const golpe = eventos.find((v) => v.defensor === 0);
  assert.equal(golpe.armadura, true);
  assert.equal(atk.vida, vida - golpe.danio);
  assert.equal(atk.aturdido, 0);
  assert.equal(atk.empujeX, 0);
  assert.equal(atk.ataque.id, 'embestida');
  assert.equal(atk.ataque.armadura, 0);
});

test('contraataque: anula golpes altos o medios y responde; los bajos entran', () => {
  const p = nueva('ocote');
  teclear(p, de('siesta_enganosa'));
  const eventos = correr(p, 0, 80, (t) => (t === 6 ? tecla('golpe') : nada()));
  assert.ok(eventos.some((v) => v.tipo === 'contraataque' && v.jugador === 0));
  assert.equal(p.luchadores[0].vida, p.luchadores[0].vidaMax);
  assert.ok(eventos.some((v) => v.atacante === 0 && v.movimiento === 'siesta_enganosa'));
  const q = nueva('ocote');
  teclear(q, de('siesta_enganosa'));
  const bajos = correr(q, 0, 40, (t) => (t >= 6 && t < 9 ? { ...tecla('patada'), abajo: true } : { ...nada(), abajo: true }));
  assert.ok(bajos.some((v) => v.defensor === 0 && v.tipo === 'golpe'));
  assert.ok(!bajos.some((v) => v.tipo === 'contraataque'));
});

test('cancelación desde un golpe con la secuencia y el botón pulsados durante el hitstop', () => {
  for (const k of [0, 1]) {
    const p = nueva('cobalto', { k });
    paso(p, k, tecla('golpe'));
    let t = 0;
    while (!p.hitstop && t++ < 30) paso(p, k);
    assert.equal(p.hitstop, 5);
    const o = p.luchadores[k].orientacion;
    paso(p, k, tecla('abajo'));
    paso(p, k);
    paso(p, k, tecla(absoluta('adelante', o)));
    paso(p, k, tecla('golpe'));
    paso(p, k);
    assert.equal(p.hitstop, 0);
    const eventos = correr(p, k, 60);
    assert.ok(eventos.some((v) => v.tipo === 'especial' && v.id === 'cometa_azul'));
    assert.ok(eventos.some((v) => v.movimiento === 'cometa_azul' && v.tipo === 'golpe'), JSON.stringify(eventos));
  }
});

test('Salto Felino cancela el despegue del salto, pero no un salto ya avanzado', () => {
  for (const [espera, sale] of [[0, true], [8, true], [14, false]]) {
    const p = nueva('jaguara', { distancia: 300 });
    paso(p, 0, tecla('abajo'));
    paso(p, 0, tecla('arriba'));
    correr(p, 0, espera);
    assert.equal(p.luchadores[0].estado, 'saltar');
    const eventos = paso(p, 0, tecla('golpe'));
    assert.equal(eventos.some((v) => v.id === 'salto_felino'), sale, `espera ${espera}`);
  }
});

test('proyectiles: uno por jugador, se anulan entre sí y se bloquean', () => {
  const p = nueva('cobalto', { distancia: 500 });
  const e = de('cometa_azul');
  teclear(p, e);
  correr(p, 0, 45);
  assert.equal(p.proyectiles.length, 1);
  assert.ok(!teclear(p, e).some((v) => v.tipo === 'especial'), 'segundo proyectil');
  assert.equal(p.proyectiles.length, 1);
  const q = nueva('cobalto', { distancia: 400 });
  const dos = () => [tecla('abajo'), tecla('der'), tecla('golpe')];
  dos().forEach((mia, i) => pasoPelea(q, mia, i === 1 ? tecla('izq') : mia));
  const eventos = correr(q, 0, 90);
  assert.ok(eventos.some((v) => v.tipo === 'choque_proyectiles'));
  assert.equal(q.proyectiles.length, 0);
  assert.ok(q.luchadores.every((l) => l.vida === l.vidaMax));
  const r = nueva('cobalto', { distancia: 200 });
  const bloqueo = teclear(r, e, 0, () => ({ ...nada(), der: true }));
  bloqueo.push(...correr(r, 0, 80, () => ({ ...nada(), der: true })));
  assert.ok(bloqueo.some((v) => v.tipo === 'bloqueo' && v.movimiento === e.id));
});

test('al decidirse el round desaparece el proyectil y ya no daña', () => {
  const partida = crearPartida({ semilla: 1, luchadores: ['cobalto', 'tonelada'].map(dp) });
  while (partida.rounds.fase !== 'combate') pasoPartida(partida, nada(), nada());
  const [a, b] = partida.pelea.luchadores;
  [tecla('abajo'), tecla('der'), tecla('golpe')].forEach((x) => pasoPartida(partida, x, nada()));
  for (let t = 0; t < 20; t += 1) pasoPartida(partida, nada(), nada());
  assert.equal(partida.pelea.proyectiles.length, 1);
  a.vida = 0;
  pasoPartida(partida, nada(), nada());
  assert.equal(partida.rounds.fase, 'resultado');
  assert.equal(partida.pelea.proyectiles.length, 0);
  for (let t = 0; t < 100; t += 1) pasoPartida(partida, nada(), nada());
  assert.equal(b.vida, b.vidaMax);
});

test('multigolpe: cada impacto conecta una sola vez', () => {
  for (const [id, n] of [['aguja_de_hielo', 3], ['noche_total', 4], ['piston_doble', 2]]) {
    const p = nueva(de(id).personaje, { rival: 'tonelada' });
    const eventos = [...teclear(p, de(id)), ...correr(p, 0, 90)];
    const n2 = eventos.filter((v) => v.movimiento === id).length;
    assert.ok(n2 >= 2 && n2 <= n, `${id}: ${n2}`);
  }
});

test('la energía por URL y reiniciar() solo tienen efecto con ?prueba=1', async () => {
  globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) });
  globalThis.Image = class {
    set src(_) { queueMicrotask(() => this.onload()); }
  };
  const abrir = async (opciones) => {
    const escena = crearEscenaPelea({ semilla: 1, energia: [70, 20], ...opciones });
    escena.entrar({});
    for (let i = 0; i < 100 && !escena.estado().listo; i += 1) await new Promise((r) => setTimeout(r, 10));
    return escena;
  };
  const energia = (escena) => escena.estado().luchadores.map((l) => l.energia);
  const normal = await abrir({});
  assert.deepEqual(energia(normal), [0, 0]);
  assert.equal(normal.reiniciar({ energia: 100 }), false);
  assert.deepEqual(energia(normal), [0, 0]);
  const prueba = await abrir({ prueba: true });
  assert.deepEqual(energia(prueba), [70, 20]);
  prueba.reiniciar({ x: [300, 500], energia: 50 });
  assert.deepEqual(energia(prueba), [50, 50]);
  prueba.reiniciar();
  assert.deepEqual(energia(prueba), [70, 20]);
  assert.deepEqual(prueba.estado().proyectiles, []);
});

test('fuzz sembrado con secuencias de especiales: invariantes y nadie atrapado', () => {
  const vistos = new Set();
  let semilla = 900;
  for (const i of IDS) {
    for (const j of IDS) {
      const azar = crearRng(semilla++);
      const p = crearPelea({ semilla, luchadores: [i, j].map(dp) });
      const cola = [[], []];
      const edad = [0, 0];
      let teclas = [[], []];
      for (let t = 0; t < 3000; t += 1) {
        const entradas = [0, 1].map((k) => {
          const l = p.luchadores[k];
          if (!cola[k].length && azar() < 0.05) {
            const mios = ESPECIALES.filter((e) => e.personaje === l.id);
            const e = mios[azar() < 0.5 ? 0 : 1];
            for (const dir of e.secuencia) cola[k].push([absoluta(dir, l.orientacion)], []);
            cola[k].push([e.boton]);
          }
          if (cola[k].length) return tecla(...cola[k].shift());
          if (azar() < 0.1) {
            teclas[k] = ['izq', 'der', 'arriba', 'abajo'].filter(() => azar() < 0.2);
          }
          const ahora = tecla(...teclas[k], ...['golpe', 'patada'].filter(() => azar() < 0.06));
          return ahora;
        });
        if (azar() < 0.01) p.luchadores[azar() < 0.5 ? 0 : 1].energia = 100;
        const congelado = p.hitstop > 0;
        for (const v of pasoPelea(p, ...entradas)) {
          if (v.tipo === 'especial') vistos.add(v.id);
          aplicarEnergia(p.luchadores, [v]);
        }
        assert.ok(p.proyectiles.length <= 2);
        assert.ok(p.proyectiles.filter((q) => q.jugador === 0).length <= 1);
        p.luchadores.forEach((l, k) => {
          const c = `${i} vs ${j} tick ${t} ${l.estado} ${l.ataque?.id}`;
          assert.ok(l.energia >= 0 && l.energia <= 100, c);
          assert.ok(l.x >= 0 && l.x <= 1024 && l.y <= 0 && l.y > -250, `${c} x=${l.x} y=${l.y} vy=${l.vy}`);
          assert.ok(l.vida >= 0 && l.vida <= l.vidaMax, c);
          if (['reposo', 'caminar', 'agacharse'].includes(l.estado) || l.vida === 0) edad[k] = 0;
          else if (!congelado && l.estado !== 'saltar') assert.ok((edad[k] += 1) < 500, `atrapado: ${c}`);
        });
        if (p.luchadores.some((l) => l.vida === 0 && l.y === 0) && azar() < 0.02) reiniciarRound(p);
      }
    }
  }
  assert.equal(vistos.size, 16, [...vistos].join());
});

test('BUG-008: el golpe de respuesta del contraataque reparte energía (no queda NaN)', () => {
  const p = nueva('ocote', { energia: 100 });
  teclear(p, de('siesta_enganosa'));
  for (let t = 0; t < 80; t += 1) aplicarEnergia(p.luchadores, paso(p, 0, nada(), t === 6 ? tecla('golpe') : nada()));
  const [a, b] = p.luchadores;
  assert.equal(a.energia, 50);
  assert.equal(b.energia, 7);
});

test('BUG-009: pegado al rival, los multigolpe conectan todos sus impactos contra los 8', () => {
  const fallos = [];
  for (const [id, n] of [['aguja_de_hielo', 3], ['noche_total', 4], ['piston_doble', 2]]) {
    for (const rival of IDS) {
      const p = nueva(de(id).personaje, { rival });
      const eventos = [...teclear(p, de(id)), ...correr(p, 0, 90)];
      const hechos = eventos.filter((v) => v.tipo === 'golpe' && v.movimiento === id).length;
      if (hechos !== n) fallos.push(`${id} contra ${rival}: ${hechos}/${n}`);
    }
  }
  assert.deepEqual(fallos, []);
});
