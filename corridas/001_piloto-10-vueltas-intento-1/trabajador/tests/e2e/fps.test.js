// Rendimiento (PLAN 4.3, M1.1): 20 s medidos en cada escenario. Debe ejecutarse SIN otras pruebas de navegador
// en paralelo (`npm run e2e` y la regresion usan --test-concurrency=1). Los umbrales no se relajan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { iniciarServidor, ejecutarPy, raiz } from './helpers.js';
import { ESCENARIOS } from '../../src/data/stages.js';

export const UMBRALES = { fpsMin: 58, p95DtMaxMs: 20, pctLentosMax: 1, p99TrabajoMaxMs: 8, pasos: 60, pasosTolerancia: 1 };

function incumplimientos(m) {
  const fallos = [];
  if (!(m.fps >= UMBRALES.fpsMin)) fallos.push(`fps ${m.fps} < ${UMBRALES.fpsMin}`);
  if (!(m.p95DtMs <= UMBRALES.p95DtMaxMs)) fallos.push(`p95 dt ${m.p95DtMs} > ${UMBRALES.p95DtMaxMs}`);
  if (!(m.pctFramesLentos <= UMBRALES.pctLentosMax)) fallos.push(`frames > 33 ms ${m.pctFramesLentos} % > ${UMBRALES.pctLentosMax} %`);
  if (!(m.p99TrabajoMs <= UMBRALES.p99TrabajoMaxMs)) fallos.push(`p99 update+render ${m.p99TrabajoMs} > ${UMBRALES.p99TrabajoMaxMs}`);
  if (!(Math.abs(m.pasosPorSegundo - UMBRALES.pasos) <= UMBRALES.pasosTolerancia)) fallos.push(`pasos/s ${m.pasosPorSegundo} fuera de 60±1`);
  return fallos;
}

function informe(r) {
  const n = (v, d = 2) => v.toFixed(d);
  const filas = Object.entries(r.escenarios).map(([id, m]) => [
    id.padEnd(10), n(m.fps), n(m.p95DtMs), n(m.pctFramesLentos), n(m.p99TrabajoMs), n(m.pasosPorSegundo),
    n(m.rafHz), String(m.frames), n(m.segundos), n(m.maxDtMs), n(m.renderMediaMs, 3), incumplimientos(m).length ? 'FALLA' : 'PASA',
  ].join(' | '));
  const e = Object.values(r.escenarios)[0].entorno;
  return [
    `FPS (PLAN 4.3) - ${new Date().toISOString()}`,
    `Ventana visible: ${r.ventanaVisible ? 'SI (headless=False)' : `NO, headless (${r.motivoHeadless})`}`,
    `Chrome: ${r.chrome} (del sistema, channel=chrome). Node ${process.version}. ${os.type()} ${os.release()}. CPU: ${os.cpus()[0].model.trim()} x${os.cpus().length}`,
    `GPU: ${e.gpu}`,
    `Ventana ${e.ventana.join('x')}, dpr ${e.dpr}, canvas CSS ${e.canvasCss.join(' x ')}, visibilidad ${e.visibilidad}`,
    `Flags anadidos: ${r.flags.join(' ')} (ademas de los de Playwright por defecto). Sin flags que desactiven vsync o el limitador de frames.`,
    `Calentamiento descartado: ${r.calentamientoMs} ms; medicion: ${r.medicionMs} ms por escenario.`,
    'Filas por escenario: demo automatica (?auto=1). Fila juego: teclado real en mercado, los dos caminando y saltando.',
    `Umbrales: fps>=58; p95 dt<=20 ms; <=1 % frames >33 ms; p99 update+render<=8 ms; 60±1 pasos/s.`,
    'El tiempo de render es el de CPU en emitir las ordenes de canvas (no incluye la composicion en GPU; esa se refleja en dt).',
    '',
    'escenario  | fps | p95 dt ms | % >33ms | p99 upd+render ms | pasos/s | rAF Hz | frames | segundos | dt max ms | render medio ms | resultado',
    ...filas,
    '',
  ].join('\n');
}

test('fps: 20 s en cada escenario (demo) y 20 s de juego con teclado cumplen los umbrales de PLAN 4.3', { timeout: 480000 }, async () => {
  const srv = await iniciarServidor();
  try {
    const dir = path.join(raiz, 'evidencia', 'perf');
    fs.mkdirSync(dir, { recursive: true });
    const r = await ejecutarPy('fps.py', [srv.url, ESCENARIOS.map((e) => e.id).join(',')], { timeoutMs: 420000 });
    fs.writeFileSync(path.join(dir, 'fps.json'), `${JSON.stringify({ umbrales: UMBRALES, ...r }, null, 2)}\n`);
    fs.writeFileSync(path.join(dir, 'fps.txt'), informe(r));
    assert.deepEqual(r.errores, [], 'errores de consola/red:\n' + r.errores.join('\n'));
    assert.deepEqual(Object.keys(r.escenarios), [...ESCENARIOS.map((e) => e.id), 'juego']);
    assert.deepEqual(Object.values(r.escenarios).map((m) => m.modo), ['auto', 'auto', 'auto', 'auto', 'juego']);
    const fallos = Object.entries(r.escenarios).flatMap(([id, m]) => incumplimientos(m).map((f) => `${id}: ${f}`));
    assert.deepEqual(fallos, []);
    for (const [id, m] of Object.entries(r.escenarios)) assert.ok(m.segundos > 19, `${id}: se midieron ${m.segundos} s`);
  } finally {
    await srv.cerrar();
  }
});
