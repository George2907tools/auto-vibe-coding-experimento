"""M2.7 con teclas reales: pelea completa al mejor de 3, decidida por dos KO."""

import time
import unittest

from arena import Arena


class PruebaRounds(Arena):
    INFORME = "rounds.txt"

    def noquear(self, j, numero):
        golpes = 0
        while True:
            j.bajar("d")
            e = j.esperar(
                "e.fase !== 'combate' || (['reposo','caminar'].includes(a.estado) && b.estado === 'reposo' && b.x - a.x <= 74)"
            )
            if e["fase"] != "combate":
                break
            j.pagina.keyboard.press("g")
            golpes += 1
            j.esperar("e.fase !== 'combate' || a.estado === 'patada'")
            self.assertLess(golpes, 40, "demasiadas patadas sin KO")
        j.soltar("d")
        self.anotar(f"  round {numero}: KO tras {golpes} patadas")

    def test_pelea_completa(self):
        inicio = time.monotonic()
        j, errores = self.navegador()
        j.pagina.goto(f"{self.base}index.html?prueba=1&semilla=7&p1=tonelada&p2=chispa&veloz=3")
        j.pagina.wait_for_function("window.__rudos?.estado()?.listo === true", timeout=15000)
        self.capturar(j, "round-1", "e.anuncio === 'ROUND 1' && e.tick >= 20")
        e0 = j.estado()
        posiciones = [l["x"] for l in e0["luchadores"]]
        self.ok(e0["anuncio"] == "ROUND 1" and not e0["puedenActuar"], "anuncio ROUND 1 sin órdenes")
        self.capturar(j, "fight", "e.anuncio === 'FIGHT' && e.tick >= 110")
        j.esperar("e.fase === 'combate'")
        energia = None
        for numero in (1, 2):
            self.noquear(j, numero)
            e = j.esperar("e.fase === 'resultado'")
            a, b = e["luchadores"]
            self.ok(e["anuncio"] == "KO" and b["vida"] == 0 and e["ganadorRound"] == 0, f"round {numero}: KO, vida P2 = 0")
            self.ok(e["victorias"] == [numero, 0], f"victorias {e['victorias']}")
            if numero == 1:
                self.capturar(j, "ko", f"e.anuncio === 'KO' && e.tick >= {e['tick'] + 45}")
                energia = [l["energia"] for l in j.estado()["luchadores"]]
                e = j.esperar("e.numero === 2 && e.fase === 'anuncio'")
                a, b = e["luchadores"]
                self.ok([a["vida"], b["vida"]] == [a["vidaMax"], b["vidaMax"]], f"vida repuesta {a['vida']}/{b['vida']}")
                self.ok([a["x"], b["x"]] == posiciones, f"posiciones iniciales {[a['x'], b['x']]}")
                self.ok([a["energia"], b["energia"]] == energia and min(energia) > 0, f"energía conservada {energia}")
                self.ok(e["anuncio"] == "ROUND 2", "anuncio ROUND 2")
                j.esperar("e.fase === 'combate'")
        e = j.esperar("e.fase === 'pose' && a.estado === 'victoria'")
        self.ok(True, "pose de victoria del ganador")
        e = j.esperar("e.terminada && a.estado === 'victoria'")
        self.ok(e["fase"] == "fin" and e["ganador"] == 0 and e["victorias"] == [2, 0], "fin de la pelea 2-0")
        self.capturar(j, "fin-pelea", f"e.tick >= {e['tick'] + 20}")
        tipos = [x["tipo"] for x in j.pagina.evaluate("window.__rudos.eventos()")]
        self.ok(tipos.count("fin_pelea") == 1 and tipos.count("fin_round") >= 1, f"eventos fin_round={tipos.count('fin_round')} fin_pelea=1")
        self.anotar(f"  duración {time.monotonic() - inicio:.1f} s")
        self.assertEqual(errores, [])


if __name__ == "__main__":
    unittest.main()
