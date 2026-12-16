"""Rendimiento (método de PLAN.md, sección 6).

M1.1: fps y ticks con ambos jugadores moviéndose.
M5.4: pelea IA difícil contra IA difícil con proyectiles, especiales y audio activo.

FPS_VISIBLE=1 usa una ventana visible en lugar de headless. Cada modo escribe su propia sección en
evidencia/M5/fps-efectos.txt (FPS_SALIDA=<ruta> la cambia) y conserva la del otro. La regresión mide
en headless; la medición visible se corre aparte, sola, desde Git Bash en la raíz del proyecto:

  FPS_VISIBLE=1 PYTHONPATH=tests/browser .venv/Scripts/python.exe -m unittest \\
      test_fps.PruebaFps.test_fps_con_efectos_y_audio -v
"""
import os
import re
import time
import unittest
from datetime import datetime
from pathlib import Path

from helpers import (RAIZ, VENTANA, VigilanteErrores, abrir_pelea, estado, navegador,
                     servidor_local)

SALIDA = RAIZ / "evidencia" / "M1" / "fps.txt"
FLAGS = ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"]
PERSONAJES = {"p1": "voltio", "p2": "lince", "escenario": "puerto"}
CALENTAMIENTO_S = 2
MEDICION_MS = 10000
# Cada tramo: teclas mantenidas a la vez por ambos jugadores.
TRAMOS = [("a", "ArrowRight"), ("d", "ArrowLeft"), ("w", "d", "ArrowDown"), ("s", "ArrowUp", "ArrowLeft"),
          ("d", "ArrowRight"), ("a", "ArrowLeft")]

SALIDA_EFECTOS = RAIZ / "evidencia" / "M5" / "fps-efectos.txt"
# brasa y obsidiana lanzan proyectiles.
PELEA_IA = {"p1": "brasa", "p2": "obsidiana", "escenario": "puerto",
            "ia1": "dificil", "ia": "dificil", "semilla": 7}
PELEA_MS = 30000
LIMITE_MS = 180000
# Corre dentro de la página, detrás del cuadro del juego. Descarta la pantalla de resultado
# (fase 'terminado') y sigue hasta juntar `objetivo` ms de combate, encadenando peleas.
MUESTREO = """({ objetivo, limite }) => new Promise((resolver) => {
  const r = window.__rudos;
  const inicio = performance.now();
  let { cuadros: vistos, ticks: ticksAntes } = r.fps(Number.MAX_SAFE_INTEGER);
  const m = { tiemposMs: [], ticks: 0, combateMs: 0, peleas: 1, especiales: {}, proyectiles: {},
    cuadrosConProyectil: 0, agotado: false };
  const enEspecial = [false, false];
  const enVuelo = [false, false];
  let terminado = false;
  const sumar = (cuenta, id) => { cuenta[id] = (cuenta[id] ?? 0) + 1; };
  function cuadro() {
    const lectura = r.fps(vistos);
    const e = r.estado();
    const fase = e.round.fase;
    if (fase !== 'terminado') {
      if (terminado) m.peleas++;
      m.tiemposMs.push(...lectura.tiemposMs);
      m.ticks += lectura.ticks - ticksAntes;
      if (fase === 'pelea' || fase === 'ko') {
        m.combateMs += lectura.tiemposMs.reduce((a, b) => a + b, 0);
      }
    }
    terminado = fase === 'terminado';
    vistos = lectura.cuadros;
    ticksAntes = lectura.ticks;
    e.luchadores.forEach((l, i) => {
      const activo = l.estado === 'especial';
      if (activo && !enEspecial[i]) sumar(m.especiales, l.ataque?.id ?? 'desconocido');
      enEspecial[i] = activo;
    });
    [0, 1].forEach((i) => {
      const p = e.proyectiles.find((q) => q.dueno === i);
      if (p && !enVuelo[i]) sumar(m.proyectiles, p.especial);
      enVuelo[i] = Boolean(p);
    });
    if (e.proyectiles.length) m.cuadrosConProyectil++;
    m.agotado = performance.now() - inicio > limite;
    if (m.combateMs >= objetivo || m.agotado) resolver(m);
    else requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})"""


def guardar_seccion(ruta, modo, texto):
    """Reemplaza la sección de `modo` y conserva la del otro modo."""
    secciones = {}
    if ruta.exists():
        for bloque in re.split(r"(?m)^(?==== modo: )", ruta.read_text(encoding="utf-8")):
            hallado = re.match(r"=== modo: (.+?) ===", bloque)
            if hallado:
                secciones[hallado[1]] = bloque.rstrip() + "\n"
    secciones[modo] = f"=== modo: {modo} ===\n{texto}"
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text("\n".join(secciones[k] for k in sorted(secciones)), encoding="utf-8")


def percentil(ordenados, p):
    return ordenados[min(len(ordenados) - 1, int(p / 100 * len(ordenados)))]


def mover(page, segundos):
    fin = time.monotonic() + segundos
    i = 0
    vistos = [set(), set()]
    while time.monotonic() < fin:
        teclas = TRAMOS[i % len(TRAMOS)]
        for t in teclas:
            page.keyboard.down(t)
        page.wait_for_timeout(500)
        for n, l in enumerate(estado(page)["luchadores"]):
            vistos[n].add(l["estado"])
        for t in teclas:
            page.keyboard.up(t)
        i += 1
    return vistos


class PruebaFps(unittest.TestCase):
    def test_fps_con_ambos_moviendose(self):
        visible = os.environ.get("FPS_VISIBLE") == "1"
        with servidor_local() as url, navegador(headless=not visible, args=FLAGS) as chrome:
            page = chrome.new_page(viewport=VENTANA)
            vigilante = VigilanteErrores(page)
            abrir_pelea(page, url, **PERSONAJES)
            mover(page, CALENTAMIENTO_S)
            page.evaluate(f"() => {{ window.__medicion = window.__rudos.medir({MEDICION_MS}); }}")
            vistos = mover(page, MEDICION_MS / 1000)
            m = page.evaluate("() => window.__medicion")
            tiempos = sorted(m["tiemposMs"])
            promedio = 1000 * m["cuadros"] / m["duracionMs"]
            p50, p95, p99 = (percentil(tiempos, p) for p in (50, 95, 99))
            ticks10 = m["ticks"] * 10000 / m["duracionMs"]
            informe = "\n".join([
                "Medición de fps (M1.1), método de PLAN.md sección 6",
                f"navegador: Chrome del sistema {chrome.version}",
                f"modo: {'ventana visible' if visible else 'headless'}",
                f"resolución de ventana: {VENTANA['width']}x{VENTANA['height']}",
                f"personajes: {PERSONAJES['p1']} vs {PERSONAJES['p2']}, escenario {PERSONAJES['escenario']}",
                f"flags: {' '.join(FLAGS)}",
                f"calentamiento: {CALENTAMIENTO_S} s",
                f"duración medida: {m['duracionMs']:.1f} ms",
                f"cuadros: {m['cuadros']}",
                f"fps promedio: {promedio:.2f} (umbral >= 58)",
                f"tiempo por cuadro p50: {p50:.2f} ms",
                f"tiempo por cuadro p95: {p95:.2f} ms (umbral <= 20)",
                f"tiempo por cuadro p99: {p99:.2f} ms",
                f"tiempo por cuadro máximo: {tiempos[-1]:.2f} ms",
                f"cuadros > 25 ms: {sum(t > 25 for t in tiempos)}",
                f"ticks simulados: {m['ticks']} ({ticks10:.1f} por 10 s; umbral 600 ± 6)",
                f"estados vistos P1: {', '.join(sorted(vistos[0]))}",
                f"estados vistos P2: {', '.join(sorted(vistos[1]))}",
            ]) + "\n"
            SALIDA.parent.mkdir(parents=True, exist_ok=True)
            SALIDA.write_text(informe, encoding="utf-8")
            print("\n" + informe, flush=True)
            for v in vistos:
                self.assertTrue({"caminar", "saltar", "agacharse"} <= v, f"no se movieron: {v}")
            self.assertGreaterEqual(promedio, 58)
            self.assertLessEqual(p95, 20)
            self.assertAlmostEqual(ticks10, 600, delta=6)
            vigilante.comprobar()

    def test_fps_con_efectos_y_audio(self):
        visible = os.environ.get("FPS_VISIBLE") == "1"
        modo = "ventana visible" if visible else "headless"
        salida = Path(os.environ.get("FPS_SALIDA") or SALIDA_EFECTOS)
        with servidor_local() as url, navegador(headless=not visible, args=FLAGS) as chrome:
            page = chrome.new_page(viewport=VENTANA)
            vigilante = VigilanteErrores(page)
            abrir_pelea(page, url, **PELEA_IA)
            # Gesto de teclado que activa el audio; Shift no pausa ni mueve a las IA.
            page.keyboard.press("Shift")
            page.wait_for_function(
                "() => { const a = window.__rudos.audio();"
                " return a.activo && a.musica === 'pelea' && a.fuentesMusica === 1; }", timeout=10000)
            antes = page.evaluate("() => window.__rudos.audio()")
            m = page.evaluate(MUESTREO, {"objetivo": PELEA_MS, "limite": LIMITE_MS})
            despues = page.evaluate("() => window.__rudos.audio()")
            tiempos = sorted(m["tiemposMs"])
            duracion = sum(tiempos)
            promedio = 1000 * len(tiempos) / duracion
            p50, p95, p99 = (percentil(tiempos, p) for p in (50, 95, 99))
            hz = 1000 * m["ticks"] / duracion
            especiales = sum(m["especiales"].values())
            proyectiles = sum(m["proyectiles"].values())
            sonidos = {k: v - antes["reproducidos"][k] for k, v in despues["reproducidos"].items()}
            detalle = lambda d: ", ".join(f"{k}={v}" for k, v in sorted(d.items())) or "ninguno"
            informe = "\n".join([
                "Medición de fps con efectos y audio (M5.4)",
                f"fecha: {datetime.now().isoformat(timespec='seconds')}",
                f"navegador: Chrome del sistema {chrome.version}",
                f"resolución de ventana: {VENTANA['width']}x{VENTANA['height']}",
                f"pelea: {PELEA_IA['p1']} (IA {PELEA_IA['ia1']}) vs {PELEA_IA['p2']} (IA {PELEA_IA['ia']}), "
                f"escenario {PELEA_IA['escenario']}, semilla {PELEA_IA['semilla']}",
                f"flags: {' '.join(FLAGS)}",
                f"duración medida (sin pantalla de resultado): {duracion / 1000:.1f} s",
                f"de ella en combate: {m['combateMs'] / 1000:.1f} s (mínimo {PELEA_MS / 1000:.0f})",
                f"peleas encadenadas: {m['peleas']}",
                f"cuadros: {len(tiempos)}",
                f"fps promedio: {promedio:.2f} (umbral >= 58)",
                f"tiempo por cuadro p50: {p50:.2f} ms",
                f"tiempo por cuadro p95: {p95:.2f} ms (umbral <= 20)",
                f"tiempo por cuadro p99: {p99:.2f} ms (umbral <= 25)",
                f"tiempo por cuadro máximo: {tiempos[-1]:.2f} ms",
                f"cuadros > 25 ms: {sum(t > 25 for t in tiempos)}",
                f"ticks a: {hz:.2f} Hz (umbral 60 ± 0.6)",
                f"especiales: {especiales} ({detalle(m['especiales'])})",
                f"proyectiles: {proyectiles} ({detalle(m['proyectiles'])})",
                f"cuadros con proyectil en pantalla: {m['cuadrosConProyectil']}",
                f"audio: activo={despues['activo']}, música={despues['musica']}, "
                f"efectos reproducidos: {detalle(sonidos)}",
            ]) + "\n"
            guardar_seccion(salida, modo, informe)
            print(f"\n=== modo: {modo} ===\n{informe}", flush=True)
            self.assertFalse(m["agotado"], "no se juntaron 30 s de combate")
            self.assertGreaterEqual(m["combateMs"], PELEA_MS)
            self.assertGreater(especiales, 0, "no hubo especiales")
            self.assertGreater(proyectiles, 0, "no hubo proyectiles")
            self.assertTrue(despues["activo"], "el audio dejó de estar activo")
            self.assertGreater(sonidos["especial"], 0, "no sonó ningún especial")
            self.assertGreaterEqual(promedio, 58)
            self.assertLessEqual(p95, 20)
            self.assertLessEqual(p99, 25)
            self.assertAlmostEqual(hz, 60, delta=0.6)
            vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
