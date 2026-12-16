"""M5.4: 60 fps durante 20 s de pelea real con efectos, proyectiles, HUD y audio.

Dos CPU en difícil (?cpu1, solo con ?prueba=1) y ?vida para que la pelea no acabe antes.
"""

import time
import unittest

from comun import EVIDENCIA, pagina_vigilada, servidor

SALIDA = EVIDENCIA / "M5" / "fps-efectos.txt"
SEGUNDOS = 20
CONSULTA = ("?prueba=1&semilla=7&p1=cobalto&p2=chispa&escenario=volcan"
            "&cpu=dificil&cpu1=dificil&vida=3&energia=100")

VIGIA = """() => {
    const v = window.__vigia = { lento: 0, proyectiles: 0, muestrasConProyectil: 0, nivel: 0, cuadros: 0, fases: {} };
    let antes = null;
    const mirar = (t) => {
        if (antes !== null) v.lento = Math.max(v.lento, t - antes);
        antes = t;
        if (++v.cuadros % 5 === 0) {
            const p = window.__rudos.pelea();
            v.fases[p.fase] = true;
            v.proyectiles = Math.max(v.proyectiles, p.proyectiles.length);
            if (p.proyectiles.length) v.muestrasConProyectil++;
            v.nivel = Math.max(v.nivel, window.__rudos.audio().nivel);
        }
        requestAnimationFrame(mirar);
    };
    window.__rudos.reiniciarMetricas();
    requestAnimationFrame(mirar);
}"""


def medir(base, headless):
    with pagina_vigilada(headless=headless, ancho=1280, alto=720) as (pagina, errores):
        pagina.goto(f"{base}index.html{CONSULTA}")
        pagina.wait_for_function("window.__rudos?.pelea()?.listo === true", timeout=15000)
        pagina.keyboard.press("Shift")  # gesto que desbloquea el audio
        pagina.wait_for_function("window.__rudos.pelea().fase === 'combate'", timeout=15000)
        pagina.wait_for_timeout(1000)
        antes = pagina.evaluate("window.__rudos.pelea().efectos.total")
        pagina.evaluate(VIGIA)
        time.sleep(SEGUNDOS + 0.3)
        m = pagina.evaluate("window.__rudos.metricas()")
        m.update(pagina.evaluate("window.__vigia"))
        fin = pagina.evaluate("window.__rudos.pelea()")
        m["efectos"] = {k: v - antes[k] for k, v in fin["efectos"]["total"].items()}
        m["cpus"] = (fin["cpu1"], fin["cpu"])
        m["audio"] = pagina.evaluate("window.__rudos.audio()")
        m["escena"] = pagina.evaluate("window.__rudos.escena()")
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
        f"cuadro más lento: {m['lento']:.2f} ms",
        f"paso: promedio {m['paso']['promedio']:.3f} ms, p95 {m['paso']['p95']:.3f} ms",
        f"render: promedio {m['render']['promedio']:.3f} ms, p95 {m['render']['p95']:.3f} ms",
        f"pasos descartados: {m['descartados']}",
        f"efectos durante la medición: {m['efectos']}",
        f"proyectiles: máximo simultáneo {m['proyectiles']}, muestras con alguno {m['muestrasConProyectil']}",
        f"audio: desbloqueado {m['audio']['desbloqueado']}, pista {m['audio']['musica']}, "
        f"RMS máximo {m['nivel']:.4f}, sonidos {m['audio']['contadores']}",
        f"CPU: J1 {m['cpus'][0]}, J2 {m['cpus'][1]}; fases vistas: {sorted(m['fases'])}",
        f"errores de consola: {len(m['errores'])}",
        f"resultado: {'CUMPLE' if cumple(m) else 'NO CUMPLE'}",
    ))


class PruebaFpsEfectos(unittest.TestCase):
    def test_60_fps_con_efectos(self):
        SALIDA.parent.mkdir(parents=True, exist_ok=True)
        with servidor() as base:
            m = medir(base, headless=True)
            bloques = ["Escena: cobalto vs chispa en volcán, CPU difícil contra CPU difícil, 1280x720, Chrome del sistema",
                       describir("headless (sin ventana)", m)]
            if not cumple(m):  # como test_fps: repetir con ventana y conservar ambas cifras
                m = medir(base, headless=False)
                bloques.append(describir("con ventana", m))
        SALIDA.write_text("\n\n".join(bloques) + "\n", encoding="utf-8")
        self.assertEqual(m["errores"], [])
        self.assertEqual(m["escena"], "pelea")
        self.assertEqual(m["cpus"], ("dificil", "dificil"))
        self.assertEqual(sorted(m["fases"]), ["combate"], "la medición no fue toda en combate")
        self.assertGreaterEqual(m["duracionMs"], SEGUNDOS * 1000 - 100)
        self.assertGreater(sum(m["efectos"].values()), 0)
        self.assertGreater(m["muestrasConProyectil"], 0)
        self.assertGreater(m["nivel"], 0, "no sonó el audio")
        self.assertGreaterEqual(m["fps"], 58)
        self.assertLessEqual(m["intervaloP95"], 20)
        self.assertAlmostEqual(m["ticksPorSegundo"], 60, delta=1)


if __name__ == "__main__":
    unittest.main()
