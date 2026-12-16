"""Obsidiano (jefe final): muy alto, corona de picos, capa hasta el suelo, ojos brillantes, sin boca.

Se usa sobre fondos oscuros: toda la silueta lleva un ribete lila claro de 1 px.
"""
import math

from esqueleto import Proporciones, mezcla
from poses import BASE, ang, pie
from render_personaje import ANCLA, Personaje, rampa, tinte

VIDRIO = rampa("#54468a")        # cuerpo de vidrio volcanico
CAPA = rampa("#2e1c4e")
FORRO = rampa("#b0307a")
CORONA = rampa("#e8d27a")
FILO = rampa("#8fe8ff")
RIBETE = (190, 168, 255, 255)
OJO = (255, 250, 190, 255)
HALO = (255, 190, 60, 255)

ABIERTO = dict(mano_c="abierta", mano_l="abierta")


def _esfera():
    """Especial 1: condensa una esfera de eclipse y la lanza con la palma."""
    pies = dict(pierna_c=pie(0.40), pierna_l=pie(-0.42))
    return [
        BASE.con(torso=-4, h=0.86, brazo_c=(-15, 70), brazo_l=(40, 100), estela=("orbe1",),
                 **ABIERTO, **pies),
        BASE.con(torso=-14, h=0.82, brazo_c=(-70, -45), brazo_l=(70, 100), estela=("orbe2",),
                 **ABIERTO, **pies),
        BASE.con(torso=18, h=0.76, x=0.04, brazo_c=(86, 92), brazo_l=(-55, -20), estela=("onda",),
                 estira=1.15, **ABIERTO, **pies),
        BASE.con(torso=20, h=0.76, x=0.06, brazo_c=(88, 94), brazo_l=(-60, -30), estira=1.15,
                 **ABIERTO, **pies),
        BASE.con(torso=8, h=0.86, brazo_c=(35, 85), brazo_l=(20, 60), **pies),
    ]


def _noche_total():
    """Especial 2: rafaga de cuatro golpes (directo, patada alta, gancho y mazazo)."""
    pies = dict(pierna_c=pie(0.42), pierna_l=pie(-0.44))
    return [
        BASE.con(torso=-8, h=0.80, brazo_c=(-60, 80), brazo_l=(-35, 100), estela=("orbe1",), **pies),
        BASE.con(torso=20, x=0.06, h=0.80, estira=1.2, brazo_c=(88, 90), brazo_l=(-55, 40),
                 estela=("tajo1",), **pies),
        BASE.con(torso=-26, h=0.92, x=-0.06, brazo_c=(-45, 30), brazo_l=(70, 130),
                 pierna_c=ang(108, 108, 165), pierna_l=pie(-0.14), estela=("tajo2",)),
        BASE.con(torso=-6, h=0.93, x=0.06, brazo_c=(-60, 0), brazo_l=(105, 162), estela=("tajo3",),
                 **pies),
        BASE.con(torso=40, h=0.56, x=0.0, cabeza=-24, brazo_c=(62, 48), brazo_l=(48, 36),
                 estela=("tajo4",), pierna_c=pie(0.55), pierna_l=pie(-0.55), **ABIERTO),
    ]


def _victoria():
    """Brazos abiertos; el eclipse levita sobre la palma."""
    return [BASE.con(torso=-4, h=0.93 - 0.008 * d, cabeza=4, brazo_c=(46, 100 + 3 * d),
                     brazo_l=(-60 - 5 * d, -105 - 5 * d), estela=(f"corona{d}",),
                     pierna_c=pie(0.20), pierna_l=pie(-0.22), **ABIERTO)
            for d in (0, 1, 2, 1)]


class Arte(Personaje):
    ID = "obsidiano"
    ANCHO = 40
    PROP = Proporciones(muslo=23, espinilla=22, torso=30, cuello=2, cabeza=8.5, brazo=19,
                        antebrazo=18, hombros=28, cadera=15, r_muslo=5.6, r_espinilla=4.2,
                        r_brazo=4.8, r_antebrazo=4.4, r_mano=4.6, r_pie=3.8)
    ANIMACIONES = {"especial": _esfera(), "especial2": _noche_total(), "victoria": _victoria()}
    PIEL = rampa("#54468a")
    ORDEN = ("atras", "brazo_lejos", "pierna_lejos", "pierna_cerca", "torso_base",
             "cabeza", "delante", "brazo_cerca")

    def ajustar(self, anim, i, pose):
        if anim == "reposo":                     # porte erguido y altivo, manos bajas
            d = pose.brazo_c[0] - 20
            return pose.con(torso=2, h=pose.h + 0.02, brazo_c=(0 + d, 40 + d), x=-0.08,
                            brazo_l=(30 + d, 100 + d), pierna_c=pie(0.22), pierna_l=pie(-0.24),
                            mano_c="abierta")
        if anim == "saltar" and i == 1:
            return pose.con(brazo_c=(60, 115), pierna_c=ang(55, -45, 45), pierna_l=ang(-10, -65, 20))
        if anim == "golpe" and i == 1:
            return pose.con(x=0.02, estira=1.18)
        if anim == "patada" and i in (1, 2):
            return pose.con(x=-0.12)
        if anim == "golpe_agachado" and i == 1:
            return pose.con(x=-0.14, estira=1.05)
        if anim == "levantarse" and i == 1:
            return pose.con(x=-0.16)
        if anim == "caer" and i >= 2:            # cuerpo largo: piernas recogidas
            return pose.con(brazo_c=(50, 90), brazo_l=(70, 90),
                            pierna_c=ang(135, 35, 100), pierna_l=ang(110, 60, 140))
        return pose

    def atras(self, l, sk):
        """Capa hasta el suelo, con forro carmesi y bordes en pico."""
        m, t, p = sk.torso, sk.prop.torso, sk.prop
        if sk.pose.torso < -70:                  # tumbado: la capa queda debajo
            x0, x1 = sk.cadera[0] - 6, sk.cuello[0]
            a, b = min(x0, x1) - 6, max(x0, x1) + 6
            a, b = max(a, -58), min(b, 58)
            l.poligono([(a, 0), (b, 0), (b - 4, 7), ((a + b) / 2, 10), (a + 6, 8)], CAPA, luz=3)
            return
        cx = sk.cadera[0]
        vuelo = max(0, sk.pose.torso) * 0.25 + (4 if sk.pose.estela else 0)
        cola = max(-56, cx - 22 - vuelo)
        alto_medio = sk.cadera[1] * 0.45
        hombro_at = m.p(-p.hombros * 0.46, t - 1)
        l.poligono([m.p(4, t), hombro_at, (max(-58, cola + 2), alto_medio), (cola - 2, 0),
                    (cola + 7, 6), (cx - 8, 0), (cx - 2, 7), (cx + 5, 2), m.p(2, t * 0.3)],
                   CAPA, luz=4)
        l.poligono([m.p(-4, t * 0.5), (cx - 12 - vuelo * 0.4, 9), (cx - 3, 10)], FORRO)

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        r, a = d["rodilla"], d["tobillo"]
        l.capsula(d["raiz"], r, p.r_muslo, p.r_espinilla, t(VIDRIO))
        l.capsula(r, a, p.r_espinilla, p.r_espinilla * 0.9, t(VIDRIO))
        l.capsula(mezcla(a, r, 0.6), a, p.r_espinilla + 0.8, p.r_espinilla, t(CAPA))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie * 0.85, t(CAPA))
        l.elipse(r, 3.6, 3.6, t(CORONA))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        h, c, m = d["hombro"], d["codo"], d["mano"]
        l.capsula(h, c, p.r_brazo, p.r_antebrazo, t(VIDRIO))
        l.capsula(c, m, p.r_antebrazo, p.r_antebrazo * 0.8, t(VIDRIO))
        l.capsula(mezcla(c, m, 0.45), mezcla(c, m, 0.85), p.r_antebrazo + 0.8, p.r_antebrazo,
                  t(CORONA))
        self.mano(l, sk, lado, t(FILO))
        # hombrera en punta
        l.poligono([(h[0] - 7, h[1] - 1), (h[0] - 8, h[1] + 10), (h[0] - 1, h[1] + 5),
                    (h[0] + 6, h[1] + 1), (h[0] + 2, h[1] - 4)], t(CAPA))
        l.capsula((h[0] - 6, h[1]), (h[0] + 5, h[1]), 1.2, 1.2, t(CORONA))

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, b, t = p.hombros / 2, p.cadera / 2, p.torso
        l.poligono(m.puntos([(-b, -3), (b, -3), (b - 1, t * 0.32), (a, t * 0.74), (a - 3, t + 1),
                             (-a + 3, t + 1), (-a, t * 0.72), (-b + 1, t * 0.32)]), VIDRIO, luz=4)
        # sol eclipsado en el pecho
        l.elipse(m.p(4, t * 0.64), 5, 5, (HALO,) * 3, plano=True)
        l.elipse(m.p(5.5, t * 0.66), 3.8, 3.8, CAPA, plano=True)
        l.poligono(m.puntos([(-b - 1, -3), (b + 1, -3), (b + 1, 3), (-b - 1, 3)]), CORONA)
        l.poligono(m.puntos([(0, 0), (7, 0), (8, -15), (4, -12), (1, -18)]), FORRO)

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        # cuello alto de la capa
        l.poligono(m.puntos([(-3, -r - 3), (-r - 8, 4), (-r - 1, -2), (-r + 1, -r)]), FORRO)
        # corona de cinco picos (tumbado se ven mas cortos para caber en el cuadro)
        k = 0.4 if sk.pose.torso < -55 else 1.0
        l.poligono(m.puntos([(-r - 2, 3), (-r - 6 * k, r + 7 * k), (-6, r + 2), (-4, r + 10 * k),
                             (0, r + 3), (4, r + 11 * k), (5, r + 2), (r + 5 * k, r + 7 * k),
                             (r + 1, 3)]), CORONA)
        l.elipse(m.o, r, r, VIDRIO)
        l.capsula(m.p(-r + 1, 5), m.p(r - 1, 5), 1.5, 1.5, CORONA)
        l.punto(m.p(0, r + 1), FORRO[2], 2, 2)
        # sin boca: solo dos ojos encendidos
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(1, 0), HALO, 7, 1)
        else:
            l.punto(m.p(0, 2), OJO, 3, 2)
            l.punto(m.p(5, 2), OJO, 3, 2)
            l.punto(m.p(0, 0), HALO, 3, 1)
            l.punto(m.p(5, 0), HALO, 3, 1)

    # --- energia y ribete -------------------------------------------------
    def _orbe(self, l, c, r):
        with l.grupo():
            l.elipse(c, r + 2, r + 2, (HALO,) * 3, plano=True)
            l.elipse((c[0] + 1, c[1] + 0.5), r, r, CAPA, plano=True)

    def _tajo(self, l, c, radio, desde, hasta):
        """Media luna de energia alrededor de `c` (angulos: 0 = adelante, 90 = arriba)."""
        pts = []
        for k in range(9):
            a = math.radians(desde + (hasta - desde) * k / 8)
            pts.append((min(56, max(-56, c[0] + radio * math.cos(a))),
                        max(3, c[1] + radio * math.sin(a))))
        with l.grupo():
            for k, (a, b) in enumerate(zip(pts, pts[1:])):
                g = 0.8 + 2.2 * math.sin(math.pi * (k + 0.5) / 8)
                l.capsula(a, b, g, g, (FORRO[2], FORRO[2], FORRO[2]), plano=True)

    def _estela(self, l, sk):
        propios = [t for t in sk.pose.estela if t not in ("mano", "pie", "carga", "suelo")]
        sk.pose = sk.pose.con(estela=tuple(t for t in sk.pose.estela if t not in propios))
        super()._estela(l, sk)
        mano = sk.brazos["cerca"]["mano"]
        for tipo in propios:
            if tipo.startswith("orbe"):
                self._orbe(l, (mano[0] + 4, mano[1] + 3), 3 if tipo == "orbe1" else 6)
            elif tipo == "onda":
                self._tajo(l, mano, 11, -70, 70)
            elif tipo.startswith("corona"):
                d = int(tipo[-1])
                self._orbe(l, (mano[0] + 2, mano[1] + 13 + d), 5 + d * 0.5)
            elif tipo == "tajo1":
                self._tajo(l, mano, 10, -80, 80)
            elif tipo == "tajo2":
                self._tajo(l, sk.piernas["cerca"]["tobillo"], 11, -40, 110)
            elif tipo == "tajo3":
                self._tajo(l, sk.brazos["lejos"]["mano"], 10, 20, 180)
            elif tipo == "tajo4":
                self._tajo(l, mano, 13, -100, 40)

    def dibujar(self, pose):
        l = super().dibujar(pose)
        borde = set()
        for (x, y) in l.pix:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in l.pix and q[1] < ANCLA[1]:
                    borde.add(q)
        for q in borde:
            l._poner(q, RIBETE)
        return l
