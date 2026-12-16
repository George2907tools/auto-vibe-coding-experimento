// Las medidas `cuerpo` (hurtbox y empuje) deben corresponder a los sprites.
//
// Método: se redibuja en memoria cada personaje con el propio generador (tools/gen-sprites.js),
//  - sin `accesorios` ni `pintar` (fuera capas, colas, crestas, cuernos, orejeras, gorros, pelo),
//  - con los radios de brazo y puño a cero (los brazos no son parte del cuerpo),
// de modo que quedan cabeza, torso y piernas, con su contorno de 1 px.
//  - alto:        104 (suelo, ancla y) - fila opaca más alta, en el cuadro 0 de `reposo`.
//  - ancho:       columnas entre el píxel opaco más a la izquierda y más a la derecha (incluye la
//                 separación de las piernas en la guardia), en el cuadro 0 de `reposo`.
//  - altoAgachado: como `alto`, en el último cuadro de `agacharse`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarPersonajes, dibujarCuadro, CUADRO, ANCLA } from '../tools/gen-sprites.js';
import { crearAnimaciones } from '../tools/lib/poses.js';
import { PERSONAJES, obtenerPersonaje } from '../src/data/personajes.js';

const TOLERANCIA = { alto: 6, ancho: 10, altoAgachado: 6 }; // px

function medir(def, pose) {
  const desnudo = {
    ...def,
    accesorios: {},
    pintar: {},
    // grosorMuneca -0.6: el guante se dibuja con radio grosorMuneca + 0.6
    medidas: { ...def.medidas, grosorHombro: 0, grosorCodo: 0, grosorMuneca: -0.6, puno: 0 },
  };
  const rgba = dibujarCuadro(desnudo, pose);
  let izq = CUADRO.ancho, der = -1, arriba = CUADRO.alto;
  for (let y = 0; y < CUADRO.alto; y++) {
    for (let x = 0; x < CUADRO.ancho; x++) {
      if (!rgba[(y * CUADRO.ancho + x) * 4 + 3]) continue;
      izq = Math.min(izq, x);
      der = Math.max(der, x);
      arriba = Math.min(arriba, y);
    }
  }
  return { alto: ANCLA.y - arriba, ancho: der - izq + 1 };
}

const definiciones = await cargarPersonajes();

test('hay sprites para los 8 personajes del juego', () => {
  assert.deepEqual(definiciones.map((d) => d.id), PERSONAJES.map((p) => p.id));
});

for (const def of definiciones) {
  test(`cuerpo de ${def.id} coincide con su sprite`, () => {
    const animaciones = Object.fromEntries(crearAnimaciones(def).map((a) => [a.nombre, a]));
    const depie = medir(def, animaciones.reposo.poses[0]);
    const agachado = medir(def, animaciones.agacharse.poses.at(-1));
    const sprite = { alto: depie.alto, ancho: depie.ancho, altoAgachado: agachado.alto };
    const { cuerpo } = obtenerPersonaje(def.id);
    for (const [medida, margen] of Object.entries(TOLERANCIA)) {
      assert.ok(Math.abs(cuerpo[medida] - sprite[medida]) <= margen,
        `${def.id}.${medida}: datos ${cuerpo[medida]}, sprite ${sprite[medida]} (±${margen})`);
    }
    assert.ok(cuerpo.altoAgachado < cuerpo.alto, `${def.id}: altoAgachado debe ser menor que alto`);
  });
}
