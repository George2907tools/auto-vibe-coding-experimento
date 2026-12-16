"""T-07: escena por escenario (capturas), API de pruebas, escalado entero, dibujo reflejado y error de carga.
argv: URL base, carpeta de capturas."""
import json
import os
import sys

from playwright.sync_api import sync_playwright

from helpers import colectar_errores, emitir, lanzar

url, carpeta = sys.argv[1], sys.argv[2]
ESCENAS = [
    ("mercado", "kaira", "tolo", "walk", "idle"),
    ("azotea", "teo", "ofira", "punch", "walk"),
    ("cantera", "ceiba", "ascua", "idle", "kick"),
    ("ciudadela", "tuerca", "obsidio", "walk", "special"),
]

JS_REFLEJO = """async () => {
  const { dibujarSprite } = await import('/src/render/sprites.js');
  const hoja = await createImageBitmap(await (await fetch('/assets/sprites/kaira.png')).blob());
  const pintar = (mirando) => {
    const c = document.createElement('canvas');
    c.width = 200; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    dibujarSprite(ctx, hoja, { row: 0 }, 0, 100, 130, mirando);
    return ctx.getImageData(0, 0, 200, 160).data;
  };
  const a = pintar(1), b = pintar(-1);
  let distintos = 0, opacos = 0;
  for (let y = 0; y < 160; y++) for (let x = 0; x < 200; x++) {
    const i = (y * 200 + x) * 4, j = (y * 200 + (199 - x)) * 4; // eje de reflejo en x = 100
    if (a[i + 3]) opacos++;
    for (let k = 0; k < 4; k++) if (a[i + k] !== b[j + k]) { distintos++; break; }
  }
  return { distintos, opacos };
}"""

JS_CSS = """() => { const c = document.getElementById('game'); const r = c.getBoundingClientRect();
  return { w: r.width, h: r.height, interno: [c.width, c.height], suavizado: getComputedStyle(c).imageRendering }; }"""


def escena_lista(page):
    page.wait_for_selector("canvas#game[data-escena=prueba]", timeout=30000)


datos = {"escenas": {}, "escalas": {}}
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page(viewport={"width": 960, "height": 540})
        errores = colectar_errores(page, url)
        for esc, p1, p2, a1, a2 in ESCENAS:
            page.goto(f"{url}/?test=1&escenario={esc}&p1={p1}&p2={p2}&anim1={a1}&anim2={a2}", wait_until="load")
            escena_lista(page)
            antes = page.evaluate("window.__RUDOS__.steps()")
            page.wait_for_function("window.__RUDOS__.steps() >= 20", timeout=15000)
            estado = page.evaluate("window.__RUDOS__.state()")
            page.screenshot(path=os.path.join(carpeta, f"t07-escena-{esc}.png"))
            datos["escenas"][esc] = {
                "nombre": page.evaluate("window.__RUDOS__.scene()"),
                "antes": antes,
                "despues": page.evaluate("window.__RUDOS__.steps()"),
                "estado": estado,
                "perf": page.evaluate("window.__RUDOS__.perf()"),
            }
        datos["reflejo"] = page.evaluate(JS_REFLEJO)
        for w, h in [(1000, 600), (1920, 1080), (500, 400), (960, 540)]:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(150)
            datos["escalas"][f"{w}x{h}"] = page.evaluate(JS_CSS)

        # Pestana sin ?test=1: no hay API.
        page.goto(url + "/?test=0", wait_until="load")
        escena_lista(page)
        datos["apiSinTest"] = page.evaluate("typeof window.__RUDOS__")

        zoom = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1.5)
        p2page = zoom.new_page()
        errores_zoom = colectar_errores(p2page, url)
        p2page.goto(url + "/", wait_until="load")
        escena_lista(p2page)
        datos["zoom"] = p2page.evaluate(JS_CSS)
        zoom.close()
        datos["errores"] = errores + errores_zoom

        # Un asset que falla: mensaje en pantalla con su nombre.
        mala = browser.new_page(viewport={"width": 960, "height": 540})
        errores_fallo = colectar_errores(mala, url)
        mala.route("**/assets/sprites/tolo.png", lambda r: r.fulfill(status=404, body="no"))
        mala.goto(url + "/?test=1", wait_until="load")
        mala.wait_for_selector("canvas#game[data-escena=error]", timeout=30000)
        mala.wait_for_timeout(1500)  # las demas cargas no deben pisar el mensaje
        datos["fallo"] = {
            "error": mala.evaluate("window.__RUDOS__.error()"),
            "escena": mala.evaluate("window.__RUDOS__.scene()"),
            "pasos": mala.evaluate("window.__RUDOS__.steps()"),
            "pixel": mala.evaluate("Array.from(document.getElementById('game').getContext('2d').getImageData(5,5,1,1).data)"),
            "errores": errores_fallo,
        }
        mala.screenshot(path=os.path.join(carpeta, "t07-error-carga.png"))
        datos["chrome"] = browser.version
    finally:
        browser.close()
emitir(datos)
