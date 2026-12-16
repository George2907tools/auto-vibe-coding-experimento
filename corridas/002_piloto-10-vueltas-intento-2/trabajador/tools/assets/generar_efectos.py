"""Genera el atlas de efectos y proyectiles (pixel art, transparente). Determinista. CC0.

Uso: .venv/Scripts/python.exe tools/assets/generar_efectos.py
Salida: assets/efectos/efectos.png, efectos.json y evidencia/M0/efectos.png
Cada cuadro mide 48x48; los proyectiles miran a la derecha.
"""
import json
import math
import random
import time
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
LADO = 48
C = 24
SEMILLA = 4107
TINTA = (24, 14, 36, 255)


def lienzo():
    img = Image.new("RGBA", (LADO, LADO), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def contorno(img, color=TINTA):
    """Borde oscuro de 1 px para que se lea sobre fondos claros."""
    alfa = img.getchannel("A").point(lambda a: 255 if a else 0)
    borde = ImageChops.subtract(alfa.filter(ImageFilter.MaxFilter(3)), alfa)
    salida = img.copy()
    salida.paste(color, (0, 0), borde)
    return salida


def estrella(d, cx, cy, puntas, r_ext, r_int, giro, color):
    pts = []
    for i in range(puntas * 2):
        r = r_ext if i % 2 == 0 else r_int
        a = giro + i * math.pi / puntas
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    d.polygon(pts, fill=color)


def rayos(d, n, r0, r1, giro, color, grosor):
    for i in range(n):
        a = giro + i * math.tau / n
        d.line([C + math.cos(a) * r0, C + math.sin(a) * r0,
                C + math.cos(a) * r1, C + math.sin(a) * r1], fill=color, width=grosor)


def impacto(i):
    img, d = lienzo()
    if i == 0:
        estrella(d, C, C, 6, 13, 6, 0.3, (255, 186, 50, 255))
        d.ellipse([C - 6, C - 6, C + 6, C + 6], fill=(255, 255, 240, 255))
    elif i == 1:
        estrella(d, C, C, 8, 22, 8, 0.0, (240, 90, 30, 255))
        estrella(d, C, C, 8, 17, 7, 0.0, (255, 204, 50, 255))
        estrella(d, C, C, 6, 10, 5, 0.5, (255, 255, 235, 255))
    elif i == 2:
        estrella(d, C, C, 8, 21, 11, 0.4, (255, 160, 40, 255))
        d.ellipse([C - 11, C - 11, C + 11, C + 11], fill=(0, 0, 0, 0))
        rayos(d, 8, 5, 10, 0.0, (255, 236, 140, 255), 2)
    else:
        rayos(d, 8, 15, 20, 0.4, (255, 170, 50, 255), 2)
        rayos(d, 8, 9, 11, 0.0, (255, 226, 130, 255), 2)
    return contorno(img)


def bloqueo(i):
    """Arco de escudo azulado: claramente distinto del estallido calido del impacto."""
    img, d = lienzo()
    r = (11, 17, 21)[i]
    grosor = (6, 5, 2)[i]
    d.arc([C - r - 6, C - r, C + r - 6, C + r], -68, 68, fill=(80, 190, 255, 255), width=grosor)
    d.arc([C - r - 6, C - r, C + r - 6, C + r], -45, 45, fill=(226, 250, 255, 255), width=max(1, grosor - 3))
    if i == 0:
        estrella(d, C + 4, C, 4, 10, 3, 0.0, (240, 252, 255, 255))
    else:
        for a in (-0.9, -0.3, 0.3, 0.9):
            x, y = C - 6 + math.cos(a) * (r + 3), C + math.sin(a) * (r + 3)
            d.line([x, y, x + math.cos(a) * (5 - i), y + math.sin(a) * (5 - i)],
                   fill=(170, 228, 255, 255), width=2)
    return contorno(img)


def polvo(i):
    """Nube a ras de suelo; la base queda en y=44."""
    img, d = lienzo()
    rng = random.Random(SEMILLA + 11)
    separacion = (6, 11, 15, 17)[i]
    radio = (6, 8, 7, 4)[i]
    alfa = (255, 235, 190, 130)[i]
    for lado in (-1, 1):
        for k, (dx, f) in enumerate(((0.25, 1.0), (0.75, 0.8), (1.15, 0.55))):
            r = max(2, round(radio * f))
            x = C + lado * round(separacion * dx) + rng.randint(-1, 1)
            y = 44 - r - (i * (2 - k) // 2)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(168, 146, 130, alfa))
            d.ellipse([x - r + 1, y - r, x + r - 2, y + r - 3], fill=(222, 204, 180, alfa))
    return contorno(img, (70, 52, 58, alfa))


def cobalto(i):
    """Cometa azul con estela."""
    img, d = lienzo()
    largo = (21, 17, 23)[i]
    ond = (-2, 0, 2)[i]
    cx = 32
    d.polygon([(cx, C - 11), (cx - largo - 6, C - 5 + ond), (cx - 12, C - 3), (cx - largo - 9, C + 1 - ond),
               (cx - 12, C + 4), (cx - largo - 4, C + 7 + ond), (cx, C + 11)], fill=(34, 84, 214, 255))
    d.polygon([(cx, C - 7), (cx - largo, C - 1 + ond // 2), (cx, C + 7)], fill=(60, 170, 250, 255))
    d.ellipse([cx - 11, C - 11, cx + 11, C + 11], fill=(52, 140, 244, 255))
    d.ellipse([cx - 6, C - 7, cx + 8, C + 7], fill=(140, 226, 255, 255))
    d.ellipse([cx - 1, C - 4, cx + 6, C + 3], fill=(255, 255, 255, 255))
    for x, y in (((8, 13), (14, 37)), ((4, 34), (16, 11)), ((11, 36), (5, 16)))[i]:
        d.rectangle([x, y, x + 1, y + 1], fill=(160, 230, 255, 255))
    return contorno(img)


def chispa(i):
    """Orbe electrico con arcos quebrados que cambian en cada cuadro."""
    img, d = lienzo()
    rng = random.Random(SEMILLA + i)
    d.ellipse([C - 10, C - 10, C + 10, C + 10], fill=(252, 196, 24, 255))
    d.ellipse([C - 7, C - 7, C + 7, C + 7], fill=(255, 240, 90, 255))
    d.ellipse([C - 3, C - 4, C + 4, C + 3], fill=(255, 255, 255, 255))
    for k in range(6):
        a = k * math.tau / 6 + i * 0.35
        pts = []
        for paso, r in enumerate((9, 14, 17, 21)):
            desv = rng.uniform(-0.3, 0.3) if 0 < paso < 3 else 0
            pts.append((C + math.cos(a + desv) * r, C + math.sin(a + desv) * r))
        d.line(pts, fill=(255, 232, 60, 255), width=2)
        d.line(pts[:2], fill=(255, 255, 220, 255), width=1)
    return contorno(img, (64, 34, 90, 255))


def obsidiano(i):
    """Esfera de eclipse: nucleo negro, corona violeta giratoria."""
    img, d = lienzo()
    giro = i * math.tau / 24
    estrella(d, C, C, 8, 22, 13, giro, (118, 58, 196, 255))
    estrella(d, C, C, 8, 17, 13, giro + math.pi / 8, (176, 112, 244, 255))
    d.ellipse([C - 13, C - 13, C + 13, C + 13], fill=(232, 204, 255, 255))
    d.ellipse([C - 12, C - 11, C + 9, C + 10], fill=(14, 8, 24, 255))
    a = i * math.tau / 3
    x, y = C - 1 + math.cos(a) * 6, C + math.sin(a) * 6
    d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(138, 74, 214, 255))
    return contorno(img)


def onda_tonelada(i):
    """Onda de choque baja que avanza a la derecha; la base queda en y=46."""
    img, d = lienzo()
    alto = (24, 30, 21)[i]
    base = 46
    d.polygon([(4, base), (14, base - alto // 3), (20, base - 7), (28, base - alto * 2 // 3), (32, base - 12),
               (41, base - alto), (45, base - alto // 2), (46, base)], fill=(196, 104, 44, 255))
    d.polygon([(14, base), (26, base - alto // 3), (31, base - 6), (40, base - alto * 2 // 3), (43, base)],
              fill=(246, 178, 74, 255))
    d.polygon([(30, base), (39, base - alto // 3), (43, base)], fill=(255, 236, 170, 255))
    rocas = (((8, 30), (22, 20), (34, 12)), ((5, 24), (18, 13), (30, 8)), ((3, 33), (13, 22), (27, 17)))[i]
    for k, (x, y) in enumerate(rocas):
        t = 3 - k % 2
        d.polygon([(x, y - t), (x + t, y), (x - 1, y + t), (x - t, y - 1)], fill=(150, 108, 92, 255))
    d.line([2, base, 46, base], fill=(120, 74, 60, 255), width=2)
    return contorno(img)


# nombre: (funcion, numero de cuadros, duraciones en ticks)
ANIMACIONES = {
    "impacto": (impacto, 4, (3, 4, 4, 4)),
    "bloqueo": (bloqueo, 3, (3, 4, 4)),
    "polvo": (polvo, 4, (4, 5, 5, 6)),
    "proyectil_cobalto": (cobalto, 3, (4, 4, 4)),
    "proyectil_chispa": (chispa, 3, (4, 4, 4)),
    "proyectil_obsidiano": (obsidiano, 3, (4, 4, 4)),
    "onda_tonelada": (onda_tonelada, 3, (4, 4, 4)),
}


def guardar(img, ruta):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    tmp = ruta.with_name(ruta.stem + ".tmp.png")
    img.save(tmp, optimize=True)
    for intento in range(3):
        try:
            tmp.replace(ruta)
            return
        except PermissionError:
            if intento == 2:
                raise
            time.sleep(0.5)


def main():
    columnas = max(n for _, n, _ in ANIMACIONES.values())
    atlas = Image.new("RGBA", (columnas * LADO, len(ANIMACIONES) * LADO), (0, 0, 0, 0))
    datos = {"animaciones": {}}
    escala, margen = 4, 230
    paso = LADO * escala + 8
    hoja = Image.new("RGB", (margen + columnas * paso, len(ANIMACIONES) * paso + 8), (28, 26, 40))
    d = ImageDraw.Draw(hoja)
    fuente = ImageFont.load_default(18)
    for fila, (nombre, (funcion, n, durs)) in enumerate(ANIMACIONES.items()):
        cuadros = []
        d.text((10, fila * paso + paso // 2 - 10), f"{nombre} ({n})", fill=(255, 255, 255), font=fuente)
        for i in range(n):
            img = funcion(i)
            assert img.getbbox(), f"cuadro vacio {nombre} {i}"
            x, y = i * LADO, fila * LADO
            atlas.paste(img, (x, y))
            cuadros.append({"x": x, "y": y, "w": LADO, "h": LADO, "dur": durs[i]})
            grande = img.resize((LADO * escala, LADO * escala), Image.NEAREST)
            hx, hy = margen + i * paso, fila * paso + 8
            d.rectangle([hx - 1, hy - 1, hx + LADO * escala, hy + LADO * escala], outline=(64, 60, 86))
            hoja.paste(grande, (hx, hy), grande)
        datos["animaciones"][nombre] = {"cuadros": cuadros}
    guardar(atlas, RAIZ / "assets" / "efectos" / "efectos.png")
    (RAIZ / "assets" / "efectos" / "efectos.json").write_text(
        json.dumps(datos, indent=1), encoding="utf-8", newline="\n")
    guardar(hoja, RAIZ / "evidencia" / "M0" / "efectos.png")
    print("atlas", atlas.size, "animaciones", len(datos["animaciones"]))


if __name__ == "__main__":
    main()
