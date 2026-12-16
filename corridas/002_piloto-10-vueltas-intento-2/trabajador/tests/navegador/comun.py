"""Utilidades compartidas por las pruebas de navegador.

Levanta el servidor de Node en un puerto libre, abre páginas con el Chrome del
sistema y falla ante cualquier error de consola, excepción o petición fallida.
"""

import contextlib
import os
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[2]
EVIDENCIA = RAIZ / "evidencia"


@contextlib.contextmanager
def servidor():
    """Arranca tools/servidor.js y entrega su URL base; siempre lo detiene."""
    proceso = subprocess.Popen(
        ["node", str(RAIZ / "tools" / "servidor.js")],
        cwd=RAIZ,
        env={**os.environ, "PORT": "0"},
        stdout=subprocess.PIPE,
        encoding="utf-8",
    )
    # Si no anuncia el puerto a tiempo, matarlo desbloquea la lectura.
    vigia = threading.Timer(15, proceso.kill)
    try:
        vigia.start()
        linea = proceso.stdout.readline().strip()
        vigia.cancel()
        if not linea.startswith("Servidor en "):
            raise RuntimeError(f"El servidor no arrancó: {linea!r}")
        yield linea.removeprefix("Servidor en ")
    finally:
        vigia.cancel()
        proceso.terminate()
        try:
            proceso.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proceso.kill()
            proceso.wait()
        proceso.stdout.close()


# Con ?veloz=N el reloj de los cuadros corre N veces más rápido: el bucle real da N
# pasos lógicos por cuadro (tope 5), sin saltarse ninguno. Solo acorta la espera.
RELOJ_VELOZ = """(() => {
    const k = Number(new URLSearchParams(location.search).get('veloz')) || 1;
    if (k === 1) return;
    const pedir = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => pedir((t) => f(t * k));
})()"""

@contextlib.contextmanager
def navegador_chrome(headless=True):
    with sync_playwright() as pw:
        navegador = pw.chromium.launch(channel="chrome", headless=headless)
        try:
            yield navegador
        finally:
            navegador.close()


@contextlib.contextmanager
def pagina_vigilada(headless=True, ancho=1000, alto=600, navegador=None):
    """Entrega (pagina, errores). La lista se llena con cada problema detectado.

    Con `navegador` abre ahí un contexto nuevo (aislado) en vez de arrancar otro Chrome.
    """
    propio = navegador_chrome(headless) if navegador is None else contextlib.nullcontext(navegador)
    with propio as chrome:
        contexto = chrome.new_context(viewport={"width": ancho, "height": alto})
        try:
            pagina = contexto.new_page()
            pagina.add_init_script(RELOJ_VELOZ)
            errores = []
            pagina.on(
                "console",
                lambda m: m.type == "error" and errores.append(f"console.error: {m.text}"),
            )
            pagina.on("pageerror", lambda e: errores.append(f"pageerror: {e}"))
            pagina.on(
                "requestfailed",
                lambda r: errores.append(f"requestfailed: {r.url} ({r.failure})"),
            )
            pagina.on(
                "response",
                lambda r: r.status >= 400 and errores.append(f"HTTP {r.status}: {r.url}"),
            )
            yield pagina, errores
        finally:
            contexto.close()


def estado_canvas(pagina):
    """Cuenta colores distintos y píxeles opacos del primer canvas (None si no hay)."""
    return pagina.evaluate(
        """() => {
            const lienzo = document.querySelector('canvas');
            if (!lienzo) return null;
            const datos = lienzo.getContext('2d')
                .getImageData(0, 0, lienzo.width, lienzo.height).data;
            const colores = new Set();
            let opacos = 0;
            for (let i = 0; i < datos.length; i += 4) {
                if (datos[i + 3] === 0) continue;
                opacos++;
                colores.add((datos[i] << 16) | (datos[i + 1] << 8) | datos[i + 2]);
            }
            return { colores: colores.size, opacos };
        }"""
    )


def comprobar_humo(url, captura=None, navegador=None):
    """Abre la URL y lanza AssertionError si no dibuja o si hubo algún error."""
    with pagina_vigilada(navegador=navegador) as (pagina, errores):
        pagina.goto(url, wait_until="load", timeout=15000)
        pagina.wait_for_load_state("networkidle", timeout=15000)
        # Chrome headless puede tardar ~1 s en entregar cuadros al arrancar (BUG-006):
        # una espera fija no garantiza que la página haya podido dibujar.
        pagina.evaluate(
            """() => new Promise((fin) => {
                let faltan = 10;
                const contar = () => (--faltan ? requestAnimationFrame(contar) : fin());
                requestAnimationFrame(contar);
            })"""
        )
        pagina.wait_for_timeout(250)
        estado = estado_canvas(pagina)
        if captura:
            captura.parent.mkdir(parents=True, exist_ok=True)
            pagina.screenshot(path=str(captura))

        problemas = list(errores)
        if estado is None:
            problemas.append("canvas: no existe")
        elif estado["opacos"] == 0 or estado["colores"] < 2:
            problemas.append(f"canvas: sin dibujo ({estado})")
        if problemas:
            raise AssertionError(f"Humo fallido en {url}:\n  " + "\n  ".join(problemas))
