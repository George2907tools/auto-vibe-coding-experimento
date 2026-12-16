// Corre la suite completa (Node y navegador) y guarda evidencia/regresion/vuelta-NNN.txt.
// Uso: node tools/regresion.js [NNN]   Nunca sobrescribe un archivo existente.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = path.join(RAIZ, 'evidencia', 'regresion');

export function nombreVuelta(numero) {
  return `vuelta-${String(numero).padStart(3, '0')}.txt`;
}

export function siguienteNumero(carpeta) {
  const usados = existsSync(carpeta)
    ? readdirSync(carpeta).map((n) => /^vuelta-(\d+)/.exec(n)).filter(Boolean).map((m) => Number(m[1]))
    : [];
  return Math.max(0, ...usados) + 1;
}

/** Totales a partir del resumen de `node --test`. */
export function totalesNode(salida) {
  const t = { tests: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0 };
  for (const m of salida.matchAll(/^(?:ℹ|#) (tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$/gm)) {
    t[m[1]] = Number(m[2]);
  }
  return { total: t.tests, pasan: t.pass, fallan: t.fail + t.cancelled, omitidas: t.skipped + t.todo };
}

/** Totales a partir del resumen de `unittest`. */
export function totalesUnittest(salida) {
  const total = Number(/^Ran (\d+) tests?/m.exec(salida)?.[1] ?? 0);
  const resumen = /^(?:OK|FAILED)(?: \((.*)\))?\s*$/m.exec(salida)?.[1] ?? '';
  const dato = (clave) => Number(new RegExp(`(?:^|, )${clave}=(\\d+)`).exec(resumen)?.[1] ?? 0);
  const fallan = dato('failures') + dato('errors') + dato('unexpected successes');
  const omitidas = dato('skipped');
  return { total, pasan: Math.max(0, total - fallan - omitidas), fallan, omitidas };
}

function entorno(extra = {}) {
  const env = { ...process.env, ...extra, NO_COLOR: '1', PYTHONDONTWRITEBYTECODE: '1', PYTHONIOENCODING: 'utf-8' };
  delete env.FORCE_COLOR;
  delete env.SMOKE_INYECTAR_ERRORES; // la inyección de fallos es solo para demostraciones manuales
  return env;
}

function ejecutarAsync(comando, args, extra) {
  return new Promise((resolver) => {
    const hijo = spawn(comando, args, { cwd: RAIZ, env: entorno(extra), timeout: 10 * 60 * 1000 });
    let salida = '';
    for (const flujo of [hijo.stdout, hijo.stderr]) {
      flujo.setEncoding('utf8');
      flujo.on('data', (d) => { salida += d; });
    }
    hijo.on('error', (e) => { salida += `\n${e.message}\n`; });
    hijo.on('close', (codigo) => resolver({ salida: salida.replace(/\r\n/g, '\n'), codigo: codigo ?? 1 }));
  });
}

function ejecutar(comando, args) {
  const r = spawnSync(comando, args, {
    cwd: RAIZ, env: entorno(), encoding: 'utf8', timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 * 1024,
  });
  const salida = `${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? `\n${r.error.message}\n` : ''}`;
  return { salida: salida.replace(/\r\n/g, '\n'), codigo: r.status ?? 1 };
}

function correrNode() {
  const carpeta = path.join(RAIZ, 'tests');
  // Node 24 no acepta `--test tests/`: se expanden los archivos.
  const archivos = readdirSync(carpeta).filter((n) => n.endsWith('.test.js')).sort().map((n) => `tests/${n}`);
  if (!archivos.length) return { salida: 'No se encontraron pruebas en tests/*.test.js\n', codigo: 1 };
  return ejecutar(process.execPath, ['--test', '--test-concurrency=1', '--test-reporter=spec', ...archivos]);
}

/** Archivos lentos cuyas pruebas son independientes (servidor y navegador propios): se reparten. */
const POR_PRUEBA = ['test_pantallas', 'test_opciones'];
/** Mide fps: corre sola, al final, para no competir por la CPU. */
const SOLA = 'test_fps';
const PARALELO = 4;

/** Unidades de navegador: un archivo, o cada prueba de los archivos de POR_PRUEBA. */
export function unidadesNavegador(carpeta) {
  return readdirSync(carpeta).filter((n) => /^test_\w+\.py$/.test(n)).sort().flatMap((n) => {
    const modulo = n.slice(0, -3);
    if (!POR_PRUEBA.includes(modulo)) return [modulo];
    const fuente = readFileSync(path.join(carpeta, n), 'utf8');
    const clase = /^class (\w+)\(unittest\.TestCase\)/m.exec(fuente)[1];
    return [...fuente.matchAll(/^ {4}def (test_\w+)/gm)].map((m) => `${modulo}.${clase}.${m[1]}`);
  });
}

/** Suma los resúmenes de varias ejecuciones de `unittest`; una sin resumen cuenta como fallo. */
export function totalesVarios(salidas) {
  const suma = { total: 0, pasan: 0, fallan: 0, omitidas: 0 };
  for (const salida of salidas) {
    const t = totalesUnittest(salida);
    for (const clave of Object.keys(suma)) suma[clave] += t[clave];
    if (!t.total) suma.fallan += 1;
  }
  return suma;
}

async function correrNavegador() {
  const python = path.join(RAIZ, '.venv', 'Scripts', 'python.exe');
  if (!existsSync(python)) return { salida: 'Falta .venv/Scripts/python.exe\n', codigo: 1, totales: totalesUnittest };
  const unidades = unidadesNavegador(path.join(RAIZ, 'tests', 'browser'));
  const env = { PYTHONPATH: path.join(RAIZ, 'tests', 'browser') };
  const correr = async (unidad) => {
    const inicio = Date.now();
    const r = await ejecutarAsync(python, ['-m', 'unittest', unidad, '-v'], env);
    const segundos = ((Date.now() - inicio) / 1000).toFixed(1);
    return { ...r, salida: `--- ${unidad} (${segundos} s, código ${r.codigo}) ---\n${r.salida.trimEnd()}` };
  };
  // Primero lo más largo, para que no quede al final ocupando un solo hueco.
  const orden = (u) => (u.startsWith('test_pantallas') ? 0 : 1);
  const cola = unidades.filter((u) => u !== SOLA).sort((a, b) => orden(a) - orden(b));
  const resultados = [];
  await Promise.all(Array.from({ length: PARALELO }, async () => {
    while (cola.length) resultados.push(await correr(cola.shift()));
  }));
  if (unidades.includes(SOLA)) resultados.push(await correr(SOLA));
  const salidas = resultados.map((r) => r.salida);
  return {
    salida: salidas.join('\n\n'),
    codigo: resultados.find((r) => r.codigo !== 0)?.codigo ?? 0,
    totales: () => totalesVarios(salidas),
  };
}

async function principal(argumento) {
  if (argumento !== undefined && !/^\d{1,4}$/.test(argumento)) {
    console.error(`Número de vuelta no válido: ${argumento}`);
    return 2;
  }
  const numero = argumento === undefined ? siguienteNumero(DESTINO) : Number(argumento);
  const archivo = path.join(DESTINO, nombreVuelta(numero));
  if (existsSync(archivo)) {
    console.error(`Ya existe ${archivo}; no se sobrescribe.`);
    return 2;
  }

  const fecha = new Date().toISOString();
  const suites = [
    { nombre: 'Node', ...correrNode(), totales: totalesNode },
    { nombre: 'Navegador', ...await correrNavegador() },
  ].map((s) => {
    const t = s.totales(s.salida);
    return { ...s, t, pasa: s.codigo === 0 && t.total > 0 && t.fallan === 0 };
  });
  const duracion = ((Date.now() - Date.parse(fecha)) / 1000).toFixed(0);
  const veredicto = suites.every((s) => s.pasa) ? 'PASA' : 'FALLA';

  const lineas = [`REGRESIÓN - ${nombreVuelta(numero)}`, `Fecha: ${fecha}`, ''];
  for (const s of suites) lineas.push(`===== ${s.nombre} (código de salida ${s.codigo}) =====`, s.salida.trimEnd(), '');
  lineas.push('===== TOTALES =====');
  for (const { nombre, t, pasa } of suites) {
    lineas.push(`${nombre}: ${t.total} pruebas, ${t.pasan} pasan, ${t.fallan} fallan, ${t.omitidas} omitidas -> ${pasa ? 'PASA' : 'FALLA'}`);
  }
  const suma = (k) => suites.reduce((a, s) => a + s.t[k], 0);
  lineas.push(`Total: ${suma('total')} pruebas, ${suma('pasan')} pasan, ${suma('fallan')} fallan, ${suma('omitidas')} omitidas`);
  lineas.push(`Duración: ${duracion} s`);
  lineas.push('', `VEREDICTO: ${veredicto}`);

  mkdirSync(DESTINO, { recursive: true });
  writeFileSync(archivo, `${lineas.join('\n')}\n`, { flag: 'wx' });
  console.log(lineas.slice(lineas.indexOf('===== TOTALES =====')).join('\n'));
  console.log(`Guardado en ${path.relative(RAIZ, archivo)}`);
  return veredicto === 'PASA' ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await principal(process.argv[2]);
}
