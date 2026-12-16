"""Base de las pruebas de M4: una página por archivo, teclas reales y capturas."""

import base64
import time
import unittest

from comun import EVIDENCIA, pagina_vigilada, servidor

CARPETA = EVIDENCIA / "M4"
TECLAS_J1 = {"arriba": "w", "abajo": "s", "izq": "a", "der": "d"}
TECLAS_J2 = {"arriba": "ArrowUp", "abajo": "ArrowDown", "izq": "ArrowLeft", "der": "ArrowRight"}


class BaseM4(unittest.TestCase):
    INFORME = "m4.txt"
    INICIO = ""
    VELOZ = 1  # reloj de cuadros para las pruebas donde el tiempo real no se mide
    ESPERAR_RED = True  # corrección de BUG-013; solo se apaga para demostrar el fallo

    @classmethod
    def setUpClass(cls):
        CARPETA.mkdir(parents=True, exist_ok=True)
        cls.lineas = []
        cls.inicio = time.monotonic()
        for contexto, nombre in ((servidor(), "base"), (pagina_vigilada(), "vigilada")):
            setattr(cls, nombre, contexto.__enter__())
            cls.addClassCleanup(contexto.__exit__, None, None, None)
        cls.pagina, cls.errores = cls.vigilada
        if cls.INICIO:
            cls.pagina.add_init_script(cls.INICIO)

    @classmethod
    def tearDownClass(cls):
        cls.lineas.append(f"errores de consola/red: {len(cls.errores)}")
        cls.lineas.append(f"duración: {time.monotonic() - cls.inicio:.1f} s")
        (CARPETA / cls.INFORME).write_text("\n".join(cls.lineas) + "\n", encoding="utf-8")

    def tearDown(self):
        self.assertEqual(self.errores, [])

    def ok(self, condicion, texto):
        self.lineas.append(f"[{'OK' if condicion else 'FALLA'}] {texto}")
        self.assertTrue(condicion, texto)

    def abrir(self, consulta="?prueba=1&menu=1", limpiar=True):
        if self.VELOZ > 1 and "prueba=1" in consulta and "veloz=" not in consulta:
            consulta += f"&veloz={self.VELOZ}"
        self.pagina.goto(f"{self.base}/index.html{consulta}")
        if limpiar:
            # BUG-013: recargar con imágenes a medio bajar las aborta y cuenta como error.
            if self.ESPERAR_RED:
                self.pagina.wait_for_load_state("networkidle")
            self.pagina.evaluate("localStorage.clear()")
            self.pagina.reload()
        if "prueba=1" in consulta:
            self.pagina.wait_for_function("window.__rudos?.escena()", timeout=15000)
        self.pagina.wait_for_timeout(250)

    def escena(self):
        return self.pagina.evaluate("window.__rudos.escena()")

    def estado(self):
        return self.pagina.evaluate("window.__rudos.estado()")

    def pelea(self):
        return self.pagina.evaluate("window.__rudos.pelea()")

    def cuando(self, expresion, plazo=20000):
        self.pagina.wait_for_function(expresion, timeout=plazo)

    def en(self, escena):
        self.cuando(f"window.__rudos.escena() === '{escena}'")
        self.pagina.wait_for_timeout(100)

    def tecla(self, *teclas):
        for t in teclas:
            self.pagina.keyboard.press(t, delay=40)
            self.pagina.wait_for_timeout(60)

    def combate(self):
        self.cuando("window.__rudos.pelea()?.listo === true && window.__rudos.pelea().fase === 'combate'")

    def capturar(self, nombre):
        self.pagina.wait_for_timeout(150)
        datos = self.pagina.evaluate("document.querySelector('canvas').toDataURL()")
        (CARPETA / f"{nombre}.png").write_bytes(base64.b64decode(datos.split(",", 1)[1]))
        self.lineas.append(f"  captura {nombre}.png")

    # -- navegación con teclas --
    def menu_a(self, opcion):
        for _ in range(4):
            if self.estado()["opcion"] == opcion:
                return self.tecla("Enter")
            self.tecla("s")
        self.fail(f"no se llegó a la opción {opcion}")

    def elegir(self, jugador, personaje):
        """Mueve el cursor del jugador (0 o 1) hasta el personaje, sin confirmar."""
        teclas = (TECLAS_J1, TECLAS_J2)[jugador]
        orden = self.pagina.evaluate("import('/src/datos/fichas.js').then((m) => [...m.ORDEN])")
        destino = orden.index(personaje)
        actual = orden.index(self.estado()["cursores"][jugador])
        for _ in range((destino % 4 - actual % 4) % 4):
            self.tecla(teclas["der"])
        if destino // 4 != actual // 4:
            self.tecla(teclas["abajo"])
        self.assertEqual(self.estado()["cursores"][jugador], personaje)

    def escenario(self, nombre):
        ids = self.pagina.evaluate("import('/src/datos/escenarios.js').then((m) => Object.keys(m.ESCENARIOS))")
        destino, actual = ids.index(nombre), self.estado()["cursor"]
        if destino % 2 != actual % 2:
            self.tecla("d")
        if destino // 2 != actual // 2:
            self.tecla("s")
        self.assertEqual(self.estado()["escenario"], nombre)

    def a_versus(self, p1, p2):
        self.tecla("Enter")
        self.en("menu")
        self.menu_a("versus")
        self.en("seleccion-personaje")
        self.elegir(0, p1)
        self.elegir(1, p2)
        self.tecla("f", "k")
        self.en("seleccion-escenario")
