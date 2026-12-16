"""M4.2 y M4.3 con teclas reales: título, menú, selecciones, escenarios y fin de pelea."""

import unittest

from base_m4 import BaseM4

ESCENARIOS = ("mercado", "azotea", "volcan", "eclipse")


class PruebaMenus(BaseM4):
    INFORME = "menus.txt"
    VELOZ = 5

    def test_1_versus_y_volver(self):
        self.abrir()
        self.ok(self.escena() == "titulo", "?menu=1 abre el título")
        self.capturar("titulo")
        self.tecla("x")
        self.en("menu")
        self.ok(True, "una tecla cualquiera pasa del título al menú")
        self.capturar("menu")
        self.tecla("Escape")
        self.en("titulo")
        self.ok(True, "Escape en el menú vuelve al título")
        self.tecla("Enter")
        self.en("menu")
        self.menu_a("versus")
        self.en("seleccion-personaje")
        self.tecla("g")
        self.en("menu")
        self.ok(True, "patada en selección de personaje vuelve al menú")
        self.tecla("f")
        self.en("seleccion-personaje")
        self.cuando("window.__rudos.estado().listo")
        self.elegir(1, "cobalto")
        antes = self.estado()["cursores"][0]
        self.ok(antes == "cobalto", "J2 mueve su propio cursor sin mover el de J1; pueden repetir")
        self.elegir(1, "jaguara")
        self.ok(self.estado()["cursores"] == ["cobalto", "jaguara"], "cursores independientes")
        self.capturar("seleccion-personaje")
        self.elegir(1, "cobalto")
        self.tecla("f", "k")
        self.en("seleccion-escenario")
        config = self.estado()["config"]
        self.ok(config["p1"] == config["p2"] == "cobalto", "personaje repetido aceptado")
        self.cuando("window.__rudos.estado().listo")
        self.capturar("seleccion-escenario")
        self.tecla("g")
        self.en("seleccion-personaje")
        self.ok(self.estado()["confirmados"] == [False, False], "volver desde escenario reinicia confirmaciones")

    def test_2_los_cuatro_escenarios(self):
        parejas = (("ferro", "chispa"), ("ocote", "ventisca"), ("jaguara", "obsidiano"), ("tonelada", "cobalto"))
        for escenario, (p1, p2) in zip(ESCENARIOS, parejas):
            self.abrir()
            self.a_versus(p1, p2)
            self.escenario(escenario)
            self.tecla("f")
            self.en("pelea")
            self.combate()
            e = self.pelea()
            ids = [l["id"] for l in e["luchadores"]]
            self.ok(
                e["escenario"] == escenario and ids == [p1, p2] and e["cpu"] is None,
                f"versus jugado con {ids} en {e['escenario']} sin CPU",
            )
            self.capturar(f"escenario-{escenario}")

    def test_3_contra_cpu_y_tecla_mantenida(self):
        self.abrir()
        self.tecla("Enter")
        self.en("menu")
        self.pagina.keyboard.down("f")
        self.pagina.wait_for_timeout(400)
        self.ok(self.escena() == "seleccion-personaje", "golpe mantenido entra a la selección")
        self.ok(self.estado()["confirmados"] == [False, False], "la tecla mantenida no confirma la siguiente pantalla")
        self.pagina.keyboard.up("f")
        self.tecla("Escape")
        self.en("menu")
        self.menu_a("arcade")
        self.en("seleccion-personaje")
        self.elegir(0, "ventisca")
        self.pagina.keyboard.down("Enter")
        self.pagina.wait_for_timeout(400)
        self.ok(self.escena() == "arcade-progreso", "Enter mantenido no salta la escalera de Arcade")
        self.pagina.keyboard.up("Enter")
        progreso = self.estado()
        rival, escenario = progreso["rival"], progreso["escenario"]
        self.tecla("f")
        self.en("pelea")
        self.combate()
        e = self.pelea()
        self.ok(
            [l["id"] for l in e["luchadores"]] == ["ventisca", rival] and e["cpu"] == "normal"
            and e["escenario"] == escenario and e["modo"] == "arcade",
            f"contra CPU: ventisca vs {rival}, nivel {e['cpu']}",
        )

    def ganar(self):
        self.combate()
        self.pagina.keyboard.down("d")
        for _ in range(900):
            if self.escena() == "fin-pelea":
                break
            self.pagina.keyboard.press("f", delay=20)
            self.pagina.wait_for_timeout(25)
        self.pagina.keyboard.up("d")
        self.en("fin-pelea")

    def test_4_fin_revancha_y_menu(self):
        self.abrir("?prueba=1&menu=1&veloz=5")
        self.a_versus("tonelada", "chispa")
        self.escenario("azotea")
        self.tecla("f")
        self.en("pelea")
        self.ganar()
        self.ok(self.estado()["nombre"] is not None, f"fin de pelea: gana {self.estado()['nombre']}")
        self.capturar("fin-pelea")
        self.cuando("window.__rudos.estado().activo")
        self.tecla("f")
        self.en("pelea")
        self.combate()
        e = self.pelea()
        self.ok(
            e["victorias"] == [0, 0] and e["escenario"] == "azotea"
            and [l["id"] for l in e["luchadores"]] == ["tonelada", "chispa"],
            "revancha con la misma elección y marcador a cero",
        )
        self.ganar()
        self.cuando("window.__rudos.estado().activo")
        self.tecla("s", "f")
        self.en("menu")
        self.ok(self.pelea() is None, "fin de pelea -> menú principal")

    def test_5_sin_parametros(self):
        self.abrir()
        referencia = "document.querySelector('canvas').getContext('2d').getImageData(0, 60, 640, 180).data.join()"
        titulo = self.pagina.evaluate(referencia)
        self.abrir("")
        self.ok(self.pagina.evaluate(referencia) == titulo, "sin parámetros dibuja el título")
        self.ok(self.pagina.evaluate("window.__rudos === undefined"), "sin parámetros no hay ganchos")


if __name__ == "__main__":
    unittest.main()
