"""M4: pausa, opciones, volumen y reasignación con teclas reales. window.__rudos solo se lee."""
import unittest

from helpers import (RAIZ, VENTANA, VigilanteErrores, abrir_pelea, estado, navegador,
                     servidor_local)

EVIDENCIA = RAIZ / "evidencia" / "M4"
SENAL = 0.01
SILENCIO = 0.0001
# Guarda el texto que se dibuja en el lienzo para leer las ayudas en pantalla.
ESPIA = """(() => {
    const original = CanvasRenderingContext2D.prototype.fillText;
    window.__textos = new Set();
    CanvasRenderingContext2D.prototype.fillText = function (t, ...resto) {
        window.__textos.add(String(t));
        return original.call(this, t, ...resto);
    };
})()"""


class PruebaOpciones(unittest.TestCase):
    def setUp(self):
        EVIDENCIA.mkdir(parents=True, exist_ok=True)
        servidor = servidor_local()
        self.url = servidor.__enter__()
        self.addCleanup(servidor.__exit__, None, None, None)
        chrome = navegador()
        self.chrome = chrome.__enter__()
        self.addCleanup(chrome.__exit__, None, None, None)
        self.page = self.chrome.new_page(viewport=VENTANA)
        self.page.add_init_script(ESPIA)
        self.vigilante = VigilanteErrores(self.page)

    # --- utilidades ---
    def abrir(self):
        self.page.goto(f"{self.url}?prueba=1", wait_until="load")
        self.page.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)
        self.page.wait_for_function("() => window.__rudos.fps().ticks > 3")

    def pulsar(self, *teclas):
        for tecla in teclas:
            self.page.keyboard.press(tecla, delay=70)
            self.page.wait_for_timeout(70)

    def ui(self):
        return self.page.evaluate("() => window.__rudos.ui()")

    def audio(self):
        return self.page.evaluate("() => window.__rudos.audio()")

    def mapa(self):
        return self.page.evaluate("() => window.__rudos.mapa()")

    def cuando(self, condicion, timeout=8000):
        self.page.wait_for_function(f"() => {condicion}", timeout=timeout, polling=30)

    def en(self, escena):
        self.cuando(f"window.__rudos.escena === '{escena}'")

    def pausa(self):
        return self.ui()["pausa"]

    def tick(self):
        return estado(self.page)["tick"]

    def avanza(self):
        self.cuando(f"window.__rudos.estado().tick > {self.tick() + 15}")

    def congelado(self):
        antes = self.tick()
        self.page.wait_for_timeout(400)
        self.assertEqual(self.tick(), antes)

    def captura(self, nombre):
        self.page.wait_for_timeout(150)
        self.page.screenshot(path=str(EVIDENCIA / nombre))

    def textos(self):
        """Textos dibujados a partir de ahora (se vacía y se esperan unos cuadros)."""
        self.page.evaluate("() => window.__textos.clear()")
        self.page.wait_for_timeout(150)
        return "\n".join(self.page.evaluate("() => [...window.__textos]"))

    def abrir_opciones_del_menu(self):
        self.abrir()
        self.pulsar("Enter")  # sirve con cualquier mapa
        self.en("menu")
        self.page.wait_for_timeout(700)
        self.pulsar("s", "s", "Enter")
        self.en("opciones")
        self.page.wait_for_timeout(100)

    # --- pruebas ---
    def test_pausa_congela_y_lo_pulsado_en_el_menu_no_ataca(self):
        page = self.page
        abrir_pelea(page, self.url)
        for abre, cierra in (("Escape", "Escape"), ("Enter", "g"), ("p", "l")):
            with self.subTest(abre=abre):
                self.pulsar(abre)
                self.assertEqual(self.pausa()["eleccion"], "continuar")
                self.congelado()
                self.cuando("window.__rudos.audio().atenuada")
                self.pulsar(cierra)
                self.assertIsNone(self.pausa())
                self.assertFalse(self.audio()["atenuada"])
                self.avanza()
        # Golpe sostenido al elegir "Continuar": ni al volver ni mientras siga abajo ataca.
        for jugador, golpe in enumerate(("f", "k")):
            with self.subTest(golpe=golpe):
                self.pulsar("Escape")
                page.keyboard.down(golpe)
                self.cuando("window.__rudos.ui().pausa === null")
                self.avanza()
                luchador = estado(page)["luchadores"][jugador]
                self.assertEqual((luchador["ataque"], luchador["estado"]), (None, "reposo"))
                page.keyboard.up(golpe)
                page.wait_for_timeout(100)  # que el juego vea la tecla suelta
                page.keyboard.down(golpe)  # una pulsación nueva sí ataca
                self.cuando(f"window.__rudos.estado().luchadores[{jugador}].ataque !== null")
                page.keyboard.up(golpe)
                self.cuando(f"window.__rudos.estado().luchadores[{jugador}].ataque === null")
        self.vigilante.comprobar()

    def test_pausa_opciones_conserva_la_pelea_y_usa_la_tecla_nueva(self):
        page = self.page
        abrir_pelea(page, self.url)
        page.keyboard.down("d")
        self.cuando("window.__rudos.estado().luchadores[0].vx > 0")
        page.wait_for_timeout(300)
        page.keyboard.up("d")
        self.pulsar("Escape")
        self.cuando(f"window.__rudos.audio().niveles.musica > {SENAL}")
        self.captura("pausa.png")
        antes = estado(page)
        self.pulsar("s", "Enter")
        self.assertEqual(self.pausa()["opciones"]["fila"], "musica")
        self.pulsar(*["a"] * 6)  # música a 0 desde la pantalla
        self.assertEqual(self.audio()["volumen"]["musica"], 0)
        self.cuando(f"window.__rudos.audio().niveles.musica < {SILENCIO}")
        self.pulsar("s", "s", "s", "Enter")  # controles P1
        self.pulsar("s", "s", "s", "s", "Enter")  # golpe
        self.assertEqual(self.pausa()["opciones"]["esperando"], "golpe")
        self.pulsar("t")
        self.assertEqual(self.mapa()["p1"]["golpe"], ["KeyT"])
        self.pulsar("Escape", "Escape")
        self.assertIsNone(self.pausa()["opciones"])
        self.assertEqual(estado(page)["tick"], antes["tick"])
        self.assertEqual(estado(page)["luchadores"], antes["luchadores"])
        self.pulsar("Escape")
        self.assertIsNone(self.pausa())
        self.avanza()
        page.keyboard.down("t")
        self.cuando("window.__rudos.estado().luchadores[0].ataque !== null")
        page.keyboard.up("t")
        self.vigilante.comprobar()

    def test_salir_al_menu_desde_la_pausa_recupera_la_musica(self):
        abrir_pelea(self.page, self.url)
        self.pulsar("Escape")
        self.cuando("window.__rudos.audio().atenuada")
        self.pulsar("s", "s", "Enter")
        self.en("menu")
        self.assertFalse(self.audio()["atenuada"])
        self.cuando("window.__rudos.audio().musica === 'menu' && window.__rudos.audio().fuentesMusica === 1"
                    f" && window.__rudos.audio().niveles.musica > {SENAL}")
        self.vigilante.comprobar()

    def test_volumen_desde_el_menu_cambia_al_momento_y_persiste(self):
        self.abrir_opciones_del_menu()
        self.cuando(f"window.__rudos.audio().niveles.musica > {SENAL}")
        self.captura("opciones.png")
        self.pulsar(*["a"] * 6)
        self.cuando(f"window.__rudos.audio().niveles.musica < {SILENCIO}")
        self.pulsar("s")
        self.cuando(f"window.__rudos.audio().niveles.efectos < {SILENCIO}")
        muestras = self.audio()["reproducidos"]["golpe"]
        self.pulsar("a")  # la muestra suena al volumen nuevo; la música sigue en 0
        self.cuando(f"window.__rudos.audio().reproducidos.golpe > {muestras}"
                    f" && window.__rudos.audio().niveles.efectos > {SENAL}")
        self.assertLess(self.audio()["niveles"]["musica"], SILENCIO)
        self.pulsar("w", "d", "d", "s")
        self.pulsar(*["a"] * 7)  # efectos a 0, música a 20 %
        self.page.wait_for_timeout(900)
        a = self.audio()
        self.assertEqual(a["volumen"], {"musica": 0.2, "efectos": 0})
        self.assertLess(a["niveles"]["efectos"], SILENCIO)
        self.assertGreater(a["niveles"]["musica"], SENAL)
        self.pulsar("s", "d")  # dificultad
        self.assertEqual(self.ui()["dificultad"], "dificil")
        self.pulsar("Escape")
        self.en("menu")
        self.abrir_opciones_del_menu()  # recarga
        self.assertEqual(self.audio()["volumen"], {"musica": 0.2, "efectos": 0})
        self.assertEqual(self.ui()["dificultad"], "dificil")
        self.vigilante.comprobar()

    def test_reasignar_cancelar_rechazar_restaurar_y_persistir(self):
        self.abrir_opciones_del_menu()
        self.pulsar("s", "s", "s", "Enter")
        self.pulsar("s", "s", "s", "s", "Enter")
        self.assertEqual(self.ui()["esperando"], "golpe")
        self.pulsar("Escape")
        self.assertEqual((self.ui()["esperando"], self.ui()["mensaje"]), (None, "Cambio cancelado"))
        self.captura("controles.png")
        for tecla, motivo in (("F2", "reservada"), ("g", "ya usada")):
            self.pulsar("Enter", tecla)
            self.assertIn(motivo, self.ui()["mensaje"])
        self.assertIn("ya usada", self.textos())
        self.captura("controles-duplicado.png")
        self.assertEqual(self.mapa()["p1"]["golpe"], ["KeyF"])
        self.assertIn("Elegir: Enter, F", self.textos())
        self.pulsar("Enter", "t")
        self.assertIn("Elegir: Enter, T", self.textos())
        self.abrir_opciones_del_menu()  # recarga: la tecla persiste
        self.assertEqual(self.mapa()["p1"]["golpe"], ["KeyT"])
        self.pulsar("s", "s", "s", "t")  # la tecla nueva elige
        self.assertEqual(self.ui()["jugador"], 0)
        self.pulsar(*["s"] * 7, "Enter")  # restaurar
        self.assertEqual(self.mapa()["p1"]["golpe"], ["KeyF"])
        self.pulsar("Escape", "Escape")
        self.en("menu")
        self.vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
