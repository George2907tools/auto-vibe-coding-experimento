"""Carga la pagina de prueba de fondos (argv[1] = URL base, argv[2] = captura) y devuelve lo que ve el navegador
(tamanos de capa, pixeles no opacos, una muestra) junto con los errores de consola/red."""
import sys

from helpers import colectar_errores, emitir, lanzar
from playwright.sync_api import sync_playwright

url, captura = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page(viewport={"width": 960, "height": 540})
        errores = colectar_errores(page, url)
        page.goto(url + "/tests/e2e/fixtures/fondos.html", wait_until="load")
        page.wait_for_function("window.__FONDOS__ && window.__FONDOS__.listo", timeout=15000)
        fondos = page.evaluate("window.__FONDOS__.fondos")
        page.locator("canvas#game").screenshot(path=captura)
    finally:
        browser.close()
emitir({"fondos": fondos, "errores": errores})
