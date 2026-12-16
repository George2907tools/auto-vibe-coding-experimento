// Informe de T-10 (matriz, datos de golpes, separacion y alcance), medido con el motor.
// Uso: node scripts/informe-combate.js > evidencia/t10-combate.txt
import { GOLPES, ORDEN_GOLPES, golpeDe } from '../src/data/moves.js';
import { PERSONAJES } from '../src/data/characters.js';
import { frenteCabeza } from '../src/engine/physics.js';
import { IDS, DATOS, CUERPOS, BAJOS, COLUMNAS, intercambio } from '../tests/_combate.js';

const ORIENTACIONES = [[0, true], [1, false], [0, false], [1, true]];
const col = (v, n = 8) => String(v).padEnd(n);
const tipoDe = (r) => (r.impactos[0] ? r.impactos[0].tipo : 'sin contacto');

console.log('MATRIZ (8 x 8 personajes x 4 combinaciones jugador/lado = 256 casos por celda; en el aire, 10 alturas por caso)\n');
for (const golpe of ORDEN_GOLPES) {
  for (const columna of COLUMNAS) {
    const cuenta = {};
    for (const a of IDS) {
      for (const d of IDS) {
        for (const [quien, izq] of ORIENTACIONES) {
          let tipo = 'sin contacto';
          if (columna !== 'aire') tipo = tipoDe(intercambio(a, d, golpe, columna, { quien, izq }));
          else {
            for (let altura = 5; altura <= 95 && tipo === 'sin contacto'; altura += 10) {
              const h = BAJOS.has(golpe) ? Math.max(60, altura) : altura;
              tipo = tipoDe(intercambio(a, d, golpe, columna, { quien, izq, altura: h, alturaAtacante: h }));
            }
          }
          cuenta[tipo] = (cuenta[tipo] ?? 0) + 1;
        }
      }
    }
    console.log(`${col(golpe, 12)} x ${col(columna, 19)} ${Object.entries(cuenta).map(([k, n]) => `${k}: ${n}`).join(', ')}`);
  }
}

console.log('\nDATOS BASE (pasos de 1/60 s; dano antes del multiplicador del personaje)');
console.log(col('golpe', 13) + ['altura', 'inicio', 'activo', 'recup', 'dano', 'aturd', 'bloq', 'retro', 'pausa'].map((c) => col(c)).join(''));
const fila = (g) => [g.altura, g.inicio, g.activo, g.recuperacion, g.dano, g.derriba ? 'derriba' : g.aturdimiento, g.bloqueo, g.retroceso, g.pausa].map((v) => col(v)).join('');
for (const id of ORDEN_GOLPES) console.log(col(id, 13) + fila(GOLPES[id]));

console.log('\nPOR PERSONAJE (dano ya multiplicado)');
for (const p of PERSONAJES) {
  console.log(`\n${p.nombre} (dano x${p.stats.dano})`);
  for (const id of ORDEN_GOLPES) {
    const g = golpeDe(p.id, id);
    console.log('  ' + col(id, 13) + fila({ ...g, dano: Math.round(g.dano * p.stats.dano) }));
  }
}

console.log('\nSEPARACION DE CONTACTO (px desde el ancla): frente de la cabeza en idle, semiancho de pie y agachado');
for (const id of IDS) console.log(`  ${col(id, 9)} cabeza ${col(frenteCabeza(DATOS[id]), 4)} de pie ${col(CUERPOS[id].medio, 4)} agachado ${CUERPOS[id].medioAgachado}`);

console.log('\nALCANCE: mayor distancia entre centros (px) a la que el golpe toca a un rival de pie en idle (min-max entre los 8 rivales)');
console.log(col('', 9) + ORDEN_GOLPES.map((g) => col(g, 13)).join(''));
for (const a of IDS) {
  const celdas = ORDEN_GOLPES.map((golpe) => {
    const alcances = IDS.map((d) => {
      let max = 0;
      for (let distancia = CUERPOS[a][BAJOS.has(golpe) ? 'medioAgachado' : 'medio'] + CUERPOS[d].medio; distancia <= 140; distancia++) {
        if (tipoDe(intercambio(a, d, golpe, 'pie', { distancia })) !== 'hit') break;
        max = distancia;
      }
      return max;
    });
    return col(`${Math.min(...alcances)}-${Math.max(...alcances)}`, 13);
  });
  console.log(col(a, 9) + celdas.join(''));
}
