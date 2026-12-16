"""Carga la pagina de prueba de audio (argv[1] = URL base): el navegador decodifica todos los WAV con
decodeAudioData. Devuelve lo decodificado junto con los errores de consola/red."""
import sys

from helpers import colectar_errores, emitir, lanzar
from playwright.sync_api import sync_playwright

url = sys.argv[1]
with sync_playwright() as p:
    browser = lanzar(p)
    try:
        page = browser.new_page()
        errores = colectar_errores(page, url)
        page.goto(url + "/tests/e2e/fixtures/audio.html", wait_until="load")
        page.wait_for_function("window.__AUDIO__ && window.__AUDIO__.listo", timeout=30000)
        audios = page.evaluate("window.__AUDIO__.audios")
    finally:
        browser.close()
emitir({"audios": audios, "errores": errores})
