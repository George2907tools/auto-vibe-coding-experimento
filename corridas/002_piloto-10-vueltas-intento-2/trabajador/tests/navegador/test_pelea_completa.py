"""M5.2: del título a la pantalla de ganador con teclas reales, a velocidad real.

El gancho solo se usa para LEER el estado; no hay veloz ni reiniciar().
"""

import json
import time
import unittest

from base_m4 import BaseM4

PLAZO = 150  # segundos reales para la pelea


class PruebaPeleaCompleta(BaseM4):
    INFORME = "../M5/pelea-completa.txt"

    def test_pelea_completa_desde_el_titulo(self):
        self.abrir("?prueba=1&menu=1")
        self.ok(self.escena() == "titulo", "el juego abre en el título")
        self.a_versus("cobalto", "ventisca")
        self.escenario("azotea")
        self.tecla("f")
        self.en("pelea")
        self.combate()
        self.ok(self.pelea()["cpu"] is None, "Versus: cobalto (J1) contra ventisca (J2) en azotea")

        teclado = self.pagina.keyboard
        abajo = set()

        def sostener(tecla, si):
            if si and tecla not in abajo:
                teclado.down(tecla)
                abajo.add(tecla)
            elif not si and tecla in abajo:
                teclado.up(tecla)
                abajo.discard(tecla)

        eventos = {}
        inicio = time.monotonic()
        turno = 0
        while self.escena() == "pelea":
            self.assertLess(time.monotonic() - inicio, PLAZO, "la pelea tarda demasiado")
            for ev in self.pagina.evaluate("window.__rudos.eventos()"):
                eventos[json.dumps(ev, sort_keys=True)] = ev
            e = self.pelea()
            combate = e["fase"] == "combate"
            yo, rival = e["luchadores"]
            adelante, atras = ("d", "ArrowRight") if rival["x"] > yo["x"] else ("a", "ArrowLeft")
            distancia = abs(rival["x"] - yo["x"])
            bloqueado = any(v["tipo"] == "bloqueo" for v in eventos.values())
            # J2 mantiene «atrás» (guardia) hasta que bloquea por primera vez.
            sostener(atras, combate and not bloqueado)
            sostener(adelante, combate and distancia > 70)
            if combate:
                turno += 1
                if distancia > 140 and turno % 3 == 0:  # Cometa Azul: abajo, adelante, golpe
                    sostener(adelante, False)
                    for tecla in ("s", adelante, "f"):
                        teclado.press(tecla, delay=40)
                elif distancia <= 85:
                    teclado.press("f", delay=30)
                    teclado.press("g", delay=30)
                    if turno % 5 == 0:
                        for tecla in ("s", adelante, "f"):
                            teclado.press(tecla, delay=40)
            self.pagina.wait_for_timeout(20)
        for tecla in list(abajo):
            sostener(tecla, False)

        duracion = time.monotonic() - inicio
        self.en("fin-pelea")
        for ev in self.pagina.evaluate("window.__rudos.eventos()"):
            eventos[json.dumps(ev, sort_keys=True)] = ev
        lista = list(eventos.values())
        golpes = [v for v in lista if v["tipo"] == "golpe" and v.get("danio", 0) > 0]
        bloqueos = [v for v in lista if v["tipo"] == "bloqueo"]
        especiales = [v for v in lista if v["tipo"] == "especial"]
        rounds = self.pelea()["victorias"]
        ganador = self.estado()["ganador"]
        self.ok(len(golpes) > 0, f"golpes con daño: {len(golpes)} (suma {sum(v['danio'] for v in golpes):.0f})")
        self.ok(len(bloqueos) > 0, f"bloqueos: {len(bloqueos)}")
        self.ok(len(especiales) > 0, f"especiales lanzados: {len(especiales)}")
        self.ok(ganador in (0, 1) and max(rounds) == 2,
                f"pantalla de ganador: J{(ganador or 0) + 1}, rounds {rounds[0]}-{rounds[1]}, {duracion:.1f} s reales")
        self.cuando("window.__rudos.estado().activo")
        self.capturar("../M5/pelea-completa")
        self.ok(self.errores == [], "0 errores de consola")


if __name__ == "__main__":
    unittest.main()
