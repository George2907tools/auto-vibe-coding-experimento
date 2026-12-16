"""Demostración (fuera de la regresión): el humo FALLA sobre cada página con error.

Se espera que todas estas pruebas fallen. Uso:
    .venv/Scripts/python.exe tests/navegador/demo_detecta_errores.py -v
"""

import unittest

from comun import comprobar_humo, servidor


class DemoHumoSobrePaginasRotas(unittest.TestCase):
    def humo(self, fixture):
        with servidor() as base:
            comprobar_humo(base + "tests/navegador/fixtures/" + fixture)

    def test_console_error(self):
        self.humo("console_error.html")

    def test_excepcion(self):
        self.humo("excepcion.html")

    def test_recurso_404(self):
        self.humo("recurso_404.html")

    def test_peticion_fallida(self):
        self.humo("peticion_fallida.html")

    def test_canvas_vacio(self):
        self.humo("canvas_vacio.html")


if __name__ == "__main__":
    unittest.main()
