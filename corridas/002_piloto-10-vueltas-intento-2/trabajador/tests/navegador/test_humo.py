"""Prueba de humo del juego y comprobación de que el detector de errores funciona."""

import unittest

from comun import EVIDENCIA, comprobar_humo, navegador_chrome, servidor

FIXTURES = "tests/navegador/fixtures/"


class PruebaHumo(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Un servidor y un Chrome para todo el archivo; cada comprobación usa un contexto nuevo.
        for contexto, nombre in ((servidor(), "base"), (navegador_chrome(), "chrome")):
            setattr(cls, nombre, contexto.__enter__())
            cls.addClassCleanup(contexto.__exit__, None, None, None)

    def test_inicio_dibuja_sin_errores(self):
        comprobar_humo(self.base + "index.html", EVIDENCIA / "humo-inicio.png", self.chrome)

    def test_bug_006_espera_los_cuadros_aunque_tarden_en_llegar(self):
        comprobar_humo(self.base + FIXTURES + "cuadro_tardio.html", navegador=self.chrome)

    def assert_humo_falla(self, fixture, fragmento):
        with self.assertRaises(AssertionError) as capturado:
            comprobar_humo(self.base + FIXTURES + fixture, navegador=self.chrome)
        self.assertIn(fragmento, str(capturado.exception))

    def test_detecta_console_error(self):
        self.assert_humo_falla("console_error.html", "console.error: error de prueba")

    def test_detecta_excepcion_no_capturada(self):
        self.assert_humo_falla("excepcion.html", "excepción de prueba")

    def test_detecta_recurso_404(self):
        self.assert_humo_falla("recurso_404.html", "HTTP 404")

    def test_detecta_peticion_fallida(self):
        self.assert_humo_falla("peticion_fallida.html", "requestfailed:")

    def test_detecta_canvas_sin_dibujo(self):
        self.assert_humo_falla("canvas_vacio.html", "canvas: sin dibujo")


if __name__ == "__main__":
    unittest.main()
