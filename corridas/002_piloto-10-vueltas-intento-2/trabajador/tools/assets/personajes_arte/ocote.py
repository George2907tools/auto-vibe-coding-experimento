"""Maestro Ocote: grulla vieja. Bajo y encorvado, sombrero ancho de palma, barba larga, poncho."""
import math

from esqueleto import Proporciones, mezcla, sumar
from poses import BASE, ang, pie
from render_personaje import ANCLA, CONTORNO, W, Personaje, lejano, rampa, tinte

PONCHO = rampa("#4f9e54")
FRANJA = rampa("#f0dfae")
ROJO = rampa("#c8483a")
PALMA = rampa("#e6c46a")
BARBA = rampa("#e9e6e0")
PANTALON = rampa("#b9a98c")
HUARACHE = rampa("#8a5530")
AIRE = (255, 250, 225, 255)
ZETA = (200, 230, 255, 255)
ABIERTAS = dict(mano_c="abierta", mano_l="abierta")


def _palmada():
    """Especial 1: antiaereo, se agacha y sube la palma al cielo."""
    return [
        BASE.con(torso=34, h=0.55, brazo_c=(-30, 40), brazo_l=(50, 110), pierna_c=pie(0.55),
                 pierna_l=pie(-0.55), mano_c="abierta"),
        BASE.con(torso=42, h=0.46, cabeza=-22, brazo_c=(-55, 0), brazo_l=(65, 120), pierna_c=pie(0.60),
                 pierna_l=pie(-0.60), mano_c="abierta"),
        BASE.con(torso=-2, h=1.0, x=0.12, cabeza=-4, estira=1.6, brazo_c=(128, 160), brazo_l=(-60, -30),
                 boca="grito", estela=("subida",), pierna_c=pie(0.34), pierna_l=ang(-10, -50, 0), **ABIERTAS),
        BASE.con(torso=-10, h=1.0, x=0.12, cabeza=-6, estira=1.65, brazo_c=(138, 168), brazo_l=(-75, -45),
                 boca="grito", estela=("subida",), pierna_c=pie(0.34), pierna_l=ang(-15, -60, -10), **ABIERTAS),
        BASE.con(torso=20, h=0.80, brazo_c=(50, 120), brazo_l=(10, 100), pierna_c=pie(0.36),
                 pierna_l=pie(-0.36), mano_c="abierta"),
    ]


def _siesta():
    """Especial 2: finge dormir recostado en el aire y abre un ojo para contraatacar."""
    pies = dict(pierna_c=ang(70, -35, 55), pierna_l=pie(-0.10))
    base = BASE.con(torso=-14, h=0.90, brazo_c=(-35, 70), brazo_l=(-50, 60), ojos="cerrados", **pies)
    return [
        base.con(torso=-4, cabeza=8),
        base.con(cabeza=18, estela=("z1",)),
        base.con(cabeza=24, torso=-18, estela=("z2",)),
        base.con(cabeza=18, estela=("z3",)),
        BASE.con(torso=24, h=0.66, x=0.20, estira=1.35, brazo_c=(85, 100), brazo_l=(-70, -30),
                 boca="sonrisa", estela=("mano",), pierna_c=pie(0.66), pierna_l=pie(-0.55), **ABIERTAS),
    ]


def _victoria():
    """Postura de la grulla: en un pie, con los brazos abiertos como alas."""
    return [BASE.con(torso=-2, h=0.98, cabeza=4, boca="sonrisa", ojos="cerrados",
                     brazo_c=(72 + 12 * d, 100 + 14 * d), brazo_l=(-78 - 12 * d, -105 - 14 * d),
                     pierna_c=ang(100, -5, 25), pierna_l=pie(-0.02), **ABIERTAS)
            for d in (0, 1, 2, 1)]


class Arte(Personaje):
    ID = "ocote"
    ANCHO = 32
    PROP = Proporciones(muslo=15, espinilla=14, torso=25, cuello=0, cabeza=9, brazo=15,
                        antebrazo=14, hombros=21, cadera=15, r_muslo=5.0, r_espinilla=3.8,
                        r_brazo=4.0, r_antebrazo=3.4, r_mano=4.0, r_pie=3.4, largo_pie=9)
    ANIMACIONES = {"especial": _palmada(), "especial2": _siesta(), "victoria": _victoria()}
    PIEL = rampa("#b4754c")

    def ajustar(self, anim, i, pose):
        if anim in ("especial", "especial2", "victoria", "caer", "levantarse"):
            return pose
        if anim in ("golpe", "golpe_agachado") and pose.estira > 1:    # alcance corto: se lanza
            return pose.con(x=pose.x + 0.08, estira=1.35, torso=pose.torso - 2, mano_c="abierta")
        if pose.h < 0.45:
            return pose.con(h=pose.h * 0.82, cabeza=pose.cabeza - 6,
                            x=pose.x - (0.0 if anim == "patada_agachada" else 0.12))
        if anim in ("reposo", "caminar"):     # encorvado
            return pose.con(torso=pose.torso + 20, cabeza=-12, h=pose.h - 0.04)
        if anim in ("golpe", "agacharse"):
            return pose.con(torso=pose.torso + 12, cabeza=-10)
        return pose

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        r, a = d["rodilla"], d["tobillo"]
        l.capsula(d["raiz"], r, p.r_muslo, p.r_espinilla * 1.3, t(PANTALON))
        l.capsula(r, a, p.r_espinilla * 1.3, p.r_espinilla * 0.8, t(PANTALON))
        l.capsula(mezcla(a, r, 0.2), a, p.r_espinilla * 0.8, p.r_pie * 0.8, t(self.PIEL))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie * 0.85, t(HUARACHE))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        c, m = d["codo"], d["mano"]
        l.capsula(d["hombro"], c, p.r_brazo + 1.4, p.r_brazo + 0.6, t(PONCHO))
        l.capsula(c, m, p.r_antebrazo, p.r_antebrazo * 0.8, t(self.PIEL))
        l.capsula(c, mezcla(c, m, 0.3), p.r_antebrazo + 1.2, p.r_antebrazo + 0.8, t(FRANJA))
        self.mano(l, sk, lado, t(self.PIEL))

    def torso_base(self, l, sk):
        p, m, t = sk.prop, sk.torso, sk.prop.torso
        if sk.pose.torso < -60:
            borde = [(-9, -2), (9, -2), (11, t * 0.6), (5, t + 1), (-8, t + 1), (-11, t * 0.6)]
            l.poligono(m.puntos(borde), PONCHO, luz=3)
            l.poligono(m.puntos([(-9, 4), (10, 4), (10, 8), (-10, 8)]), FRANJA)
            return
        l.poligono(m.puntos([(-16, -3), (13, -5), (13, t * 0.45), (8, t), (2, t + 3), (-8, t + 2),
                             (-13, t * 0.75)]), PONCHO, luz=4)
        l.poligono(m.puntos([(-15.5, 1), (13, -1), (13, 4), (-15, 6)]), FRANJA, plano=True)
        l.poligono(m.puntos([(-15, 7), (13, 5), (13, 8), (-14.5, 10)]), ROJO, plano=True)
        for f in range(-14, 13, 5):                                # flecos
            l.capsula(m.p(f, -3), m.p(f, -7), 1.0, 0.8, FRANJA, plano=True)

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        l.elipse(m.o, r, r, self.PIEL)
        l.elipse(m.p(-4, -1), 2.5, 3, self.PIEL)
        boca = sk.pose.boca
        # barba larga y fina hasta el vientre
        if sk.pose.torso <= -60:       # tumbado: la barba descansa sobre el pecho
            l.poligono(m.puntos([(1, -4), (7, -5), (6, -12), (2, -19), (0, -10)]), BARBA, luz=2)
            l.punto(m.p(2, 4), BARBA[2], 2, 5)
            l.punto(m.p(5, 1), CONTORNO, 1, 4)
            return
        caida = -26
        l.poligono(m.puntos([(-3, -2), (4, -3), (r + 2, -4), (r + 1, -11), (7, -18), (8, caida),
                             (2, -20), (-1, -11)]), BARBA, luz=3)
        l.capsula(m.p(4, -3), m.p(r + 4, -7), 1.8, 0.9, BARBA)       # bigote
        l.capsula(m.p(4, -3), m.p(-1, -8), 1.8, 0.9, BARBA)
        l.elipse(m.p(r - 0.5, -0.5), 2.4, 2.4, self.PIEL)            # nariz
        if boca in ("grito", "dolor"):
            l.punto(m.p(5, -5), CONTORNO, 4, 3)
        l.punto(m.p(2, 4), BARBA[2], 7, 2)                           # ceja cana
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(3, 1), CONTORNO, 4, 1)
        else:
            l.punto(m.p(4, 1.5), CONTORNO, 2, 2)

    def delante(self, l, sk):
        """Sombrero de palma; si esta tumbado, se le cae junto a la cabeza."""
        m, r = sk.cabeza, sk.prop.cabeza
        if sk.pose.torso < -60:
            x = max(m.o[0] - 17, -50)
            puntos = [(x - 11, 0), (x + 11, 0), (x + 10, 3), (x + 5, 4), (x + 3, 10), (x - 3, 10),
                      (x - 5, 4), (x - 10, 3)]
            l.poligono(puntos, PALMA, luz=2)
            return
        ala = [(-r - 8, 3), (-r - 3, 6), (-6, 7), (-4, r + 4), (1, r + 6), (5, r + 3), (7, 7),
               (r + 4, 6), (r + 9, 3), (r, 3.5), (0, 4.5), (-r, 3.5)]
        l.poligono(m.puntos(ala), PALMA, luz=2)
        l.capsula(m.p(-6, 7.5), m.p(7, 7.5), 1.1, 1.1, ROJO, plano=True)

    def _estela(self, l, sk):
        def punto(p, color):
            x, y = (int(math.floor(v)) for v in l.a_px(p))
            if 1 <= x < W - 1 and 1 <= y < ANCLA[1] and (x, y) not in l.pix:
                l.pix[(x, y)] = color

        for tipo in sk.pose.estela:
            if tipo == "subida":          # arco de viento que sube por delante
                hombro = sk.brazos["cerca"]["hombro"]
                for radio, a0, a1 in ((40, -20, 55), (34, -35, 40), (28, -30, 25)):
                    for a in range(a0 * 2, a1 * 2):
                        rad = math.radians(a / 2)
                        p = (hombro[0] + radio * math.cos(rad), hombro[1] + radio * math.sin(rad))
                        punto(p, AIRE)
                        punto((p[0] + 1, p[1]), AIRE)
            elif tipo.startswith("z"):
                cx, cy = sk.cabeza.o
                for k in range(int(tipo[1])):
                    s = 5 + 2 * k
                    x, y = cx + 13 + 9 * k, cy + 7 + 11 * k
                    for i in range(s):
                        for p in ((x + i, y + s), (x + i, y), (x + i, y + i)):
                            punto(p, ZETA)
                            punto((p[0], p[1] - 1), ZETA)
            else:
                pose = sk.pose
                sk.pose = pose.con(estela=(tipo,))
                super()._estela(l, sk)
                sk.pose = pose
