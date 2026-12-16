"""Carga la pagina de prueba del elenco (argv[1] = URL base, argv[2] = captura) y devuelve lo que ve el navegador
(tamanos de hoja, pixeles opacos) junto con los errores de consola/red."""
import sys

from helpers import colectar_errores, emitir, lanzar
from playwright.sync_api import sync_playwright

url, captura = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page(viewport={"width": 960, "height": 1440})
        errores = colectar_errores(page, url)
        page.goto(url + "/tests/e2e/fixtures/personajes.html", wait_until="load")
        page.wait_for_function("window.__ELENCO__ && window.__ELENCO__.listo", timeout=15000)
        elenco = page.evaluate("window.__ELENCO__")
        page.locator("canvas#game").screenshot(path=captura)
    finally:
        browser.close()
emitir({"elenco": elenco, "errores": errores})
