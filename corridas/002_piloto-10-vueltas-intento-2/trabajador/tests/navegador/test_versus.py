"""M4.5 con teclas reales de los dos jugadores: selección, golpes, bloqueos, victorias y espejo."""

import unittest

from base_m4 import BaseM4, TECLAS_J1, TECLAS_J2

BOTONES = (("f", "g"), ("k", "l"))


class PruebaVersus(BaseM4):
    INFORME = "versus.txt"

    def hasta(self, atacante, condicion, plazo=1500, guardia=False):
        """El atacante se acerca y golpea hasta que `condicion()`; el otro puede cubrirse."""
        teclas = (TECLAS_J1, TECLAS_J2)
        sostenidas = set()

        def sostener(nuevas):
            for t in sostenidas - nuevas:
                self.pagina.keyboard.up(t)
            for t in nuevas - sostenidas:
                self.pagina.keyboard.down(t)
            sostenidas.clear()
            sostenidas.update(nuevas)

        try:
            for turno in range(plazo):
                if condicion():
                    return
                e = self.pelea()
                if self.escena() != "pelea" or e["fase"] != "combate":
                    sostener(set())
                    self.pagina.wait_for_timeout(50)
                    continue
                yo, rival = e["luchadores"][atacante], e["luchadores"][1 - atacante]
                hacia = teclas[atacante]["der" if rival["x"] > yo["x"] else "izq"]
                lejos = abs(rival["x"] - yo["x"]) > 70
                nuevas = {hacia} if lejos else set()
                if guardia:  # "atrás" del defensor es la misma dirección que "hacia" del atacante
                    nuevas.add(teclas[1 - atacante]["der" if rival["x"] > yo["x"] else "izq"])
                sostener(nuevas)
                if not lejos:
                    self.pagina.keyboard.press(BOTONES[atacante][turno % 2], delay=20)
                self.pagina.wait_for_timeout(30)
            self.fail("no se cumplió la condición")
        finally:
            sostener(set())

    def hubo(self, tipo, atacante):
        return lambda: any(
            x["tipo"] == tipo and x.get("atacante") == atacante
            for x in self.pagina.evaluate("window.__rudos.eventos()")
        )

    def intercambio(self):
        self.combate()
        for atacante in (0, 1):
            self.hasta(atacante, self.hubo("golpe", atacante))
            self.ok(True, f"J{atacante + 1} golpea a J{2 - atacante} con sus teclas")
            self.hasta(atacante, self.hubo("bloqueo", atacante), guardia=True)
            self.ok(True, f"J{2 - atacante} bloquea a J{atacante + 1} manteniendo atrás")

    def gana(self, jugador, nombre_captura=None):
        self.hasta(jugador, lambda: self.escena() == "fin-pelea", plazo=3000)
        fin = self.estado()
        esperada = self.pagina.evaluate(
            "(id) => import('/src/datos/personajes.js').then((m) => m.PERSONAJES[id].frase)",
            self.pelea()["luchadores"][jugador]["id"],
        )
        self.ok(
            fin["ganador"] == jugador and fin["frase"] == esperada and bool(esperada),
            f"gana J{jugador + 1} ({fin['nombre']}), rounds {self.pelea()['victorias']}, frase: \"{fin['frase']}\"",
        )
        if nombre_captura:
            self.capturar(nombre_captura)
        self.cuando("window.__rudos.estado().activo")

    def test_1_dos_jugadores(self):
        self.abrir("?prueba=1&menu=1&veloz=5")
        self.a_versus("cobalto", "jaguara")
        self.escenario("volcan")
        self.tecla("f")
        self.en("pelea")
        e = self.pelea()
        self.combate()
        self.ok(
            [l["id"] for l in self.pelea()["luchadores"]] == ["cobalto", "jaguara"]
            and self.pelea()["cpu"] is None and e["modo"] == "versus",
            "J1 elige cobalto y J2 jaguara; versus sin CPU",
        )
        self.intercambio()
        self.capturar("versus")
        self.gana(0, "victoria")
        self.tecla("f")  # revancha
        self.en("pelea")
        self.combate()
        self.ok(self.pelea()["victorias"] == [0, 0], "revancha: marcador a cero")
        self.gana(1)
        self.tecla("s", "f")
        self.en("menu")
        self.ok(self.pelea() is None, "fin de pelea -> menú principal")

    def test_2_espejo(self):
        self.abrir("?prueba=1&menu=1&veloz=5")
        self.a_versus("ferro", "ferro")
        self.tecla("f")
        self.en("pelea")
        self.combate()
        luchadores = self.pelea()["luchadores"]
        self.ok(
            [l["id"] for l in luchadores] == ["ferro", "ferro"]
            and [l["variante"] for l in luchadores] == [None, "alt"],
            "espejo: J2 usa la paleta 'alt'",
        )
        self.capturar("espejo")


if __name__ == "__main__":
    unittest.main()
