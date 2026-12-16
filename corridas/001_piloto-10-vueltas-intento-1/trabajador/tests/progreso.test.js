import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lineas = (f) => fs.readFileSync(path.join(raiz, f), 'utf8').split(/\r?\n/);

const ESPERADOS = [
  ...[1, 2, 3, 4, 5].map((n) => `M0.${n}`),
  ...[1, 2, 3, 4].map((n) => `M1.${n}`),
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `M2.${n}`),
  ...[1, 2, 3].map((n) => `M3.${n}`),
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `M4.${n}`),
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `M5.${n}`),
];

const RE = /^- \[( |x)\] \*\*(M\d\.\d)\*\* (.*?) — Evidencia: (.*)$/;

function criteriosProgreso() {
  return lineas('PROGRESO.md').filter((l) => /^- \[.\]/.test(l)).map((l) => {
    const m = RE.exec(l);
    assert.ok(m, `linea con formato invalido: ${l}`);
    return { id: m[2], texto: m[3] };
  });
}

function criteriosSpec() {
  const res = [];
  let activo = false;
  for (const l of lineas('SPEC.md')) {
    if (/^### M\d/.test(l)) activo = true;
    else if (/^(## |---)/.test(l)) activo = false;
    const m = /^- \[[ x]\] (.*)$/.exec(l);
    if (activo && m) res.push(m[1]);
  }
  return res;
}

test('PROGRESO.md tiene exactamente los 34 IDs esperados en orden', () => {
  assert.equal(ESPERADOS.length, 34);
  const ids = criteriosProgreso().map((c) => c.id);
  assert.deepEqual(ids, ESPERADOS);
  assert.equal(new Set(ids).size, ids.length);
});

test('el texto de cada criterio coincide con SPEC.md', () => {
  const spec = criteriosSpec();
  const prog = criteriosProgreso();
  assert.equal(spec.length, 34);
  assert.deepEqual(prog.map((c) => c.texto), spec);
});
