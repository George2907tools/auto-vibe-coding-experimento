"""Utilidades compartidas por las pruebas de navegador."""
import queue
import subprocess
import threading
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[2]


class VigilanteErrores:
    """Acumula console.error, excepciones, peticiones fallidas y respuestas >= 400."""

    def __init__(self, page):
        self.errores = []
        page.on("console", self._consola)
        page.on("pageerror", lambda e: self.errores.append(f"pageerror: {e}"))
        page.on("requestfailed", lambda r: self.errores.append(f"requestfailed: {r.url} ({r.failure})"))
        page.on("response", self._respuesta)

    def _consola(self, mensaje):
        if mensaje.type == "error":
            self.errores.append(f"console.error: {mensaje.text}")

    def _respuesta(self, respuesta):
        if respuesta.status >= 400:
            self.errores.append(f"HTTP {respuesta.status}: {respuesta.url}")

    def comprobar(self):
        if self.errores:
            raise AssertionError("Errores en el navegador:\n  " + "\n  ".join(self.errores))


@contextmanager
def servidor_local():
    """Levanta tools/servidor.js en un puerto libre y entrega su URL."""
    proceso = subprocess.Popen(
        ["node", str(RAIZ / "tools" / "servidor.js"), "--port", "0"],
        cwd=RAIZ, stdout=subprocess.PIPE, text=True, encoding="utf-8",
    )
    try:
        lineas = queue.Queue()
        threading.Thread(target=lambda: lineas.put(proceso.stdout.readline()), daemon=True).start()
        url = lineas.get(timeout=15).strip()
        if not url.startswith("http"):
            raise RuntimeError(f"El servidor no imprimió su URL: {url!r}")
        yield url
    finally:
        proceso.kill()
        proceso.wait(timeout=10)
        proceso.stdout.close()


@contextmanager
def navegador(**opciones):
    """Chrome del sistema (no se descargan navegadores). `opciones` van a launch()."""
    with sync_playwright() as p:
        chrome = p.chromium.launch(channel="chrome", **opciones)
        try:
            yield chrome
        finally:
            chrome.close()


VENTANA = {"width": 1280, "height": 720}


def abrir_pelea(page, url, **parametros):
    """Abre la pelea en modo prueba y espera a que esté lista."""
    if not parametros:
        parametros = {"pelea": 1}  # sin parámetros el juego abre el título
    consulta = "&".join(f"{k}={v}" for k, v in {"prueba": 1, **parametros}.items())
    page.goto(f"{url}?{consulta}", wait_until="load")
    page.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)
    esperar_pelea(page)


def esperar_pelea(page):
    """Las entradas solo cuentan tras "Round N" y "Fight"."""
    esperar(page, "e.tick > 2 && e.round.fase === 'pelea'")


def estado(page):
    return page.evaluate("() => window.__rudos.estado()")


def esperar(page, condicion, timeout=8000):
    """Espera a que `condicion` (JS sobre el estado `e`, con a=P1 y b=P2) se cumpla y lo devuelve."""
    return page.wait_for_function(
        "() => { const e = window.__rudos.estado(); const [a, b] = e.luchadores;"
        f" return ({condicion}) ? e : null; }}",
        timeout=timeout,
    ).json_value()
