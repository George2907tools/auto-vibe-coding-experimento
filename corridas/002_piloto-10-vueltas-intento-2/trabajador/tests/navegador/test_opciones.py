"""M4.7 con teclas reales: pausa, opciones, reasignación y persistencia."""

import unittest

from base_m4 import BaseM4


class PruebaOpciones(BaseM4):
    INFORME = "opciones.txt"
    VELOZ = 3

    def fila(self, fila):
        for _ in range(12):
            if self.estado()["fila"] == fila:
                return
            self.tecla("s")
        self.fail(f"no se llegó a la fila {fila}")

    def a_opciones(self):
        self.tecla("Enter")
        self.en("menu")
        self.menu_a("opciones")
        self.en("opciones")

    def test_1_pausa(self):
        self.abrir("?prueba=1")
        self.combate()
        for tecla in ("Escape", "p"):
            self.tecla(tecla)
            self.en("pausa")
            antes = self.pelea()
            self.pagina.wait_for_timeout(1500)
            despues = self.pelea()
            self.ok(
                (antes["tick"], antes["segundos"]) == (despues["tick"], despues["segundos"]),
                f"pausa con {tecla}: tick {despues['tick']} y cronómetro {despues['segundos']} detenidos",
            )
            if tecla == "p":
                self.capturar("pausa")
            self.tecla(tecla)
            self.en("pelea")
            self.cuando(f"window.__rudos.pelea().tick > {antes['tick']}")
            self.ok(True, f"{tecla} otra vez continúa la pelea")
        self.tecla("p")
        self.en("pausa")
        self.pagina.keyboard.down("f")
        self.en("pelea")
        self.pagina.wait_for_timeout(500)
        ataque = self.pelea()["luchadores"][0]["ataque"]
        estado = self.pelea()["luchadores"][0]["estado"]
        self.pagina.keyboard.up("f")
        self.ok(ataque is None and estado == "reposo", "Continuar con golpe mantenido no provoca ataque")
        self.tecla("p")
        self.en("pausa")
        self.tecla("s", "f")
        self.en("opciones")
        self.ok(self.estado()["enPausa"], "opciones desde la pausa")
        self.tecla("Escape")
        self.en("pausa")
        self.tecla("s", "f")  # el cursor sigue en Opciones
        self.en("menu")
        self.ok(self.pelea() is None, "salir al menú desde la pausa")

    def test_2_reasignar_y_jugar(self):
        self.abrir()
        self.a_opciones()
        self.capturar("opciones")
        self.fila("golpe")
        self.tecla("f")
        self.ok(self.estado()["capturando"] == {"jugador": "j1", "accion": "golpe"}, "captura de tecla activa")
        self.tecla("k")
        aviso = self.estado()["aviso"]
        self.ok("ya la usa" in aviso and self.estado()["controles"]["j1"]["golpe"] == "KeyF", f"conflicto avisado: {aviso}")
        self.capturar("controles")
        self.tecla("r")
        self.ok(self.estado()["controles"]["j1"]["golpe"] == "KeyR", "golpe de J1 reasignado a R")
        self.abrir("?prueba=1", limpiar=False)
        self.combate()
        self.tecla("f")
        self.pagina.wait_for_timeout(100)
        self.ok(self.pelea()["luchadores"][0]["ataque"] is None, "la tecla anterior ya no ataca")
        self.pagina.keyboard.down("r")
        self.cuando("window.__rudos.pelea().luchadores[0].ataque !== null", 3000)
        self.pagina.keyboard.up("r")
        self.ok(True, "se ataca con la tecla nueva tras recargar")
        self.abrir("?prueba=1&menu=1", limpiar=False)
        self.a_opciones()
        self.fila("restaurar")
        self.tecla("Enter")
        self.ok(self.estado()["controles"]["j1"]["golpe"] == "KeyF", "restaurar controles")

    def test_3_persistencia_y_datos_invalidos(self):
        self.abrir()
        self.a_opciones()
        self.tecla("a", "s", "a", "s", "d")
        esperado = {"musica": 0.5, "efectos": 0.7, "dificultad": "dificil"}
        self.abrir("?prueba=1&menu=1", limpiar=False)
        leido = self.pagina.evaluate("window.__rudos.ajustes()")
        self.ok(leido == esperado, f"volumen y dificultad persisten: {leido}")
        for basura in ("{no es json", '{"musica":9,"efectos":"x","dificultad":"imposible"}'):
            self.pagina.evaluate(
                "(v) => { localStorage.setItem('rudos.ajustes.v1', v); localStorage.setItem('rudos.controles.v1', v); }",
                basura,
            )
            self.abrir("?prueba=1&menu=1", limpiar=False)
            a = self.pagina.evaluate("window.__rudos.ajustes()")
            c = self.pagina.evaluate("window.__rudos.controles.leer()")
            self.ok(
                a == {"musica": 0.6, "efectos": 0.8, "dificultad": "normal"} and c["j1"]["golpe"] == "KeyF",
                f"datos inválidos -> por defecto ({basura[:20]})",
            )

    def test_4_recarga_con_imagenes_lentas(self):
        """BUG-013: la recarga de abrir() no debe abortar imágenes aún en descarga."""
        lentas = []

        def retrasar(ruta):
            lentas.append(ruta.request.url)
            self.pagina.wait_for_timeout(1500)
            ruta.continue_()

        self.pagina.route("**/*.png", retrasar)
        self.addCleanup(self.pagina.unroute, "**/*.png")
        self.abrir("?prueba=1")
        self.combate()
        self.ok(bool(lentas) and not self.errores,
                f"recarga con {len(lentas)} imágenes retrasadas sin peticiones abortadas {self.errores[:2]}")


if __name__ == "__main__":
    unittest.main()
