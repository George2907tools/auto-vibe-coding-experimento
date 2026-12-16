"""M5.2: recorrido completo en tiempo real: título, menú, Versus, personajes, escenario, todos los
rounds, resultado y menú. Solo teclas reales; window.__rudos (?prueba=1) únicamente se lee.
"""
import time
import unittest

from helpers import RAIZ, VENTANA, VigilanteErrores, estado, navegador, servidor_local

REGISTRO = RAIZ / "evidencia" / "M5" / "pelea-completa.txt"
# Observador de solo lectura: anota cada cuadro lo que pasa, para no depender de llegar a tiempo.
OBSERVADOR = """() => {
    const v = window.__visto = { golpes: 0, bloqueos: 0, ataques: [], especiales: [], rounds: [] };
    let antes = null;
    const mirar = () => {
        const e = window.__rudos.estado();
        if (e) {
            e.luchadores.forEach((l, i) => {
                const p = antes?.luchadores[i];
                const bloquea = l.estado.startsWith('bloqueo');
                if (bloquea && !p?.estado.startsWith('bloqueo')) v.bloqueos++;
                if (p && l.vida < p.vida && !bloquea) v.golpes++;
                const id = l.ataque?.id;
                if (!id) return;
                const nombre = `P${i + 1} ${id}`;
                if (!v.ataques.includes(nombre)) v.ataques.push(nombre);
                if (l.estado === 'especial' && !v.especiales.includes(nombre)) v.especiales.push(nombre);
            });
            const r = e.round;
            if (r.fase !== 'pelea' && r.ganadoresRound.length && !v.rounds.some((x) => x.numero === r.numero)) {
                v.rounds.push({ numero: r.numero, ganadores: r.ganadoresRound, motivo: r.motivo,
                    victorias: [...r.victorias], vidas: e.luchadores.map((l) => l.vida) });
            }
            antes = e;
        }
        requestAnimationFrame(mirar);
    };
    mirar();
}"""


class PruebaPeleaCompleta(unittest.TestCase):
    def test_del_titulo_al_menu_pasando_por_toda_la_pelea(self):
        inicio = time.monotonic()
        recorrido, errores, visto, resultado = [], [], {}, "sin terminar"
        personajes = []
        try:
            with servidor_local() as url, navegador() as chrome:
                page = chrome.new_page(viewport=VENTANA)
                vigilante = VigilanteErrores(page)
                errores = vigilante.errores

                def pulsar(*teclas):
                    for tecla in teclas:
                        page.keyboard.press(tecla, delay=80)
                        page.wait_for_timeout(80)

                def en(escena):
                    page.wait_for_function("n => window.__rudos.escena === n", arg=escena, timeout=20000)
                    recorrido.append(escena)

                def ui():
                    return page.evaluate("() => window.__rudos.ui()")

                def ticks(n=3):
                    """Deja que el juego lea el teclado al menos `n` veces."""
                    meta = page.evaluate("() => window.__rudos.fps().ticks") + n
                    page.wait_for_function("m => window.__rudos.fps().ticks >= m", arg=meta, timeout=20000)

                def vistos():
                    return page.evaluate("() => window.__visto")

                def acercarse():
                    """P1 camina hasta tener a P2 a tiro y devuelve el estado."""
                    abajo = None
                    limite = time.monotonic() + 20
                    while True:
                        e = estado(page)
                        a, b = e["luchadores"]
                        d = b["x"] - a["x"]
                        quiere = ("d" if d > 0 else "a") if abs(d) > 68 and e["round"]["fase"] == "pelea" else None
                        if quiere != abajo:
                            if abajo:
                                page.keyboard.up(abajo)
                            if quiere:
                                page.keyboard.down(quiere)
                            abajo = quiere
                        if not quiere:
                            return e
                        self.assertLess(time.monotonic(), limite, "P1 no alcanza a P2")
                        page.wait_for_timeout(60)

                def esperar_pelea():
                    page.wait_for_function(
                        "() => ['pelea', 'terminado'].includes(window.__rudos.estado().round.fase)",
                        timeout=30000)

                page.goto(f"{url}?prueba=1", wait_until="load")
                page.wait_for_selector("canvas#juego[data-listo='1']", timeout=20000)
                ticks()
                en("titulo")
                pulsar("f")
                en("menu")
                ticks()
                pulsar("s")  # Versus
                pulsar("f")
                en("seleccion")
                ticks()
                pulsar("d", "a", "ArrowRight")  # P1 Brasa, P2 Voltio
                personajes = ui()["elegidos"]
                self.assertEqual(personajes, ["brasa", "voltio"])
                pulsar("f", "k")
                en("escenarios")
                ticks()
                pulsar("d")
                pulsar("f")
                en("pelea")
                page.evaluate(OBSERVADOR)

                # Especial (abajo, adelante + golpe), desde la distancia inicial.
                esperar_pelea()
                for _ in range(8):
                    page.keyboard.down("s")
                    ticks(2)
                    page.keyboard.up("s")
                    page.keyboard.down("d")
                    page.keyboard.down("f")
                    ticks(2)
                    page.keyboard.up("f")
                    page.keyboard.up("d")
                    page.wait_for_timeout(700)
                    if "P1 puno_igneo" in vistos()["especiales"]:
                        break
                self.assertIn("P1 puno_igneo", vistos()["especiales"])

                # Bloqueo: P2 mantiene "atrás" mientras P1 golpea.
                for _ in range(20):
                    acercarse()
                    page.keyboard.down("ArrowRight")
                    pulsar("f")
                    page.wait_for_timeout(250)
                    page.keyboard.up("ArrowRight")
                    if vistos()["bloqueos"]:
                        break
                self.assertGreater(vistos()["bloqueos"], 0, "P2 nunca bloqueó")

                # P1 patea hasta ganar el combate; P2 no hace nada.
                limite = time.monotonic() + 150
                while True:
                    e = estado(page)
                    if e is None or e["round"]["fase"] == "terminado":
                        break
                    self.assertLess(time.monotonic(), limite, "el combate no termina")
                    if e["round"]["fase"] != "pelea":
                        page.wait_for_timeout(200)
                        continue
                    if acercarse()["round"]["fase"] == "pelea":
                        page.keyboard.press("g", delay=80)
                        page.wait_for_timeout(250)

                # La pantalla de resultado llega con golpe (o sola al cabo de unos segundos).
                limite = time.monotonic() + 40
                while page.evaluate("() => window.__rudos.escena") == "pelea":
                    self.assertLess(time.monotonic(), limite, "no aparece el resultado")
                    pulsar("f")
                    page.wait_for_timeout(300)
                en("resultado")
                visto = vistos()
                ganador = ui()["datos"]["ganador"]
                resultado = f"gana P{ganador + 1} ({personajes[ganador]})"
                self.assertEqual(ganador, 0)
                self.assertEqual(ui()["opciones"], ["Revancha", "Cambiar personajes", "Menú"])
                ticks(45)  # la pantalla ignora las órdenes los primeros 30 ticks
                pulsar("s", "s")
                self.assertEqual(ui()["elegida"], 2)
                pulsar("f")
                en("menu")

                self.assertGreaterEqual(len(visto["rounds"]), 2)
                self.assertEqual(visto["rounds"][-1]["victorias"][0], 2)
                self.assertGreater(visto["golpes"], 0)
                self.assertTrue(visto["especiales"])
                vigilante.comprobar()
        finally:
            REGISTRO.parent.mkdir(parents=True, exist_ok=True)
            lineas = [
                "Pelea completa (M5.2): teclas reales, tiempo real, Versus",
                f"Personajes: {' contra '.join(personajes) or '-'}",
                f"Recorrido: {' -> '.join(recorrido)}",
                *(f"Round {r['numero']}: gana {', '.join(f'P{g + 1}' for g in r['ganadores'])} por {r['motivo']}"
                  f"; marcador {r['victorias']}; vida {r['vidas']}" for r in visto.get("rounds", [])),
                f"Resultado: {resultado}",
                f"Golpes que hicieron daño: {visto.get('golpes', 0)}",
                f"Bloqueos: {visto.get('bloqueos', 0)}",
                f"Especiales: {', '.join(visto.get('especiales', [])) or '-'}",
                f"Ataques vistos: {', '.join(visto.get('ataques', [])) or '-'}",
                f"Duración: {time.monotonic() - inicio:.1f} s",
                f"Errores (consola, excepciones, peticiones, HTTP >= 400): {len(errores)}",
                *errores,
            ]
            REGISTRO.write_text("\n".join(lineas) + "\n", encoding="utf-8")


if __name__ == "__main__":
    unittest.main()
