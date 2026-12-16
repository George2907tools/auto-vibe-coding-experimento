import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => spawnSync('git', args, { cwd: RAIZ, encoding: 'utf8' });

test('BUG-001: trabajador/ es la raíz de un repositorio git válido', () => {
  const raiz = git('rev-parse', '--show-toplevel');
  assert.equal(raiz.status, 0, raiz.stderr);
  assert.equal(realpathSync.native(raiz.stdout.trim()), realpathSync.native(RAIZ));
  assert.equal(git('status', '--porcelain').status, 0);
  assert.equal(git('check-ignore', '-q', '.venv/pyvenv.cfg').status, 0, '.venv/ debe estar ignorado');
});
