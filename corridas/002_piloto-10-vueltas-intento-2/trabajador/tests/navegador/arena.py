"""Base común de las pruebas de combate y rounds (teclas reales en Chrome)."""

import base64
import unittest

from comun import EVIDENCIA, pagina_vigilada, servidor
from test_movimiento import Juego

CARPETA = EVIDENCIA / "M2"


class Arena(unittest.TestCase):
    INFORME = "arena.txt"

    @classmethod
    def setUpClass(cls):
        CARPETA.mkdir(parents=True, exist_ok=True)
        cls.lineas = []
        contexto = servidor()
        cls.base = contexto.__enter__()
        cls.addClassCleanup(contexto.__exit__, None, None, None)

    @classmethod
    def tearDownClass(cls):
        (CARPETA / cls.INFORME).write_text("\n".join(cls.lineas) + "\n", encoding="utf-8")

    def navegador(self):
        contexto = pagina_vigilada()
        pagina, errores = contexto.__enter__()
        self.addCleanup(contexto.__exit__, None, None, None)
        return Juego(pagina), errores

    def anotar(self, texto):
        self.lineas.append(texto)

    def ok(self, condicion, texto):
        self.anotar(f"[{'OK' if condicion else 'FALLA'}] {texto}")
        self.assertTrue(condicion, texto)

    def capturar(self, j, nombre, condicion="true"):
        """Guarda el canvas en un cuadro que cumple la condición (e, a, b)."""
        r = j.pagina.wait_for_function(
            f"""() => {{ const e = window.__rudos.estado(); const [a, b] = e.luchadores;
                return ({condicion}) ? document.querySelector('canvas').toDataURL() : null; }}""",
            timeout=20000,
        ).json_value()
        (CARPETA / f"{nombre}.png").write_bytes(base64.b64decode(r.split(",", 1)[1]))
        self.anotar(f"  captura {nombre}.png")
