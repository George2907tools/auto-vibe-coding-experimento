import test from 'node:test';
import assert from 'node:assert/strict';
import { crearIA, NIVELES } from '../src/core/ia.js';
import { crearEscenaPelea } from '../src/ui/escenas/pelea.js';
import { crearPelea, pasoPelea } from '../src/core/pelea.js';
import {
  ABAJO, IZQ, DER, GOLPE, PATADA, ARRIBA, ANCHO_ESCENARIO, INICIO,
} from '../src/core/constantes.js';
import { PERSONAJES } from '../src/data/personajes.js';
import { MOVIMIENTOS } from '../src/data/movimientos.js';

const IDS = PERSONAJES.map((p) => p.id);
const NOMBRES = Object.keys(NIVELES);
const pct = (n, d) => `${((100 * n) / Math.max(1, d)).toFixed(1)} %`;
const hayEspeciales = PERSONAJES.every((p) => p.especiales.every((e) => MOVIMIENTOS[p.id][e.id]));

/** ¿La historia de bits contiene la secuencia (relativa al lado) terminada en su botón? */
function emitio(historia, especial) {
  const boton = especial.secuencia.at(-1) === 'patada' ? PATADA : GOLPE;
  return [1, -1].some((lado) => {
    const dir = { abajo: ABAJO, adelante: lado > 0 ? DER : IZQ, atras: lado > 0 ? IZQ : DER };
    const pasos = especial.secuencia.slice(0, -1).map((s) => dir[s]);
    return historia.some((bits, fin) => {
      if (!(bits & boton)) return false;
      let k = pasos.length - 1;
      for (let i = fin; i >= 0 && i > fin - 20 && k >= 0; i--) {
        if ((historia[i] & (ABAJO | IZQ | DER)) === pasos[k]) {
          k--;
          // Dos direcciones iguales necesitan haberse soltado entre medias.
          if (k >= 0 && pasos[k] === pasos[k + 1]) while (i > 0 && historia[i] === pasos[k + 1]) i--;
        }
      }
      return k < 0;
    });
  });
}

function combate({ p1, p2, n1, n2, semilla, rounds = true, maxTicks = 30000 }) {
  const estado = crearPelea({ p1, p2, semilla, rounds });
  const ias = [crearIA({ jugador: 0, nivel: n1, semilla: semilla * 7 + 1 }),
    crearIA({ jugador: 1, nivel: n2, semilla: semilla * 7 + 2 })];
  const eventos = [];
  const historia = [[], []];
  const duraciones = [];
  let ticksRound = 0;
  for (let t = 0; t < maxTicks && estado.round?.fase !== 'terminado'; t++) {
    const bits = ias.map((ia) => ia.decidir(estado));
    bits.forEach((b, i) => historia[i].push(b));
    if (estado.round?.fase === 'pelea') ticksRound++;
    for (const e of pasoPelea(estado, { p1: bits[0], p2: bits[1] })) {
      eventos.push(e);
      if (e.tipo === 'finRound') { duraciones.push(ticksRound / 60); ticksRound = 0; }
    }
  }
  return { estado, eventos, historia, duraciones };
}

test('cada nivel camina, salta, ataca, bloquea y usa especiales', () => {
  for (const nivel of NOMBRES) {
    const t = { caminar: 0, salto: 0, ataque: 0, bloqueo: 0, especial: 0 };
    const tipos = new Set();
    for (let k = 0; k < 8; k++) {
      const p1 = IDS[k];
      const r = combate({ p1, p2: IDS[(k + 3) % 8], n1: nivel, n2: 'normal', semilla: 100 + k, rounds: false, maxTicks: 3000 });
      for (const b of r.historia[0]) {
        if (b & (IZQ | DER)) t.caminar++;
        if (b & ARRIBA) t.salto++;
      }
      t.ataque += r.eventos.filter((e) => e.tipo === 'ataque' && e.jugador === 0).length;
      t.bloqueo += r.eventos.filter((e) => e.tipo === 'bloqueo' && e.defensor === 0).length;
      if (hayEspeciales) {
        for (const e of r.eventos) {
          if (e.tipo === 'especial' && e.jugador === 0) { t.especial++; tipos.add(e.especial); }
        }
      } else {
        for (const e of PERSONAJES[k].especiales) {
          if (emitio(r.historia[0], e)) { t.especial++; tipos.add(e.id); }
        }
      }
    }
    console.log(`[ia] ${nivel}: ${JSON.stringify(t)} especiales distintos=${tipos.size} (${hayEspeciales ? 'eventos' : 'secuencia de bits'})`);
    for (const [nombre, v] of Object.entries(t)) assert.ok(v > 0, `${nivel} nunca: ${nombre}`);
  }
});

test('las secuencias de especiales son relativas al lado y correctas (incluida ↓↓)', () => {
  for (const p of PERSONAJES) {
    const vistos = new Set();
    for (let s = 1; s <= 40 && vistos.size < p.especiales.length; s++) {
      const estado = crearPelea({ p1: p.id, p2: 'brasa', semilla: s });
      estado.luchadores[0].energia = 100;
      estado.luchadores[0].x = 450;
      estado.luchadores[1].x = 520;
      const ia = crearIA({ jugador: 0, nivel: 'dificil', semilla: s });
      const historia = [];
      // Situación estática alternando distancias cortas y largas.
      for (let t = 0; t < 600; t++) {
        estado.tick = t;
        estado.luchadores[1].x = t % 200 < 100 ? 520 : 750;
        historia.push(ia.decidir(estado));
      }
      for (const e of p.especiales) if (emitio(historia, e)) vistos.add(e.id);
    }
    assert.equal(vistos.size, p.especiales.length, `${p.id}: ${[...vistos]}`);
  }
});

/**
 * Jugador 0 (guion) frente a la IA (jugador 1) a distancia de alcance. Devuelve cómo acabó
 * el intento y si la IA mantenía guardia de la altura pedida en la ventana activa.
 */
function escena(nivel, semilla, ataque, atacar) {
  const id = IDS[semilla % 8];
  const estado = crearPelea({ p1: 'brasa', p2: id, semilla });
  const [a, b] = estado.luchadores;
  a.x = 450;
  b.x = 450 + 45 + PERSONAJES.find((p) => p.id === id).cuerpo.ancho / 2;
  const ia = crearIA({ jugador: 1, nivel, semilla });
  for (let t = 0; t < 40; t++) { ia.decidir(estado); estado.tick++; }
  const boton = ataque.startsWith('patada') ? PATADA : GOLPE;
  const abajo = ataque.includes('agachad') ? ABAJO : 0;
  const m = MOVIMIENTOS.brasa[ataque];
  const r = { bloqueo: false, golpeado: false, contra: false, guardia: false };
  for (let t = 0; t <= m.arranque + m.activo; t++) {
    const p2 = ia.decidir(estado);
    if (t >= m.arranque && t < m.arranque + m.activo) {
      const alturaBuena = ((p2 & ABAJO) !== 0) === (m.altura === 'bajo');
      if ((p2 & DER) && alturaBuena) r.guardia = true;
    }
    const p1 = atacar ? abajo | (t === 0 ? boton : 0) : 0;
    for (const e of pasoPelea(estado, { p1, p2 })) {
      if (e.tipo === 'bloqueo' && e.defensor === 1) r.bloqueo = true;
      if (e.tipo === 'golpe' && e.defensor === 1) r.golpeado = true;
      if (e.tipo === 'golpe' && e.defensor === 0) r.contra = true;
    }
  }
  return r;
}

test('la reacción en difícil es causal y respeta la altura', () => {
  const N = 200;
  const tabla = {};
  for (const nivel of NOMBRES) {
    for (const ataque of ['patada', 'patada_agachada']) {
      const con = { bloqueo: 0, golpeado: 0, contra: 0, guardia: 0 };
      const sin = { ...con };
      for (let s = 1; s <= N; s++) {
        for (const [total, atacar] of [[con, true], [sin, false]]) {
          const r = escena(nivel, s, ataque, atacar);
          for (const k in total) total[k] += r[k] ? 1 : 0;
        }
      }
      tabla[`${nivel}/${ataque}`] = { con, sin };
      console.log(`[ia] ${nivel} ${ataque}: CON ataque guardia correcta ${pct(con.guardia, N)}, bloqueó ${pct(con.bloqueo, N)}, golpeada ${pct(con.golpeado, N)}, contragolpe ${pct(con.contra, N)} | SIN ataque guardia ${pct(sin.guardia, N)}`);
    }
  }
  for (const ataque of ['patada', 'patada_agachada']) {
    const { con, sin } = tabla[`dificil/${ataque}`];
    // PLAN T3.1: bloquea o contraataca (no recibe el golpe) en al menos el 80 %.
    assert.ok(con.golpeado / N <= 0.2, `${ataque}: golpeada ${con.golpeado}`);
    assert.ok((con.guardia - sin.guardia) / N >= 0.3, `${ataque}: no es causal`);
    assert.ok(tabla[`normal/${ataque}`].con.bloqueo < con.bloqueo);
  }
  // Solo con la patada de pie: la baja es demasiado rápida para fácil y normal.
  assert.ok(tabla['facil/patada'].con.bloqueo < tabla['normal/patada'].con.bloqueo);
});

function torneo(n1, n2, n = 48) {
  let gana = 0;
  let pierde = 0;
  let empate = 0;
  const duraciones = [];
  for (let k = 0; k < n; k++) {
    // Personajes: todas las parejas rotan y cada una se juega por ambos lados.
    const par = Math.floor(k / 2);
    const [x, y] = [IDS[par % 8], IDS[(par + 1 + Math.floor(par / 8)) % 8]];
    const lado = k % 2; // lado de la IA n1
    const r = combate({ p1: x, p2: y, n1: lado ? n2 : n1, n2: lado ? n1 : n2, semilla: 500 + k });
    assert.equal(r.estado.round.fase, 'terminado');
    const g = r.estado.round.ganador;
    if (g === 'empate') empate++;
    else if (g === lado) gana++;
    else pierde++;
    duraciones.push(...r.duraciones);
  }
  console.log(`[ia] ${n1} vs ${n2}: ${gana} ganados, ${pierde} perdidos, ${empate} empates de ${n} (${pct(gana, n)})`);
  return { gana, n, duraciones };
}

test('difícil vence a fácil; normal queda en medio', () => {
  const df = torneo('dificil', 'facil');
  const nf = torneo('normal', 'facil');
  const dn = torneo('dificil', 'normal');
  assert.ok(df.gana / df.n >= 0.7, `difícil/fácil ${df.gana}/${df.n}`);
  assert.ok(nf.gana / nf.n > 0.5);
  assert.ok(dn.gana / dn.n > 0.5);
});

test('duración de rounds normal vs normal (informativo)', () => {
  const { duraciones } = torneo('normal', 'normal', 32);
  duraciones.sort((a, b) => a - b);
  console.log(`[ia] rounds normal vs normal: ${duraciones.length}, mediana ${duraciones[duraciones.length >> 1].toFixed(1)} s, mínimo ${duraciones[0].toFixed(1)} s, máximo ${duraciones.at(-1).toFixed(1)} s`);
});

test('nunca se queda inmóvil ni atascada en una esquina', () => {
  let peorQuieta = 0;
  let peorEsquina = 0;
  for (let k = 0; k < 24; k++) {
    const nivel = NOMBRES[k % 3];
    const estado = crearPelea({ p1: IDS[k % 8], p2: IDS[(k + 5) % 8], semilla: k + 1 });
    const ia = crearIA({ jugador: 0, nivel, semilla: k + 1 });
    const [yo, rival] = estado.luchadores;
    // Empieza arrinconada contra una pared; el rival está quieto.
    const izquierda = k % 2 === 0;
    yo.x = izquierda ? 30 : ANCHO_ESCENARIO - 30;
    rival.x = izquierda ? 100 : ANCHO_ESCENARIO - 100;
    let quieta = 0;
    let esquina = 0;
    let x = yo.x;
    for (let t = 0; t < 1800; t++) {
      rival.vida = rival.vidaMaxima;
      pasoPelea(estado, { p1: ia.decidir(estado), p2: 0 });
      const actual = estado.luchadores[0];
      quieta = Math.abs(actual.x - x) < 0.1 && actual.ataque === null && actual.enSuelo ? quieta + 1 : 0;
      x = actual.x;
      esquina = actual.x < 70 || actual.x > ANCHO_ESCENARIO - 70 ? esquina + 1 : 0;
      peorQuieta = Math.max(peorQuieta, quieta);
      peorEsquina = Math.max(peorEsquina, esquina);
    }
  }
  console.log(`[ia] máximo inmóvil ${peorQuieta} ticks; máximo seguido en esquina ${peorEsquina} ticks`);
  assert.ok(peorQuieta <= 90, `inmóvil ${peorQuieta}`);
  assert.ok(peorEsquina <= 360, `esquina ${peorEsquina}`);
});

test('determinismo y restauración del estado serializado', () => {
  const a = combate({ p1: 'voltio', p2: 'marea', n1: 'dificil', n2: 'normal', semilla: 9, maxTicks: 3000 });
  const b = combate({ p1: 'voltio', p2: 'marea', n1: 'dificil', n2: 'normal', semilla: 9, maxTicks: 3000 });
  assert.deepEqual(a.historia, b.historia);
  const estado = crearPelea({ p1: 'lince', p2: 'ceiba', semilla: 4 });
  const ia = crearIA({ jugador: 0, nivel: 'normal', semilla: 4 });
  for (let t = 0; t < 500; t++) pasoPelea(estado, { p1: ia.decidir(estado), p2: 0 });
  const copia = crearIA({ jugador: 0, nivel: 'normal', semilla: 999 });
  copia.estado = JSON.parse(JSON.stringify(ia.estado));
  const otro = structuredClone(estado);
  for (let t = 0; t < 500; t++) {
    const bits = ia.decidir(estado);
    assert.equal(copia.decidir(otro), bits);
    pasoPelea(estado, { p1: bits, p2: 0 });
    pasoPelea(otro, { p1: bits, p2: 0 });
  }
});

test('no depende de las entradas del rival', () => {
  for (const nivel of NOMBRES) {
    const estado = crearPelea({ p1: 'brasa', p2: 'tundra', semilla: 3 });
    const rival = crearIA({ jugador: 1, nivel: 'dificil', semilla: 31 });
    const real = crearIA({ jugador: 0, nivel, semilla: 32 });
    const alterada = crearIA({ jugador: 0, nivel, semilla: 32 });
    for (let t = 0; t < 2000; t++) {
      const copia = structuredClone(estado);
      Object.defineProperty(copia.luchadores[1], 'previos', { get: () => assert.fail('leyó previos del rival') });
      Object.defineProperty(copia.luchadores[1], 'bufer', { get: () => assert.fail('leyó bufer del rival') });
      // Cualquier historial de entradas que pueda añadir el core.
      for (const k of ['historial', 'entradas', 'comandos']) {
        Object.defineProperty(copia.luchadores[1], k, { get: () => assert.fail(`leyó ${k} del rival`) });
      }
      const bits = real.decidir(estado);
      assert.equal(alterada.decidir(copia), bits);
      pasoPelea(estado, { p1: bits, p2: rival.decidir(estado) });
    }
  }
});

/** P2 es la IA; el guion de P1 devuelve sus bits en cada tick. Cuenta lo que le pasa a cada uno. */
function ensayo({ nivel, semilla, x1, x2, guion, ticks, alEmpezar }) {
  const estado = crearPelea({ p1: 'brasa', p2: IDS[semilla % 8], semilla });
  const [a, b] = estado.luchadores;
  a.x = x1;
  b.x = x2;
  const ia = crearIA({ jugador: 1, nivel, semilla });
  for (let t = 0; t < 40; t++) { ia.decidir(estado); estado.tick++; }
  alEmpezar?.(estado);
  const r = { golpeada: false, bloqueo: false, salto: false, contra: false };
  for (let t = 0; t < ticks; t++) {
    const p2 = ia.decidir(estado);
    if (p2 & ARRIBA) r.salto = true;
    const p1 = guion(t);
    for (const e of pasoPelea(estado, { p1, p2 })) {
      if (e.tipo === 'golpe' && e.defensor === 1) r.golpeada = true;
      if (e.tipo === 'bloqueo' && e.defensor === 1) r.bloqueo = true;
      if (e.tipo === 'golpe' && e.defensor === 0) r.contra = true;
    }
  }
  r.limpia = r.golpeada && !r.contra;
  return r;
}

function repetir(n, opciones) {
  const total = { golpeada: 0, bloqueo: 0, salto: 0, contra: 0, limpia: 0 };
  for (let s = 1; s <= n; s++) {
    const r = ensayo({ ...opciones, semilla: s });
    for (const k in total) total[k] += r[k] ? 1 : 0;
  }
  return total;
}

test('ante proyectiles, difícil bloquea o esquiva', () => {
  const N = 200;
  // Puño ígneo de Brasa: abajo, abajo+adelante, adelante + golpe.
  const lanzar = [ABAJO, ABAJO, ABAJO, ABAJO | DER, ABAJO | DER, ABAJO | DER, DER, DER, DER, DER | GOLPE];
  const base = { x1: 320, x2: 620, ticks: 75 };
  const tabla = {};
  for (const nivel of NOMBRES) {
    const con = repetir(N, { ...base, nivel, guion: (t) => lanzar[t] ?? 0 });
    const sin = repetir(N, { ...base, nivel, guion: () => 0 });
    tabla[nivel] = { con, sin };
    console.log(`[ia] ${nivel} proyectil: CON golpeada ${pct(con.golpeada, N)}, bloqueó ${pct(con.bloqueo, N)}, saltó ${pct(con.salto, N)} | SIN bloqueó ${pct(sin.bloqueo, N)}, saltó ${pct(sin.salto, N)}`);
  }
  const { con, sin } = tabla.dificil;
  assert.ok(con.golpeada / N <= 0.2, `golpeada ${con.golpeada}`);
  assert.ok((con.bloqueo + con.salto - sin.bloqueo - sin.salto) / N >= 0.3, 'no es causal');
  assert.ok(con.golpeada < tabla.facil.con.golpeada);
});

test('difícil castiga los ataques fallados', () => {
  const N = 200;
  const tabla = {};
  const m = MOVIMIENTOS.brasa.patada;
  const fin = m.arranque + m.activo;
  for (const nivel of NOMBRES) {
    // Solo cuenta lo que ocurre dentro de la recuperación del ataque fallado.
    const base = { nivel, x1: 450, x2: 520, ticks: m.recuperacion };
    const con = repetir(N, {
      ...base,
      guion: () => 0,
      // P1 aparece recuperándose de una patada que no tocó a nadie.
      alEmpezar: (estado) => {
        const [a] = estado.luchadores;
        a.ataque = { id: 'patada', tick: fin, conecto: true, tocado: null, cadena: 1, repetido: false };
        a.estado = 'patada';
        a.anim = 'patada';
      },
    });
    const sin = repetir(N, { ...base, guion: () => 0 });
    tabla[nivel] = { con, sin };
    console.log(`[ia] ${nivel} castigo: golpea durante la recuperación de una patada fallada ${pct(con.contra, N)} | en el mismo lapso con el rival quieto ${pct(sin.contra, N)}`);
  }
  const { con, sin } = tabla.dificil;
  assert.ok((con.contra - sin.contra) / N >= 0.2, `castigo ${con.contra} frente a ${sin.contra}`);
  assert.ok(con.contra > tabla.facil.con.contra);
});

test('difícil responde a los saltos mejor que fácil', () => {
  const N = 200;
  const tabla = {};
  // Salto hacia delante con golpe aéreo al bajar.
  const guion = (t) => (t === 0 ? ARRIBA | DER : t === 26 ? GOLPE : 0);
  for (const nivel of NOMBRES) {
    const r = repetir(N, { nivel, x1: 400, x2: 540, ticks: 55, guion });
    tabla[nivel] = r;
    console.log(`[ia] ${nivel} salto rival: golpeada ${pct(r.golpeada, N)} (sin contestar ${pct(r.limpia, N)}), bloqueó ${pct(r.bloqueo, N)}, golpeó ella ${pct(r.contra, N)}`);
  }
  assert.ok(tabla.dificil.limpia < tabla.facil.limpia);
  assert.ok(tabla.dificil.contra > tabla.facil.contra);
});

test('duración de rounds fácil y difícil (informativo)', () => {
  for (const nivel of ['facil', 'dificil']) {
    const { duraciones } = torneo(nivel, nivel, 32);
    duraciones.sort((a, b) => a - b);
    console.log(`[ia] rounds ${nivel} vs ${nivel}: ${duraciones.length}, mediana ${duraciones[duraciones.length >> 1].toFixed(1)} s, mínimo ${duraciones[0].toFixed(1)} s, máximo ${duraciones.at(-1).toFixed(1)} s`);
  }
});

test('escena: IA contra IA reinicia sola; contra un humano solo reinicia él', () => {
  const opciones = { p1: 'brasa', p2: 'tundra' };
  const hastaTerminar = (escena) => {
    for (let t = 0; t < 40000 && escena.estado.round.fase !== 'terminado'; t++) escena.paso({ p1: 0, p2: 0 });
    assert.equal(escena.estado.round.fase, 'terminado');
  };
  const sola = crearEscenaPelea({ opciones, recursos: {}, ia: ['dificil', 'facil'], semilla: 5 });
  hastaTerminar(sola);
  const primera = sola.estado;
  for (let t = 0; t < 240; t++) sola.paso({ p1: 0, p2: 0 });
  assert.notEqual(sola.estado, primera);
  assert.equal(sola.estado.round.numero, 1);

  const mixta = crearEscenaPelea({ opciones, recursos: {}, ia: [null, 'dificil'] });
  assert.deepEqual(mixta.ia, { p1: null, p2: 'dificil' });
  hastaTerminar(mixta);
  const final = mixta.estado;
  for (let t = 0; t < 600; t++) mixta.paso({ p1: 0, p2: t % 2 ? INICIO : 0 });
  assert.equal(mixta.estado, final);
  mixta.paso({ p1: INICIO, p2: 0 });
  assert.notEqual(mixta.estado, final);

  assert.deepEqual(crearEscenaPelea({ opciones, recursos: {}, ia: ['x', 'toString'] }).ia, { p1: null, p2: null });
});

test('no repite el mismo especial más de 2 veces seguidas si tiene otra opción útil', () => {
  // Cerca (los ataques normales llegan): especiales y golpes de P1 en orden de aparición.
  let total = 0;
  for (const p of PERSONAJES) {
    for (const [nivel, energia] of [['dificil', 0], ['dificil', 100], ['normal', 100], ['facil', 0]]) {
      for (let semilla = 1; semilla <= 4; semilla++) {
        const estado = crearPelea({ p1: p.id, p2: 'tundra', semilla });
        const ia = crearIA({ jugador: 0, nivel, semilla });
        const usados = [];
        for (let t = 0; t < 2400; t++) {
          const [a, b] = estado.luchadores;
          a.energia = energia;
          a.vida = a.vidaMaxima;
          b.vida = b.vidaMaxima;
          if (a.ataque === null && b.ataque === null && a.enSuelo) b.x = a.x + Math.sign(b.x - a.x || 1) * 60;
          for (const e of pasoPelea(estado, { p1: ia.decidir(estado), p2: 0 })) {
            if (e.jugador !== 0) continue;
            if (e.tipo === 'especial') usados.push(e.especial);
            if (e.tipo === 'ataque' && !p.especiales.some((x) => x.id === e.ataque)) usados.push('normal');
          }
        }
        total += usados.filter((u) => u !== 'normal').length;
        const triple = usados.find((u, i) => u !== 'normal' && u === usados[i + 1] && u === usados[i + 2]);
        assert.equal(triple, undefined, `${p.id} ${nivel} e${energia} s${semilla}: ${usados.join(' ')}`);
      }
    }
  }
  console.log(`[ia] racha de especiales: ${total} especiales, ninguno 3 veces seguidas`);
  assert.ok(total > 100);
});
