"""Hojas de contactos (evidencia/M0/hoja-<id>.png) a partir de los atlas generados.

Uso: python tools/assets/hoja_contactos.py [id ...]
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
SPRITES = RAIZ / "assets" / "sprites"
SALIDA = RAIZ / "evidencia" / "M0"
ESCALA = 2
FONDO, CELDA, SUELO, TEXTO = (108, 118, 136), (124, 134, 152), (240, 200, 80), (255, 255, 255)
# cuadro representativo para la fila a tamano real (por defecto el 1)
REPRESENTATIVO = {"reposo": 0, "saltar": 2, "agacharse": 1, "especial": 2, "especial2": 2, "caer": 3}


def hoja(ident):
    info = json.loads((SPRITES / f"{ident}.json").read_text(encoding="utf-8"))
    atlas = Image.open(SPRITES / f"{ident}.png").convert("RGBA")
    w, h, ay = info["cuadro"]["w"], info["cuadro"]["h"], info["ancla"]["y"]
    anims = list(info["animaciones"].items())
    fuente = ImageFont.load_default(size=18)

    def recorte(c):
        return atlas.crop((c["x"], c["y"], c["x"] + w, c["y"] + h))

    # animaciones en dos columnas para que la hoja sea legible
    cw, ch, titulo = w * ESCALA, h * ESCALA, 24
    ancho_col = 6 * (cw + 4)
    mitad = (len(anims) + 1) // 2
    alto = mitad * (ch + titulo)
    rep = [a["cuadros"][min(len(a["cuadros"]) - 1, REPRESENTATIVO.get(n, 1))] for n, a in anims]
    ancho = 2 * ancho_col + 16
    por_fila = ancho // w
    filas_1x = (len(rep) + por_fila - 1) // por_fila
    im = Image.new("RGBA", (ancho, alto + titulo + filas_1x * h + 8), FONDO + (255,))
    d = ImageDraw.Draw(im)
    for k, (nombre, a) in enumerate(anims):
        x0 = 0 if k < mitad else ancho_col + 16
        y0 = (k % mitad) * (ch + titulo)
        d.text((x0 + 6, y0 + 2), f"{ident} / {nombre} ({len(a['cuadros'])})", TEXTO, font=fuente)
        for i, c in enumerate(a["cuadros"]):
            x, y = x0 + i * (cw + 4), y0 + titulo
            d.rectangle([x, y, x + cw - 1, y + ch - 1], fill=CELDA)
            d.line([x, y + (ay + 1) * ESCALA, x + cw - 1, y + (ay + 1) * ESCALA], fill=SUELO)
            im.alpha_composite(recorte(c).resize((cw, ch), Image.NEAREST), (x, y))
    d.text((6, alto + 2), "tamano real 1x (un cuadro por animacion, mismo orden)", TEXTO, font=fuente)
    for i, c in enumerate(rep):
        x, y = (i % por_fila) * w, alto + titulo + (i // por_fila) * h
        d.line([x, y + ay + 1, x + w - 1, y + ay + 1], fill=SUELO)
        im.alpha_composite(recorte(c), (x, y))
    SALIDA.mkdir(parents=True, exist_ok=True)
    destino = SALIDA / f"hoja-{ident}.png"
    im.convert("RGB").save(destino, optimize=True)
    print(destino, im.size)


if __name__ == "__main__":
    for identificador in sys.argv[1:] or sorted(p.stem for p in SPRITES.glob("*.json")):
        hoja(identificador)
