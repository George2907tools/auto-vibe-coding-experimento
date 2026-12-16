"""Arma assets/manifest.json escaneando assets/ (formato: PLAN.md 3.6).

Uso: python tools/assets/armar_manifiesto.py
Falla (codigo != 0) si a un atlas le falta su JSON (o al reves).
"""
import json
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[2] / "assets"


def rutas(carpeta, extension):
    """{nombre: ruta relativa a assets/} de los archivos de una carpeta, en orden estable."""
    return {p.stem: p.relative_to(ASSETS).as_posix()
            for p in sorted((ASSETS / carpeta).glob(f"*.{extension}"))}


def pareja(atlas, datos, nombre):
    if nombre not in atlas or nombre not in datos:
        raise SystemExit(f"Falta el .png o el .json de '{nombre}'")
    return {"atlas": atlas[nombre], "datos": datos[nombre]}


def armar():
    atlas, datos = rutas("sprites", "png"), rutas("sprites", "json")
    return {
        "version": 1,
        "personajes": {n: pareja(atlas, datos, n) for n in sorted(atlas.keys() | datos.keys())},
        "fondos": rutas("fondos", "png"),
        "efectos": pareja(rutas("efectos", "png"), rutas("efectos", "json"), "efectos"),
        "sfx": rutas("sfx", "wav"),
        "musica": rutas("musica", "wav"),
    }


if __name__ == "__main__":
    manifiesto = armar()
    destino = ASSETS / "manifest.json"
    destino.write_text(json.dumps(manifiesto, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"{destino.name}: {len(manifiesto['personajes'])} personajes, {len(manifiesto['fondos'])} fondos, "
          f"{len(manifiesto['sfx'])} sfx, {len(manifiesto['musica'])} pistas")
