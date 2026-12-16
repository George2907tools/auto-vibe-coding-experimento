// API de pruebas: window.__RUDOS__ existe SOLO con ?test=1.

export function modoPrueba(search) {
  return new URLSearchParams(search).get('test') === '1';
}

/** Publica `api` en la ventana si la URL lo pide. Devuelve true si la publico. */
export function instalarTestApi(win, api) {
  if (!modoPrueba(win.location.search)) return false;
  win.__RUDOS__ = api;
  return true;
}
