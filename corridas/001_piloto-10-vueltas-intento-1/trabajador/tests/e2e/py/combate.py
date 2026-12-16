"""T-10 con teclas reales (page.keyboard); la API de prueba solo se lee. argv: URL base, carpeta de capturas."""
import base64
import os
import sys

from playwright.sync_api import sync_playwright

from helpers import colectar_errores, emitir, lanzar

url, carpeta = sys.argv[1], sys.argv[2]
ESTADO = "window.__RUDOS__.state()"
F = f"{ESTADO}.luchadores"
LIBRES = f"{F}.every(f => f.estado === 'idle') && {ESTADO}.efectos.length === 0"


def esperar(page, expresion):
    page.wait_for_function(expresion, timeout=20000)


def esperar_pasos(page, n):
    esperar(page, f"window.__RUDOS__.steps() >= {page.evaluate('window.__RUDOS__.steps()') + n}")


def cargar(page, extra=""):
    page.goto(url + "/?test=1" + extra, wait_until="load")
    page.wait_for_selector("canvas#game[data-escena=prueba]", timeout=30000)


def acercar(page):
    page.keyboard.down("d")
    esperar(page, f"{F}[1].x - {F}[0].x <= {F}[0].medio + {F}[1].medio + 1")
    page.keyboard.up("d")
    esperar_pasos(page, 3)


def capturar(page, nombre, condicion):
    """Copia el canvas (x2) en el primer frame dibujado que cumple la condicion y devuelve el estado de ese frame."""
    r = page.evaluate("""(cond) => new Promise((ok, mal) => {
        const limite = performance.now() + 20000;
        const listo = new Function('s', 'return ' + cond);
        const mirar = () => {
          const s = window.__RUDOS__.state();
          if (listo(s)) {
            const c = document.createElement('canvas');
            c.width = 960; c.height = 540;
            const x = c.getContext('2d');
            x.imageSmoothingEnabled = false;
            x.drawImage(document.getElementById('game'), 0, 0, 960, 540);
            ok({ estado: s, png: c.toDataURL('image/png') });
          } else if (performance.now() > limite) mal(new Error('sin cumplir: ' + cond));
          else requestAnimationFrame(mirar);
        };
        requestAnimationFrame(mirar);
    })""", condicion)
    with open(os.path.join(carpeta, f"t10-{nombre}.png"), "wb") as f:
        f.write(base64.b64decode(r["png"].split(",")[1]))
    return r["estado"]


def intento(page, mantenidas, tecla, nombre, condicion, defensa=()):
    """El rival pone su defensa, se pulsa `tecla` una vez y se captura cuando se cumple la condicion."""
    for t in mantenidas:
        page.keyboard.down(t)
    esperar_pasos(page, 8)
    for t in defensa:
        page.keyboard.down(t)
    page.keyboard.down(tecla)
    r = capturar(page, nombre, condicion)
    for t in [tecla, *mantenidas, *defensa]:
        page.keyboard.up(t)
    esperar(page, LIBRES)
    return r


def evento(tipo, golpe):
    return f"s.eventos.some(e => e.tipo === '{tipo}' && e.golpe === '{golpe}') && s.efectos.some(e => e.t >= 3)"


datos = {}
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page(viewport={"width": 960, "height": 540})
        errores = colectar_errores(page, url)

        cargar(page)
        acercar(page)
        datos["contacto"] = capturar(page, "contacto", "s.luchadores.every(f => f.estado === 'idle')")
        datos["golpe"] = intento(page, [], "f", "golpe", evento("hit", "punch"))

        cargar(page)
        acercar(page)
        datos["bloqueoPie"] = intento(page, [], "f", "bloqueo-pie", evento("block", "punch") + " && s.congelado === 0",
                                      defensa=["ArrowRight"])

        cargar(page)
        acercar(page)
        datos["bloqueoAgachado"] = intento(page, ["s", "ArrowDown"], "f", "bloqueo-agachado",
                                           evento("block", "crouchPunch") + " && s.congelado === 0", defensa=["ArrowRight"])

        cargar(page)
        acercar(page)
        datos["derribo"] = intento(page, ["s"], "g", "derribo",
                                   "s.luchadores[1].estado === 'down' && s.luchadores[1].frame === 4")
        datos["levantado"] = page.evaluate(ESTADO)

        cargar(page, "&boxes=1")
        acercar(page)
        page.keyboard.down("ArrowDown")
        esperar_pasos(page, 12)
        page.keyboard.down("d")
        page.keyboard.down("f")
        datos["cajas"] = capturar(page, "cajas", "s.congelado > 0 && s.efectos.some(e => e.t >= 2)")
        for t in ["d", "f", "ArrowDown"]:
            page.keyboard.up(t)

        datos["errores"] = errores
    finally:
        browser.close()
emitir(datos)
