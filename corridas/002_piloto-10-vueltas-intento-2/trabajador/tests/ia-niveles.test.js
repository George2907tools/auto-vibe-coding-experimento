// M3.3: niveles enfrentados (aparte de ia.test.js para que corran en paralelo).
// Escribe el informe en evidencia/M3/ia-niveles.txt.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { IDS, pelear } from './ayudantes/ia.js';

const informe = ['INFORME DE LA IA (generado por tests/ia-niveles.test.js)', ''];

after(() => {
  const carpeta = fileURLToPath(new URL('../evidencia/M3/', import.meta.url));
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(`${carpeta}ia-niveles.txt`, `${informe.join('\n')}\n`);
});

/** 64 peleas espejo, lados alternos. Devuelve [gana x, gana y, empates]. */
function cruce(x, y, desde) {
  const total = [0, 0, 0];
  for (let k = 0; k < 64; k += 1) {
    // Los dos usan el mismo personaje: gana el nivel, no la ficha.
    const id = IDS[k % 8];
    const lado = Math.floor(k / 8) % 2;
    const niveles = lado ? [y, x] : [x, y];
    const { ganador } = pelear(niveles, [id, id], desde + k).partida.rounds;
    total[ganador === null ? 2 : Number(niveles[ganador] !== x)] += 1;
  }
  return total;
}

test('niveles enfrentados: difícil > normal > fácil, difícil vencible y fácil para principiantes', () => {
  informe.push('NIVELES ENFRENTADOS (64 peleas por cruce; 8 personajes; lados alternos; espejo)');
  informe.push('  Semillas 500-563 y 7000-7063 se usaron para ajustar la tabla; 12000-12063 no se usaron (comprobación).');
  informe.push('  "principiante": guion que solo se acerca y ataca (golpe y patada alternos cada 20 ticks).');
  for (const desde of [500, 7000, 12000]) {
    const r = {};
    for (const [x, y] of [['dificil', 'facil'], ['normal', 'dificil'], ['normal', 'facil'],
      ['principiante', 'facil'], ['principiante', 'normal'], ['principiante', 'dificil']]) {
      const [gana, pierde, empate] = cruce(x, y, desde);
      r[`${x}-${y}`] = { gana, pierde };
      informe.push(`  [${desde}] ${x} contra ${y}: gana ${gana}, pierde ${pierde}, empata ${empate} `
        + `(${((100 * gana) / 64).toFixed(1)} %)`);
    }
    const detalle = `semillas ${desde}: ${JSON.stringify(r)}`;
    assert.ok(r['dificil-facil'].gana >= 0.7 * 64, detalle);
    assert.ok(r['normal-facil'].gana > 32, detalle);
    assert.ok(r['normal-dificil'].gana >= 4, detalle);
    assert.ok(r['normal-dificil'].pierde > 32, detalle);
    assert.ok(r['principiante-facil'].gana >= 0.6 * 64, detalle);
    // Contra el principiante: la CPU gana 35-60 % en normal y al menos 60 % en difícil.
    const cpuNormal = r['principiante-normal'].pierde;
    assert.ok(cpuNormal >= 0.35 * 64 && cpuNormal <= 0.6 * 64, detalle);
    assert.ok(r['principiante-dificil'].pierde >= 0.6 * 64, detalle);
  }
  informe.push('');
});
