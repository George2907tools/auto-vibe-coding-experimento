"""Poses base por animacion, compartidas por todos los personajes.

Las alturas y posiciones de pies/cadera son fracciones del largo de pierna, asi
que escalan con las proporciones. Cada personaje puede retocarlas en su modulo
(metodo `ajustar`) o sustituir una animacion entera (atributo `ANIMACIONES`).
"""
import math
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Pose:
    h: float = 0.92                 # altura de la cadera
    x: float = 0.0                  # desplazamiento horizontal de la cadera
    torso: float = 6                # inclinacion (+ adelante)
    cabeza: float = 0               # giro extra de la cabeza
    brazo_c: tuple = (20, 125)      # (brazo, antebrazo) cercano
    brazo_l: tuple = (30, 138)      # lejano
    pierna_c: tuple = ("pie", 0.30, 0, 90)
    pierna_l: tuple = ("pie", -0.30, 0, 90)
    boca: str = "normal"            # normal | grito | dolor | sonrisa
    ojos: str = "abiertos"          # abiertos | cerrados
    mano_c: str = "puno"            # puno | abierta
    mano_l: str = "puno"
    estela: tuple = ()              # ("mano",), ("pie",) o ("carga",): golpe activo
    compr: float = 1.0              # factor de largo del torso
    estira: float = 1.0             # alarga el brazo cercano en el cuadro de impacto

    def con(self, **cambios):
        return replace(self, **cambios)


BASE = Pose()


def pie(x, alto=0.0, punta=90):
    return ("pie", x, alto, punta)


def ang(muslo, espinilla, punta=None):
    return ("ang", muslo, espinilla) if punta is None else ("ang", muslo, espinilla, punta)


def _reposo():
    return [BASE.con(h=0.92 - d, compr=1 - d * 1.2,
                     brazo_c=(20 + d * 150, 125), brazo_l=(30 + d * 150, 138))
            for d in (0.0, 0.02, 0.045, 0.02)]


def _caminar():
    cuadros = []
    for i in range(6):
        f = 2 * math.pi * i / 6
        c, s = math.cos(f), math.sin(f)
        cuadros.append(BASE.con(
            h=0.90 + 0.035 * abs(s), torso=8,
            pierna_c=pie(0.36 * c, max(0, -s) * 0.18),
            pierna_l=pie(-0.36 * c, max(0, s) * 0.18),
            brazo_c=(20 - 22 * c, 120 - 15 * c),
            brazo_l=(30 + 20 * c, 134 + 8 * c)))
    return cuadros


AGACHADO = BASE.con(h=0.38, torso=44, cabeza=-10, compr=0.72, pierna_c=pie(0.42), pierna_l=pie(-0.36),
                    brazo_c=(25, 135), brazo_l=(40, 145))

GUARDIA_AIRE = dict(brazo_c=(30, 120), brazo_l=(60, 140))


def _saltar():
    return [
        BASE.con(h=0.62, torso=22, brazo_c=(-40, 20), brazo_l=(-10, 50)),
        BASE.con(h=1.0, torso=4, brazo_c=(112, 158), brazo_l=(-30, 20),
                 pierna_c=ang(30, -25, 45), pierna_l=ang(-10, -35, 25)),
        BASE.con(torso=12, brazo_c=(65, 110), brazo_l=(95, 130),
                 pierna_c=ang(95, -10, 75), pierna_l=ang(50, -60, 30)),
        BASE.con(torso=2, brazo_c=(70, 112), brazo_l=(-70, -30),
                 pierna_c=ang(35, 5, 75), pierna_l=ang(-5, -40, 40)),
    ]


def _agacharse():
    return [BASE.con(h=0.52, torso=28, compr=0.86, pierna_c=pie(0.38), pierna_l=pie(-0.34)), AGACHADO]


def _golpe():
    pies = dict(pierna_c=pie(0.44), pierna_l=pie(-0.42))
    return [
        BASE.con(torso=-6, brazo_c=(-60, 75), brazo_l=(80, 110), h=0.88),
        BASE.con(torso=22, x=0.20, h=0.82, estira=1.3, brazo_c=(78, 86), brazo_l=(-55, 60),
                 boca="grito", estela=("mano",), **pies),
        BASE.con(torso=10, x=0.04, brazo_c=(40, 110), brazo_l=(45, 135), h=0.88, **pies),
    ]


def _patada():
    apoyo = pie(-0.14)
    guardia = dict(brazo_c=(-25, 70), brazo_l=(65, 140))
    return [
        BASE.con(torso=-8, h=0.93, pierna_c=ang(95, -15, 60), pierna_l=apoyo, **guardia),
        BASE.con(torso=-28, h=0.93, x=0.02, pierna_c=ang(96, 96, 160), pierna_l=apoyo,
                 boca="grito", estela=("pie",), **guardia),
        BASE.con(torso=-30, h=0.93, x=0.02, pierna_c=ang(101, 101, 165), pierna_l=apoyo,
                 boca="grito", **guardia),
        BASE.con(torso=-10, h=0.92, pierna_c=ang(65, 0, 80), pierna_l=apoyo, **guardia),
    ]


def _especial():
    """Proyectil a dos manos (cada personaje puede sustituirlo)."""
    pies = dict(pierna_c=pie(0.48), pierna_l=pie(-0.46))
    return [
        BASE.con(torso=0, h=0.82, brazo_c=(-30, 80), brazo_l=(20, 95), **pies),
        BASE.con(torso=-12, h=0.76, brazo_c=(-65, 40), brazo_l=(-20, 70),
                 mano_c="abierta", mano_l="abierta", **pies),
        BASE.con(torso=20, h=0.72, x=0.08, brazo_c=(82, 95), brazo_l=(75, 88),
                 mano_c="abierta", mano_l="abierta", boca="grito", estela=("mano",), **pies),
        BASE.con(torso=24, h=0.72, x=0.10, brazo_c=(86, 98), brazo_l=(80, 90),
                 mano_c="abierta", mano_l="abierta", boca="grito", **pies),
        BASE.con(torso=8, h=0.86, brazo_c=(40, 100), brazo_l=(60, 120), **pies),
    ]


def _recibir_golpe():
    return [
        BASE.con(torso=-20, x=-0.10, h=0.86, cabeza=-18, boca="dolor", ojos="cerrados",
                 brazo_c=(-20, 45), brazo_l=(70, 110), pierna_c=pie(0.34), pierna_l=pie(-0.38)),
        BASE.con(torso=-32, x=-0.18, h=0.78, cabeza=-22, boca="dolor", ojos="cerrados",
                 brazo_c=(-60, -10), brazo_l=(95, 130), mano_c="abierta",
                 pierna_c=pie(0.30), pierna_l=pie(-0.46)),
    ]


def _caer():
    dolor = dict(boca="dolor", ojos="cerrados", mano_c="abierta", mano_l="abierta")
    return [
        BASE.con(torso=-38, x=-0.15, h=0.74, cabeza=-18, brazo_c=(110, 150), brazo_l=(80, 120),
                 pierna_c=pie(0.40), pierna_l=pie(-0.30), **dolor),
        BASE.con(torso=-58, x=-0.10, h=0.55, cabeza=-10, brazo_c=(140, 160), brazo_l=(100, 130),
                 pierna_c=ang(95, 45), pierna_l=ang(65, 30), **dolor),
        BASE.con(torso=-76, h=0.20, cabeza=8, brazo_c=(-60, -90), brazo_l=(110, 130),
                 pierna_c=ang(120, 70, 160), pierna_l=ang(95, 80, 150), **dolor),
        BASE.con(torso=-90, h=0.0, brazo_c=(65, 95), brazo_l=(95, 90),
                 pierna_c=ang(118, 62, 100), pierna_l=ang(92, 88, 160), **dolor),
    ]


def _victoria():
    return [BASE.con(torso=-6, h=0.96 - 0.012 * d, cabeza=-6, boca="sonrisa", estira=1.2,
                     brazo_c=(118 + 5 * d, 166 + 4 * d), brazo_l=(-35, 55),
                     pierna_c=pie(0.24), pierna_l=pie(-0.26))
            for d in (0, 1, 2, 1)]


def _golpe_agachado():
    return [
        AGACHADO.con(brazo_c=(-60, 70), torso=14),
        AGACHADO.con(torso=36, x=0.16, estira=1.3, brazo_c=(80, 88), brazo_l=(0, 110),
                     boca="grito", estela=("mano",)),
        AGACHADO.con(brazo_c=(40, 115)),
    ]


def _patada_agachada():
    base = AGACHADO.con(h=0.34, compr=0.8, brazo_c=(-45, 40), brazo_l=(70, 130), pierna_l=pie(-0.34))
    return [
        base.con(torso=10, pierna_c=pie(0.40)),
        base.con(torso=-20, x=-0.10, h=0.31, pierna_c=pie(0.98, 0, 125),
                 boca="grito", estela=("pie",)),
        base.con(torso=-24, x=-0.10, h=0.30, pierna_c=pie(1.02, 0, 130), boca="grito"),
        base.con(torso=2, pierna_c=pie(0.55)),
    ]


def _ataque_aereo():
    return [
        BASE.con(torso=-4, pierna_c=ang(85, -30, 50), pierna_l=ang(20, -70, 20), **GUARDIA_AIRE),
        BASE.con(torso=-16, pierna_c=ang(62, 62, 125), pierna_l=ang(55, -75, 15),
                 brazo_c=(-60, -20), brazo_l=(80, 140), boca="grito", estela=("pie",)),
        BASE.con(torso=0, pierna_c=ang(50, 10, 70), pierna_l=ang(10, -55, 25), **GUARDIA_AIRE),
    ]


def _bloqueo():
    return [BASE.con(torso=-10, x=-0.06, h=0.86, cabeza=10, brazo_c=(72, 176), brazo_l=(60, 165),
                     pierna_c=pie(0.30), pierna_l=pie(-0.40))]


def _bloqueo_agachado():
    return [AGACHADO.con(torso=14, cabeza=10, brazo_c=(65, 170), brazo_l=(85, 160))]


def _levantarse():
    return [
        BASE.con(torso=-48, h=0.04, brazo_c=(-45, -10), brazo_l=(70, 100),
                 pierna_c=ang(115, 35, 90), pierna_l=ang(90, 90, 160), ojos="cerrados"),
        BASE.con(torso=42, h=0.40, brazo_c=(20, 30), brazo_l=(60, 90),
                 pierna_c=pie(0.40), pierna_l=ang(5, -95, -70)),
        BASE.con(torso=20, h=0.70),
    ]


# nombre: (generador, bucle, duraciones en ticks)
ANIMACIONES = {
    "reposo": (_reposo, True, (10, 10, 10, 10)),
    "caminar": (_caminar, True, (6,) * 6),
    "saltar": (_saltar, False, (4, 10, 10, 10)),
    "agacharse": (_agacharse, False, (3, 8)),
    "golpe": (_golpe, False, (4, 5, 8)),
    "patada": (_patada, False, (6, 4, 4, 10)),
    "especial": (_especial, False, (8, 8, 5, 8, 10)),
    "recibir_golpe": (_recibir_golpe, False, (6, 10)),
    "caer": (_caer, False, (6, 8, 8, 30)),
    "victoria": (_victoria, True, (10,) * 4),
    "golpe_agachado": (_golpe_agachado, False, (4, 5, 8)),
    "patada_agachada": (_patada_agachada, False, (6, 4, 4, 10)),
    "ataque_aereo": (_ataque_aereo, False, (5, 8, 8)),
    "bloqueo": (_bloqueo, False, (8,)),
    "bloqueo_agachado": (_bloqueo_agachado, False, (8,)),
    "especial2": (_especial, False, (8, 6, 5, 8, 10)),
    "levantarse": (_levantarse, False, (10, 8, 8)),
}
