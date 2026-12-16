import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAcumulador, crearBucle, percentil, PASO_MS } from '../src/motor/bucle.js';
import { calcularEscala } from '../src/motor/lienzo.js';
import { crearGestorEscenas } from '../src/motor/escenas.js';

for (const hz of [30, 60, 75, 144]) {
  test(`10 s a ${hz} Hz producen 600 pasos sin descartes`, () => {
    const ac = crearAcumulador();
    let pasos = 0;
    let descartados = 0;
    for (let i = 0; i < 10 * hz; i++) {
      const r = ac.avanzar(1000 / hz);
      pasos += r.pasos;
      descartados += r.descartados;
    }
    assert.equal(pasos, 600);
    assert.equal(descartados, 0);
  });
}

test('rAF a 60 Hz con fluctuación da un paso por cuadro', () => {
  const ac = crearAcumulador();
  for (let i = 0; i < 100; i++) {
    assert.equal(ac.avanzar(PASO_MS + (i % 2 ? 0.4 : -0.4)).pasos, 1);
  }
});

test('tope de 5 pasos y cuenta de descartados', () => {
  const ac = crearAcumulador();
  assert.deepEqual(ac.avanzar(1000), { pasos: 5, descartados: 55 });
  assert.deepEqual(ac.avanzar(PASO_MS), { pasos: 1, descartados: 0 });
});

test('percentil por rango más cercano', () => {
  assert.equal(percentil([], 0.95), 0);
  assert.equal(percentil(Array.from({ length: 100 }, (_, i) => 100 - i), 0.95), 95);
});

test('el bucle mide la ventana completa de 10 s y se puede reiniciar', () => {
  let pendiente = null;
  let ahora = 0;
  let pasos = 0;
  let renders = 0;
  const bucle = crearBucle({
    paso: () => { pasos++; ahora += 2; },
    render: () => { renders++; ahora += 3; },
    reloj: () => ahora,
    pedirCuadro: (fn) => { pendiente = fn; return 1; },
    cancelarCuadro: () => { pendiente = null; },
  });
  let marca = 0;
  const cuadros = (n, intervalo) => {
    for (let i = 0; i < n; i++) pendiente((marca += intervalo));
  };
  bucle.iniciar();
  cuadros(30, 100); // arranque lento, fuera de la medición
  assert.ok(bucle.metricas().descartados > 0);
  bucle.reiniciarMetricas();
  cuadros(1, PASO_MS);
  cuadros(600, PASO_MS);
  const m = bucle.metricas();
  assert.equal(m.cuadros, 600);
  assert.equal(m.ticks, 600);
  assert.ok(Math.abs(m.duracionMs - 10000) < 1e-6);
  assert.ok(Math.abs(m.fps - 60) < 1e-6);
  assert.ok(Math.abs(m.ticksPorSegundo - 60) < 1e-6);
  assert.ok(Math.abs(m.intervaloP95 - PASO_MS) < 1e-6);
  assert.deepEqual(m.paso, { promedio: 2, p95: 2 });
  assert.deepEqual(m.render, { promedio: 3, p95: 3 });
  assert.equal(m.descartados, 0);
  assert.ok(m.descartadosTotal > 0);
  assert.equal(renders, 631);
  assert.ok(pasos >= 600);
  bucle.detener();
  assert.equal(pendiente, null);
});

test('escala entera cuando cabe y fraccionaria si no', () => {
  assert.deepEqual(calcularEscala(1400, 800), { escala: 2, ancho: 1280, alto: 720 });
  assert.equal(calcularEscala(320, 600).escala, 0.5);
  assert.equal(calcularEscala(1000, 600, 1.5).escala, 2);
});

test('gestor de escenas: solo avanza la superior y dibuja todas', () => {
  const registro = [];
  const escena = (nombre) => ({
    nombre,
    entrar: (p) => registro.push(`entrar ${nombre} ${p}`),
    paso: () => registro.push(`paso ${nombre}`),
    render: () => registro.push(`render ${nombre}`),
    estado: () => ({ nombre }),
  });
  const gestor = crearGestorEscenas();
  gestor.cambiar(escena('pelea'), 1);
  gestor.apilar(escena('pausa'), 2);
  gestor.paso({});
  gestor.render(null);
  assert.equal(gestor.nombre(), 'pausa');
  gestor.quitar();
  assert.deepEqual(gestor.estado(), { nombre: 'pelea' });
  assert.deepEqual(gestor.eventos(), []);
  assert.deepEqual(registro, ['entrar pelea 1', 'entrar pausa 2', 'paso pausa', 'render pelea', 'render pausa']);
});
