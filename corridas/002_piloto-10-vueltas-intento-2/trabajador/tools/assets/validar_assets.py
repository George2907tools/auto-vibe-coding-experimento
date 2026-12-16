"""Valida que los personajes se distingan por silueta y arma la evidencia visual de M0.

Uso: python tools/assets/validar_assets.py
Escribe en evidencia/M0/: siluetas.txt, siluetas.png y personajes-sobre-fondos.png.
Sale con codigo != 0 si algun par tiene IoU >= 0,80 o hay menos de 5 rangos de altura.
"""
import json
import sys
from itertools import combinations
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
ASSETS = RAIZ / "assets"
SALIDA = RAIZ / "evidencia" / "M0"
ORDEN = ["cobalto", "ventisca", "tonelada", "chispa", "ocote", "jaguara", "ferro", "obsidiano"]
IOU_MAXIMO = 0.80
RANGOS_MINIMOS = 5      # alturas que difieren mas de 3 px entre si
SUELO_FONDO = 320       # linea de suelo de los fondos (PLAN.md 3.3)


def reposo(ident):
    """Cuadro 0 de reposo (128x128, ya alineado por el ancla) y sus datos."""
    info = json.loads((ASSETS / "sprites" / f"{ident}.json").read_text(encoding="utf-8"))
    c = info["animaciones"]["reposo"]["cuadros"][0]
    w, h = info["cuadro"]["w"], info["cuadro"]["h"]
    atlas = Image.open(ASSETS / "sprites" / f"{ident}.png").convert("RGBA")
    return atlas.crop((c["x"], c["y"], c["x"] + w, c["y"] + h)), info


def mascara(imagen):
    return imagen.getchannel("A").point(lambda a: 255 if a else 0).convert("1")


def area(m):
    return m.convert("L").histogram()[255]


def iou(a, b):
    return area(ImageChops.logical_and(a, b)) / area(ImageChops.logical_or(a, b))


def rangos(alturas):
    n, ultimo = 0, None
    for h in sorted(alturas):
        if ultimo is None or h - ultimo > 3:
            n, ultimo = n + 1, h
    return n


def hoja_siluetas(cuadros, destino):
    im = Image.new("RGB", (128 * len(cuadros), 150), (235, 235, 235))
    d = ImageDraw.Draw(im)
    fuente = ImageFont.load_default(size=14)
    for i, (ident, (cuadro, info)) in enumerate(cuadros.items()):
        im.paste((0, 0, 0), (i * 128, 0), mascara(cuadro))
        d.text((i * 128 + 64, 135), f"{ident} {info['cuerpo']['alto']}px", (0, 0, 0), font=fuente, anchor="mm")
    d.line([0, info["ancla"]["y"] + 1, im.width, info["ancla"]["y"] + 1], fill=(200, 60, 60))
    im.save(destino, optimize=True)


def sobre_fondos(cuadros, destino):
    """Los 8 en reposo, a escala 1:1, sobre cada fondo; pies en y=320."""
    fondos = ["mercado", "azotea", "volcan", "eclipse"]
    titulo, ancho, alto = 22, 1024, 360
    im = Image.new("RGB", (ancho, (alto + titulo) * len(fondos)), (20, 20, 24))
    d = ImageDraw.Draw(im)
    fuente = ImageFont.load_default(size=15)
    for k, fondo in enumerate(fondos):
        franja = Image.open(ASSETS / "fondos" / f"{fondo}.png").convert("RGBA")
        for i, (cuadro, info) in enumerate(cuadros.values()):
            ax, ay = info["ancla"]["x"], info["ancla"]["y"]
            franja.alpha_composite(cuadro, (64 + i * 128 - ax, SUELO_FONDO - ay))
        y0 = k * (alto + titulo)
        d.text((8, y0 + 3), f"fondo: {fondo}  |  " + ", ".join(cuadros), (255, 255, 255), font=fuente)
        im.paste(franja.convert("RGB"), (0, y0 + titulo))
    im.save(destino, optimize=True)


def main():
    cuadros = {ident: reposo(ident) for ident in ORDEN}
    mascaras = {ident: mascara(c) for ident, (c, _) in cuadros.items()}
    alturas = {ident: info["cuerpo"]["alto"] for ident, (_, info) in cuadros.items()}
    pares = [(iou(mascaras[a], mascaras[b]), a, b) for a, b in combinations(ORDEN, 2)]
    maximo, ma, mb = max(pares)
    fallos = [f"{a} / {b}: IoU {v:.3f}" for v, a, b in pares if v >= IOU_MAXIMO]
    if rangos(alturas.values()) < RANGOS_MINIMOS:
        fallos.append(f"solo {rangos(alturas.values())} rangos de altura")

    lineas = ["Siluetas: IoU del cuadro 0 de reposo, alineado por el ancla (limite: < 0,80)", ""]
    lineas += [f"{a:<10} {b:<10} {v:.3f}" for v, a, b in pares]
    lineas += ["", f"Pares: {len(pares)}", f"Maximo: {maximo:.3f} ({ma} / {mb})", "", "Alturas en reposo (px):"]
    lineas += [f"  {ident:<10} {h}" for ident, h in alturas.items()]
    lineas += [f"Rangos de altura distintos (> 3 px): {rangos(alturas.values())}", "",
               "RESULTADO: " + ("FALLA\n  " + "\n  ".join(fallos) if fallos else "PASA")]
    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / "siluetas.txt").write_text("\n".join(lineas) + "\n", encoding="utf-8", newline="\n")
    hoja_siluetas(cuadros, SALIDA / "siluetas.png")
    sobre_fondos(cuadros, SALIDA / "personajes-sobre-fondos.png")
    print("\n".join(lineas))
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
