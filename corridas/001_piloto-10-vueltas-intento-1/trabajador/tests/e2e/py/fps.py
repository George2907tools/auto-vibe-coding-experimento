"""Medicion de fps (PLAN 4.3): argv = URL base, escenarios separados por coma.
Por escenario: 2 s de calentamiento descartados y 20 s medidos. Ventana visible si es posible (FPS_HEADLESS=1 fuerza headless)."""
import os
import sys

from playwright.sync_api import sync_playwright

from helpers import colectar_errores, emitir, lanzar

CALENTAMIENTO_MS = 2000
MEDICION_MS = 20000
# Solo evitan que Chrome frene una ventana tapada o en segundo plano; el vsync y el limitador de frames quedan activos.
FLAGS = ["--disable-backgrounding-occluded-windows"]

JS_ENTORNO = """() => {
  const gl = document.createElement('canvas').getContext('webgl');
  const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const c = document.getElementById('game');
  return { visibilidad: document.visibilityState, dpr: devicePixelRatio, ventana: [innerWidth, innerHeight],
    canvasCss: [c.style.width, c.style.height], gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'desconocida',
    userAgent: navigator.userAgent };
}"""

# Frecuencia de requestAnimationFrame medida con un bucle propio, independiente del juego.
JS_RAF = """() => new Promise((res) => {
  let n = 0, t0 = null;
  const f = (t) => { if (t0 === null) t0 = t; else n++; if (t - t0 < 1000) requestAnimationFrame(f); else res(n * 1000 / (t - t0)); };
  requestAnimationFrame(f);
})"""

url, escenarios = sys.argv[1], sys.argv[2].split(",")
headless = os.environ.get("FPS_HEADLESS") == "1"
motivo_headless = "pedido con FPS_HEADLESS=1" if headless else ""

with sync_playwright() as p:
    try:
        browser = lanzar(p, headless=headless, args=FLAGS)
    except Exception as e:  # sin escritorio disponible
        headless, motivo_headless = True, f"no se pudo abrir ventana: {e}"
        browser = lanzar(p, headless=True, args=FLAGS)
    datos = {"escenarios": {}, "errores": []}
    try:
        # Demo automatica (?auto=1) en cada escenario y, ademas, el juego real con teclado.
        for clave, esc, extra in [(e, e, "&auto=1") for e in escenarios] + [("juego", escenarios[0], "")]:
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            errores = colectar_errores(page, url)
            page.goto(f"{url}/?test=1&seed=1234&escenario={esc}{extra}", wait_until="load")
            page.wait_for_selector("canvas#game[data-escena=prueba]", timeout=30000)
            page.bring_to_front()
            raf = page.evaluate(JS_RAF)
            page.wait_for_timeout(max(0, CALENTAMIENTO_MS - 1000))
            entorno = page.evaluate(JS_ENTORNO)
            modo = page.evaluate("window.__RUDOS__.state().modo")
            if clave == "juego":
                page.keyboard.down("a")
                page.keyboard.down("ArrowRight")
            inicio = page.evaluate("() => { window.__RUDOS__.perfReset(); return [performance.now(), window.__RUDOS__.steps()]; }")
            if clave == "juego":  # los dos caminan y saltan durante toda la medicion
                for _ in range(MEDICION_MS // 2000):
                    for tecla in ("w", "ArrowUp"):
                        page.keyboard.press(tecla, delay=50)
                    page.wait_for_timeout(1900)
            else:
                page.wait_for_timeout(MEDICION_MS)
            fin = page.evaluate("() => [performance.now(), window.__RUDOS__.steps(), window.__RUDOS__.perf()]")
            perf = fin[2]
            datos["escenarios"][clave] = {
                "modo": modo,
                **perf,
                "rafHz": raf,
                "pasosPorSegundoReloj": (fin[1] - inicio[1]) * 1000 / (fin[0] - inicio[0]),
                "entorno": entorno,
            }
            datos["errores"] += errores
            page.close()
        datos["chrome"] = browser.version
    finally:
        browser.close()
datos.update({"ventanaVisible": not headless, "motivoHeadless": motivo_headless, "flags": [
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", *FLAGS],
    "calentamientoMs": CALENTAMIENTO_MS, "medicionMs": MEDICION_MS})
emitir(datos)
