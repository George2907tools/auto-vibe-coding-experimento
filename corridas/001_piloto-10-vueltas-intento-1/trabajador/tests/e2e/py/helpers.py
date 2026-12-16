"""Utilidades reutilizables de navegador (Playwright para Python + Chrome del sistema).

Los scripts de esta carpeta se invocan desde las pruebas node:test (tests/e2e/*.test.js) y
devuelven un JSON por stdout con la ultima linea `RESULTADO_JSON: {...}`.
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright


def lanzar(p, headless=True, args=(), **extra):
    """Lanza Chrome del sistema (headless salvo que se pida ventana). Edge: BROWSER_CHANNEL=msedge."""
    return p.chromium.launch(
        channel=os.environ.get("BROWSER_CHANNEL", "chrome"),
        headless=headless,
        args=["--disable-background-timer-throttling", "--disable-renderer-backgrounding", *args],
        **extra,
    )


def colectar_errores(page, origen=""):
    """Registra console.error, pageerror, requestfailed y respuestas HTTP>=400 que empiecen por `origen`."""
    errores = []
    def consola(m):
        if m.type == "error":
            url = (m.location or {}).get("url", "")
            errores.append(f"console.error: {m.text}" + (f" [{url}]" if url else ""))

    page.on("console", consola)
    page.on("pageerror", lambda e: errores.append(f"pageerror: {e}"))
    page.on("requestfailed", lambda r: errores.append(
        f"requestfailed: {r.url} {(r.failure or '')}"))
    page.on("response", lambda r: errores.append(f"http {r.status}: {r.url}")
            if r.status >= 400 and r.url.startswith(origen) else None)
    return errores


def emitir(datos):
    print("RESULTADO_JSON: " + json.dumps(datos))
    sys.stdout.flush()
