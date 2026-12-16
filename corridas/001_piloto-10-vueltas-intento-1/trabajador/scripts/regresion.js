// Suite de regresion: ejecuta la suite Node (unitaria) y la de navegador (Playwright) y guarda ambas salidas.
//
// Suites (cada una con `node --test --test-reporter=spec <glob>`):
//   node      -> tests/*.test.js            (variable REGRESION_NODE_GLOB para cambiarla)
//   navegador -> tests/e2e/*.test.js        (variable REGRESION_E2E_GLOB para cambiarla), un archivo cada vez
// La suite de navegador es OBLIGATORIA: si no puede ejecutarse (lanzamiento/crash) o corre 0 pruebas,
// cuenta como FALLA (no "omitida") y el exit code es != 0. Tambien falla la suite Node con 0 pruebas.
//
// Regla para el numero de vuelta NNN (archivo <REGRESION_DIR>/vuelta-NNN.txt):
//   1. Si hay argumento `--vuelta N` (o `--vuelta=N`) se usa N; si no, la variable de entorno VUELTA.
//   2. Si ninguno existe, NNN = (maximo NNN presente en vuelta-NNN*.txt) + 1, o 001.
//   3. Nunca sobrescribe: si vuelta-NNN.txt ya existe (reintentos en la misma vuelta) escribe
//      vuelta-NNN-r2.txt, vuelta-NNN-r3.txt, ... (K incremental).
//
// Variables de entorno (para poder probar el propio script):
//   REGRESION_DIR       directorio de salida (por defecto evidencia/regresion). Las pruebas usan os.tmpdir().
//   REGRESION_NODE_GLOB patron(es) de la suite Node, separados por ';'.
//   REGRESION_E2E_GLOB  patron(es) de la suite de navegador, separados por ';'.
//   REGRESION_NIVEL     contador interno de anidamiento; el script lo incrementa para sus hijos y
//                       tests/regresion.test.js no se ejecuta si el nivel >= 2 (evita recursion infinita).
//
// Salida (archivo y consola): cabecera, salida completa de cada suite, `SUBTOTAL node: ...`,
// `SUBTOTAL navegador: ...` y `RESUMEN: total=N aprobadas=N fallidas=N RESULTADO=PASA|FALLA`.
// Exit code 0 solo si ambas suites tienen > 0 pruebas y 0 fallidas.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.env.REGRESION_DIR
  ? path.resolve(process.env.REGRESION_DIR)
  : path.join(raiz, 'evidencia', 'regresion');
fs.mkdirSync(dir, { recursive: true });

function argVuelta() {
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--vuelta') return a[i + 1];
    if (a[i].startsWith('--vuelta=')) return a[i].slice(9);
  }
  return process.env.VUELTA;
}

const pad = (n) => String(n).padStart(3, '0');
let vuelta;
const dado = argVuelta();
if (dado !== undefined && dado !== '') {
  vuelta = parseInt(dado, 10);
  if (!Number.isInteger(vuelta) || vuelta < 0) {
    console.error(`Numero de vuelta invalido: ${dado}`);
    process.exit(2);
  }
} else {
  const nums = fs.readdirSync(dir)
    .map((f) => /^vuelta-(\d+)(?:-r\d+)?\.txt$/.exec(f))
    .filter(Boolean)
    .map((m) => parseInt(m[1], 10));
  vuelta = (nums.length ? Math.max(...nums) : 0) + 1;
}

let archivo = path.join(dir, `vuelta-${pad(vuelta)}.txt`);
for (let k = 2; fs.existsSync(archivo); k++) {
  archivo = path.join(dir, `vuelta-${pad(vuelta)}-r${k}.txt`);
}

const nivel = parseInt(process.env.REGRESION_NIVEL || '0', 10) + 1;

function correr(nombre, globs, opciones = []) {
  const env = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', REGRESION_NIVEL: String(nivel) };
  delete env.NODE_TEST_CONTEXT; // si se invoca desde un test, el `node --test` hijo no debe creerse anidado
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...opciones, ...globs], {
    cwd: raiz,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env,
  });
  const salida = (r.stdout || '') + (r.stderr || '') + (r.error ? `\nERROR DE EJECUCION: ${r.error.message}\n` : '');
  const num = (n) => {
    const m = new RegExp(`ℹ ${n} (\\d+)`).exec(salida);
    return m ? parseInt(m[1], 10) : 0;
  };
  const total = num('tests');
  const aprobadas = num('pass');
  let fallidas = num('fail');
  // Si el proceso termino con error pero no se contaron fallos (crash, glob sin archivos), cuenta como 1 fallo.
  if (r.status !== 0 && fallidas === 0) fallidas = 1;
  const ok = total > 0 && fallidas === 0 && r.status === 0;
  return { nombre, salida, total, aprobadas, fallidas, ok, status: r.status };
}

const globs = (v, def) => (v ? v.split(';').filter(Boolean) : [def]);
const suites = [
  correr('node', globs(process.env.REGRESION_NODE_GLOB, 'tests/*.test.js')),
  // Los archivos de navegador van de uno en uno: la prueba de fps no puede competir con otro Chrome.
  correr('navegador', globs(process.env.REGRESION_E2E_GLOB, 'tests/e2e/*.test.js'), ['--test-concurrency=1']),
];

const sum = (k) => suites.reduce((s, x) => s + x[k], 0);
const ok = suites.every((s) => s.ok);
const partes = [
  `REGRESION - ${new Date().toISOString()}`,
  `Node ${process.version}`,
  `Vuelta: ${pad(vuelta)}`,
  `Archivo: ${path.relative(raiz, archivo).replace(/\\/g, '/')}`,
];
for (const s of suites) {
  partes.push('='.repeat(60), `SUITE ${s.nombre}`, '='.repeat(60), s.salida.trimEnd());
}
partes.push('='.repeat(60));
for (const s of suites) {
  partes.push(`SUBTOTAL ${s.nombre}: total=${s.total} aprobadas=${s.aprobadas} fallidas=${s.fallidas} exit=${s.status} RESULTADO=${s.ok ? 'PASA' : 'FALLA'}`);
}
partes.push(`RESUMEN: total=${sum('total')} aprobadas=${sum('aprobadas')} fallidas=${sum('fallidas')} RESULTADO=${ok ? 'PASA' : 'FALLA'}`, '');
const texto = partes.join('\n');

fs.writeFileSync(archivo, texto, 'utf8');
process.stdout.write(texto);
process.exit(ok ? 0 : 1);
