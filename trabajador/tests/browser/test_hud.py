"""M2: HUD y secuencia "Round 1" -> "Fight" -> pelea, con teclas reales."""
import unittest

from helpers import (RAIZ, VENTANA, VigilanteErrores, esperar, estado, navegador,
                     servidor_local)

EVIDENCIA = RAIZ / "evidencia" / "M2"

# Anota los textos pintados en el canvas desde la última limpieza.
ESPIA_TEXTO = """
window.__textos = new Set();
const original = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function (texto, ...args) {
  window.__textos.add(String(texto));
  return original.call(this, texto, ...args);
};
"""


def textos(page):
    """Textos pintados durante los dos cuadros siguientes."""
    return set(page.evaluate("""() => new Promise((listo) => requestAnimationFrame(() => {
        window.__textos.clear();
        requestAnimationFrame(() => requestAnimationFrame(() => listo([...window.__textos])));
    }))"""))


class PruebaHud(unittest.TestCase):
    def test_secuencia_de_inicio_y_hud(self):
        EVIDENCIA.mkdir(parents=True, exist_ok=True)
        with servidor_local() as url, navegador() as chrome:
            page = chrome.new_page(viewport=VENTANA)
            vigilante = VigilanteErrores(page)
            page.add_init_script(ESPIA_TEXTO)
            page.goto(f"{url}?prueba=1&p1=brasa&p2=tundra&escenario=templo", wait_until="load")
            page.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)

            e = esperar(page, "e.round.fase === 'anuncio' && e.tick > 2")
            x0 = [l["x"] for l in e["luchadores"]]
            page.keyboard.down("d")  # durante el anuncio las entradas no cuentan
            page.keyboard.down("ArrowLeft")
            self.assertIn("Round 1", textos(page))
            page.screenshot(path=str(EVIDENCIA / "round1.png"))
            ahora = estado(page)
            self.assertEqual([l["x"] for l in ahora["luchadores"]], x0)
            self.assertEqual(ahora["round"]["tiempo"], 99 * 60)
            page.keyboard.up("d")
            page.keyboard.up("ArrowLeft")

            esperar(page, "e.round.fase === 'fight' && e.round.faseTick >= 3")
            self.assertIn("Fight", textos(page))
            page.screenshot(path=str(EVIDENCIA / "fight.png"))

            esperar(page, "e.round.fase === 'pelea'")
            vistos = textos(page)
            for esperado in ("P1 Brasa", "Tundra P2", "99"):
                self.assertIn(esperado, vistos)
            self.assertFalse({"Fight", "Round 1"} & vistos)

            page.keyboard.down("d")
            esperar(page, f"a.x > {x0[0] + 30}")
            page.keyboard.up("d")
            e = esperar(page, "e.round.tiempo <= 97 * 60 && a.estado === 'reposo'")
            self.assertEqual(e["round"]["victorias"], [0, 0])
            self.assertIn("97", textos(page))
            # Un golpe de cada lado para que la captura muestre vida y energía a medias.
            for tecla in ("g", "l"):
                page.keyboard.down("d")
                page.keyboard.down("ArrowLeft")
                esperar(page, "b.x - a.x <= 60")
                page.keyboard.up("d")
                page.keyboard.up("ArrowLeft")
                antes = sum(l["vida"] for l in estado(page)["luchadores"])
                page.keyboard.press(tecla)
                esperar(page, f"a.vida + b.vida < {antes}")
                esperar(page, "!a.ataque && !b.ataque && a.aturdimiento === 0 && b.aturdimiento === 0")
            page.screenshot(path=str(EVIDENCIA / "hud.png"))

            # Inicio solo reinicia cuando el combate ha terminado; en combate pausa y continúa.
            tick = estado(page)["tick"]
            for tecla in ("Enter", "Enter", "p", "p"):
                page.keyboard.press(tecla, delay=80)
                page.wait_for_timeout(80)
            e = esperar(page, f"e.tick > {tick + 10}")
            self.assertEqual((e["round"]["fase"], e["round"]["numero"]), ("pelea", 1))
            vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
