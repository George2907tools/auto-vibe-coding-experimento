"""T-08/T-09 con teclas reales (page.keyboard). argv: URL base, carpeta de capturas."""
import os
import sys

from playwright.sync_api import sync_playwright

from helpers import colectar_errores, emitir, lanzar

url, carpeta = sys.argv[1], sys.argv[2]
ESTADO = "window.__RUDOS__.state()"
F = f"{ESTADO}.luchadores"


def estado(page):
    return page.evaluate(ESTADO)


def esperar(page, expresion):
    page.wait_for_function(expresion, timeout=20000)


def esperar_pasos(page, n):
    esperar(page, f"window.__RUDOS__.steps() >= {page.evaluate('window.__RUDOS__.steps()') + n}")


def foto(page, nombre):
    page.screenshot(path=os.path.join(carpeta, f"t09-{nombre}.png"))
    return estado(page)


def mantener(page, teclas, hasta=None, pasos=0, captura=None):
    for t in teclas:
        page.keyboard.down(t)
    if hasta:
        esperar(page, hasta)
    if pasos:
        esperar_pasos(page, pasos)
    r = foto(page, captura) if captura else estado(page)
    for t in teclas:
        page.keyboard.up(t)
    esperar_pasos(page, 2)
    return r


def cargar(page):
    page.goto(url + "/?test=1", wait_until="load")
    page.wait_for_selector("canvas#game[data-escena=prueba]", timeout=30000)


EN_SUELO = f"{F}.every(f => f.estado !== 'air')"

datos = {}
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page(viewport={"width": 960, "height": 540})
        errores = colectar_errores(page, url)
        cargar(page)
        datos["inicio"] = estado(page)
        # Cada una en menos de un paso: no deben perderse.
        page.keyboard.press("w")
        page.keyboard.press("ArrowUp")
        esperar(page, f"{F}.every(f => f.estado === 'air')")
        datos["pulsacionBreve"] = estado(page)
        esperar(page, EN_SUELO)

        datos["caminar"] = mantener(page, ["a", "ArrowRight"], pasos=25, captura="caminar")
        datos["salto"] = mantener(page, ["w", "ArrowUp"], hasta=f"{F}.every(f => f.altura > 60)", captura="salto")
        esperar(page, EN_SUELO)
        datos["agachado"] = mantener(page, ["s", "ArrowDown"], hasta=f"{F}.every(f => f.estado === 'crouch' && f.frame === 1)",
                                     captura="agachado")

        # Cruce: acercarse y saltar por encima.
        mantener(page, ["d"], hasta=f"{F}[1].x - {F}[0].x <= 70")
        datos["antesCruce"] = estado(page)
        datos["enElAire"] = mantener(page, ["w", "d"], hasta=f"{F}[0].estado === 'air' && {F}[0].x > {F}[1].x")
        esperar(page, EN_SUELO)
        esperar_pasos(page, 20)
        datos["volteo"] = foto(page, "volteo")

        datos["bordeIzquierdo"] = mantener(page, ["a", "ArrowLeft"], captura="borde-izquierdo",
                                           hasta=f"Math.min(...{F}.map(f => f.x - f.medio)) <= 24 && {ESTADO}.camara === 0")
        datos["bordeDerecho"] = mantener(page, ["d", "ArrowRight"], captura="borde-derecho",
                                         hasta=f"Math.max(...{F}.map(f => f.x + f.medio)) >= 936 && {ESTADO}.camara === 480")
        # P2 quedo a la izquierda tras el cruce: se aleja hasta que la pantalla lo impide.
        datos["pantalla"] = mantener(page, ["ArrowLeft"], pasos=200)

        # preventDefault: el oyente se registra despues del juego y ve lo que este hizo.
        page.evaluate("() => { window.__prevenidas = []; window.addEventListener('keydown', e => window.__prevenidas.push([e.code, e.ctrlKey, e.defaultPrevented])); }")
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Control+ArrowDown")
        datos["prevenidas"] = page.evaluate("window.__prevenidas.filter(p => p[0] === 'ArrowDown')")

        # Perdida de foco con una tecla mantenida (nunca llega su keyup antes).
        esperar(page, EN_SUELO)
        page.keyboard.down("a")
        esperar(page, f"{F}[0].estado === 'walk'")
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        esperar_pasos(page, 5)
        datos["blur"] = estado(page)
        page.keyboard.up("a")

        # Reasignacion que sobrevive a la recarga.
        datos["conflicto"] = page.evaluate("window.__RUDOS__.reasignar('p1', 'right', 'ArrowUp')")
        datos["reasignado"] = page.evaluate("window.__RUDOS__.reasignar('p1', 'right', 'KeyV')")
        cargar(page)
        datos["trasRecarga"] = page.evaluate("window.__RUDOS__.controles()")
        antes = estado(page)["luchadores"][0]["x"]
        mantener(page, ["d"], pasos=20)
        datos["teclaVieja"] = estado(page)["luchadores"][0]["x"] - antes
        mantener(page, ["v"], pasos=20)
        datos["teclaNueva"] = estado(page)["luchadores"][0]["x"] - antes

        # Datos danados: defaults y sin errores.
        page.evaluate("localStorage.setItem('rudos.settings', '{dañado')")
        cargar(page)
        datos["trasDano"] = page.evaluate("window.__RUDOS__.controles()")
        datos["errores"] = errores
        datos["chrome"] = browser.version
    finally:
        browser.close()
emitir(datos)
