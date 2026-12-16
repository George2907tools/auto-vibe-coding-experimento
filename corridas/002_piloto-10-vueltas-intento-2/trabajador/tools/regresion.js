// Regresión completa: pruebas de Node (puras, en paralelo) y después cada archivo de navegador, de uno en uno.
// Uso: npm run regresion -- [número de vuelta]
// Si la vuelta ya tiene salida, la repetición se guarda como vuelta-NNN-r2.txt, -r3, ...;
// nunca se sobrescribe ni se borra nada. Los sufijos no cuentan para la numeración automática.
// REGRESION_DIR permite guardar la salida en otra carpeta.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esEjecucionDirecta } from './ejecucion.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const PATRON_SALIDA = /^vuelta-(\d{3,})\.txt$/;

export const nombreSalida = (numero, repeticion = 1) =>
  `vuelta-${String(numero).padStart(3, '0')}${repeticion > 1 ? `-r${repeticion}` : ''}.txt`;

// Primer archivo libre para la vuelta: el base o, si ya existe, el siguiente sufijo.
export function destinoLibre(directorio, numero) {
  let repeticion = 1;
  while (existsSync(join(directorio, nombreSalida(numero, repeticion)))) repeticion++;
  return { destino: join(directorio, nombreSalida(numero, repeticion)), repeticion };
}

export function guardarInforme(directorio, numero, suites) {
  const { destino, repeticion } = destinoLibre(directorio, numero);
  const { texto, pasa } = informe(numero, suites, repeticion);
  mkdirSync(directorio, { recursive: true });
  writeFileSync(destino, texto, { encoding: 'utf8', flag: 'wx' });
  return { destino, texto, pasa };
}

export function siguienteNumero(directorio) {
  if (!existsSync(directorio)) return 1;
  const numeros = readdirSync(directorio)
    .map((nombre) => PATRON_SALIDA.exec(nombre))
    .filter(Boolean)
    .map((m) => Number(m[1]));
  return Math.max(0, ...numeros) + 1;
}

// Lee los contadores del reportero TAP de node:test. Devuelve null si no hay resumen.
export function contarNode(salida) {
  const leer = (clave) => {
    const hallados = [...salida.matchAll(new RegExp(`^# ${clave} (\\d+)\\s*$`, 'gm'))];
    return hallados.length ? Number(hallados.at(-1)[1]) : null;
  };
  const total = leer('tests');
  if (total === null) return null;
  return {
    total,
    aprobadas: leer('pass') ?? 0,
    fallidas: (leer('fail') ?? 0) + (leer('cancelled') ?? 0),
    omitidas: (leer('skipped') ?? 0) + (leer('todo') ?? 0),
  };
}

// Lee el resumen de unittest. Devuelve null si no hay resumen.
export function contarUnittest(salida) {
  const corridas = [...salida.matchAll(/^Ran (\d+) tests? in /gm)].at(-1);
  if (!corridas) return null;
  const total = Number(corridas[1]);
  const resumen = [...salida.matchAll(/^(?:OK|FAILED|NO TESTS RAN)(?: \((.*)\))?\s*$/gm)].at(-1);
  const detalle = resumen?.[1] ?? '';
  const leer = (clave) => Number(new RegExp(`(?:^|, )${clave}=(\\d+)`).exec(detalle)?.[1] ?? 0);
  const fallidas = leer('failures') + leer('errors') + leer('unexpected successes');
  const omitidas = leer('skipped') + leer('expected failures');
  // Un error en setUpClass cuenta sin sumar a "Ran": no dejar aprobadas negativas.
  return { total, aprobadas: Math.max(0, total - fallidas - omitidas), fallidas, omitidas };
}

const SIN_CONTEO = { total: 0, aprobadas: 0, fallidas: 0, omitidas: 0 };
const fallaPrevia = (nombre, motivo) => ({ nombre, salida: '', motivos: [motivo], conteo: SIN_CONTEO });

function listar(carpeta, filtro) {
  const ruta = join(RAIZ, carpeta);
  if (!existsSync(ruta)) return [];
  return readdirSync(ruta).filter(filtro).sort();
}

function ejecutar(nombre, comando, args, contar) {
  const env = { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', NO_COLOR: '1' };
  delete env.NODE_TEST_CONTEXT; // evita que un node --test externo altere la salida
  const r = spawnSync(comando, args, {
    cwd: RAIZ,
    env,
    encoding: 'utf8',
    timeout: 10 * 60 * 1000,
    maxBuffer: 64 * 1024 * 1024,
  });
  const salida = `${r.stdout ?? ''}${r.stderr ?? ''}`.replace(/\r\n/g, '\n');
  const conteo = contar(salida);
  const motivos = [];
  if (r.error) motivos.push(`no se pudo ejecutar: ${r.error.message}`);
  if (r.status !== 0) motivos.push(`código de salida ${r.status}`);
  if (!conteo || conteo.total === 0) motivos.push('no ejecutó ninguna prueba');
  else if (conteo.fallidas > 0) motivos.push(`${conteo.fallidas} fallidas`);
  return { nombre, salida, motivos, conteo: conteo ?? SIN_CONTEO };
}

function correrSuites() {
  const suites = [];

  const nombreNode = 'Node (tests/*.test.js)';
  const pruebasNode = listar('tests', (n) => n.endsWith('.test.js')).map((n) => `tests/${n}`);
  suites.push(
    pruebasNode.length
      ? ejecutar(
          nombreNode,
          process.execPath,
          ['--test', '--test-reporter=tap', ...pruebasNode],
          contarNode,
        )
      : fallaPrevia(nombreNode, 'no hay archivos de prueba'),
  );

  const python = join(RAIZ, '.venv', 'Scripts', 'python.exe');
  const pruebasNavegador = listar('tests/navegador', (n) => /^test_.*\.py$/.test(n));
  if (!existsSync(python)) {
    suites.push(fallaPrevia('Navegador', 'falta .venv/Scripts/python.exe'));
  } else if (!pruebasNavegador.length) {
    suites.push(fallaPrevia('Navegador', 'no hay archivos de prueba'));
  } else {
    for (const archivo of pruebasNavegador) {
      suites.push(
        ejecutar(
          `Navegador (${archivo})`,
          python,
          ['-m', 'unittest', 'discover', '-v', '-s', 'tests/navegador', '-p', archivo],
          contarUnittest,
        ),
      );
    }
  }
  return suites;
}

function informe(numero, suites, repeticion) {
  const suma = (clave) => suites.reduce((acc, s) => acc + s.conteo[clave], 0);
  const pasa = suites.every((s) => s.motivos.length === 0);
  const lineas = [
    `REGRESIÓN - vuelta ${String(numero).padStart(3, '0')}${
      repeticion > 1 ? ` (repetición r${repeticion})` : ''
    }`,
    `Fecha: ${new Date().toISOString()}`,
    `Node: ${process.version}`,
    '',
  ];
  for (const s of suites) {
    lineas.push(`===== ${s.nombre} =====`, s.salida.trimEnd(), '');
  }
  lineas.push('===== RESUMEN =====');
  for (const s of suites) {
    const c = s.conteo;
    const estado = s.motivos.length ? `FALLA (${s.motivos.join('; ')})` : 'PASA';
    lineas.push(
      `${s.nombre}: total ${c.total}, aprobadas ${c.aprobadas}, fallidas ${c.fallidas}, omitidas ${c.omitidas} -> ${estado}`,
    );
  }
  lineas.push(
    `Total: ${suma('total')}`,
    `Aprobadas: ${suma('aprobadas')}`,
    `Fallidas: ${suma('fallidas')}`,
    `Omitidas: ${suma('omitidas')}`,
    `RESULTADO: ${pasa ? 'PASA' : 'FALLA'}`,
    '',
  );
  return { texto: lineas.join('\n'), pasa };
}

function principal(args) {
  const directorio = resolve(RAIZ, process.env.REGRESION_DIR ?? 'evidencia/regresion');
  let numero;
  if (args.length === 0) {
    numero = siguienteNumero(directorio);
  } else if (args.length === 1 && /^\d+$/.test(args[0]) && Number(args[0]) > 0) {
    numero = Number(args[0]);
  } else {
    console.error('Uso: npm run regresion -- [número de vuelta]');
    return 2;
  }
  const { destino, texto, pasa } = guardarInforme(directorio, numero, correrSuites());
  console.log(texto.slice(texto.indexOf('===== RESUMEN =====')).trimEnd());
  console.log(`Salida completa en ${destino}`);
  return pasa ? 0 : 1;
}

if (esEjecucionDirecta(import.meta.url)) {
  process.exitCode = principal(process.argv.slice(2));
}
