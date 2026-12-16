"""M1: reasignación persistente, pérdida de foco y flechas, con teclas reales."""
import unittest

from helpers import (VENTANA, VigilanteErrores, abrir_pelea, esperar, esperar_pelea, estado,
                     navegador, servidor_local)


def dejar_correr(page, ticks=30):
    esperar(page, f"e.tick >= {estado(page)['tick'] + ticks}")


class PruebaControles(unittest.TestCase):
    def setUp(self):
        servidor = servidor_local()
        self.url = servidor.__enter__()
        self.addCleanup(servidor.__exit__, None, None, None)
        chrome = navegador()
        self.chrome = chrome.__enter__()
        self.addCleanup(chrome.__exit__, None, None, None)
        self.contexto = self.chrome.new_context(viewport=VENTANA)
        self.page = self.contexto.new_page()
        self.vigilante = VigilanteErrores(self.page)
        abrir_pelea(self.page, self.url)

    def test_reasignar_persiste_tras_dos_recargas(self):
        page = self.page
        resultado = page.evaluate("""async () => {
            const { crearTeclado } = await import('/src/input/teclado.js');
            const t = crearTeclado();
            const r = t.reasignar('p1', 'der', 'KeyE');
            t.destruir();
            return r;
        }""")
        self.assertEqual(resultado, {"ok": True})
        for recarga in (1, 2):
            with self.subTest(recarga=recarga):
                page.reload(wait_until="load")
                page.wait_for_selector("canvas#juego[data-listo='1']")
                esperar_pelea(page)
                self.assertEqual(page.evaluate("() => window.__rudos.mapa().p1.der"), ["KeyE"])
                x0 = estado(page)["luchadores"][0]["x"]

                page.keyboard.down("d")  # la tecla anterior ya no hace nada
                dejar_correr(page)
                a = estado(page)["luchadores"][0]
                self.assertEqual((a["x"], a["estado"]), (x0, "reposo"))
                page.keyboard.up("d")

                page.keyboard.down("e")  # la nueva sí
                esperar(page, f"a.estado === 'caminar' && a.x > {x0 + 30}")
                page.keyboard.up("e")
                esperar(page, "a.estado === 'reposo'")
        self.vigilante.comprobar()

    def test_perder_el_foco_no_deja_teclas_pegadas(self):
        page = self.page
        page.evaluate("() => { window.__blurs = 0; addEventListener('blur', () => window.__blurs++); }")
        page.keyboard.down("d")
        page.keyboard.down("ArrowRight")
        esperar(page, "a.estado === 'caminar' && b.estado === 'caminar'")

        otra = self.contexto.new_page()
        otra.bring_to_front()
        page.wait_for_timeout(200)
        real = page.evaluate("() => window.__blurs") > 0
        otra.close()
        page.bring_to_front()
        if not real:  # headless no quita el foco al cambiar de pestaña
            page.evaluate("() => window.dispatchEvent(new Event('blur'))")
        print(f"\n  blur usado: {'real (otra pestaña)' if real else 'dispatchEvent en window'}", flush=True)

        # Las teclas siguen abajo (no hubo keyup) y aun así ambos se detienen.
        e = esperar(page, "a.estado === 'reposo' && b.estado === 'reposo' && a.vx === 0 && b.vx === 0")
        xs = [l["x"] for l in e["luchadores"]]
        page.keyboard.down("d")  # autorrepetición: no revive la tecla liberada
        page.keyboard.down("ArrowRight")
        dejar_correr(page)
        self.assertEqual([l["x"] for l in estado(page)["luchadores"]], xs)
        page.keyboard.up("d")
        page.keyboard.up("ArrowRight")
        page.keyboard.down("d")  # una pulsación nueva vuelve a funcionar
        esperar(page, f"a.estado === 'caminar' && a.x > {xs[0] + 10}")
        page.keyboard.up("d")
        self.vigilante.comprobar()

    def test_las_flechas_no_desplazan_la_pagina(self):
        page = self.page
        # La página se hace desplazable a propósito; si no, la prueba no demostraría nada.
        page.add_style_tag(content="html,body{overflow:auto!important;height:auto!important}"
                                   "body::after{content:'';display:block;width:3000px;height:3000px}")
        for tecla in ("ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"):
            page.keyboard.press(tecla)
        page.wait_for_timeout(600)
        self.assertEqual(page.evaluate("() => [scrollX, scrollY]"), [0, 0])
        page.keyboard.press("PageDown")  # control: una tecla no asignada sí desplaza
        page.wait_for_function("() => scrollY > 0", timeout=3000)
        self.vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
