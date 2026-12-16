"""Smoke: abre el juego (URL en argv[1]), inspecciona el canvas, captura pantalla y devuelve errores."""
import sys

from playwright.sync_api import sync_playwright

from helpers import colectar_errores, emitir, lanzar

JS_CANVAS = """() => {
  const c = document.getElementById('game');
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const colores = new Set();
  let opacos = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 0) opacos++;
    colores.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
  }
  return { w: c.width, h: c.height, opacos, colores: colores.size, total: d.length / 4 };
}"""

url, captura = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page()
        errores = colectar_errores(page, url)
        page.goto(url + "/", wait_until="load")
        page.wait_for_selector("canvas#game[data-escena=prueba]", timeout=30000)
        sin_api = page.evaluate("typeof window.__RUDOS__")
        info = page.evaluate(JS_CANVAS)
        page.screenshot(path=captura)
        version = browser.version
    finally:
        browser.close()
emitir({"info": info, "errores": errores, "chrome": version, "api": sin_api})
