"""M4.4 con teclas reales: escalera completa desde el menú, derrota con la cuenta agotada y Sombra."""

import time
import unittest

from base_m4 import BaseM4

JUGADOR = "cobalto"
PLAZO_ESCALERA = 75  # segundos reales


class PruebaArcade(BaseM4):
    INFORME = "arcade.txt"

    def entrar_arcade(self, personaje):
        self.menu_a("arcade")
        self.en("seleccion-personaje")
        self.elegir(0, personaje)
        self.tecla("f")
        self.en("arcade-progreso")
        self.cuando("window.__rudos.estado().listo")

    def facil_en_opciones(self):
        self.menu_a("opciones")
        self.en("opciones")
        self.cuando("window.__rudos.estado().armado")
        self.tecla("s", "s", "a")
        self.ok(self.estado()["ajustes"]["dificultad"] == "facil", "dificultad fácil elegida en Opciones")
        self.tecla("Escape")
        self.en("menu")

    def pelear(self, limite):
        """J1 con teclado: se acerca y alterna golpe/patada; lanza especiales a distancia."""
        sostenida = None
        rounds = [0, 0]
        turno = 0
        while self.escena() == "pelea":
            self.assertLess(time.monotonic(), limite, "la escalera tarda demasiado")
            e = self.pelea()
            rounds = e.get("victorias", rounds)
            hacia = None
            if e.get("fase") == "combate":
                yo, rival = e["luchadores"]
                adelante = "d" if rival["x"] > yo["x"] else "a"
                distancia = abs(rival["x"] - yo["x"])
                if distancia > 70:
                    hacia = adelante
            if sostenida != hacia:
                if sostenida:
                    self.pagina.keyboard.up(sostenida)
                if hacia:
                    self.pagina.keyboard.down(hacia)
                sostenida = hacia
            if e.get("fase") == "combate":
                turno += 1
                if distancia > 160 and turno % 4 == 0:  # Cometa Azul
                    if sostenida:
                        self.pagina.keyboard.up(sostenida)
                        sostenida = None
                    for tecla in ("s", adelante, "f"):
                        self.pagina.keyboard.press(tecla, delay=20)
                elif distancia <= 85:
                    self.pagina.keyboard.press("f", delay=20)
                    self.pagina.keyboard.press("g", delay=20)
            self.pagina.wait_for_timeout(20)
        if sostenida:
            self.pagina.keyboard.up(sostenida)
        return rounds

    def test_1_escalera_completa(self):
        self.abrir("?prueba=1&menu=1&veloz=5&semilla=7")
        self.tecla("Enter")
        self.en("menu")
        self.facil_en_opciones()
        inicio = time.monotonic()
        self.entrar_arcade(JUGADOR)
        limite = inicio + PLAZO_ESCALERA
        continuar = 0
        vencidos = []
        while self.escena() != "final-arcade":
            self.en("arcade-progreso")
            self.cuando("window.__rudos.estado().listo")
            progreso = self.estado()
            if progreso["numero"] == 2 and not vencidos[1:]:
                self.capturar("arcade-progreso")
            self.tecla("f")
            self.en("pelea")
            self.combate()
            cpu = self.pelea()["cpu"]
            self.assertEqual(cpu, "normal" if progreso["jefe"] else "facil")
            rounds = self.pelear(limite)
            self.en("fin-pelea")
            gano = self.estado()["ganador"] == 0
            self.lineas.append(
                f"pelea {progreso['numero']}/{progreso['total']}: {progreso['nombre']}"
                f"{' (JEFE)' if progreso['jefe'] else ''}, {progreso['escenario']}, CPU {cpu}, "
                f"rounds {rounds[0]}-{rounds[1]}, {'victoria' if gano else 'derrota o empate'}"
            )
            self.cuando("window.__rudos.estado().activo")
            self.tecla("f")
            if gano:
                vencidos.append(progreso["rival"])
                self.cuando("['arcade-progreso', 'final-arcade'].includes(window.__rudos.escena())")
            else:
                self.en("continuar")
                self.cuando("window.__rudos.estado().activo")
                continuar += 1
                self.tecla("f")
        self.ok(len(vencidos) == 5 and vencidos[-1] == "obsidiano", f"escalera completa: {vencidos}")
        self.lineas.append(f"veces que usó continuar: {continuar}; escalera en {time.monotonic() - inicio:.1f} s")
        self.cuando("window.__rudos.estado().activo")
        self.ok(self.estado()["personaje"] == JUGADOR, "final propio del personaje elegido")
        self.capturar("final")
        self.tecla("f")
        self.en("menu")
        self.ok(True, "final -> menú principal")

    def test_2_derrota_y_cuenta_agotada(self):
        self.abrir("?prueba=1&menu=1&veloz=5&semilla=7")
        self.tecla("Enter")
        self.en("menu")
        self.entrar_arcade("chispa")
        self.tecla("f")
        self.en("pelea")
        self.cuando("window.__rudos.escena() === 'fin-pelea'", 45000)
        self.ok(self.estado()["ganador"] != 0, "J1 sin tocar el teclado pierde")
        self.cuando("window.__rudos.estado().activo")
        self.tecla("f")
        self.en("continuar")
        self.capturar("continuar")
        self.en("menu")
        self.ok(self.pelea() is None, "cuenta agotada sin pulsar nada -> menú principal")

    def test_3_captura_sombra_con_resultados_forzados(self):
        """Solo para la captura del jefe: NO es prueba de la escalera."""
        self.lineas.append("AVISO: lo que sigue FUERZA 4 victorias con reiniciar(), solo para sombra.png")
        self.abrir("?prueba=1&menu=1&veloz=5&semilla=7")
        self.tecla("Enter")
        self.en("menu")
        self.entrar_arcade("obsidiano")
        for _ in range(4):
            self.tecla("f")
            self.en("pelea")
            self.combate()
            self.assertTrue(self.pagina.evaluate("window.__rudos.reiniciar({ victorias: [1, 0], vida: [null, 0] })"))
            self.en("fin-pelea")
            self.cuando("window.__rudos.estado().activo")
            self.tecla("f")
            self.en("arcade-progreso")
            self.cuando("window.__rudos.estado().listo")
        self.ok(self.estado()["nombre"] == "Obsidiano Sombra", "el jefe de Obsidiano es Obsidiano Sombra")
        self.tecla("f")
        self.en("pelea")
        self.combate()
        yo, jefe = self.pelea()["luchadores"]
        self.ok(
            jefe["variante"] == "sombra" and jefe["vidaMax"] > yo["vidaMax"],
            f"Sombra: variante {jefe['variante']}, vida {jefe['vidaMax']} contra {yo['vidaMax']}",
        )
        self.capturar("sombra")


    def test_4_continuar_repite_la_misma_pelea(self):
        """Los resultados se fuerzan para llegar rápido; «continuar» se pulsa con teclas reales."""
        self.abrir("?prueba=1&menu=1&veloz=5&semilla=7")
        self.tecla("Enter")
        self.en("menu")
        self.entrar_arcade("ferro")

        def jugar(forzado):
            self.tecla("f")
            self.en("pelea")
            self.combate()
            e = self.pelea()
            rival = e["luchadores"][1]
            datos = (rival["id"], rival["variante"], rival["vidaMax"], e["escenario"], e["cpu"])
            self.assertTrue(self.pagina.evaluate("(o) => window.__rudos.reiniciar(o)", forzado))
            self.en("fin-pelea")
            self.cuando("window.__rudos.estado().activo")
            self.tecla("f")
            return datos

        jugar({"victorias": [1, 0], "vida": [None, 0]})
        self.en("arcade-progreso")
        self.cuando("window.__rudos.estado().listo")
        antes = self.estado()
        perdida = jugar({"victorias": [0, 1], "vida": [0, None]})
        self.en("continuar")
        self.cuando("window.__rudos.estado().activo")
        self.tecla("f")
        self.en("arcade-progreso")
        self.cuando("window.__rudos.estado().listo")
        despues = self.estado()
        claves = ("numero", "total", "rival", "nombre", "escenario", "jefe")
        self.ok(
            antes["numero"] == 2 and [antes[c] for c in claves] == [despues[c] for c in claves],
            f"continuar mantiene la escalera: {[despues[c] for c in claves]}",
        )
        repetida = jugar({"victorias": [1, 0], "vida": [None, 0]})
        self.ok(repetida == perdida, f"se repite la misma pelea: {perdida} -> {repetida}")


if __name__ == "__main__":
    unittest.main()
