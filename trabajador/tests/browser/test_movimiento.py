"""M1: movimiento de dos jugadores con teclas reales, límites, cámara, volteo y dibujo."""
import unittest

from helpers import (RAIZ, VENTANA, VigilanteErrores, abrir_pelea, esperar, estado, navegador,
                     servidor_local)

EVIDENCIA = RAIZ / "evidencia" / "M1"
ANCHO_ESCENARIO = 960
SUELO = 320

# Anota cada dibujo de hoja de luchador (drawImage de 9 argumentos) con su transformación.
ESPIA_DIBUJO = """
window.__dibujos = {};
const original = CanvasRenderingContext2D.prototype.drawImage;
CanvasRenderingContext2D.prototype.drawImage = function (imagen, ...args) {
  if (args.length === 8) {
    const t = this.getTransform();
    const id = /([a-z]+)\\.png/.exec(imagen.src || '')?.[1];
    if (id) window.__dibujos[id] = { espejo: t.a, x: t.e, y: t.f, sx: args[0], sy: args[1], ancho: args[2] };
  }
  return original.call(this, imagen, ...args);
};
"""

# Estado y último dibujo leídos en la misma tarea: corresponden al mismo cuadro.
INSTANTANEA = "() => ({ e: window.__rudos.estado(), d: window.__dibujos })"


def cuerpos(page):
    return page.evaluate("""async () => {
        const { PERSONAJES } = await import('/src/data/personajes.js');
        return Object.fromEntries(PERSONAJES.map((p) => [p.id, p.cuerpo]));
    }""")


class PruebaMovimiento(unittest.TestCase):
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

    def abrir(self, p1, p2, escenario):
        page = self.chrome.new_page(viewport=VENTANA)
        self.addCleanup(page.close)
        self.vigilante = VigilanteErrores(page)
        page.add_init_script(ESPIA_DIBUJO)
        abrir_pelea(page, self.url, p1=p1, p2=p2, escenario=escenario)
        return page

    def capturar(self, page, nombre):
        page.screenshot(path=str(EVIDENCIA / f"{nombre}.png"))

    def bajar(self, page, *teclas):
        for t in teclas:
            page.keyboard.down(t)

    def soltar(self, page, *teclas):
        for t in teclas:
            page.keyboard.up(t)

    def comprobar_dibujo(self, page):
        foto = page.evaluate(INSTANTANEA)
        camara = round(foto["e"]["camara"]["x"])
        for l in foto["e"]["luchadores"]:
            d = foto["d"][l["id"]]
            self.assertEqual(d["espejo"], l["mira"], f"{l['id']}: espejo distinto de mira")
            self.assertAlmostEqual(d["x"], l["x"] - camara, delta=1)
            self.assertAlmostEqual(d["y"], l["y"], delta=1)
            self.assertEqual(d["sx"], l["cuadro"] * d["ancho"], f"{l['id']}: cuadro dibujado")

    def test_ambos_caminan_saltan_y_se_agachan_a_la_vez(self):
        page = self.abrir("brasa", "tundra", "mercado")
        inicio = estado(page)["luchadores"]
        self.comprobar_dibujo(page)

        self.bajar(page, "a", "ArrowRight")
        e = esperar(page, f"a.estado === 'caminar' && b.estado === 'caminar'"
                          f" && a.x < {inicio[0]['x'] - 40} && b.x > {inicio[1]['x'] + 30}")
        self.assertLess(e["luchadores"][0]["vx"], 0)
        self.assertGreater(e["luchadores"][1]["vx"], 0)
        self.comprobar_dibujo(page)
        self.capturar(page, "pelea-m1")
        self.soltar(page, "a", "ArrowRight")
        esperar(page, "a.estado === 'reposo' && b.estado === 'reposo'")

        self.bajar(page, "w", "ArrowUp")
        esperar(page, f"!a.enSuelo && !b.enSuelo && a.estado === 'saltar' && b.estado === 'saltar'"
                      f" && a.y < {SUELO - 30} && b.y < {SUELO - 30}")
        self.comprobar_dibujo(page)
        self.soltar(page, "w", "ArrowUp")
        esperar(page, "a.enSuelo && b.enSuelo && a.estado === 'reposo' && b.estado === 'reposo'")

        self.bajar(page, "s", "ArrowDown")
        esperar(page, "a.estado === 'agacharse' && b.estado === 'agacharse' && a.cuadro === 1 && b.cuadro === 1")
        self.comprobar_dibujo(page)
        self.soltar(page, "s", "ArrowDown")
        esperar(page, "a.estado === 'reposo' && b.estado === 'reposo'")
        self.vigilante.comprobar()

    def test_uno_salta_mientras_el_otro_se_agacha(self):
        page = self.abrir("marea", "granito", "puerto")
        self.bajar(page, "ArrowDown")
        esperar(page, "b.estado === 'agacharse' && b.cuadro === 1")
        self.bajar(page, "w")
        e = esperar(page, f"!a.enSuelo && a.y < {SUELO - 70} && b.estado === 'agacharse' && b.enSuelo")
        self.assertEqual(e["luchadores"][1]["vx"], 0)
        self.capturar(page, "salto-agachado")
        self.comprobar_dibujo(page)
        self.soltar(page, "w", "ArrowDown")
        self.vigilante.comprobar()

    def test_ambos_voltean_al_cruzarse(self):
        page = self.abrir("voltio", "ceiba", "templo")
        self.assertEqual([l["mira"] for l in estado(page)["luchadores"]], [1, -1])
        anchos = cuerpos(page)
        contacto = (anchos["voltio"]["ancho"] + anchos["ceiba"]["ancho"]) / 2
        self.bajar(page, "d")
        esperar(page, f"b.x - a.x < {contacto + 25}")
        self.bajar(page, "w")
        esperar(page, "!a.enSuelo && a.x > b.x")
        self.soltar(page, "w", "d")
        esperar(page, "a.enSuelo && a.x > b.x && a.mira === -1 && b.mira === 1")
        self.comprobar_dibujo(page)
        self.capturar(page, "volteo")

        # Y de regreso: ahora P2 (ceiba) queda enfrente y P1 vuelve a saltarlo.
        self.bajar(page, "a")
        esperar(page, f"a.x - b.x < {contacto + 25}")
        self.bajar(page, "w")
        esperar(page, "!a.enSuelo && a.x < b.x")
        self.soltar(page, "w", "a")
        esperar(page, "a.enSuelo && a.x < b.x && a.mira === 1 && b.mira === -1")
        self.comprobar_dibujo(page)
        self.vigilante.comprobar()

    def _extremo(self, p1, p2, escenario, teclas, lado, captura):
        page = self.abrir(p1, p2, escenario)
        anchos = cuerpos(page)
        fondo_antes = page.evaluate("() => document.querySelector('canvas').toDataURL()")
        primero, otro = (p1, p2) if lado < 0 else (p2, p1)
        indice = 0 if lado < 0 else 1
        pared = anchos[primero]["ancho"] / 2 if lado < 0 else ANCHO_ESCENARIO - anchos[primero]["ancho"] / 2
        separacion = (anchos[primero]["ancho"] + anchos[otro]["ancho"]) / 2
        camara = 0 if lado < 0 else 320
        self.bajar(page, *teclas)
        e = esperar(page, f"Math.abs(e.luchadores[{indice}].x - {pared}) < 0.01"
                          f" && Math.abs(b.x - a.x) <= {separacion + 0.5} && e.camara.x === {camara}")
        # Seguir empujando contra la pared no mueve a nadie ni a la cámara.
        esperar(page, f"e.tick > {e['tick'] + 30}")
        final = estado(page)
        xs = [l["x"] for l in final["luchadores"]]
        self.assertAlmostEqual(xs[indice], pared, delta=0.01)
        for l, x in zip(final["luchadores"], xs):
            mitad = anchos[l["id"]]["ancho"] / 2
            self.assertGreaterEqual(x, mitad - 0.01)
            self.assertLessEqual(x, ANCHO_ESCENARIO - mitad + 0.01)
        self.assertEqual(final["camara"]["x"], camara)
        self.comprobar_dibujo(page)
        self.assertNotEqual(page.evaluate("() => document.querySelector('canvas').toDataURL()"), fondo_antes)
        self.capturar(page, captura)
        self.soltar(page, *teclas)
        self.vigilante.comprobar()

    def test_limite_izquierdo_y_camara_en_0(self):
        self._extremo("lince", "obsidiana", "azotea", ("a", "ArrowLeft"), -1, "camara-izquierda")

    def test_limite_derecho_y_camara_en_320(self):
        self._extremo("obsidiana", "lince", "mercado", ("d", "ArrowRight"), 1, "camara-derecha")


if __name__ == "__main__":
    unittest.main()
