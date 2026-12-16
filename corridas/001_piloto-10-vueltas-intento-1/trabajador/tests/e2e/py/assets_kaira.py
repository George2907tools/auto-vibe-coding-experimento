"""Carga la pagina de prueba de sprites (argv[1] = URL base, argv[2] = captura), espera a que KAIRA se dibuje
y devuelve metricas del canvas y los errores de consola/red."""
import sys

from helpers import colectar_errores, emitir, lanzar
from playwright.sync_api import sync_playwright

JS_PIXELES = """() => {
  const c = document.getElementById('game');
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const colores = new Set();
  for (let i = 0; i < d.length; i += 4) colores.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
  // pixeles que NO son del fondo (fondo 1: #3a4258, fondo 2: #2a3046)
  let sprite = 0;
  for (let i = 0; i < d.length; i += 4) {
    const rgb = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    if (rgb !== 0x3a4258 && rgb !== 0x2a3046) sprite++;
  }
  return { colores: colores.size, sprite };
}"""

url, captura = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page(viewport={"width": 960, "height": 540})
        errores = colectar_errores(page, url)
        page.goto(url + "/tests/e2e/fixtures/kaira.html", wait_until="load")
        page.wait_for_function("window.__KAIRA__ && window.__KAIRA__.listo", timeout=15000)
        kaira = page.evaluate("window.__KAIRA__")
        pix = page.evaluate(JS_PIXELES)
        page.locator("canvas#game").screenshot(path=captura)
    finally:
        browser.close()
emitir({"kaira": kaira, "pixeles": pix, "errores": errores})
