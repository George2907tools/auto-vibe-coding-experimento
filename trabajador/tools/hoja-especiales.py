"""Evidencia M2.6: hoja con los 15 especiales en acción, dibujados con los módulos del juego.

Uso: .venv/Scripts/python tools/hoja-especiales.py
Escribe evidencia/M2/especiales.png y la tabla evidencia/M2/especiales.txt.
"""
import base64
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "tests" / "browser"))
from helpers import VigilanteErrores, navegador, servidor_local  # noqa: E402

GUION = """async () => {
  const { crearPelea, pasoPelea } = await import('/src/core/pelea.js');
  const { MOVIMIENTOS } = await import('/src/data/movimientos.js');
  const { PERSONAJES } = await import('/src/data/personajes.js');
  const { cargarRecursos } = await import('/src/render/cargador.js');
  const { dibujarEscena } = await import('/src/render/escenario.js');
  const K = await import('/src/core/constantes.js');
  const recursos = await cargarRecursos();
  const todos = PERSONAJES.flatMap((p) => p.especiales.map((e) => ({ p, e })));
  const [W, H, COLS] = [540, 370, 3];
  const hoja = document.createElement('canvas');
  hoja.width = W * COLS;
  hoja.height = H * Math.ceil(todos.length / COLS);
  const x = hoja.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#111';
  x.fillRect(0, 0, hoja.width, hoja.height);
  const escena = document.createElement('canvas');
  escena.width = 640; escena.height = 360;
  const c = escena.getContext('2d');
  const FLECHA = { abajo: '↓', adelante: '→', atras: '←', golpe: 'G', patada: 'P' };
  const BIT = { abajo: K.ABAJO, adelante: K.DER, atras: K.IZQ, golpe: K.GOLPE, patada: K.PATADA };
  const filas = [];
  todos.forEach(({ p, e }, n) => {
    const rival = p.id === 'brasa' ? 'tundra' : 'brasa';
    const m = MOVIMIENTOS[p.id][e.id];
    const pelea = crearPelea({ p1: p.id, p2: rival, escenario: ['mercado', 'puerto', 'templo', 'azotea'][n % 4] });
    const [a, b] = pelea.luchadores;
    a.x = 390; b.x = 610; a.energia = 100;
    e.secuencia.slice(0, -1).forEach((d) => {
      for (const bits of [BIT[d], BIT[d], BIT[d], 0]) pasoPelea(pelea, { p1: bits });
    });
    pasoPelea(pelea, { p1: BIT[e.secuencia.at(-1)] });
    if (a.ataque?.id !== e.id) throw new Error(`no salió ${e.id}`);
    const objetivo = m.tipo === 'proyectil' ? m.arranque + 14 : m.arranque + Math.floor(m.activo * 0.55);
    while (a.ataque && a.ataque.tick < objetivo) pasoPelea(pelea, {});
    dibujarEscena(c, pelea, recursos);
    const cx = (n % COLS) * W;
    const cy = Math.floor(n / COLS) * H;
    const izq = Math.max(0, Math.min(640 - 360, a.x - pelea.camara.x - 135));
    x.drawImage(escena, izq, 130, 360, 220, cx, cy + 40, W, 330);
    x.fillStyle = '#fff';
    x.font = 'bold 18px monospace';
    const sec = e.secuencia.map((s) => FLECHA[s]).join(' ');
    x.fillText(`${p.nombre}: ${e.nombre}`, cx + 8, cy + 18);
    x.fillStyle = '#ffd166';
    x.fillText(`${sec}   ${m.tipo}, ${m.altura}, costo ${e.costo}, daño ${m.danio}`, cx + 8, cy + 36);
    x.strokeStyle = '#000';
    x.lineWidth = 3;
    x.strokeRect(cx, cy, W, H);
    filas.push([p.nombre, e.nombre, sec, m.tipo, m.altura, e.costo, m.danio,
      `${m.arranque}/${m.activo}/${m.recuperacion}`, m.alcance, m.derriba ? 'sí' : 'no']);
  });
  return { png: hoja.toDataURL('image/png'), filas };
}"""


def main():
    salida = RAIZ / "evidencia" / "M2"
    with servidor_local() as url, navegador() as chrome:
        page = chrome.new_page()
        vigilante = VigilanteErrores(page)
        page.goto(url, wait_until="load")
        page.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)
        datos = page.evaluate(GUION)
        vigilante.comprobar()
    (salida / "especiales.png").write_bytes(base64.b64decode(datos["png"].split(",", 1)[1]))
    cabecera = ["Personaje", "Especial", "Secuencia", "Tipo", "Altura", "Costo", "Daño",
                "Arr/Act/Rec", "Alcance", "Derriba"]
    anchos = [10, 20, 10, 10, 6, 5, 4, 11, 7, 7]
    lineas = [" | ".join(str(v).ljust(a) for v, a in zip(f, anchos)) for f in [cabecera, *datos["filas"]]]
    notas = ("Secuencias relativas a hacia dónde mira. Ventana: 18 ticks entre la primera y la última\n"
             "dirección; botón hasta 10 ticks después de pulsar la última. Bloqueado: 15 % sin KO.\n\n")
    (salida / "especiales.txt").write_text(
        "TABLA DE LOS 15 ESPECIALES\n" + notas + "\n".join(lineas) + "\n", encoding="utf-8")
    print(f"{len(datos['filas'])} especiales; errores de consola: 0")


if __name__ == "__main__":
    main()
