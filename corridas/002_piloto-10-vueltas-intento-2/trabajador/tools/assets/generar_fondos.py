"""Genera los 4 fondos de escenario (1024x360) en pixel art. Determinista. CC0.

Uso: .venv/Scripts/python.exe tools/assets/generar_fondos.py
Salida: assets/fondos/<id>.png y evidencia/M0/fondos.png
"""
import math
import random
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
ANCHO, ALTO, SUELO = 1024, 360, 320
SEMILLA = 1207

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

# Fuente propia 5x7 solo con las letras de los letreros permitidos.
GLIFOS = {
    "A": "01110 10001 10001 11111 10001 10001 10001",
    "B": "11110 10001 10001 11110 10001 10001 11110",
    "C": "01110 10001 10000 10000 10000 10001 01110",
    "D": "11110 10001 10001 10001 10001 10001 11110",
    "E": "11111 10000 10000 11110 10000 10000 11111",
    "F": "11111 10000 10000 11110 10000 10000 10000",
    "H": "10001 10001 10001 11111 10001 10001 10001",
    "I": "11111 00100 00100 00100 00100 00100 11111",
    "L": "10000 10000 10000 10000 10000 10000 11111",
    "M": "10001 11011 10101 10101 10001 10001 10001",
    "O": "01110 10001 10001 10001 10001 10001 01110",
    "P": "11110 10001 10001 11110 10000 10000 10000",
    "R": "11110 10001 10001 11110 10100 10010 10001",
    "S": "01111 10000 10000 01110 00001 00001 11110",
    "T": "11111 00100 00100 00100 00100 00100 00100",
    "U": "10001 10001 10001 10001 10001 10001 01110",
}


def mezcla(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def ancho_texto(texto, escala):
    return (len(texto) * 6 - 1) * escala


def texto(d, x, y, cadena, color, escala, sombra=None):
    """(x, y) es la esquina de la linea base superior; la tilde de É va encima."""
    if sombra:
        texto(d, x + escala, y + escala, cadena, sombra, escala)
    for i, letra in enumerate(cadena):
        cx = x + i * 6 * escala
        filas = GLIFOS["E" if letra == "É" else letra].split()
        for f, fila in enumerate(filas):
            for c, bit in enumerate(fila):
                if bit == "1":
                    d.rectangle([cx + c * escala, y + f * escala,
                                 cx + (c + 1) * escala - 1, y + (f + 1) * escala - 1], fill=color)
        if letra == "É":
            for c, f in ((2, -2), (3, -3)):
                d.rectangle([cx + c * escala, y + f * escala,
                             cx + (c + 1) * escala - 1, y + (f + 1) * escala - 1], fill=color)


def degradado(img, y0, y1, colores):
    """Cielo por bandas con tramado ordenado entre colores."""
    px = img.load()
    n = len(colores) - 1
    for y in range(y0, y1):
        pos = (y - y0) / max(1, y1 - y0 - 1) * n
        i = min(int(pos), n - 1)
        frac = pos - i
        # banda plana con una franja estrecha de tramado
        frac = min(1.0, max(0.0, (frac - 0.5) * 2.2 + 0.5))
        for x in range(ANCHO):
            umbral = (BAYER[y % 4][x % 4] + 0.5) / 16
            px[x, y] = colores[i + 1] if frac > umbral else colores[i]


def halo(img, cx, cy, r_int, r_ext, color, fuerza=0.8):
    """Resplandor tramado alrededor de un astro o foco."""
    px = img.load()
    for y in range(max(0, cy - r_ext), min(ALTO, cy + r_ext)):
        for x in range(max(0, cx - r_ext), min(ANCHO, cx + r_ext)):
            dist = math.hypot(x - cx, y - cy)
            if r_int <= dist < r_ext:
                t = (1 - (dist - r_int) / (r_ext - r_int)) ** 1.6 * fuerza
                t = math.floor(t * 8 + BAYER[y % 4][x % 4] / 16) / 8
                if t > 0:
                    px[x, y] = mezcla(px[x, y], color, min(1, t))


def cresta(rng, x0, x1, base, amp, paso):
    pts = [(x, base + rng.randint(-amp, amp)) for x in range(x0, x1 + paso, paso)]
    return pts


def relieve(d, pts, fondo, color):
    d.polygon(pts + [(pts[-1][0], fondo), (pts[0][0], fondo)], fill=color)


# ---------------------------------------------------------------- MERCADO

def puesto(d, rng, x, ancho, toldo_a, toldo_b, letrero, carga):
    """Puesto con toldo a rayas, letrero alto y mostrador (colores apagados abajo)."""
    madera, madera_o = (112, 68, 70), (80, 47, 58)
    # interior en sombra
    d.rectangle([x + 8, 222, x + ancho - 8, 319], fill=(84, 52, 72))
    for yy in (246, 266):
        d.rectangle([x + 14, yy, x + ancho - 14, yy + 2], fill=(98, 62, 78))
        for bx in range(x + 18, x + ancho - 30, 22):
            d.rectangle([bx, yy - 10 - rng.randint(0, 3), bx + 15, yy - 1], fill=(96, 62, 76))
    # postes
    for px_ in (x + 4, x + ancho - 10):
        d.rectangle([px_, 214, px_ + 5, 319], fill=madera_o)
        d.line([px_ + 1, 214, px_ + 1, 319], fill=madera)
    # toldo
    n = ancho // 20
    paso = ancho / n
    for i in range(n):
        a, b = x + round(i * paso), x + round((i + 1) * paso)
        col = toldo_a if i % 2 == 0 else toldo_b
        d.polygon([(a + 6 - 12 * i / n, 196), (b + 6 - 12 * (i + 1) / n, 196), (b, 216), (a, 216)], fill=col)
        d.pieslice([a, 208, b - 1, 224], 0, 180, fill=mezcla(col, (70, 35, 60), 0.18))
    d.line([x + 6, 196, x + ancho - 6, 196], fill=(255, 214, 160))
    # letrero sobre el toldo
    w = ancho_texto(letrero, 3) + 20
    lx = x + (ancho - w) // 2
    for px_ in (lx + 10, lx + w - 14):
        d.rectangle([px_, 186, px_ + 3, 197], fill=madera_o)
    d.rectangle([lx, 158, lx + w, 188], fill=(58, 30, 46))
    d.rectangle([lx + 3, 161, lx + w - 3, 185], fill=(238, 214, 166))
    texto(d, lx + 10, 163 + 0, letrero, (92, 32, 46), 3)
    # mostrador con cajas
    d.rectangle([x, 284, x + ancho, 319], fill=madera)
    d.rectangle([x, 284, x + ancho, 288], fill=(150, 94, 78))
    for bx in range(x + 12, x + ancho - 4, 14):
        d.line([bx, 290, bx, 319], fill=madera_o)
    for bx in range(x + 14, x + ancho - 30, 34):
        d.rectangle([bx, 272, bx + 27, 284], fill=(104, 66, 68))
        for k in range(6):
            cx = bx + 3 + k * 4
            if carga == "fruta":
                col = rng.choice([(170, 84, 66), (176, 130, 70), (120, 124, 72)])
                d.ellipse([cx - 2, 267 + (k % 2) * 2, cx + 3, 272 + (k % 2) * 2], fill=col)
            else:
                d.polygon([(cx - 3, 271), (cx + 2, 268 + k % 2), (cx + 5, 271), (cx + 2, 274)], fill=(132, 128, 150))


def mercado():
    rng = random.Random(SEMILLA)
    img = Image.new("RGB", (ANCHO, ALTO))
    degradado(img, 0, 236, [(64, 44, 104), (122, 62, 122), (190, 82, 112), (236, 116, 88),
                            (250, 162, 90), (255, 206, 120)])
    d = ImageDraw.Draw(img)
    halo(img, 512, 205, 38, 130, (255, 226, 150))
    d.ellipse([474, 167, 550, 243], fill=(255, 232, 160))
    d.ellipse([482, 175, 542, 235], fill=(255, 245, 196))
    # nubes alargadas
    for _ in range(16):
        x, y, w = rng.randint(-40, 980), rng.randint(30, 150), rng.randint(60, 180)
        col = mezcla((120, 62, 122), (246, 140, 100), y / 170)
        d.rectangle([x, y, x + w, y + 4], fill=col)
        d.rectangle([x + w // 6, y - 4, x + w * 2 // 3, y], fill=col)
        d.line([x + 4, y + 5, x + w - 8, y + 5], fill=mezcla(col, (255, 196, 130), 0.55))
    # cerros lejanos
    relieve(d, cresta(rng, 0, 330, 214, 12, 30) + [(380, 236)], 236, (150, 80, 116))
    relieve(d, [(650, 236)] + cresta(rng, 700, 1024, 210, 14, 36), 236, (150, 80, 116))
    # mar
    degradado(img, 236, 320, [(206, 112, 108), (140, 82, 122), (86, 62, 112)])
    for _ in range(420):
        y = rng.randint(238, 318)
        x = rng.randint(0, 1000)
        w = rng.randint(6, 10 + (y - 236) // 3)
        cerca = abs(x + w / 2 - 512) < 30 + (y - 236) * 0.7
        col = (250, 188, 122) if cerca else mezcla((214, 126, 118), (112, 76, 128), (y - 236) / 82)
        d.line([x, y, x + w, y], fill=col)
    # barco lejano
    d.polygon([(585, 232), (668, 232), (656, 244), (596, 244)], fill=(96, 52, 94))
    d.rectangle([622, 218, 648, 232], fill=(96, 52, 94))
    d.rectangle([636, 206, 642, 218], fill=(96, 52, 94))
    # gruas del puerto
    for gx, alto, lado in ((70, 118, 1), (356, 138, 1), (952, 108, -1)):
        col = (98, 52, 96)
        top = 236 - alto
        for off in (0, 18):
            d.line([gx + off, top, gx + off + (off - 9) // 2, 236], fill=col, width=3)
        for y in range(top + 4, 228, 16):
            d.line([gx, y, gx + 18, y + 14], fill=col)
            d.line([gx + 18, y, gx, y + 14], fill=col)
        punta = gx + 9 + lado * 96
        d.line([gx + 9 - lado * 30, top + 2, punta, top + 2], fill=col, width=4)
        d.line([gx + 9, top - 22, punta, top], fill=col)
        d.line([gx + 9, top - 22, gx + 9 - lado * 30, top], fill=col)
        d.line([gx + 9, top - 22, gx + 9, top], fill=col, width=3)
        d.line([punta - lado * 12, top + 2, punta - lado * 12, top + 40], fill=col)
        d.rectangle([punta - lado * 12 - 7, top + 40, punta - lado * 12 + 7, top + 50], fill=col)
    # gaviotas
    for gx, gy, s in ((250, 66, 9), (278, 84, 6), (604, 58, 7), (636, 74, 5), (850, 92, 8), (170, 118, 5)):
        for col, dy in (((74, 36, 74), 1), ((255, 232, 214), 0)):
            d.line([gx - s, gy + 2 + dy, gx - s // 2, gy - 2 + dy, gx, gy + 2 + dy,
                    gx + s // 2, gy - 2 + dy, gx + s, gy + 2 + dy], fill=col, width=2)
    # puestos
    puesto(d, rng, 92, 214, (178, 76, 82), (222, 184, 148), "FRUTA", "fruta")
    puesto(d, rng, 712, 226, (66, 106, 128), (222, 184, 148), "PESCADO", "pescado")
    # poste con letrero MUELLE
    d.rectangle([396, 150, 403, 319], fill=(84, 48, 62))
    d.line([397, 150, 397, 319], fill=(150, 94, 84))
    d.rectangle([355, 150, 447, 178], fill=(52, 40, 70))
    d.rectangle([358, 153, 444, 175], fill=(70, 100, 118))
    texto(d, 401 - ancho_texto("MUELLE", 2) // 2, 157, "MUELLE", (250, 232, 190), 2)
    # bolardos, barriles y cuerda (bajos y apagados)
    for bx in (30, 340, 472, 556, 668, 980):
        d.rectangle([bx, 298, bx + 14, 319], fill=(74, 48, 72))
        d.rectangle([bx - 2, 295, bx + 16, 300], fill=(104, 68, 88))
    for a, b in ((44, 92), (486, 556), (570, 668)):
        d.arc([a, 286, b, 312], 0, 180, fill=(120, 82, 86), width=2)
    # muelle de tablas
    d.rectangle([0, SUELO, ANCHO, ALTO], fill=(140, 88, 70))
    d.rectangle([0, SUELO, ANCHO, SUELO + 2], fill=(255, 204, 142))
    d.rectangle([0, SUELO + 3, ANCHO, SUELO + 5], fill=(92, 52, 56))
    for i, y in enumerate((326, 336, 348)):
        d.line([0, y + 8, ANCHO, y + 8], fill=(88, 50, 52), width=2)
        for x in range((i * 67) % 140, ANCHO, 140):
            d.line([x, y, x + (x - 512) // 40, y + 8], fill=(88, 50, 52), width=2)
    for _ in range(260):
        x, y = rng.randint(0, 1010), rng.randint(328, 357)
        d.line([x, y, x + rng.randint(4, 14), y], fill=rng.choice([(158, 102, 78), (122, 74, 64)]))
    return img


# ---------------------------------------------------------------- AZOTEA

def edificios(d, rng, base, alto_min, alto_max, color, ventana, prob, paso_v):
    x = -10
    while x < ANCHO:
        w = rng.randint(44, 100)
        h = rng.randint(alto_min, alto_max)
        d.rectangle([x, base - h, x + w, base], fill=color)
        if rng.random() < 0.4:
            d.rectangle([x + w // 3, base - h - 10, x + w * 2 // 3, base - h], fill=color)
        for vy in range(base - h + 8, base - 8, paso_v):
            for vx in range(x + 6, x + w - 8, 11):
                if rng.random() < prob:
                    d.rectangle([vx, vy, vx + 3, vy + 5], fill=rng.choice(ventana))
        x += w + rng.randint(-4, 8)


def letrero_neon(img, x, y, cadena, color, escala):
    w = ancho_texto(cadena, escala) + 6 * escala
    h = 13 * escala
    halo(img, x + w // 2, y + h // 2, 0, int(w * 0.75), color, 0.34)
    d = ImageDraw.Draw(img)
    d.rectangle([x, y, x + w, y + h], fill=(22, 12, 40))
    d.rectangle([x + 2, y + 2, x + w - 2, y + h - 2], outline=color, width=2)
    tx, ty = x + 3 * escala, y + 4 * escala
    texto(d, tx + 1, ty + 1, cadena, mezcla(color, (22, 12, 40), 0.5), escala)
    texto(d, tx, ty, cadena, mezcla(color, (255, 255, 255), 0.45), escala)


def tinaco(d, x, base, w, h):
    top = base - h
    for px_ in (x + 4, x + w - 8):
        d.rectangle([px_, base - 16, px_ + 3, base], fill=(30, 26, 58))
    d.line([x + 6, base - 14, x + w - 6, base - 2], fill=(30, 26, 58), width=2)
    d.rectangle([x, top + 8, x + w, base - 16], fill=(46, 44, 84))
    d.ellipse([x, top, x + w, top + 16], fill=(66, 64, 110))
    for yy in range(top + 18, base - 20, 10):
        d.line([x, yy, x + w, yy], fill=(36, 34, 70))
    d.line([x + w - 3, top + 9, x + w - 3, base - 18], fill=(130, 70, 140), width=2)


def azotea():
    rng = random.Random(SEMILLA + 1)
    img = Image.new("RGB", (ANCHO, ALTO))
    degradado(img, 0, 300, [(8, 8, 30), (16, 16, 52), (34, 26, 80), (72, 38, 104), (120, 52, 118)])
    d = ImageDraw.Draw(img)
    for _ in range(190):
        x, y = rng.randint(0, 1023), rng.randint(0, 150)
        d.point((x, y), fill=rng.choice([(200, 210, 255), (130, 140, 200), (90, 96, 160)]))
    halo(img, 842, 66, 26, 70, (110, 130, 210), 0.6)
    d.ellipse([816, 40, 868, 92], fill=(226, 232, 255))
    for cx, cy, r in ((830, 58, 6), (851, 74, 4), (846, 54, 3)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(190, 200, 236))
    edificios(d, rng, 300, 90, 170, (40, 30, 82), [(96, 90, 160), (132, 92, 150)], 0.22, 12)
    edificios(d, rng, 310, 50, 122, (26, 22, 62), [(190, 150, 100), (90, 160, 180)], 0.13, 14)
    d = ImageDraw.Draw(img)
    # torre del hotel con letrero vertical en bloque
    d.rectangle([452, 96, 578, 320], fill=(30, 24, 68))
    d.rectangle([448, 92, 582, 100], fill=(58, 46, 104))
    for vy in range(160, 260, 20):
        for vx in range(464, 560, 22):
            d.rectangle([vx, vy, vx + 10, vy + 10], fill=(88, 74, 110) if rng.random() < 0.3 else (20, 16, 48))
    letrero_neon(img, 464, 110, "HOTEL", (255, 70, 180), 3)
    # edificios laterales que sostienen los letreros
    d = ImageDraw.Draw(img)
    d.rectangle([108, 150, 278, 320], fill=(34, 26, 70))
    d.rectangle([104, 146, 282, 154], fill=(64, 46, 108))
    d.rectangle([724, 140, 944, 320], fill=(34, 26, 70))
    d.rectangle([720, 136, 948, 144], fill=(64, 46, 108))
    for x0, x1 in ((120, 266), (738, 930)):
        for vy in range(216, 276, 24):
            for vx in range(x0, x1 - 8, 28):
                d.rectangle([vx, vy, vx + 14, vy + 12], fill=(74, 70, 108) if rng.random() < 0.25 else (22, 18, 52))
    letrero_neon(img, 142, 160, "CAFÉ", (40, 230, 240), 4)
    letrero_neon(img, 752, 154, "ABIERTO", (255, 190, 60), 4)
    d = ImageDraw.Draw(img)
    # tinacos y antenas
    tinaco(d, 24, 320, 62, 118)
    tinaco(d, 966, 320, 50, 104)
    tinaco(d, 638, 320, 56, 100)
    for ax, ay in ((124, 146), (300, 200), (560, 92), (930, 136)):
        d.line([ax, ay, ax, ay - 46], fill=(96, 80, 140), width=2)
        for k, w in ((40, 12), (32, 9), (24, 6)):
            d.line([ax - w, ay - k, ax + w, ay - k], fill=(96, 80, 140))
        d.rectangle([ax - 1, ay - 50, ax + 2, ay - 47], fill=(255, 80, 90))
    # cable con foquitos (por encima del area de combate)
    pts = [(x, 118 + int(26 * math.sin(math.pi * ((x - 282) % 170) / 170))) for x in range(282, 453, 4)]
    d.line(pts, fill=(70, 56, 110))
    for x, y in pts[3::6]:
        d.rectangle([x - 1, y + 1, x + 2, y + 4], fill=(240, 200, 130))
    # pretil de ladrillo, apagado
    d.rectangle([0, 286, ANCHO, 319], fill=(50, 36, 74))
    d.rectangle([0, 282, ANCHO, 288], fill=(84, 62, 112))
    for i, y in enumerate(range(289, 318, 8)):
        d.line([0, y + 7, ANCHO, y + 7], fill=(38, 28, 62))
        for x in range(i % 2 * 12, ANCHO, 24):
            d.line([x, y, x, y + 6], fill=(38, 28, 62))
    # piso con reflejos de neon
    d.rectangle([0, SUELO, ANCHO, ALTO], fill=(44, 44, 78))
    d.rectangle([0, SUELO, ANCHO, SUELO + 2], fill=(120, 236, 240))
    d.rectangle([0, SUELO + 3, ANCHO, SUELO + 5], fill=(24, 22, 50))
    for y in (334, 347):
        d.line([0, y, ANCHO, y], fill=(28, 28, 58))
    for x in range(-60, ANCHO + 80, 72):
        d.line([x, SUELO + 6, x + (x - 512) // 9, ALTO], fill=(28, 28, 58))
    for cx, col in ((193, (50, 190, 210)), (515, (210, 66, 160)), (835, (216, 160, 70))):
        for y in range(327, 359, 4):
            for _ in range(5):
                x = cx + rng.randint(-60, 52)
                d.line([x, y, x + rng.randint(5, 18), y], fill=mezcla((44, 44, 78), col, 0.55))
    return img


# ---------------------------------------------------------------- VOLCAN

def columna(d, rng, x, base, top, w, rota=True):
    piedra, luz, sombra = (62, 40, 46), (124, 66, 52), (42, 26, 36)
    d.rectangle([x, top, x + w, base], fill=piedra)
    d.rectangle([x + w - 6, top, x + w, base], fill=sombra)
    d.rectangle([x, top, x + 3, base], fill=luz)
    for y in range(top + 20, base, 24):
        d.line([x, y, x + w, y], fill=sombra, width=2)
    if rota:
        d.polygon([(x, top), (x + w // 4, top - 12), (x + w // 2, top - 3), (x + w * 3 // 4, top - 16), (x + w, top)],
                  fill=piedra)
    else:
        d.rectangle([x - 6, top - 10, x + w + 6, top], fill=piedra)
        d.line([x - 6, top - 10, x + w + 6, top - 10], fill=luz, width=2)
    d.rectangle([x - 5, base - 10, x + w + 5, base], fill=sombra)
    for _ in range(14):
        px_, py = x + rng.randint(5, w - 9), rng.randint(top + 2, base - 14)
        d.rectangle([px_, py, px_ + 3, py + 2], fill=sombra)


def volcan():
    rng = random.Random(SEMILLA + 2)
    img = Image.new("RGB", (ANCHO, ALTO))
    degradado(img, 0, 260, [(22, 8, 16), (48, 12, 24), (92, 22, 28), (148, 40, 30), (196, 74, 34)])
    halo(img, 512, 72, 10, 170, (240, 120, 40), 0.65)
    d = ImageDraw.Draw(img)
    # columna de humo
    for i in range(70):
        t = i / 70
        cx = 512 + int(t * t * 260) + rng.randint(-22, 22)
        cy = int(72 - t * 70) + rng.randint(-10, 10)
        r = int(13 + t * 30) + rng.randint(-4, 6)
        d.ellipse([cx - r, cy - r * 3 // 4, cx + r, cy + r * 3 // 4], fill=mezcla((92, 40, 40), (40, 18, 28), t))
        d.arc([cx - r, cy - r * 3 // 4, cx + r, cy + r * 3 // 4], 40, 140, fill=mezcla((170, 70, 40), (64, 26, 34), t))
    # cordillera lejana
    relieve(d, cresta(rng, 0, 1024, 208, 18, 46), 290, (86, 30, 38))
    # cono
    cono = [(222, 290), (300, 232), (356, 206), (420, 146), (470, 84), (486, 78), (500, 90), (522, 82),
            (540, 90), (556, 80), (612, 156), (668, 204), (730, 236), (806, 290)]
    d.polygon(cono, fill=(48, 22, 34))
    d.polygon([(556, 80), (612, 156), (668, 204), (730, 236), (806, 290), (600, 290), (560, 180)], fill=(36, 16, 30))
    d.line(cono[1:-1], fill=(128, 50, 40), width=2)
    d.polygon([(478, 82), (500, 94), (522, 86), (546, 90), (536, 80), (492, 78)], fill=(255, 190, 70))
    for x0, y0, deriva, largo, grosor in ((494, 92, -1.0, 180, 7), (530, 90, 0.55, 165, 6), (514, 92, 0.05, 110, 4)):
        x, pts = x0, []
        for y in range(y0, y0 + largo, 9):
            pts.append((x, y))
            x += int(deriva * 7) + rng.randint(-5, 5)
        d.line(pts, fill=(176, 56, 30), width=grosor + 3)
        d.line(pts, fill=(246, 122, 38), width=grosor)
        d.line(pts[:len(pts) * 2 // 3], fill=(255, 196, 84), width=max(2, grosor // 3))
    # crestas medias
    relieve(d, cresta(rng, 0, 1024, 254, 10, 34), 300, (62, 24, 34))
    # rio de lava (apagado, detras de las ruinas)
    degradado(img, 268, 296, [(196, 78, 34), (160, 52, 32), (116, 34, 34)])
    d = ImageDraw.Draw(img)
    for _ in range(190):
        x, y = rng.randint(0, 1000), rng.randint(270, 294)
        d.line([x, y, x + rng.randint(5, 20), y], fill=rng.choice([(214, 100, 40), (104, 30, 34), (132, 40, 32)]))
    d.line([0, 267, ANCHO, 267], fill=(226, 124, 52), width=2)
    # escalinata del templo, a la izquierda
    for i in range(5):
        x0, x1, y = 40 + i * 20, 300 - i * 20, 296 - i * 18
        d.rectangle([x0, y - 18, x1, y], fill=(58, 34, 44))
        d.line([x0, y - 18, x1, y - 18], fill=(120, 62, 50), width=2)
        for bx in range(x0 + 14 + (i % 2) * 12, x1 - 6, 30):
            d.line([bx, y - 15, bx, y], fill=(42, 24, 36))
    d.rectangle([128, 176, 212, 206], fill=(52, 30, 42))
    d.polygon([(116, 176), (140, 154), (200, 154), (224, 176)], fill=(66, 38, 46))
    d.line([(116, 176), (140, 154), (200, 154), (224, 176)], fill=(128, 66, 50), width=2)
    d.rectangle([156, 184, 184, 206], fill=(150, 62, 34))
    d.rectangle([162, 190, 178, 206], fill=(206, 104, 40))
    # columnas del primer plano, a ambos lados
    columna(d, rng, 4, 319, 96, 40, rota=False)
    columna(d, rng, 322, 319, 272, 30)  # tocones bajos: nada con talla de luchador
    columna(d, rng, 700, 319, 278, 34)
    columna(d, rng, 820, 319, 112, 42, rota=False)
    columna(d, rng, 956, 319, 112, 42, rota=False)
    d.rectangle([806, 86, 1012, 104], fill=(62, 40, 46))
    d.line([806, 86, 1012, 86], fill=(128, 66, 52), width=2)
    for x in range(824, 996, 34):
        d.rectangle([x, 91, x + 14, 98], outline=(42, 26, 36), width=2)
    # borde de roca antes del suelo
    d.rectangle([0, 296, ANCHO, 319], fill=(46, 28, 40))
    d.line([0, 296, ANCHO, 296], fill=(110, 52, 46), width=2)
    for x in range(0, ANCHO, 46):
        d.line([x, 298, x + rng.randint(-6, 6), 319], fill=(32, 18, 30), width=2)
    # brasas
    for _ in range(120):
        x, y = rng.randint(0, 1022), rng.randint(30, 200)
        d.rectangle([x, y, x + 1, y + 1], fill=rng.choice([(255, 170, 70), (214, 90, 40), (150, 60, 40)]))
    # losas
    d.rectangle([0, SUELO, ANCHO, ALTO], fill=(86, 62, 64))
    d.rectangle([0, SUELO, ANCHO, SUELO + 2], fill=(236, 166, 108))
    d.rectangle([0, SUELO + 3, ANCHO, SUELO + 5], fill=(46, 28, 40))
    d.line([0, 340, ANCHO, 340], fill=(46, 30, 40), width=2)
    for y0, y1, desfase in ((326, 340, 0), (342, 360, 48)):
        for x in range(desfase - 96, ANCHO + 96, 96):
            d.line([x, y0, x + (x - 512) // 22, y1], fill=(46, 30, 40), width=2)
    for _ in range(420):
        x, y = rng.randint(0, 1020), rng.randint(327, 357)
        d.rectangle([x, y, x + rng.randint(1, 4), y + 1], fill=rng.choice([(104, 78, 76), (68, 46, 54)]))
    for _ in range(12):
        x, y = rng.randint(10, 990), rng.randint(328, 350)
        pts = [(x, y)]
        for _ in range(3):
            x += rng.randint(6, 14)
            y += rng.randint(-3, 6)
            pts.append((x, y))
        d.line(pts, fill=(214, 92, 36))
    return img


# ---------------------------------------------------------------- ECLIPSE

def curva(x):
    """Desplazamiento vertical de las gradas: el coliseo se curva hacia el espectador."""
    return -int(((x - 512) / 512) ** 2 * 34)


def muro_arcos(d, rng, base, alto, paso, muro, hueco, borde, alturas):
    for i, x in enumerate(range(-10, ANCHO, paso)):
        cx = x + paso // 2
        y1 = base + curva(cx)
        h = int(alto * alturas(i, cx))
        if h <= 8:
            continue
        y0 = y1 - h
        d.rectangle([x, y0, x + paso, y1], fill=muro)
        d.rectangle([x, y0, x + paso, y0 + 4], fill=borde)
        a = paso // 2 - 9
        if h >= alto * 0.85:
            d.pieslice([cx - a, y0 + 12, cx + a, y0 + 12 + 2 * a], 180, 360, fill=hueco)
            d.rectangle([cx - a, y0 + 12 + a, cx + a, y1 - 6], fill=hueco)
            d.arc([cx - a - 3, y0 + 9, cx + a + 3, y0 + 15 + 2 * a], 180, 360, fill=borde, width=2)
        else:
            d.polygon([(x, y0), (x + paso // 4, y0 - rng.randint(5, 14)), (x + paso // 2, y0 - 2),
                       (x + paso * 3 // 4, y0 - rng.randint(3, 10)), (x + paso, y0)], fill=muro)
        # pilastra entre arcos y grietas
        d.rectangle([x, y0 + 5, x + 5, y1], fill=mezcla(muro, borde, 0.35))
        d.rectangle([x + 6, y0 + 5, x + 7, y1], fill=hueco)
        d.rectangle([x - 2, y0 + 5, x + 9, y0 + 8], fill=borde)
        gx, gy = x + rng.randint(10, 18), y0 + rng.randint(6, 18)
        d.line([gx, gy, gx + 5, gy + 7, gx + 2, gy + 14, gx + 7, gy + 22], fill=hueco)


def eclipse():
    rng = random.Random(SEMILLA + 3)
    img = Image.new("RGB", (ANCHO, ALTO))
    degradado(img, 0, 280, [(4, 6, 14), (8, 16, 30), (14, 34, 50), (26, 62, 72), (60, 104, 100)])
    d = ImageDraw.Draw(img)
    for _ in range(150):
        x, y = rng.randint(0, 1023), rng.randint(0, 120)
        d.point((x, y), fill=rng.choice([(190, 220, 220), (110, 150, 160), (70, 100, 120)]))
    cx, cy = 512, 76
    halo(img, cx, cy, 40, 150, (176, 150, 230), 0.75)
    d = ImageDraw.Draw(img)
    for i in range(46):
        ang = i / 46 * math.tau + rng.uniform(-0.05, 0.05)
        largo = rng.randint(52, 100 if i % 5 == 0 else 72)
        d.line([cx + math.cos(ang) * 44, cy + math.sin(ang) * 44,
                cx + math.cos(ang) * largo, cy + math.sin(ang) * largo],
               fill=(176, 160, 226) if largo > 72 else (142, 130, 196), width=2 if i % 5 == 0 else 1)
    d.ellipse([cx - 47, cy - 47, cx + 47, cy + 47], fill=(255, 236, 200))
    d.ellipse([cx - 44, cy - 45, cx + 42, cy + 41], fill=(6, 6, 14))
    d.ellipse([cx + 30, cy + 26, cx + 40, cy + 36], fill=(255, 252, 236))
    # montes tras el coliseo
    relieve(d, cresta(rng, 0, 1024, 188, 16, 56), 280, (16, 40, 52))

    def superior(i, x):
        if 350 < x < 674:
            return 0.0 if 420 < x < 604 else rng.uniform(0.25, 0.6)
        return rng.uniform(0.4, 0.75) if i % 6 == 2 else 1.0

    muro_arcos(d, rng, 196, 74, 64, (38, 48, 70), (18, 36, 52), (82, 100, 122), superior)
    muro_arcos(d, rng, 254, 66, 74, (48, 50, 74), (24, 30, 50), (96, 104, 130),
               lambda i, x: rng.uniform(0.45, 0.65) if i in (5, 8) else 1.0)
    # graderio
    for i, (y, col) in enumerate(((256, (62, 62, 86)), (270, (52, 52, 76)), (284, (44, 44, 66)))):
        pts = [(x, y + curva(x) // 2) for x in range(0, ANCHO + 16, 16)]
        relieve(d, pts, 319, col)
        d.line(pts, fill=(90, 90, 116), width=2)
        for x in range(20 + i * 23, ANCHO, 70):
            d.line([x, y + curva(x) // 2 + 2, x, y + curva(x) // 2 + 13], fill=(32, 32, 52), width=2)
    # muro de la arena
    d.rectangle([0, 294, ANCHO, 319], fill=(36, 34, 54))
    d.rectangle([0, 292, ANCHO, 296], fill=(82, 76, 104))
    for x in range(14, ANCHO, 58):
        d.polygon([(x + 12, 300), (x + 20, 308), (x + 12, 316), (x + 4, 308)], outline=(64, 58, 88))
    # obeliscos con braseros violetas
    for bx in (60, 964):
        d.polygon([(bx - 15, 319), (bx - 9, 196), (bx + 9, 196), (bx + 15, 319)], fill=(30, 28, 48))
        d.line([bx - 9, 196, bx - 15, 319], fill=(104, 84, 150), width=2)
        halo(img, bx, 172, 4, 56, (170, 110, 240), 0.55)
        d = ImageDraw.Draw(img)
        d.polygon([(bx - 19, 184), (bx + 19, 184), (bx + 10, 197), (bx - 10, 197)], fill=(54, 46, 78))
        d.polygon([(bx - 14, 184), (bx - 10, 164), (bx - 4, 172), (bx + 1, 148), (bx + 7, 170),
                   (bx + 12, 160), (bx + 14, 184)], fill=(150, 90, 224))
        d.polygon([(bx - 7, 184), (bx - 3, 170), (bx + 1, 176), (bx + 4, 164), (bx + 8, 184)], fill=(228, 190, 255))
    # arena
    d.rectangle([0, SUELO, ANCHO, ALTO], fill=(108, 96, 108))
    for _ in range(1100):
        x, y = rng.randint(0, 1022), rng.randint(327, 358)
        d.rectangle([x, y, x + 1, y], fill=rng.choice([(128, 114, 124), (90, 80, 96)]))
    d.ellipse([292, 327, 732, 372], outline=(70, 56, 92), width=3)
    d.ellipse([372, 335, 652, 364], outline=(70, 56, 92), width=2)
    d.rectangle([0, SUELO, ANCHO, SUELO + 2], fill=(214, 196, 232))
    d.rectangle([0, SUELO + 3, ANCHO, SUELO + 5], fill=(54, 44, 72))
    return img


FONDOS = {"mercado": mercado, "azotea": azotea, "volcan": volcan, "eclipse": eclipse}


def guardar(img, ruta):
    """Escribe en temporal y renombra; reintenta si OneDrive bloquea el archivo."""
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
    hoja = Image.new("RGB", (ANCHO, (ALTO + 28) * len(FONDOS)), (12, 12, 16))
    d = ImageDraw.Draw(hoja)
    fuente = ImageFont.load_default(18)
    for i, (nombre, funcion) in enumerate(FONDOS.items()):
        img = funcion()
        assert img.size == (ANCHO, ALTO)
        guardar(img, RAIZ / "assets" / "fondos" / f"{nombre}.png")
        y = i * (ALTO + 28)
        d.text((8, y + 4), f"{nombre}.png  {ANCHO}x{ALTO}  (suelo y={SUELO})", fill=(255, 255, 255), font=fuente)
        hoja.paste(img, (0, y + 28))
        print(nombre, "ok")
    guardar(hoja, RAIZ / "evidencia" / "M0" / "fondos.png")


if __name__ == "__main__":
    main()
