// Comprueba que el colector de errores detecta console.error, excepciones, 404 locales y requestfailed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ejecutarPy } from './helpers.js';

test('detector: detecta console.error, excepcion no capturada, 404 local y requestfailed', async () => {
  const { errores } = await ejecutarPy('detector.py');
  const t = errores.join('\n');
  assert.match(t, /console\.error: error-de-prueba/);
  assert.match(t, /pageerror: .*excepcion-de-prueba/);
  assert.match(t, /http 404: .*no-existe\.js/);
  assert.match(t, /requestfailed: .*fallo\.js/);
});
