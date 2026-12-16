"""M3: la IA en el navegador. P1 juega con teclas reales; el estado solo se lee."""
import unittest

from helpers import VENTANA, VigilanteErrores, abrir_pelea, estado, navegador, servidor_local

EVIDENCIA_M3 = __import__("helpers").RAIZ / "evidencia" / "M3"

# Anota en la propia página lo que va haciendo cada luchador, una vez por cuadro.
OBSERVADOR = """() => {
  const v = window.__visto = { minX: [1e9, 1e9], maxX: [-1e9, -1e9], ataques: [0, 0], especiales: [],
    vidaMinima: [1e9, 1e9], rounds: 0, proyectiles: 0 };
  const antes = [null, null];
  const mirar = () => {
    const e = window.__rudos.estado();
    e.luchadores.forEach((l, i) => {
      if (e.round.fase === 'pelea') {
        v.minX[i] = Math.min(v.minX[i], l.x);
        v.maxX[i] = Math.max(v.maxX[i], l.x);
      }
      v.vidaMinima[i] = Math.min(v.vidaMinima[i], l.vida);
      const clave = l.ataque ? `${l.ataque.id}:${l.ataque.cadena}` : null;
      if (clave && clave !== antes[i]) {
        v.ataques[i]++;
        if (!/^(golpe|patada|ataque_aereo)/.test(l.ataque.id)) v.especiales.push(l.ataque.id);
      }
      antes[i] = clave;
    });
    v.proyectiles = Math.max(v.proyectiles, e.proyectiles.length);
    v.rounds = Math.max(v.rounds, e.round.numero);
    requestAnimationFrame(mirar);
  };
  mirar();
}"""


def visto(page):
    return page.evaluate("() => window.__visto")


class PruebaIA(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        EVIDENCIA_M3.mkdir(parents=True, exist_ok=True)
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

    def test_combate_contra_la_ia_hasta_el_final_y_revancha(self):
        page = self.page
        abrir_pelea(page, self.url, ia="dificil", semilla=7)
        self.assertEqual(estado(page)["ia"], {"p1": None, "p2": "dificil"})
        page.evaluate(OBSERVADOR)
        # P1 se defiende poco: golpea de vez en cuando y deja que la IA gane (2 rounds).
        capturada = False
        for _ in range(140):
            e = estado(page)
            if e["round"]["fase"] == "terminado":
                break
            page.keyboard.press("f", delay=60)
            if not capturada:
                try:
                    page.wait_for_function(
                        "() => { const e = window.__rudos.estado(); const [a, b] = e.luchadores;"
                        " return e.round.fase === 'pelea' && b.ataque && a.estado === 'recibir_golpe'; }",
                        timeout=600)
                    page.screenshot(path=str(EVIDENCIA_M3 / "ia.png"))
                    capturada = True
                except Exception:  # aún no hubo acción: se sigue jugando
                    pass
            else:
                page.wait_for_timeout(600)
        e = estado(page)
        v = visto(page)
        print(f"\n[ia-navegador] IA difícil: {e['round']} {v}")
        self.assertEqual(e["round"]["fase"], "terminado")
        self.assertEqual(e["round"]["ganador"], 1)
        self.assertTrue(capturada, "no se capturó ningún golpe de la IA")
        self.assertGreater(v["maxX"][1] - v["minX"][1], 60, "la IA no caminó")
        self.assertGreater(v["ataques"][1], 0)
        self.assertLess(v["vidaMinima"][0], e["luchadores"][0]["vidaMaxima"])
        # Las teclas de P2 no reinician ni mueven a la IA; la de P1 sí reinicia.
        page.keyboard.press("Enter", delay=80)
        page.wait_for_function("() => window.__rudos.estado().round.numero === 1", timeout=3000)
        self.vigilante.comprobar()

    def test_ia_contra_ia_usa_especiales(self):
        page = self.page
        abrir_pelea(page, self.url, ia1="dificil", ia="dificil", semilla=3)
        self.assertEqual(estado(page)["ia"], {"p1": "dificil", "p2": "dificil"})
        page.evaluate(OBSERVADOR)
        page.wait_for_function(
            "() => window.__visto.especiales.length > 0 && window.__visto.ataques.every((n) => n > 2)",
            timeout=30000)
        v = visto(page)
        print(f"\n[ia-navegador] IA contra IA: {v}")
        self.vigilante.comprobar()

    def test_nivel_invalido_deja_el_teclado(self):
        abrir_pelea(self.page, self.url, ia="imposible", ia1="constructor")
        self.assertEqual(estado(self.page)["ia"], {"p1": None, "p2": None})
        self.vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
