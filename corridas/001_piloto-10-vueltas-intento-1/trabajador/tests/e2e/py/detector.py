"""Pagina de prueba propia (en memoria, via route) que provoca errores a proposito para validar el colector."""
from playwright.sync_api import sync_playwright

from helpers import colectar_errores, emitir, lanzar

PAGINA = """<!DOCTYPE html><html><body>
<script>console.error('error-de-prueba');</script>
<script>setTimeout(() => { throw new Error('excepcion-de-prueba'); }, 0);</script>
<script src="/no-existe.js"></script>
<script src="/fallo.js"></script>
</body></html>"""

ORIGEN = "http://prueba.local"


def manejar(route):
    url = route.request.url
    if url == ORIGEN + "/":
        route.fulfill(status=200, content_type="text/html", body=PAGINA)
    elif url.endswith("/fallo.js"):
        route.abort()
    else:
        route.fulfill(status=404, content_type="text/plain", body="no")


with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page()
        errores = colectar_errores(page, ORIGEN)
        page.route("**/*", manejar)
        page.goto(ORIGEN + "/", wait_until="load")
        page.wait_for_timeout(300)
    finally:
        browser.close()
emitir({"errores": errores})
