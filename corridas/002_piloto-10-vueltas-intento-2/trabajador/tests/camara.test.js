import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MOVIMIENTO, SEPARACION_MAXIMA } from '../src/datos/reglas.js';
import { crearPelea, pasoPelea } from '../src/logica/pelea.js';
import { ESCENARIOS } from '../src/datos/escenarios.js';
import { crearRng } from '../src/logica/rng.js';

const IDS = Object.keys(MOVIMIENTO);
const { limiteIzq: IZQ, limiteDer: DER, ancho: ANCHO } = ESCENARIOS.mercado;
// La lógica no carga archivos; la prueba sí, para usar los cuerpos reales.
const dp = (id) => ({
  id,
  ...JSON.parse(readFileSync(new URL(`../assets/sprites/${id}.json`, import.meta.url))).cuerpo,
  ...MOVIMIENTO[id],
});
const nueva = (i = 'cobalto', j = 'ventisca') =>
  crearPelea({ semilla: 7, escenario: 'mercado', luchadores: [dp(i), dp(j)] });
const e = (t = {}) => ({
  arriba: false, abajo: false, izq: false, der: false, golpe: false, patada: false,
  pulsado: {}, ...t,
});

function comprobar(p, contexto) {
  const [a, b] = p.luchadores;
  const cam = p.camara.x;
  const dist = Math.abs(a.x - b.x);
  assert.ok(cam >= 0 && cam <= 384, `cámara ${cam} ${contexto}`);
  assert.ok(dist <= SEPARACION_MAXIMA + 1e-9, `separación ${dist} ${contexto}`);
  if (a.y === 0 && b.y === 0) {
    assert.ok(dist >= (a.anchoEmpuje + b.anchoEmpuje) / 2 - 1e-9, `encimados ${dist} ${contexto}`);
  }
  for (const l of [a, b]) {
    assert.ok(l.x >= IZQ && l.x <= DER && l.y <= 0, `fuera ${l.x},${l.y} ${contexto}`);
    // Cuadro de 128 px visible completo (salvo lo que queda fuera del propio mundo).
    assert.ok(Math.max(0, l.x - 64) >= cam - 1e-9, `corte izq ${l.x} cam ${cam} ${contexto}`);
    assert.ok(Math.min(ANCHO, l.x + 64) <= cam + 640 + 1e-9, `corte der ${l.x} cam ${cam} ${contexto}`);
  }
}

test('la cámara inicial centra a los dos', () => {
  assert.equal(nueva().camara.x, 192);
});

test('la cámara sigue el punto medio', () => {
  const p = nueva();
  for (let i = 0; i < 20; i++) pasoPelea(p, e({ der: true }), e({ der: true }));
  const [a, b] = p.luchadores;
  assert.equal(p.camara.x, (a.x + b.x) / 2 - 320);
  assert.ok(p.camara.x > 192);
});

test('la cámara se detiene en los dos bordes', () => {
  for (const [tecla, x] of [['izq', 0], ['der', 384]]) {
    const p = nueva();
    for (let i = 0; i < 600; i++) pasoPelea(p, e({ [tecla]: true }), e({ [tecla]: true }));
    assert.equal(p.camara.x, x);
    comprobar(p, tecla);
  }
});

test('separación máxima al caminar y al saltar en sentidos opuestos', () => {
  for (const salto of [false, true]) {
    const p = nueva();
    let maxima = 0;
    for (let i = 0; i < 600; i++) {
      pasoPelea(p, e({ izq: true, arriba: salto }), e({ der: true, arriba: salto }));
      comprobar(p, `tick ${i}`);
      maxima = Math.max(maxima, p.luchadores[1].x - p.luchadores[0].x);
    }
    assert.ok(Math.abs(maxima - SEPARACION_MAXIMA) < 1e-9, `máxima ${maxima}`);
  }
});

test('quien se queda quieto no es arrastrado por la separación máxima', () => {
  const p = nueva();
  for (let i = 0; i < 600; i++) pasoPelea(p, e({ izq: true }), e());
  const [a, b] = p.luchadores;
  assert.equal(b.x, 612);
  assert.ok(Math.abs(a.x - (612 - SEPARACION_MAXIMA)) < 1e-9, `${a.x}`);
});

test('invariantes con entradas aleatorias sembradas (64 parejas, miles de ticks)', () => {
  const vistos = { separacion: 0, cruce: 0, borde: 0, contacto: 0 };
  let n = 0;
  for (const i of IDS) {
    for (const j of IDS) {
      const azar = crearRng(1000 + n++);
      const p = nueva(i, j);
      const teclas = [{}, {}];
      // Tendencia por tramos: acercarse, huir o irse juntos a un borde.
      let tramo = 0;
      let antes = 1;
      for (let t = 0; t < 1500; t++) {
        if (t % 150 === 0) tramo = Math.floor(azar() * 4);
        const [a, b] = p.luchadores;
        for (const k of [0, 1]) {
          if (azar() >= 0.1) continue;
          const haciaRival = p.luchadores[1 - k].x > p.luchadores[k].x ? 'der' : 'izq';
          const huir = haciaRival === 'der' ? 'izq' : 'der';
          const dir = azar() < 0.3 ? (azar() < 0.5 ? 'izq' : 'der')
            : [haciaRival, huir, 'izq', 'der'][tramo];
          teclas[k] = { [dir]: azar() < 0.9, arriba: azar() < 0.25, abajo: azar() < 0.1 };
        }
        pasoPelea(p, e(teclas[0]), e(teclas[1]));
        comprobar(p, `${i} vs ${j} tick ${t}`);
        const lado = Math.sign(b.x - a.x);
        if (lado !== antes) vistos.cruce++;
        antes = lado;
        if (Math.abs(b.x - a.x) > SEPARACION_MAXIMA - 1e-6) vistos.separacion++;
        if (a.x <= IZQ + 6 || b.x >= DER - 6) vistos.borde++;
        if (a.y === 0 && b.y === 0 && Math.abs(b.x - a.x) <= (a.anchoEmpuje + b.anchoEmpuje) / 2 + 1e-6) vistos.contacto++;
      }
    }
  }
  for (const [caso, veces] of Object.entries(vistos)) assert.ok(veces > 20, `poco ejercitado: ${caso}=${veces}`);
});
