"""Genera assets/sprites/<id>.png y .json para cada modulo de personajes_arte/.

Uso: python tools/assets/generar_sprites.py [id ...]
Falla (codigo != 0) si algun cuadro queda recortado o no apoya en el ancla.
"""
import importlib
import json
import pkgutil
import sys
from pathlib import Path

from PIL import Image

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))

import personajes_arte                                    # noqa: E402
from poses import ANIMACIONES                             # noqa: E402
from render_personaje import ANCLA, H, W                  # noqa: E402

RAIZ = AQUI.parents[1]
SALIDA = RAIZ / "assets" / "sprites"
COLUMNAS = 8


def disponibles():
    return sorted(m.name for m in pkgutil.iter_modules(personajes_arte.__path__)
                  if not m.name.startswith("_"))


def cargar(ident):
    return importlib.import_module(f"personajes_arte.{ident}").Arte()


def cuadros_de(arte):
    """{animacion: [(imagen, duracion, lienzo)]} en el orden de la tabla."""
    salida = {}
    for nombre, (generar_poses, _bucle, durs) in ANIMACIONES.items():
        if nombre == "especial2" and arte.ESPECIALES < 2:
            continue
        lista = arte.ANIMACIONES.get(nombre) or generar_poses()
        if len(lista) != len(durs):
            raise ValueError(f"{arte.ID}/{nombre}: {len(lista)} cuadros, se esperaban {len(durs)}")
        salida[nombre] = []
        for i, (pose, dur) in enumerate(zip(lista, durs)):
            lienzo = arte.dibujar(arte.ajustar(nombre, i, pose))
            salida[nombre].append((lienzo.imagen(), dur, lienzo))
    return salida


def verificar(etiqueta, im, lienzo):
    """Devuelve el bbox opaco; lanza si hay recorte o los pies no tocan el ancla."""
    caja = im.getchannel("A").getbbox()
    if caja is None:
        raise ValueError(f"{etiqueta}: cuadro vacio")
    x0, y0, x1, y1 = caja
    if lienzo.fuera or x0 < 1 or y0 < 1 or x1 > W - 1 or y1 > H - 1:
        raise ValueError(f"{etiqueta}: recortado (caja {caja}, {lienzo.fuera} px fuera)")
    if y1 - 1 not in (ANCLA[1] - 1, ANCLA[1]):
        raise ValueError(f"{etiqueta}: pixel mas bajo en y={y1 - 1}, ancla y={ANCLA[1]}")
    return [x0, y0, x1 - x0, y1 - y0]


def generar(ident):
    arte = cargar(ident)
    anims = cuadros_de(arte)
    filas = sum((len(c) + COLUMNAS - 1) // COLUMNAS for c in anims.values())
    atlas = Image.new("RGBA", (W * COLUMNAS, H * filas), (0, 0, 0, 0))
    datos, errores, fila = {}, [], 0
    for nombre, cuadros in anims.items():
        lista = []
        for i, (im, dur, lienzo) in enumerate(cuadros):
            x, y = (i % COLUMNAS) * W, (fila + i // COLUMNAS) * H
            atlas.paste(im, (x, y))
            try:
                bbox = verificar(f"{ident}/{nombre}[{i}]", im, lienzo)
            except ValueError as e:
                errores.append(str(e))
                continue
            lista.append({"x": x, "y": y, "dur": dur, "bbox": bbox,
                          "pies": lienzo.pies})
        fila += (len(cuadros) + COLUMNAS - 1) // COLUMNAS
        datos[nombre] = {"bucle": ANIMACIONES[nombre][1], "cuadros": lista}
    if errores:
        raise SystemExit("Verificacion fallida:\n  " + "\n  ".join(errores))
    info = {
        "id": ident,
        "cuadro": {"w": W, "h": H},
        "ancla": {"x": ANCLA[0], "y": ANCLA[1]},
        "cuerpo": {"alto": datos["reposo"]["cuadros"][0]["bbox"][3], "ancho": arte.ANCHO,
                   "altoAgachado": datos["agacharse"]["cuadros"][-1]["bbox"][3]},
        "animaciones": datos,
    }
    SALIDA.mkdir(parents=True, exist_ok=True)
    atlas.save(SALIDA / f"{ident}.png", optimize=True)
    (SALIDA / f"{ident}.json").write_text(json.dumps(info, separators=(",", ":")) + "\n",
                                          encoding="utf-8", newline="\n")
    n = sum(len(a["cuadros"]) for a in datos.values())
    print(f"{ident}: {n} cuadros, atlas {atlas.width}x{atlas.height}, cuerpo {info['cuerpo']}")


if __name__ == "__main__":
    for identificador in sys.argv[1:] or disponibles():
        generar(identificador)
