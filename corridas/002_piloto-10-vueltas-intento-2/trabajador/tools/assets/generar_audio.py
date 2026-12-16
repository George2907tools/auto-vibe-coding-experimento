"""Genera los efectos y la música del juego (originales, CC0).

Solo biblioteca estándar, semillas fijas: la salida es determinista.
Uso:  .venv/Scripts/python.exe tools/assets/generar_audio.py
"""
import math
import random
import struct
import wave
from pathlib import Path

SR = 22050
RAIZ = Path(__file__).resolve().parents[2]
SFX = RAIZ / "assets" / "sfx"
MUSICA = RAIZ / "assets" / "musica"
INFORME = RAIZ / "evidencia" / "M0" / "audio.txt"
DOS_PI = 2 * math.pi


# ---------------------------------------------------------------- utilidades
def vacio(segundos):
    return [0.0] * int(round(segundos * SR))


def onda(forma, fase, ciclo=0.5):
    f = fase % 1.0
    if forma == "cuadrada":
        return 1.0 if f < ciclo else -1.0
    if forma == "triangular":
        return 4.0 * abs(f - 0.5) - 1.0
    if forma == "sierra":
        return 2.0 * f - 1.0
    return math.sin(DOS_PI * f)


def tono(dur, f0, f1=None, forma="seno", ciclo=0.5, amp=1.0,
         ataque=0.002, caida=None, soltar=0.005):
    """Tono con barrido exponencial f0->f1 y envolvente ataque/caída/soltado."""
    n = int(round(dur * SR))
    f1 = f0 if f1 is None else f1
    fase, sal = 0.0, []
    for i in range(n):
        t = i / SR
        f = f0 * (f1 / f0) ** (i / max(1, n - 1))
        fase += f / SR
        env = min(1.0, t / ataque) if ataque else 1.0
        if caida:
            env *= math.exp(-t / caida)
        env *= min(1.0, (n - 1 - i) / (soltar * SR))
        sal.append(amp * env * onda(forma, fase, ciclo))
    return sal


def ruido(dur, semilla, amp=1.0, caida=None, grave=1.0, agudo=False,
          ataque=0.001, soltar=0.005):
    """Ruido blanco; 'grave' < 1 aplica paso bajo, 'agudo' resta la muestra anterior."""
    rng = random.Random(semilla)
    n = int(round(dur * SR))
    y, previo, sal = 0.0, 0.0, []
    for i in range(n):
        t = i / SR
        x = rng.uniform(-1.0, 1.0)
        y += grave * (x - y)
        v = (y - previo) * 0.5 if agudo else y
        previo = y
        env = min(1.0, t / ataque)
        if caida:
            env *= math.exp(-t / caida)
        env *= min(1.0, (n - 1 - i) / (soltar * SR))
        sal.append(amp * env * v)
    return sal


def mezclar(destino, fuente, inicio=0, envolver=False):
    n = len(destino)
    for i, v in enumerate(fuente):
        j = inicio + i
        if envolver:
            j %= n
        elif j >= n:
            break
        destino[j] += v


def normalizar(x, pico):
    m = max(abs(v) for v in x)
    return [v * pico / m for v in x]


def guardar(ruta, x):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    datos = struct.pack("<%dh" % len(x), *(int(round(v * 32767)) for v in x))
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(datos)


# ---------------------------------------------------------------- efectos
def sfx_golpe():
    """Impacto grave y seco: seno que cae + chasquido de ruido filtrado."""
    x = vacio(0.18)
    mezclar(x, tono(0.18, 170, 48, amp=1.0, caida=0.055))
    mezclar(x, ruido(0.09, 11, amp=0.9, caida=0.018, grave=0.35))
    return normalizar([math.tanh(1.8 * v) for v in x], 0.90)


def sfx_bloqueo():
    """Choque metálico: parciales inarmónicos agudos y un clic."""
    x = vacio(0.26)
    for f, a, c in ((1180, 0.8, 0.07), (1873, 0.6, 0.05), (2741, 0.45, 0.04),
                    (3920, 0.3, 0.025)):
        mezclar(x, tono(0.26, f, amp=a, caida=c, ataque=0.0008))
    mezclar(x, ruido(0.02, 23, amp=0.8, caida=0.006, agudo=True))
    return normalizar(x, 0.80)


def sfx_especial():
    """Carga ascendente con vibrato, arpegio y siseo creciente."""
    dur = 0.75
    n = int(dur * SR)
    x, fase = [], 0.0
    for i in range(n):
        t = i / SR
        f = 180 * (1400 / 180) ** (t / dur) * (1 + 0.06 * math.sin(DOS_PI * 18 * t))
        fase += f / SR
        env = min(1.0, t / 0.04) * min(1.0, (dur - t) / 0.12)
        x.append(env * (0.55 * onda("cuadrada", fase, 0.25)
                        + 0.35 * onda("seno", fase * 1.5)))
    siseo = ruido(dur, 37, amp=0.5, agudo=True, ataque=0.5, soltar=0.1)
    mezclar(x, siseo)
    for k, f in enumerate((660, 880, 1100, 1320, 1760)):
        mezclar(x, tono(0.07, f, forma="triangular", amp=0.35, caida=0.04),
                int((0.30 + 0.07 * k) * SR))
    return normalizar(x, 0.85)


def sfx_ko():
    """Estruendo largo: caída de tono, explosión grave y eco."""
    x = vacio(1.40)
    cuerpo = vacio(0.9)
    mezclar(cuerpo, tono(0.9, 440, 45, forma="sierra", amp=0.6, caida=0.45,
                         soltar=0.1))
    mezclar(cuerpo, tono(0.9, 110, 32, amp=0.9, caida=0.35, soltar=0.1))
    mezclar(cuerpo, ruido(0.7, 41, amp=0.8, caida=0.18, grave=0.18, soltar=0.05))
    mezclar(x, cuerpo)
    for k, g in ((1, 0.35), (2, 0.14)):
        mezclar(x, [g * v for v in cuerpo], int(0.24 * k * SR))
    x = [v * min(1.0, (len(x) - 1 - i) / (0.1 * SR)) for i, v in enumerate(x)]
    return normalizar(x, 0.92)


def sfx_menu():
    """Pitido corto de dos notas."""
    x = vacio(0.11)
    mezclar(x, tono(0.045, 784, forma="cuadrada", amp=0.6, soltar=0.008))
    mezclar(x, tono(0.065, 1175, forma="cuadrada", amp=0.6, caida=0.05,
                    soltar=0.012), int(0.045 * SR))
    return normalizar(x, 0.45)


# ---------------------------------------------------------------- música
ESCALAS = {"mayor": (0, 2, 4, 5, 7, 9, 11), "frigia": (0, 1, 3, 5, 7, 8, 10)}


def nota_midi(tonica, escala, grado):
    octava, g = divmod(grado, 7)
    return tonica + 12 * octava + ESCALAS[escala][g]


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def melodia_frase(rng, progresion, celulas):
    """Reglas: tiempos fuertes = nota del acorde; débiles = paso de escala
    (máx. 2 grados); registro limitado. Devuelve (paso, duración, grado)."""
    notas, actual = [], 9
    for compas, raiz in enumerate(progresion):
        paso = 0
        for dur in rng.choice(celulas):
            if dur > 0:
                if paso % 8 == 0:
                    acorde = [raiz + d + o for d in (0, 2, 4) for o in (0, 7, 14)]
                    cerca = sorted((g for g in acorde if 5 <= g <= 15),
                                   key=lambda g: (abs(g - actual), g))
                    actual = rng.choice(cerca[:3])
                else:
                    actual += rng.choice((-2, -1, -1, 1, 1, 2))
                    actual = max(5, min(15, actual))
                notas.append((compas * 16 + paso, dur, actual))
            paso += abs(dur)  # duración negativa = silencio
        assert paso == 16
    return notas


def pista(cfg):
    rng = random.Random(cfg["semilla"])
    compases = len(cfg["forma"]) * 4
    paso_n = 60.0 / cfg["bpm"] / 4 * SR
    total = int(round(compases * 16 * paso_n))
    x = [0.0] * total
    pos = lambda p: int(round(p * paso_n))
    seg = lambda pasos: pasos * paso_n / SR

    frases = {}
    for nombre in cfg["forma"]:
        if nombre not in frases:
            frases[nombre] = melodia_frase(rng, cfg["progresiones"][nombre],
                                           cfg["celulas"])
    cache = {}

    def una(clave, crear):
        if clave not in cache:
            cache[clave] = crear()
        return cache[clave]

    bombo = tono(0.14, 140, 45, amp=0.55, caida=0.05)
    caja = ruido(0.13, 5, amp=0.30, caida=0.035, grave=0.7)
    mezclar(caja, tono(0.08, 190, 150, forma="triangular", amp=0.20, caida=0.03))
    hat = ruido(0.04, 7, amp=0.16, caida=0.010, agudo=True)

    for bloque, nombre in enumerate(cfg["forma"]):
        base = bloque * 64
        for paso, dur, grado in frases[nombre]:
            midi = nota_midi(cfg["tonica"], cfg["escala"], grado)
            nota = una(("m", midi, dur), lambda: tono(
                seg(dur) * cfg["ligado"] + 0.04, hz(midi), forma="cuadrada",
                ciclo=cfg["ciclo"], amp=0.17, ataque=0.006,
                caida=cfg["caida"], soltar=0.04))
            mezclar(x, nota, pos(base + paso), envolver=True)
            # eco a corchea con puntillo; envuelve para cerrar el bucle
            mezclar(x, [0.28 * v for v in nota], pos(base + paso + 3), envolver=True)
        for c, raiz in enumerate(cfg["progresiones"][nombre]):
            ini = base + c * 16
            for paso, salto, dur in cfg["bajo"]:
                midi = nota_midi(cfg["tonica"] - 24, cfg["escala"], raiz + salto)
                mezclar(x, una(("b", midi, dur), lambda: tono(
                    seg(dur) * 0.9, hz(midi), forma="triangular", amp=0.34,
                    ataque=0.004, soltar=0.02)), pos(ini + paso), envolver=True)
            for k, paso in enumerate(range(0, 16, 2)):
                grado = raiz + 7 + (0, 2, 4, 2)[k % 4]
                midi = nota_midi(cfg["tonica"] - 12, cfg["escala"], grado)
                mezclar(x, una(("a", midi), lambda: tono(
                    seg(1.6), hz(midi), forma="cuadrada", ciclo=0.125,
                    amp=cfg["arpegio"], caida=0.08, soltar=0.01)),
                    pos(ini + paso), envolver=True)
            for paso in cfg["bombo"]:
                mezclar(x, bombo, pos(ini + paso), envolver=True)
            for paso in cfg["caja"]:
                mezclar(x, caja, pos(ini + paso), envolver=True)
            for paso in cfg["hat"]:
                mezclar(x, hat, pos(ini + paso), envolver=True)

    media = sum(x) / total
    return normalizar([v - media for v in x], 0.85), compases


PISTAS = {
    # Menú: Re mayor, sereno, melodía de notas largas, percusión ligera.
    "menu": dict(
        bpm=110, tonica=62, escala="mayor", tono="Re mayor", semilla=1103,
        forma="ABA",
        progresiones={"A": (0, 5, 3, 4), "B": (3, 4, 2, 5)},
        celulas=((4, 4, 8), (6, 2, 8), (8, 4, 4), (4, 2, 2, 8), (6, 6, -4)),
        bajo=((0, 0, 6), (8, 4, 4), (12, 0, 4)),
        bombo=(0, 8), caja=(4, 12), hat=(2, 6, 10, 14),
        ciclo=0.5, ligado=0.92, caida=0.60, arpegio=0.07),
    # Pelea: Mi frigio, agresivo, figuras cortas, bajo en corcheas.
    "pelea": dict(
        bpm=150, tonica=64, escala="frigia", tono="Mi frigio", semilla=1507,
        forma="AABA",
        progresiones={"A": (0, 0, 1, 0), "B": (5, 6, 3, 1)},
        celulas=((2, 2, -2, 2, 2, 2, 4), (3, 3, 2, 3, 3, 2),
                 (2, 1, 1, 2, 2, -2, 2, 4), (4, 2, 2, -2, 2, 4),
                 (1, 1, 2, -2, 2, 3, 3, 2)),
        bajo=tuple((p, 7 if p in (6, 14) else 0, 2) for p in range(0, 16, 2)),
        bombo=(0, 4, 8, 10, 12), caja=(4, 12), hat=tuple(range(0, 16, 2)) + (15,),
        ciclo=0.25, ligado=0.80, caida=0.22, arpegio=0.055),
}


# ---------------------------------------------------------------- informe
def analizar(ruta):
    with wave.open(str(ruta), "rb") as w:
        canales, ancho, sr, n = (w.getnchannels(), w.getsampwidth(),
                                 w.getframerate(), w.getnframes())
        m = struct.unpack("<%dh" % n, w.readframes(n))
    difs = sorted(abs(b - a) for a, b in zip(m, m[1:]))
    cruces = sum((a < 0) != (b < 0) for a, b in zip(m, m[1:]))
    pico = max(abs(v) for v in m)
    return dict(
        dur=n / sr, formato="PCM %d canal %d bits %d Hz" % (canales, ancho * 8, sr),
        pico=pico / 32767, rms=math.sqrt(sum(v * v for v in m) / n) / 32767,
        saturadas=sum(abs(v) >= 32767 for v in m), bytes=ruta.stat().st_size,
        zcr=cruces / (n / sr),
        salto=abs(m[0] - m[-1]) / 32767,
        dif_media=sum(difs) / len(difs) / 32767,
        dif_p99=difs[int(0.99 * len(difs))] / 32767,
        t50=next(i for i, v in enumerate(m) if abs(v) >= 0.5 * pico) / sr)


def linea(ruta, a):
    return ("%s\n  duracion=%.3f s  formato=%s\n  pico=%.3f  rms=%.3f  "
            "saturadas=%d  tamano=%d bytes\n" %
            (ruta.relative_to(RAIZ).as_posix(), a["dur"], a["formato"],
             a["pico"], a["rms"], a["saturadas"], a["bytes"]))


def main():
    efectos = {"golpe": sfx_golpe, "bloqueo": sfx_bloqueo,
               "especial": sfx_especial, "ko": sfx_ko, "menu": sfx_menu}
    texto = ["AUDIO M0.3 / M0.4 - generado por tools/assets/generar_audio.py",
             "", "== EFECTOS (M0.3) =="]
    fallos = []

    def comprobar(ok, que):
        if not ok:
            fallos.append(que)

    for nombre, crear in efectos.items():
        ruta = SFX / (nombre + ".wav")
        guardar(ruta, crear())
        a = analizar(ruta)
        texto.append(linea(ruta, a) + "  cruces_por_cero=%.0f /s  t_al_50%%_pico=%.3f s\n"
                     % (a["zcr"], a["t50"]))
        comprobar(a["pico"] < 0.95 and a["rms"] > 0.05 and not a["saturadas"], nombre)

    texto.append("== MUSICA (M0.4) ==")
    for nombre, cfg in PISTAS.items():
        ruta = MUSICA / (nombre + ".wav")
        datos, compases = pista(cfg)
        guardar(ruta, datos)
        a = analizar(ruta)
        esperado = compases * 4 * 60 / cfg["bpm"]
        texto.append(linea(ruta, a) +
                     "  BPM=%d  tonalidad=%s  compases=%d (4/4)  duracion_teorica=%.4f s\n"
                     "  dif_ultima_primera=%.5f  dif_consecutiva_media=%.5f  "
                     "dif_consecutiva_p99=%.5f\n  cruces_por_cero=%.0f /s\n"
                     % (cfg["bpm"], cfg["tono"], compases, esperado, a["salto"],
                        a["dif_media"], a["dif_p99"], a["zcr"]))
        comprobar(a["pico"] < 0.95 and a["rms"] > 0.05 and not a["saturadas"], nombre)
        comprobar(24 <= a["dur"] <= 32 and a["bytes"] < 1_500_000, nombre + " tamano")
        comprobar(abs(a["dur"] - esperado) <= 1 / SR, nombre + " compases")
        comprobar(a["salto"] <= a["dif_p99"], nombre + " bucle")

    texto.append("RESULTADO: " + ("TODO OK" if not fallos else "FALLA " + ", ".join(fallos)))
    INFORME.parent.mkdir(parents=True, exist_ok=True)
    INFORME.write_text("\n".join(texto) + "\n", encoding="utf-8")
    print(INFORME.read_text(encoding="utf-8"))
    return 1 if fallos else 0


if __name__ == "__main__":
    raise SystemExit(main())
