// M3.1-M3.3: la IA en 3 niveles. Escribe el informe en evidencia/M3/ia.txt.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crearIA } from '../src/ia/ia.js';
import { especialesDe } from '../src/datos/especiales.js';
import { NIVELES_IA } from '../src/datos/ia.js';
import { PERSONAJES } from '../src/datos/personajes.js';
import { NEUTRA } from '../src/logica/luchador.js';
import { pasoPelea } from '../src/logica/pelea.js';
import { pasoPartida } from '../src/logica/partida.js';
import { crearRng } from '../src/logica/rng.js';
import { IDS, hastaCombate, nueva, pelear } from './ayudantes/ia.js';

const NIVELES = ['facil', 'normal', 'dificil'];
const informe = ['INFORME DE LA IA (generado por tests/ia.test.js)', ''];

after(() => {
  const carpeta = fileURLToPath(new URL('../evidencia/M3/', import.meta.url));
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(`${carpeta}ia.txt`, `${informe.join('\n')}\n`);
});

test('nivel inválido usa normal y la salida tiene el formato del teclado', () => {
  assert.equal(crearIA({ nivel: 'imposible' }).nivel, 'normal');
  assert.equal(crearIA({ nivel: 'toString' }).nivel, 'normal');
  const e = crearIA({ nivel: 'dificil' }).decidir(nueva('cobalto', 'ferro', 1));
  const teclas = ['arriba', 'abajo', 'izq', 'der', 'golpe', 'patada'];
  assert.deepEqual(Object.keys(e).sort(), [...teclas, 'pulsado'].sort());
  assert.deepEqual(Object.keys(e.pulsado).sort(), [...teclas].sort());
});

test('cada nivel, con los 8 personajes, camina, ataca, bloquea y usa especiales', () => {
  informe.push('ACCIONES (IA contra el mismo nivel; 8 personajes x 2 lados; semillas 100-107 y 200-207)');
  for (const nivel of NIVELES) {
    const total = { camina: 0, ataca: 0, bloquea: 0, especial: 0 };
    let combos = 0;
    let ticksCombate = 0;
    IDS.forEach((id, k) => {
      const cuenta = { camina: 0, ataca: 0, bloquea: 0, especial: 0 };
      for (const lado of [0, 1]) {
        const ids = lado ? [IDS[(k + 3) % 8], id] : [id, IDS[(k + 3) % 8]];
        const previo = ['', ''];
        const ataques = [null, null];
        pelear([nivel, nivel], ids, 100 * (lado + 1) + k, (partida, _, eventos) => {
          if (partida.rounds.puedenActuar) ticksCombate += 1;
          const l = partida.pelea.luchadores[lado];
          if (l.estado === 'caminar' && previo[lado] !== 'caminar') cuenta.camina += 1;
          if (l.ataque && l.ataque !== ataques[lado] && !l.ataque.especial) cuenta.ataca += 1;
          previo[lado] = l.estado;
          ataques[lado] = l.ataque;
          for (const e of eventos) {
            if (e.tipo === 'especial' && e.jugador === lado) cuenta.especial += 1;
            if (e.tipo === 'bloqueo' && e.defensor === lado) cuenta.bloquea += 1;
            if (e.tipo === 'golpe' && e.atacante === lado && e.combo >= 2) combos += 1;
          }
        });
      }
      for (const [accion, n] of Object.entries(cuenta)) {
        assert.ok(n > 0, `${nivel} con ${id}: nunca ${accion}`);
        total[accion] += n;
      }
    });
    // ticksCombate suma los dos lados de cada pelea; las acciones son de un solo luchador.
    const porMinuto = total.especial / (ticksCombate / 3600);
    informe.push(`  ${nivel}: camina ${total.camina}, ataca ${total.ataca}, bloquea ${total.bloquea}, `
      + `especiales ${total.especial} (${porMinuto.toFixed(1)} por minuto de combate), golpes encadenados en combo ${combos}`);
    if (nivel === 'dificil') assert.ok(combos > 0, 'difícil nunca encadena');
  }
  informe.push('');
});

const tecla = (partida, atacante, pasos) => {
  const l = partida.pelea.luchadores[atacante];
  const t = {};
  for (const paso of pasos) {
    if (paso === 'adelante') t[l.orientacion === 1 ? 'der' : 'izq'] = true;
    else if (paso === 'atras') t[l.orientacion === 1 ? 'izq' : 'der'] = true;
    else t[paso] = true;
  }
  return { ...NEUTRA, ...t, pulsado: { ...t } };
};

const NORMALES = {
  golpe: [['golpe']],
  patada: [['patada']],
  golpe_agachado: [['abajo'], ['abajo', 'golpe']],
  patada_agachada: [['abajo'], ['abajo', 'patada']],
  ataque_aereo: [['arriba', 'adelante'], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], ['patada']],
};

function ataquesDe(id) {
  return [
    ...Object.entries(NORMALES).map(([nombre, pasos]) => ({ nombre, pasos, mov: PERSONAJES[id].movimientos[nombre] })),
    ...especialesDe(id).filter((e) => !e.contra).map((e) => ({
      nombre: e.id, mov: e, pasos: [...e.secuencia.flatMap((p) => [[p], []]), [e.boton]],
    })),
  ];
}

/** ¿Conectaría contra un defensor que no hace nada? Simula sobre una copia. */
function conectaria(pelea, atacante) {
  const copia = structuredClone({ ...pelea, rng: null });
  for (let t = 0; t < 120; t += 1) {
    const eventos = pasoPelea(copia, NEUTRA, NEUTRA);
    if (eventos.some((e) => (e.tipo === 'golpe' || e.tipo === 'bloqueo') && e.atacante === atacante)) return true;
  }
  return false;
}

/** Un ataque guionizado contra la IA. Devuelve null si no llegó a salir o no habría conectado. */
function ensayo(nivel, semilla) {
  const azar = crearRng(semilla);
  const lado = semilla % 2; // lado que defiende
  const atacante = 1 - lado;
  const ids = [IDS[Math.floor(azar() * 8)], IDS[Math.floor(azar() * 8)]];
  const partida = nueva(ids[0], ids[1], semilla);
  hastaCombate(partida);
  const lista = ataquesDe(ids[atacante]);
  const ataque = lista[Math.floor(azar() * lista.length)];
  const [a, b] = partida.pelea.luchadores;
  const lejos = ataque.mov.proyectil ? 130 + azar() * 250 : 60 + azar() * (ataque.mov.avance || ataque.mov.salto ? 90 : 25);
  a.x = 512 - lejos / 2;
  b.x = 512 + lejos / 2;
  partida.pelea.luchadores[atacante].energia = 100;

  const ia = crearIA({ nivel, jugador: lado, semilla });
  const inicio = 20 + Math.floor(azar() * 30);
  const paso = (entradaAtacante) => {
    const entradas = [];
    entradas[lado] = ia.decidir(partida);
    entradas[atacante] = entradaAtacante;
    return pasoPartida(partida, ...entradas);
  };
  for (let t = 0; t < inicio; t += 1) paso(NEUTRA);

  const eventos = [];
  let salio = false;
  let habria = false;
  for (let t = 0; t < 130; t += 1) {
    const pasos = ataque.pasos[t];
    const previo = partida.pelea.luchadores[atacante].ataque;
    eventos.push(...paso(pasos ? tecla(partida, atacante, pasos) : NEUTRA));
    const actual = partida.pelea.luchadores[atacante].ataque;
    if (!salio && actual && actual !== previo && actual.id === ataque.nombre) {
      salio = true;
      habria = conectaria(partida.pelea, atacante);
    }
    if (salio && !actual && !partida.pelea.proyectiles.some((p) => p.jugador === atacante)) break;
    if (salio && eventos.some((e) => e.atacante === atacante)) break;
  }
  if (!salio || !habria) return null;
  const golpe = eventos.some((e) => e.tipo === 'golpe' && e.atacante === atacante);
  return { rapido: ataque.mov.arranque < 6, defendido: !golpe };
}

test('defensa (ataques de arranque >= 6 ticks): fácil <=20 %, normal 30-50 %, difícil >=55 %', () => {
  informe.push('DEFENSA (bloqueado o evitado / ataques que HABRÍAN conectado; semillas 1000-2799 y, como comprobación aparte, 50000-51799; lado alterno)');
  informe.push('  Ataques: golpe, patada, golpe y patada agachados, aéreo y especiales (salvo la postura de contraataque).');
  informe.push('  El umbral se mide SOLO con arranque >= 6 ticks. Los rápidos (< 6) se informan sin umbral.');
  const tasas = {};
  for (const [desde, nivel] of [1000, 50000].flatMap((d) => NIVELES.map((n) => [d, n]))) {
    const r = { medidos: [0, 0], rapidos: [0, 0] };
    for (let semilla = desde; semilla < desde + 1800; semilla += 1) {
      const e = ensayo(nivel, semilla);
      if (!e) continue;
      const grupo = e.rapido ? 'rapidos' : 'medidos';
      r[grupo][1] += 1;
      if (e.defendido) r[grupo][0] += 1;
    }
    const pct = ([si, n]) => `${((100 * si) / n).toFixed(1)} % (${si}/${n})`;
    informe.push(`  [${desde}] ${nivel} (retardo ${NIVELES_IA[nivel].retardo} ticks): `
      + `arranque >= 6: ${pct(r.medidos)}; rápidos (sin umbral): ${pct(r.rapidos)}`);
    assert.ok(r.medidos[1] > 300, `muestra pequeña: ${r.medidos[1]}`);
    tasas[`${nivel}${desde}`] = r.medidos[0] / r.medidos[1];
  }
  informe.push('');
  assert.equal(NIVELES_IA.dificil.retardo, 6);
  for (const d of [1000, 50000]) {
    assert.ok(tasas[`facil${d}`] <= 0.2, JSON.stringify(tasas));
    assert.ok(tasas[`normal${d}`] >= 0.3 && tasas[`normal${d}`] <= 0.5, JSON.stringify(tasas));
    assert.ok(tasas[`dificil${d}`] >= 0.55 && tasas[`dificil${d}`] < 1, JSON.stringify(tasas));
  }
});

test('retardo real y control: difícil se cubre solo cuando ve un ataque, nunca antes del retardo', () => {
  const { retardo } = NIVELES_IA.dificil;
  let conAtaque = 0;
  for (let semilla = 1; semilla <= 40; semilla += 1) {
    const correr = (atacar) => {
      // Patada de arranque 9: con menos de 8 ticks ningún retardo de 6 deja cubrirse.
      const partida = nueva('tonelada', 'ferro', semilla);
      hastaCombate(partida);
      partida.pelea.luchadores[0].x = 480;
      partida.pelea.luchadores[1].x = 548;
      const ia = crearIA({ nivel: 'dificil', jugador: 1, semilla });
      for (let t = 0; t < 40; t += 1) {
        // Antes del ataque la IA observa pero sus órdenes no se aplican: estado idéntico.
        ia.decidir(partida);
        pasoPartida(partida, NEUTRA, NEUTRA);
      }
      const atras = [];
      for (let t = 0; t < 10; t += 1) {
        const e = ia.decidir(partida);
        atras.push(e.der && !e.izq);
        pasoPartida(partida, t === 0 && atacar ? tecla(partida, 0, ['patada']) : NEUTRA, NEUTRA);
      }
      // Cubrirse es MANTENER atrás: los toques de un tick son secuencias de especiales.
      return atras.map((v, t) => v && (atras[t - 1] || atras[t + 1]) === true);
    };
    const con = correr(true);
    const sin = correr(false);
    // El ataque sale en el paso 0; las decisiones 0..retardo no pueden haberlo visto.
    assert.deepEqual(con.slice(0, retardo + 1), sin.slice(0, retardo + 1), `semilla ${semilla}`);
    assert.ok(!sin.includes(true), `semilla ${semilla}: se cubre sin ataque`);
    if (con.includes(true)) conAtaque += 1;
  }
  informe.push(`CONTROL (difícil, patada de Tonelada (arranque 9) a corta distancia, semillas 1-40): con ataque se cubre en ${conAtaque}/40; `
    + 'sin ataque, 0/40. No cambia ninguna decisión antes de cumplirse el retardo.', '');
  assert.ok(conAtaque >= 30 && conAtaque <= 40);
});

test('no lee entradas, búfer ni azar de la pelea', () => {
  const partida = nueva('chispa', 'ocote', 5);
  hastaCombate(partida);
  const prohibido = () => { throw new Error('lectura prohibida'); };
  Object.defineProperty(partida.pelea.luchadores[0], 'entrada', { get: prohibido, configurable: true });
  Object.defineProperty(partida.pelea, 'buffers', { get: prohibido });
  Object.defineProperty(partida.pelea, 'rng', { get: prohibido });
  const ia = crearIA({ nivel: 'dificil', jugador: 1, semilla: 5 });
  for (let t = 0; t < 600; t += 1) ia.decidir(partida);
});

test('robustez: peleas completas entre personajes distintos, sin estados inválidos ni atascos', () => {
  let peleas = 0;
  for (let k = 0; k < 24; k += 1) {
    const niveles = [NIVELES[k % 3], NIVELES[Math.floor(k / 3) % 3]];
    let quieto = 0;
    let previo = '';
    let maximoQuieto = 0;
    const { partida } = pelear(niveles, [IDS[k % 8], IDS[(k + 1 + (k % 7)) % 8]], 900 + k, (p, entradas) => {
      for (const l of p.pelea.luchadores) {
        assert.ok(Number.isFinite(l.x) && Number.isFinite(l.y) && l.x >= 0 && l.x <= 1024 && l.y <= 0);
        assert.ok(l.vida >= 0 && l.energia >= 0);
      }
      if (!p.rounds.puedenActuar) {
        // En anuncios no deja teclas pulsadas.
        if (p.rounds.t > 1) assert.ok(entradas.every((e) => Object.values(e.pulsado).every((v) => !v)));
        quieto = 0;
        return;
      }
      const firma = p.pelea.luchadores.map((l) => `${l.x}|${l.y}|${l.estado}|${l.vida}`).join();
      quieto = firma === previo ? quieto + 1 : 0;
      previo = firma;
      maximoQuieto = Math.max(maximoQuieto, quieto);
    });
    assert.ok(partida.rounds.terminada, `pelea ${k} no termina`);
    assert.ok(maximoQuieto < 600, `pelea ${k}: ${maximoQuieto} ticks sin cambios`);
    peleas += 1;
  }
  informe.push(`ROBUSTEZ: ${peleas} peleas completas (semillas 900-923) terminadas, sin estados inválidos.`);
});

test('determinismo: misma semilla, mismo resultado; reiniciar repite', () => {
  const foto = () => {
    const { partida, ticks } = pelear(['dificil', 'normal'], ['jaguara', 'tonelada'], 77);
    return JSON.stringify([ticks, partida.rounds, partida.pelea.luchadores]);
  };
  assert.equal(foto(), foto());
  const partida = nueva('ferro', 'ventisca', 3);
  hastaCombate(partida);
  const ia = crearIA({ nivel: 'normal', jugador: 0, semilla: 9 });
  const tanda = () => Array.from({ length: 200 }, () => JSON.stringify(ia.decidir(partida)));
  const primera = tanda();
  ia.reiniciar();
  assert.deepEqual(tanda(), primera);
});
