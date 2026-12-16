"""M4: pantallas, Versus, Arcade, final y audio. Teclas reales; window.__rudos solo se lee.

Lo único que se fija por URL es ?prueba=1 (y arcade=N, p1, ia1, semilla para saltar a una pelea
del Arcade): las peleas se juegan de verdad hasta el final.
"""
import unittest

from helpers import RAIZ, VENTANA, VigilanteErrores, navegador, servidor_local

EVIDENCIA = RAIZ / "evidencia" / "M4"


class PruebaPantallas(unittest.TestCase):
    def setUp(self):
        EVIDENCIA.mkdir(parents=True, exist_ok=True)
        servidor = servidor_local()
        self.url = servidor.__enter__()
        self.addCleanup(servidor.__exit__, None, None, None)
        chrome = navegador()
        self.chrome = chrome.__enter__()
        self.addCleanup(chrome.__exit__, None, None, None)
        self.page = self.chrome.new_page(viewport=VENTANA)
        self.vigilante = VigilanteErrores(self.page)

    # --- utilidades ---
    def abrir(self, consulta="prueba=1"):
        self.page.goto(f"{self.url}?{consulta}", wait_until="load")
        self.page.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)
        # La primera escena debe haber leído el teclado antes de pulsar.
        self.page.wait_for_function("() => window.__rudos.fps().ticks > 3", timeout=10000)

    def ui(self):
        return self.page.evaluate("() => window.__rudos.ui()")

    def estado(self):
        return self.page.evaluate("() => window.__rudos.estado()")

    def pulsar(self, *teclas):
        for tecla in teclas:
            self.page.keyboard.press(tecla, delay=70)
            self.page.wait_for_timeout(70)

    def en(self, escena, timeout=8000):
        self.page.wait_for_function(
            "n => window.__rudos.escena === n", arg=escena, timeout=timeout)
        return self.ui()

    def asentar(self):
        """Deja pasar los 30 ticks en que las pantallas no aceptan órdenes."""
        self.page.wait_for_timeout(700)

    def captura(self, nombre):
        self.page.wait_for_timeout(150)
        self.page.screenshot(path=str(EVIDENCIA / nombre))

    def musica(self, pista):
        """Espera a que suene `pista` y comprueba que es la única fuente de música."""
        self.page.wait_for_function(
            "p => { const a = window.__rudos.audio(); return a.musica === p && a.fuentesMusica === 1; }",
            arg=pista, timeout=8000)
        a = self.page.evaluate("() => window.__rudos.audio()")
        print(f"[audio] escena={self.ui()['escena']} {a}")
        return a

    def acelerar(self, condicion, segundos=240):
        """Adelanta el reloj del navegador hasta que se cumpla `condicion` (JS).

        Para peleas sin teclado: se simulan todos los ticks, solo que sin esperar en tiempo real.
        Requiere page.clock.install() antes de abrir la página.
        """
        for _ in range(segundos * 2):
            if self.page.evaluate(condicion):
                return
            self.page.clock.run_for(500)
        self.fail(f"No se cumplió a tiempo: {condicion}")

    def jugar(self, al_golpear=None):
        """P1 se acerca y patea con teclas reales hasta que termina el combate; P2 no hace nada."""
        page = self.page
        abajo = None
        for _ in range(900):
            e = self.estado()
            if e is None or e["round"]["fase"] == "terminado":
                break
            a, b = e["luchadores"]
            distancia = b["x"] - a["x"]
            quiere = None
            if e["round"]["fase"] == "pelea" and abs(distancia) > 68:
                quiere = "d" if distancia > 0 else "a"
            if quiere != abajo:
                if abajo:
                    page.keyboard.up(abajo)
                if quiere:
                    page.keyboard.down(quiere)
                abajo = quiere
            if quiere or e["round"]["fase"] != "pelea":
                page.wait_for_timeout(100)
                continue
            page.keyboard.press("g", delay=60)
            page.wait_for_timeout(220)
            if al_golpear and b["vida"] < b["vidaMaxima"]:
                al_golpear()
                al_golpear = None
        if abajo:
            page.keyboard.up(abajo)
        e = self.estado()
        self.assertIsNotNone(e)
        self.assertEqual((e["round"]["fase"], e["round"]["ganador"]), ("terminado", 0))
        page.wait_for_timeout(1700)
        self.pulsar("f")
        self.en("resultado")

    # --- pruebas ---
    def test_navegacion_y_versus_completo(self):
        page = self.page
        self.abrir()
        self.assertEqual(self.ui()["escena"], "titulo")
        self.captura("titulo.png")
        self.pulsar("f")
        self.assertEqual(self.en("menu")["cursor"], 0)
        self.musica("menu")
        self.captura("menu.png")
        self.pulsar("s")
        self.assertEqual(self.ui()["cursor"], 1)
        self.pulsar("f")
        self.assertEqual(self.en("seleccion")["modo"], "versus")
        self.pulsar("g")  # volver
        self.en("menu")
        self.pulsar("f")
        self.en("seleccion")

        # P1 elige a Granito y P2 a Voltio; P1 confirma, deshace y vuelve a confirmar.
        self.pulsar("a", "a", "a", "a", "ArrowRight")
        self.assertEqual(self.ui()["elegidos"], ["granito", "voltio"])
        self.pulsar("f")
        self.assertEqual(self.ui()["confirmados"], [True, False])
        self.captura("seleccion-versus.png")
        self.pulsar("g")
        self.assertEqual(self.ui()["confirmados"], [False, False])
        self.pulsar("f", "k")
        self.en("escenarios")
        self.pulsar("d")
        self.assertEqual(self.ui()["cursor"], 1)
        self.captura("escenario.png")
        self.pulsar("f")
        datos = self.en("pelea")["datos"]
        self.assertEqual((datos["modo"], datos["p1"], datos["p2"]), ("versus", "granito", "voltio"))
        antes = self.musica("pelea")["reproducidos"]
        self.jugar(al_golpear=lambda: self.captura("versus.png"))
        despues = page.evaluate("() => window.__rudos.audio()")["reproducidos"]
        print(f"[audio] efectos antes {antes} después {despues}")
        for efecto in ("golpe", "ko", "menu"):
            self.assertGreater(despues[efecto], 0, efecto)
        self.assertGreater(despues["golpe"], antes["golpe"])
        self.musica("menu")

        self.assertEqual(self.ui()["opciones"], ["Revancha", "Cambiar personajes", "Menú"])
        self.asentar()
        self.captura("resultado.png")
        self.pulsar("f")  # revancha
        datos = self.en("pelea")["datos"]
        self.assertEqual((datos["p1"], datos["p2"]), ("granito", "voltio"))
        self.musica("pelea")
        self.jugar()
        self.asentar()
        self.pulsar("s")
        self.assertEqual(self.ui()["elegida"], 1)
        self.pulsar("f")  # cambiar personajes
        ui = self.en("seleccion")
        self.assertEqual(ui["elegidos"], ["granito", "voltio"])

        # Mismo personaje: Voltio contra Voltio.
        self.pulsar("a", "a")
        self.assertEqual(self.ui()["elegidos"], ["voltio", "voltio"])
        self.pulsar("f", "k")
        self.en("escenarios")
        self.pulsar("f")
        datos = self.en("pelea")["datos"]
        self.assertEqual((datos["p1"], datos["p2"]), ("voltio", "voltio"))
        self.jugar(al_golpear=lambda: self.captura("versus-mismo-personaje.png"))
        self.asentar()
        self.pulsar("s", "s")
        self.assertEqual(self.ui()["elegida"], 2)
        self.pulsar("f")
        self.en("menu")
        self.musica("menu")
        self.vigilante.comprobar()

    def test_arcade_ganar_y_pasar_a_la_siguiente(self):
        self.abrir("prueba=1&dificultad=facil")
        self.pulsar("f")
        self.en("menu")
        self.pulsar("f")
        self.assertEqual(self.en("seleccion")["modo"], "arcade")
        self.captura("seleccion.png")
        self.pulsar("a", "a", "a", "f")
        arcade = self.en("escalera")["arcade"]
        self.assertEqual((arcade["jugador"], arcade["indice"]), ("granito", 0))
        self.asentar()
        self.captura("escalera.png")
        self.pulsar("f")
        self.assertEqual(self.en("pelea")["datos"]["p2"], arcade["rivales"][0])
        self.jugar()
        self.assertEqual(self.ui()["opciones"], ["Continuar"])
        self.asentar()
        self.pulsar("f")
        self.assertEqual(self.en("escalera")["arcade"]["indice"], 1)
        self.asentar()
        self.pulsar("f")
        self.assertEqual(self.en("pelea")["datos"]["p2"], arcade["rivales"][1])
        self.vigilante.comprobar()

    def test_arcade_perder_contra_el_jefe_y_reintentar(self):
        self.page.clock.install()
        self.abrir("prueba=1&arcade=7&p1=brasa")  # P1 quieto
        datos = self.en("pelea")["datos"]
        self.assertEqual((datos["p2"], datos["escenario"]), ("obsidiana", "azotea"))
        self.acelerar("() => { const e = window.__rudos.estado(); const [a, b] = e.luchadores;"
                      " return e.round.fase === 'pelea' && !!b.ataque && a.vida < a.vidaMaxima; }")
        self.page.screenshot(path=str(EVIDENCIA / "jefe.png"))
        self.acelerar("() => window.__rudos.escena === 'resultado'")
        self.assertEqual(self.ui()["opciones"], ["Reintentar", "Menú"])
        self.asentar()
        self.pulsar("f")
        nuevos = self.en("pelea")["datos"]
        self.assertEqual((nuevos["p2"], nuevos["arcade"]["indice"]), ("obsidiana", 6))
        e = self.estado()
        self.assertEqual(e["luchadores"][0]["vida"], e["luchadores"][0]["vidaMaxima"])
        self.vigilante.comprobar()

    def test_arcade_vencer_al_jefe_muestra_el_final(self):
        # P1 lo controla la IA difícil; con la semilla 4 el combate es siempre el mismo.
        self.page.clock.install()
        self.abrir("prueba=1&arcade=7&p1=tundra&ia1=dificil&semilla=4")
        self.en("pelea")
        self.acelerar("() => window.__rudos.escena === 'resultado'")
        ui = self.ui()
        self.assertEqual((ui["datos"]["ganador"], ui["opciones"]), (0, ["Continuar"]))
        self.asentar()
        self.pulsar("f")
        self.assertEqual(self.en("final")["jugador"], "tundra")
        self.asentar()
        self.captura("final.png")
        self.pulsar("f")
        self.en("menu")
        self.vigilante.comprobar()

    def test_los_textos_de_los_finales_caben(self):
        self.abrir()
        anchos = self.page.evaluate("""async () => {
            const { FINALES } = await import('/src/data/finales.js');
            const { partirLineas } = await import('/src/ui/escenas/final.js');
            const ctx = document.createElement('canvas').getContext('2d');
            ctx.font = 'bold 13px monospace';
            return Object.entries(FINALES).map(([id, t]) => {
                const lineas = partirLineas(t, 66);
                return [id, lineas.length, Math.max(...lineas.map((l) => ctx.measureText(l).width))];
            });
        }""")
        self.assertEqual(len(anchos), 7)
        for ident, lineas, ancho in anchos:
            with self.subTest(final=ident):
                self.assertLessEqual(ancho, 620)
                self.assertLessEqual(236 + (lineas - 1) * 19, 325)  # sobre la ayuda (y=344)
        self.vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
