// El README no debe desviarse de los datos: especiales y controles por defecto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ESPECIALES } from '../src/datos/especiales.js';
import { PERSONAJES } from '../src/datos/personajes.js';
import { nombreTecla } from '../src/escenas/opciones.js';
import { ACCIONES, POR_DEFECTO } from '../src/motor/controles.js';

const LINEAS = readFileSync(new URL('../README.md', import.meta.url), 'utf8').split(/\r?\n/);

/** Filas (celdas) de la tabla cuya cabecera empieza por `cabecera`. */
function tabla(cabecera) {
  const inicio = LINEAS.findIndex((l) => l.startsWith(cabecera));
  assert.ok(inicio >= 0, `falta la tabla ${cabecera}`);
  const filas = [];
  for (const linea of LINEAS.slice(inicio + 2)) {
    if (!linea.startsWith('|')) break;
    filas.push(linea.split('|').slice(1, -1).map((c) => c.trim()));
  }
  return filas;
}

const PASO = { adelante: 'Adelante', atras: 'Atrás', abajo: 'Abajo', arriba: 'Arriba' };
const BOTON = { golpe: 'Golpe', patada: 'Patada' };

test('README: la tabla de especiales coincide con los datos', () => {
  const esperadas = ESPECIALES.map((e) => [
    PERSONAJES[e.personaje].nombre,
    e.nombre,
    e.secuencia.map((p) => PASO[p]).join(', '),
    BOTON[e.boton],
    String(e.costo),
  ]);
  assert.deepEqual(tabla('| Personaje | Especial |'), esperadas);
});

test('README: los controles por defecto coinciden', () => {
  const filas = tabla('| Acción | Jugador 1 |');
  assert.equal(filas.length, ACCIONES.length);
  ACCIONES.forEach((accion, i) => {
    assert.deepEqual(
      filas[i].slice(1),
      [nombreTecla(POR_DEFECTO.j1[accion]), nombreTecla(POR_DEFECTO.j2[accion])],
      accion,
    );
  });
});
