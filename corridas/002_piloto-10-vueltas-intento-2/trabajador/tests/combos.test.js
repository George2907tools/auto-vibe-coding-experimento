// Combos encadenados (PLAN 5.5): cancelaciones, contador, escalado y ausencia de infinitos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ESPECIALES } from '../src/datos/especiales.js';
import { PERSONAJES } from '../src/datos/personajes.js';
import { TICKS_LEVANTARSE } from '../src/datos/reglas.js';
import { puedeCancelar, escalaCombo } from '../src/logica/combos.js';
import { calcularDanio } from '../src/logica/combate.js';
import { crearPelea, pasoPelea } from '../src/logica/pelea.js';

const IDS = Object.keys(PERSONAJES);
const CADENA = ['golpe_agachado', 'golpe', 'patada'];
const dp = (id) => ({ id, ...JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url))).cuerpo });
const e = (t = {}, boton) => ({
  arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false,
  ...t, pulsado: boton ? { [boton]: true } : {},
});
const entradaDe = (mov) => e({ abajo: mov === 'golpe_agachado' }, mov === 'patada' ? 'patada' : 'golpe');

/** Atacante `k` contra el rival, a distancia de empuje, en el centro o en la esquina. */
function nueva(i, j, { k = 0, esquina = 0 } = {}) {
  const ids = k === 0 ? [i, j] : [j, i];
  const p = crearPelea({ semilla: 1, escenario: 'mercado', luchadores: ids.map(dp) });
  const atk = p.luchadores[k];
  const def = p.luchadores[1 - k];
  const sentido = esquina || 1;
  const distancia = (atk.anchoEmpuje + def.anchoEmpuje) / 2;
  def.x = esquina === 1 ? 1024 - Math.max(24, def.ancho / 2) : esquina === -1 ? Math.max(24, def.ancho / 2) : 540;
  atk.x = def.x - sentido * distancia;
  atk.orientacion = sentido;
  def.orientacion = -sentido;
  return p;
}

/**
 * Ejecuta `movs` cancelando cada uno al conectar. El botón se pulsa en el hitstop
 * (`enHitstop`) o `retraso` ticks después. `defensa(p)` da la entrada del rival.
 */
function encadenar(p, movs, { k = 0, enHitstop = false, retraso = 0, defensa = () => e() } = {}) {
  const eventos = [];
  let siguiente = 0;
  let espera = 0;
  let listo = true;
  for (let t = 0; t < 120; t++) {
    let entrada = e({ abajo: movs[siguiente - 1] === 'golpe_agachado' && !listo });
    if (listo && siguiente < movs.length && (enHitstop || p.hitstop === 0)) {
      if (espera > 0) espera -= 1;
      else {
        entrada = entradaDe(movs[siguiente++]);
        listo = false;
      }
    } else if (listo && siguiente < movs.length) entrada = e({ abajo: movs[siguiente] === 'golpe_agachado' });
    const entradas = [null, null];
    entradas[k] = entrada;
    entradas[1 - k] = defensa(p);
    const nuevos = pasoPelea(p, ...entradas).filter((v) => v.atacante === k);
    if (nuevos.length) {
      eventos.push(...nuevos);
      listo = true;
      espera = retraso;
      // El botón agachado se mantiene hasta el siguiente paso.
    }
  }
  return eventos;
}

test('los 8 encadenan golpe_agachado, golpe y patada contra los 8, en centro y esquina', () => {
  const fallos = [];
  let maximo = { pct: 0 };
  for (const i of IDS) {
    for (const j of IDS) {
      for (const k of [0, 1]) {
        for (const esquina of [0, 1, -1]) {
          for (const enHitstop of [false, true]) {
            const p = nueva(i, j, { k, esquina });
            const def = p.luchadores[1 - k];
            const eventos = encadenar(p, CADENA, { k, enHitstop });
            const cifra = eventos.map((v) => `${v.movimiento}:${v.tipo}:${v.combo}`).join(' ');
            if (cifra !== 'golpe_agachado:golpe:1 golpe:golpe:2 patada:golpe:3') {
              fallos.push(`${i}>${j} J${k + 1} esquina ${esquina} hitstop ${enHitstop}: ${cifra}`);
              continue;
            }
            const pct = (100 * (def.vidaMax - def.vida)) / def.vidaMax;
            if (pct > maximo.pct) maximo = { pct, caso: `${i} a ${j}` };
          }
        }
      }
    }
  }
  assert.deepEqual(fallos.slice(0, 12), [], `${fallos.length} fallos`);
  console.log(`combo máximo sin especial: 3 golpes, ${maximo.pct.toFixed(1)} % de la vida (${maximo.caso})`);
});

test('el daño se escala 100/90/80 con mínimo 50 % y el aviso cuenta desde 2', () => {
  assert.deepEqual([1, 2, 3, 6, 9].map(escalaCombo), [1, 0.9, 0.8, 0.5, 0.5]);
  const p = nueva('cobalto', 'cobalto');
  const eventos = encadenar(p, CADENA);
  assert.deepEqual(eventos.map((v) => v.danio), CADENA.map((m, n) => calcularDanio(
    PERSONAJES.cobalto.movimientos[m].danio, { id: 'cobalto' }, { id: 'cobalto' }, escalaCombo(n + 1),
  )));
  const q = nueva('cobalto', 'cobalto');
  encadenar(q, ['golpe']);
  assert.equal(q.luchadores[0].avisoCombo, null);
  const r = nueva('cobalto', 'cobalto');
  pasoPelea(r, entradaDe('golpe_agachado'), e());
  for (let t = 0; t < 10; t++) pasoPelea(r, e(), e());
  pasoPelea(r, entradaDe('golpe'), e());
  for (let t = 0; t < 14; t++) pasoPelea(r, e(), e());
  assert.equal(r.luchadores[0].avisoCombo.golpes, 2);
  for (let t = 0; t < 70; t++) pasoPelea(r, e(), e());
  assert.equal(r.luchadores[0].avisoCombo, null);
});

test('los bloqueos permiten cancelar pero no suman', () => {
  const p = nueva('cobalto', 'cobalto');
  const eventos = encadenar(p, ['golpe', 'patada'], { defensa: () => e({ der: true }) });
  assert.deepEqual(eventos.map((v) => [v.tipo, v.combo]), [['bloqueo', 0], ['bloqueo', 0]]);
});

test('solo se cancela si conectó, dentro de la ventana y avanzando en la cadena', () => {
  const l = { tickEstado: 0, ataque: { eslabon: 'golpe', arranque: 4, activo: 4, recuperacion: 9, conectado: true } };
  assert.ok(puedeCancelar(l, 'patada') && puedeCancelar(l, 'especial'));
  for (const no of ['golpe', 'golpe_agachado', 'patada_agachada']) assert.ok(!puedeCancelar(l, no), no);
  l.tickEstado = 12; // tick 13: sexto de recuperación
  assert.ok(puedeCancelar(l, 'patada'));
  l.tickEstado = 13;
  assert.ok(!puedeCancelar(l, 'patada'));
  l.tickEstado = 5;
  l.ataque.conectado = false;
  assert.ok(!puedeCancelar(l, 'patada'));
  // Al aire no hay cancelación.
  const p = nueva('cobalto', 'cobalto');
  p.luchadores[1].x = 900;
  pasoPelea(p, entradaDe('golpe'), e());
  for (let t = 0; t < 5; t++) pasoPelea(p, e(), e());
  pasoPelea(p, entradaDe('patada'), e());
  assert.equal(p.luchadores[0].estado, 'golpe');
});

/**
 * Atacante insistente: camina hacia el rival y pulsa lo mismo (o la siguiente de la
 * cadena) cada `periodo` ticks. Devuelve el peor encierro del defensor.
 */
function acoso(i, j, esquina, patron, periodo, bloquea) {
  const p = nueva(i, j, { esquina });
  const [atk, def] = p.luchadores;
  let seguidos = 0;
  const peor = { ticks: 0, combo: 0, pct: 0 };
  let dano = 0;
  let n = 0;
  for (let t = 0; t < 900; t++) {
    def.vida = def.vidaMax;
    const hacia = def.x > atk.x ? 'der' : 'izq';
    const atras = hacia === 'der' ? 'der' : 'izq';
    const mov = patron[n % patron.length];
    const pulsa = t % periodo === 0;
    if (pulsa) n += 1;
    const entrada = e({ [hacia]: true, abajo: mov === 'golpe_agachado' && pulsa }, pulsa ? (mov === 'patada' ? 'patada' : 'golpe') : null);
    // El rival mantiene la guardia o machaca el botón de golpe.
    const rival = bloquea ? e({ [atras]: true }) : e({}, t % 2 ? 'golpe' : null);
    // ¿Aceptará órdenes el rival en este tick? (el último de aturdimiento ya cuenta)
    const libre = !p.hitstop && def.aturdido <= 1 && def.estado !== 'caer'
      && !(def.estado === 'levantarse' && def.tickEstado + 1 < TICKS_LEVANTARSE);
    const congelado = p.hitstop > 0;
    for (const v of pasoPelea(p, entrada, rival)) {
      if (v.defensor !== 1 || !v.combo) continue;
      dano = v.combo === 1 ? v.danio : dano + v.danio;
      peor.combo = Math.max(peor.combo, v.combo);
      if (v.combo > 1) peor.pct = Math.max(peor.pct, (100 * dano) / def.vidaMax);
    }
    if (congelado) continue;
    seguidos = libre ? 0 : seguidos + 1;
    peor.ticks = Math.max(peor.ticks, seguidos);
  }
  return peor;
}

test('ni repetir ataques ni cadenas encierra al rival, tampoco en la esquina', () => {
  const patrones = [['golpe'], ['patada'], ['golpe_agachado'], CADENA, ['golpe', 'patada'], ['golpe_agachado', 'golpe']];
  const peor = { ticks: 0, combo: 0, pct: 0 };
  for (const i of IDS) {
    for (const j of IDS) {
      for (const esquina of [0, 1]) {
        for (const patron of patrones) {
          for (const periodo of [1, 3, 7, 11]) {
            for (const bloquea of [false, true]) {
              const r = acoso(i, j, esquina, patron, periodo, bloquea);
              const caso = `${i}>${j} esquina ${esquina} ${patron} cada ${periodo} bloquea ${bloquea}`;
              assert.ok(r.combo <= 5, `${caso}: combo ${r.combo}`);
              assert.ok(r.ticks <= 110, `${caso}: ${r.ticks} ticks sin control`);
              peor.ticks = Math.max(peor.ticks, r.ticks);
              peor.combo = Math.max(peor.combo, r.combo);
              peor.pct = Math.max(peor.pct, r.pct);
            }
          }
        }
      }
    }
  }
  console.log(`peor encierro: ${peor.ticks} ticks; combo máximo: ${peor.combo}; daño máximo de combo: ${peor.pct.toFixed(1)} % de la vida`);
});

const tecla = (...teclas) => {
  const x = e();
  for (const t of teclas) x[t] = x.pulsado[t] = true;
  return x;
};

/** Cadena de normales cancelada en `esp` (secuencia tecleada al conectar el último). */
function comboConEspecial(i, j, esp, movs, { esquina, energia = 100 }) {
  const p = nueva(i, j, { esquina });
  const [atk, def] = p.luchadores;
  atk.energia = energia;
  const hacia = atk.orientacion === 1 ? ['der', 'izq'] : ['izq', 'der'];
  const teclas = esp.secuencia.map((d) => (d === 'adelante' ? hacia[0] : d === 'atras' ? hacia[1] : d));
  const cola = [];
  let n = 0;
  let listo = true;
  let dano = 0;
  const peor = { combo: 0, pct: 0, conEspecial: false };
  for (let t = 0; t < 200; t++) {
    let entrada = e({ abajo: movs[n - 1] === 'golpe_agachado' && !listo });
    if (cola.length) entrada = cola.shift();
    else if (listo && n < movs.length) {
      entrada = entradaDe(movs[n++]);
      listo = false;
    } else if (listo && n === movs.length) {
      n += 1;
      cola.push(...teclas.map((x) => tecla(x)), tecla(esp.boton));
      entrada = cola.shift();
    }
    for (const v of pasoPelea(p, entrada, e())) {
      if (v.atacante !== 0) continue;
      listo = true;
      if (!v.combo) continue;
      dano = v.combo === 1 ? v.danio : dano + v.danio;
      if (v.combo > 1) {
        peor.combo = Math.max(peor.combo, v.combo);
        peor.pct = Math.max(peor.pct, (100 * dano) / def.vidaMax);
        if (v.movimiento === esp.id) peor.conEspecial = true;
      }
    }
  }
  return peor;
}

test('combos con especial en los 64 pares: máximo de golpes y de daño', () => {
  const cadenas = [['golpe'], ['patada'], ['golpe_agachado'], ['golpe', 'patada'], ['golpe_agachado', 'golpe'], CADENA];
  const largo = { combo: 0 };
  const fuerte = { pct: 0 };
  const enlazan = new Set();
  for (const i of IDS) {
    for (const j of IDS) {
      for (const esp of ESPECIALES.filter((x) => x.personaje === i)) {
        for (const movs of cadenas) {
          for (const esquina of [0, 1]) {
            const r = comboConEspecial(i, j, esp, movs, { esquina });
            const caso = `${i} a ${j}: ${movs.join('+')}+${esp.id}, esquina ${esquina}`;
            assert.ok(r.combo <= 5, caso);
            if (r.conEspecial) enlazan.add(esp.id);
            if (r.combo > largo.combo) Object.assign(largo, { combo: r.combo, caso });
            if (r.pct > fuerte.pct) Object.assign(fuerte, { pct: r.pct, caso });
          }
        }
      }
    }
  }
  assert.ok(largo.combo >= 4, `${largo.combo}`);
  console.log(`combo más largo con especial: ${largo.combo} golpes (${largo.caso})`);
  console.log(`daño máximo de combo con especial: ${fuerte.pct.toFixed(1)} % de la vida (${fuerte.caso})`);
  console.log(`especiales que enlazan tras normales: ${[...enlazan].join(', ')}`);
});

test('repetir especiales con energía sin límite no encierra al rival', () => {
  let peor = 0;
  let combo = 0;
  for (const esp of ESPECIALES) {
    for (const j of IDS) {
      for (const esquina of [0, 1]) {
        for (const previo of [[], ['golpe'], ['golpe', 'patada']]) {
          const p = nueva(esp.personaje, j, { esquina });
          const [atk, def] = p.luchadores;
          const cola = [];
          let seguidos = 0;
          for (let t = 0; t < 900; t++) {
            atk.energia = 100;
            def.vida = def.vidaMax;
            const der = def.x > atk.x;
            if (!cola.length) {
              for (const m of previo) cola.push(entradaDe(m), e(), e(), e(), e(), e(), e(), e(), e(), e());
              for (const d of esp.secuencia) {
                cola.push(tecla(d === 'adelante' ? (der ? 'der' : 'izq') : d === 'atras' ? (der ? 'izq' : 'der') : d));
              }
              cola.push(tecla(esp.boton), ...Array.from({ length: 6 }, () => e({ [der ? 'der' : 'izq']: true })));
            }
            const libre = !p.hitstop && def.aturdido <= 1 && def.estado !== 'caer'
              && !(def.estado === 'levantarse' && def.tickEstado + 1 < TICKS_LEVANTARSE);
            const congelado = p.hitstop > 0;
            for (const v of pasoPelea(p, cola.shift(), e({}, t % 2 ? 'golpe' : null))) {
              if (v.defensor === 1 && v.combo) combo = Math.max(combo, v.combo);
            }
            if (congelado) continue;
            seguidos = libre ? 0 : seguidos + 1;
            peor = Math.max(peor, seguidos);
            assert.ok(seguidos <= 160, `${esp.id} contra ${j} esquina ${esquina} ${previo}: ${seguidos} ticks`);
          }
        }
      }
    }
  }
  assert.ok(combo <= 5);
  console.log(`acoso con especiales: peor encierro ${peor} ticks, combo máximo ${combo}`);
});
