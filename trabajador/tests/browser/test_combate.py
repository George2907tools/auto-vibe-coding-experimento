"""M2: combo, bloqueo, combate completo y cajas de depuración, con teclas reales.

El estado del juego solo se lee (__rudos.estado); todo se provoca pulsando teclas.
"""
import base64
import unittest

from helpers import (RAIZ, VENTANA, VigilanteErrores, abrir_pelea, esperar, esperar_pelea, estado,
                     navegador, servidor_local)

EVIDENCIA = RAIZ / "evidencia" / "M2"


def capturar_cuando(page, nombre, condicion, timeout=8000):
    """Guarda a 1280x720 el cuadro exacto en el que se cumple `condicion`.

    Los impactos duran pocos ticks: una captura normal llegaría tarde, así que el lienzo se
    copia dentro de la misma comprobación que detecta el estado.
    """
    datos = page.wait_for_function(
        "() => { const e = window.__rudos.estado(); const [a, b] = e.luchadores;"
        f" if (!({condicion})) return null;"
        " const c = document.createElement('canvas'); c.width = 1280; c.height = 720;"
        " const x = c.getContext('2d'); x.imageSmoothingEnabled = false;"
        " x.drawImage(document.getElementById('juego'), 0, 0, 1280, 720);"
        " return { e, png: c.toDataURL('image/png') }; }",
        timeout=timeout,
    ).json_value()
    (EVIDENCIA / nombre).write_bytes(base64.b64decode(datos["png"].split(",", 1)[1]))
    return datos["e"]


def acercarse(page):
    """P1 camina hasta quedar a distancia de golpe."""
    page.keyboard.down("d")
    esperar(page, "e.round.fase !== 'pelea' || b.x - a.x <= 50")
    page.keyboard.up("d")
    esperar(page, "e.round.fase !== 'pelea' || a.estado === 'reposo'")


def pulsar_y_conectar(page, tecla, cadena):
    """Pulsa un ataque y espera a que toque como eslabón `cadena` del combo."""
    page.keyboard.press(tecla)
    return esperar(page, "e.round.fase !== 'pelea' || (a.ataque && a.ataque.conecto"
                         f" && a.ataque.cadena === {cadena})", timeout=3000)


def combo(page):
    """Golpe, golpe, patada de P1."""
    acercarse(page)
    for cadena, tecla in enumerate(("f", "f", "g"), start=1):
        e = pulsar_y_conectar(page, tecla, cadena)
        if e["round"]["fase"] != "pelea":
            break
    return e


def recuperados(page):
    esperar(page, "e.round.fase !== 'pelea' || (!a.ataque && a.aturdimiento === 0"
                  " && b.aturdimiento === 0 && b.estado === 'reposo')")


class PruebaCombate(unittest.TestCase):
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

    def abrir(self, escenario, **extra):
        page = self.chrome.new_page(viewport=VENTANA)
        self.addCleanup(page.close)
        self.vigilante = VigilanteErrores(page)
        abrir_pelea(page, self.url, p1="granito", p2="voltio", escenario=escenario, **extra)
        return page

    def test_combo_de_tres_golpes(self):
        page = self.abrir("mercado")
        antes = estado(page)["luchadores"]
        acercarse(page)
        pulsar_y_conectar(page, "f", 1)
        pulsar_y_conectar(page, "f", 2)
        page.keyboard.press("g")
        e = capturar_cuando(page, "combo.png",
                            "a.combo >= 3 && a.ataque && a.ataque.conecto && a.ataque.tick >= 7")
        a, b = e["luchadores"]
        self.assertEqual(a["combo"], 3)
        self.assertLess(b["vida"], antes[1]["vida"])
        self.assertGreater(a["energia"], antes[0]["energia"])
        self.assertGreater(b["energia"], antes[1]["energia"])
        self.vigilante.comprobar()

    def test_bloqueo_de_pie_y_agachado(self):
        page = self.abrir("puerto")
        vida = estado(page)["luchadores"][1]["vida"]
        # P2 retrocede hasta la pared: allí puede mantener "atrás" sin alejarse.
        page.keyboard.down("ArrowRight")
        page.keyboard.down("d")
        esperar(page, "b.x >= 940 && b.x - a.x <= 50", timeout=15000)
        page.keyboard.up("d")
        esperar(page, "a.estado === 'reposo'")

        page.keyboard.press("f")
        e = capturar_cuando(page, "bloqueo-pie.png",
                            "a.ataque && a.ataque.conecto && b.estado === 'bloqueo_pie'")
        self.assertEqual(e["luchadores"][0]["ataque"]["id"], "golpe")
        self.assertEqual(e["luchadores"][1]["vida"], vida)

        esperar(page, "!a.ataque && b.aturdimiento === 0")
        page.keyboard.down("ArrowDown")
        page.keyboard.down("s")
        esperar(page, "a.estado === 'agacharse' && b.estado === 'agacharse'")
        page.keyboard.press("f")
        e = capturar_cuando(page, "bloqueo-agachado.png",
                            "a.ataque && a.ataque.conecto && b.estado === 'bloqueo_agachado'")
        self.assertEqual(e["luchadores"][0]["ataque"]["id"], "golpe_agachado")
        self.assertEqual(e["luchadores"][1]["vida"], vida)
        for tecla in ("s", "ArrowDown", "ArrowRight"):
            page.keyboard.up(tecla)
        self.vigilante.comprobar()

    def test_combate_completo_dos_a_cero_y_reinicio(self):
        page = self.abrir("azotea")
        for numero in (1, 2):
            esperar_pelea(page)
            self.assertEqual(estado(page)["round"]["numero"], numero)
            for _ in range(12):
                if combo(page)["round"]["fase"] != "pelea":
                    break
                recuperados(page)
            e = estado(page)
            self.assertEqual(e["round"]["motivo"], "ko")
            self.assertEqual(e["luchadores"][1]["vida"], 0)
            if numero == 1:
                capturar_cuando(page, "ko.png", "e.round.fase === 'ko' && e.round.faseTick >= 45")
                esperar(page, "e.round.numero === 2")

        e = capturar_cuando(page, "victoria.png",
                            "e.round.fase === 'terminado' && e.round.faseTick === 0"
                            " && a.anim === 'victoria' && a.cuadro === 3")
        self.assertEqual(e["round"]["victorias"], [2, 0])
        self.assertEqual(e["round"]["ganador"], 0)
        self.assertEqual(e["luchadores"][0]["estado"], "victoria")

        page.keyboard.press("Enter")
        e = esperar(page, "e.round.fase !== 'terminado'")
        self.assertEqual((e["round"]["numero"], e["round"]["victorias"]), (1, [0, 0]))
        for l in e["luchadores"]:
            self.assertEqual((l["vida"], l["energia"]), (l["vidaMaxima"], 0))
        self.vigilante.comprobar()

    def test_cajas_de_depuracion(self):
        page = self.abrir("templo", cajas=1)
        acercarse(page)
        page.keyboard.press("g")
        capturar_cuando(page, "cajas.png", "a.ataque && a.ataque.conecto")
        self.vigilante.comprobar()

        # También sin el modo de prueba.
        otra = self.chrome.new_page(viewport=VENTANA)
        self.addCleanup(otra.close)
        vigilante = VigilanteErrores(otra)
        otra.goto(f"{self.url}?cajas=1", wait_until="load")
        otra.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)
        otra.wait_for_timeout(500)
        vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
