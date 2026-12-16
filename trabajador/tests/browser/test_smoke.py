"""Prueba de humo: la página carga, dibuja en el canvas y no produce errores.

Para ver fallar la prueba a propósito (sin tocar el código del juego):
SMOKE_INYECTAR_ERRORES=1
"""
import os
import unittest

from helpers import RAIZ, VigilanteErrores, navegador, servidor_local

FALLOS_INYECTADOS = """
console.error('fallo inyectado: console.error');
setTimeout(() => { throw new Error('fallo inyectado: excepción'); }, 0);
window.addEventListener('DOMContentLoaded', () => { new Image().src = 'no-existe-inyectado.png'; });
"""


def abrir(page, url):
    page.goto(url, wait_until="load")
    page.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(250)  # margen para errores asíncronos


class PruebaHumo(unittest.TestCase):
    def test_carga_sin_errores(self):
        with servidor_local() as url, navegador() as chrome:
            page = chrome.new_page(viewport={"width": 960, "height": 540})
            vigilante = VigilanteErrores(page)
            if os.environ.get("SMOKE_INYECTAR_ERRORES") == "1":
                page.add_init_script(FALLOS_INYECTADOS)
            abrir(page, url)
            self.assertEqual(page.locator("canvas").count(), 1)
            alfa = page.evaluate(
                "() => document.querySelector('canvas').getContext('2d').getImageData(0, 0, 1, 1).data[3]")
            self.assertEqual(alfa, 255, "el canvas no se dibujó")
            captura = RAIZ / "evidencia" / "M0" / "playwright-minimo.png"
            captura.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(captura))
            vigilante.comprobar()


class PruebaDetector(unittest.TestCase):
    """El vigilante debe atrapar cada tipo de error; si no, la prueba de humo no sirve."""

    def test_detecta_cada_tipo_de_error(self):
        with servidor_local() as url, navegador() as chrome:
            page = chrome.new_page()
            vigilante = VigilanteErrores(page)
            abrir(page, url)
            self.assertEqual(vigilante.errores, [])
            page.add_init_script(FALLOS_INYECTADOS)
            page.route("**/bloqueado.png", lambda ruta: ruta.abort())
            abrir(page, url)
            page.evaluate("() => { new Image().src = 'bloqueado.png'; }")
            page.wait_for_timeout(500)
            todo = "\n".join(vigilante.errores)
            for esperado in (
                "console.error: fallo inyectado",
                "pageerror: fallo inyectado",
                "HTTP 404:",
                "requestfailed:",
            ):
                self.assertIn(esperado, todo)
            with self.assertRaises(AssertionError):
                vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
