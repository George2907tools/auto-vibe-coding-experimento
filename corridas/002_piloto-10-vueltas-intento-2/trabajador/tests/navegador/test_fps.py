"""M1.1: 60 fps en la escena real, con luchadores y cámara en movimiento durante 10 s."""

import unittest

from comun import EVIDENCIA, pagina_vigilada, servidor

SALIDA = EVIDENCIA / "M1" / "fps.txt"
# (teclas mantenidas, milisegundos). Suma algo más de 10 s.
GUION = (
    (("d", "ArrowRight"), 2000),
    (("d", "ArrowRight", "w"), 300),
    (("a", "ArrowLeft"), 3000),
    (("a", "ArrowLeft", "ArrowUp"), 400),
    (("d", "ArrowRight"), 2500),
    (("s", "ArrowUp"), 500),
    (("a", "ArrowLeft"), 1600),
)


def medir(base, headless):
    with pagina_vigilada(headless=headless, ancho=1280, alto=720) as (pagina, errores):
        pagina.goto(f"{base}index.html?prueba=1&semilla=7")
        pagina.wait_for_function("window.__rudos?.estado()?.listo === true", timeout=15000)
        pagina.wait_for_function("window.__rudos.estado().fase === 'combate'", timeout=15000)
        pagina.wait_for_timeout(1000)  # deja pasar el arranque
        pagina.evaluate(
            """() => {
                window.__camara = { min: 1e9, max: -1e9 };
                const mirar = () => {
                    const x = window.__rudos.estado().camara.x;
                    window.__camara.min = Math.min(window.__camara.min, x);
                    window.__camara.max = Math.max(window.__camara.max, x);
                    requestAnimationFrame(mirar);
                };
                mirar();
                window.__rudos.reiniciarMetricas();
            }"""
        )
        for teclas, ms in GUION:
            for t in teclas:
                pagina.keyboard.down(t)
            pagina.wait_for_timeout(ms)
            for t in teclas:
                pagina.keyboard.up(t)
        m = pagina.evaluate("window.__rudos.metricas()")
        m["camara"] = pagina.evaluate("window.__camara")
        m["fase"] = pagina.evaluate("window.__rudos.estado().fase")
        m["errores"] = list(errores)
        return m


def cumple(m):
    return m["fps"] >= 58 and m["intervaloP95"] <= 20 and 59 <= m["ticksPorSegundo"] <= 61


def describir(modo, m):
    return "\n".join((
        f"== {modo} ==",
        f"duración: {m['duracionMs'] / 1000:.2f} s, cuadros: {m['cuadros']}",
        f"fps promedio: {m['fps']:.2f} (mínimo 58)",
        f"intervalo p95: {m['intervaloP95']:.2f} ms (máximo 20)",
        f"ticks/s: {m['ticksPorSegundo']:.2f} (60±1)",
        f"paso: promedio {m['paso']['promedio']:.3f} ms, p95 {m['paso']['p95']:.3f} ms",
        f"render: promedio {m['render']['promedio']:.3f} ms, p95 {m['render']['p95']:.3f} ms",
        f"pasos descartados: {m['descartados']} (total desde el arranque: {m['descartadosTotal']})",
        f"cámara durante la medición: {m['camara']['min']:.1f} a {m['camara']['max']:.1f}",
        f"errores de consola: {len(m['errores'])}",
        f"resultado: {'CUMPLE' if cumple(m) else 'NO CUMPLE'}",
    ))


class PruebaFps(unittest.TestCase):
    def test_60_fps_en_la_pelea(self):
        SALIDA.parent.mkdir(parents=True, exist_ok=True)
        with servidor() as base:
            m = medir(base, headless=True)
            bloques = ["Escena: cobalto vs tonelada en mercado, 1280x720, Chrome del sistema",
                       describir("headless (sin ventana)", m)]
            if not cumple(m):  # PLAN R1: repetir con ventana y conservar ambas cifras
                m = medir(base, headless=False)
                bloques.append(describir("con ventana", m))
        SALIDA.write_text("\n\n".join(bloques) + "\n", encoding="utf-8")
        self.assertEqual(m["errores"], [])
        self.assertEqual(m["fase"], "combate", "la medición no fue durante el combate")
        self.assertGreaterEqual(m["duracionMs"], 9900)
        self.assertGreater(m["camara"]["max"] - m["camara"]["min"], 100, "la cámara no se desplazó")
        self.assertGreaterEqual(m["fps"], 58)
        self.assertLessEqual(m["intervaloP95"], 20)
        self.assertAlmostEqual(m["ticksPorSegundo"], 60, delta=1)


if __name__ == "__main__":
    unittest.main()
