"""M2.6: especiales con teclas reales. El estado solo se lee (__rudos.estado)."""
import unittest

from helpers import VENTANA, VigilanteErrores, abrir_pelea, esperar, estado, navegador, servidor_local
from test_combate import EVIDENCIA, acercarse, capturar_cuando

# Milisegundos que se mantiene cada paso: unos 4 ticks, como una pulsación humana corta.
PULSO = 65


def secuencia(page, *pasos):
    """Cada paso es ('abajo'|'arriba'|'toque', tecla), con una pausa después."""
    for accion, tecla in pasos:
        if accion == "abajo":
            page.keyboard.down(tecla)
        elif accion == "arriba":
            page.keyboard.up(tecla)
        else:
            page.keyboard.press(tecla, delay=PULSO)
            continue
        page.wait_for_timeout(PULSO)


def libres(page):
    esperar(page, "!a.ataque && !b.ataque && a.aturdimiento === 0 && b.aturdimiento === 0"
                  " && a.estado === 'reposo' && b.estado === 'reposo'")


def puno_igneo(page):
    """abajo, abajo+adelante, adelante, golpe."""
    secuencia(page, ("abajo", "s"), ("abajo", "d"), ("arriba", "s"), ("toque", "f"), ("arriba", "d"))


class PruebaEspeciales(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        EVIDENCIA.mkdir(parents=True, exist_ok=True)
        cls._servidor = servidor_local()
        cls.url = cls._servidor.__enter__()
        cls._navegador = navegador()
        cls.chrome = cls._navegador.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls._navegador.__exit__(None, None, None)
        cls._servidor.__exit__(None, None, None)

    def setUp(self):
        self.page = self.chrome.new_page(viewport=VENTANA)
        self.addCleanup(self.page.close)
        self.vigilante = VigilanteErrores(self.page)
        abrir_pelea(self.page, self.url, p1="brasa", p2="tundra", escenario="puerto")

    def test_proyectil_y_cuerpo_a_cuerpo(self):
        page = self.page
        vida = estado(page)["luchadores"][1]["vida"]
        puno_igneo(page)
        e = esperar(page, f"b.vida < {vida}")
        a, b = e["luchadores"]
        # Hay demasiada distancia para un golpe: solo pudo llegar el proyectil.
        self.assertGreater(b["x"] - a["x"], 150)

        # P2 mira a la izquierda: atrás es la flecha derecha.
        libres(page)
        page.keyboard.down("ArrowRight")
        page.wait_for_timeout(PULSO)
        page.keyboard.up("ArrowRight")
        page.wait_for_timeout(PULSO)
        secuencia(page, ("abajo", "ArrowLeft"), ("toque", "k"))
        esperar(page, "b.ataque && b.ataque.id === 'embestida_glaciar'")
        page.keyboard.up("ArrowLeft")
        self.vigilante.comprobar()

    def test_especial_con_costo_tras_juntar_energia(self):
        page = self.page
        for _ in range(30):
            if estado(page)["luchadores"][0]["energia"] >= 50:
                break
            libres(page)
            acercarse(page)
            page.keyboard.press("f", delay=PULSO)
            esperar(page, "a.ataque && a.ataque.conecto", timeout=3000)
        libres(page)
        antes = estado(page)["luchadores"]
        self.assertGreaterEqual(antes[0]["energia"], 50)
        acercarse(page)
        secuencia(page, ("abajo", "s"), ("abajo", "a"), ("arriba", "s"), ("toque", "g"), ("arriba", "a"))
        e = capturar_cuando(page, "especial-navegador.png",
                            "a.ataque && a.ataque.id === 'remolino_ardiente' && a.ataque.tick >= 11")
        self.assertEqual(e["luchadores"][0]["energia"], antes[0]["energia"] - 50)
        esperar(page, f"b.vida < {antes[1]['vida']}")
        self.vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
