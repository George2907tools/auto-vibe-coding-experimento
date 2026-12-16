"""Tonelada: gigante de fuerza. Torso enorme, panza, overol con tirantes, barba."""
from esqueleto import Proporciones, mezcla
from poses import BASE, pie
from render_personaje import CONTORNO, Personaje, lejano, rampa, tinte

OVEROL = rampa("#3f7f62")
CAMISA = rampa("#d9702c")
BARBA = rampa("#5a2f1e")
METAL = rampa("#e0c060")
BLANCO = (250, 246, 238, 255)


def _terremoto():
    """Especial 1: alza los punos y golpea el suelo."""
    ancho = dict(pierna_c=pie(0.55), pierna_l=pie(-0.55))
    return [
        BASE.con(torso=-4, h=0.82, brazo_c=(-70, -140), brazo_l=(60, 120), **ancho),
        BASE.con(torso=-16, h=0.90, brazo_c=(-120, -160), brazo_l=(120, 160), boca="grito", **ancho),
        BASE.con(torso=46, h=0.34, x=-0.25, cabeza=-36, compr=0.9, estira=1.2,
                 brazo_c=(50, 30), brazo_l=(36, 18), boca="grito", estela=("suelo",), **ancho),
        BASE.con(torso=50, h=0.30, x=-0.25, cabeza=-40, compr=0.9, estira=1.2,
                 brazo_c=(46, 26), brazo_l=(32, 14), boca="grito", estela=("suelo",), **ancho),
        BASE.con(torso=22, h=0.66, brazo_c=(20, 90), brazo_l=(40, 110), **ancho),
    ]


def _embestida():
    """Especial 2: carga con el hombro por delante."""
    return [
        BASE.con(torso=-10, x=-0.12, h=0.74, brazo_c=(-55, 30), brazo_l=(40, 100),
                 pierna_c=pie(0.30), pierna_l=pie(-0.50)),
        BASE.con(torso=32, h=0.66, cabeza=-18, brazo_c=(-20, 95), brazo_l=(-60, -20),
                 pierna_c=pie(0.55), pierna_l=pie(-0.55)),
        BASE.con(torso=42, x=0.10, h=0.62, cabeza=-30, brazo_c=(-30, 80), brazo_l=(-80, -40),
                 boca="grito", estela=("carga",), pierna_c=pie(0.52, 0.10), pierna_l=pie(-0.62)),
        BASE.con(torso=46, x=0.12, h=0.60, cabeza=-34, brazo_c=(-35, 75), brazo_l=(-85, -50),
                 boca="grito", estela=("carga",), pierna_c=pie(0.62), pierna_l=pie(-0.50, 0.14)),
        BASE.con(torso=24, h=0.76, brazo_c=(20, 110), brazo_l=(40, 110),
                 pierna_c=pie(0.40), pierna_l=pie(-0.40)),
    ]


def _victoria():
    """Saca biceps a los dos lados (los brazos en alto no caben a 110 px)."""
    pies = dict(pierna_c=pie(0.44), pierna_l=pie(-0.44))
    return [BASE.con(torso=-4, h=0.84 - 0.02 * d, cabeza=-8, boca="sonrisa",
                     brazo_c=(-82 - 4 * d, -188 - 4 * d), brazo_l=(92 + 4 * d, 180 + 5 * d), **pies)
            for d in (0, 1, 2, 1)]


class Arte(Personaje):
    ID = "tonelada"
    ANCHO = 52
    PROP = Proporciones(muslo=22, espinilla=22, torso=43, cuello=0, cabeza=11, brazo=20,
                        antebrazo=18, hombros=42, cadera=30, r_muslo=9.0, r_espinilla=7.0,
                        r_brazo=8.0, r_antebrazo=6.8, r_mano=7.0, r_pie=5.0, largo_pie=11)
    ANIMACIONES = {"especial": _terremoto(), "especial2": _embestida(), "victoria": _victoria()}
    PIEL = rampa("#e0a47a")

    def ajustar(self, anim, i, pose):
        if pose.estira > 1 and anim in ("golpe", "golpe_agachado"):  # brazos largos de por si
            return pose.con(x=pose.x - 0.18, estira=1.2)
        if anim == "recibir_golpe":
            return pose.con(x=pose.x + 0.10)
        if anim == "saltar" and i == 1:          # brazos abajo del borde superior
            return pose.con(brazo_c=(95, 140), brazo_l=(80, 130))
        if anim == "caer" and i == 2:             # cuerpo demasiado largo para el cuadro
            return pose.con(brazo_c=(20, 70))
        if anim == "levantarse" and i == 1:
            return pose.con(x=-0.2, torso=32, brazo_c=(5, 20), brazo_l=(30, 60))
        if anim in ("agacharse", "golpe_agachado", "bloqueo_agachado") and pose.h < 0.45:
            return pose.con(x=pose.x - 0.14)     # torso y brazos muy adelantados
        return pose

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        r, a = d["rodilla"], d["tobillo"]
        l.capsula(d["raiz"], r, p.r_muslo, p.r_espinilla * 1.1, t(OVEROL))
        l.capsula(r, a, p.r_espinilla, p.r_espinilla * 0.9, t(OVEROL))
        l.capsula(mezcla(a, r, 0.3), a, p.r_espinilla + 0.6, p.r_pie + 1, t(self.BOTA))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie * 0.9, t(self.BOTA))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        h, c, m = d["hombro"], d["codo"], d["mano"]
        l.capsula(h, c, p.r_brazo, p.r_antebrazo, t(self.PIEL))
        l.capsula(h, mezcla(h, c, 0.45), p.r_brazo + 0.8, p.r_brazo + 0.4, t(CAMISA))
        l.capsula(c, m, p.r_antebrazo, p.r_antebrazo * 0.75, t(self.PIEL))
        l.capsula(mezcla(c, m, 0.75), m, p.r_antebrazo, p.r_antebrazo * 0.9, t(self.BOTA))
        self.mano(l, sk, lado, t(self.PIEL))

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, t = p.hombros / 2, p.torso
        # camisa: espalda ancha y hombros
        l.poligono(m.puntos([(-14, -4), (13, -4), (a - 1, t * 0.6), (a - 4, t * 0.95),
                             (6, t + 2), (-10, t + 2), (-a, t * 0.82), (-a + 1, t * 0.45)]),
                   CAMISA, luz=4)
        # panza adelantada
        l.elipse(m.p(8, t * 0.34), 18, 16, CAMISA, luz=4)
        # overol: pantalon alto, peto y tirantes
        l.poligono(m.puntos([(-13, -5), (12, -5), (21, 1), (27, t * 0.22), (25, t * 0.34),
                             (8, t * 0.28), (-17, t * 0.34), (-17, 5)]), OVEROL, luz=4)
        l.poligono(m.puntos([(2, t * 0.26), (20, t * 0.32), (16, t * 0.66), (4, t * 0.68)]),
                   OVEROL, luz=3)
        l.capsula(m.p(2, t * 0.62), m.p(-9, t + 1), 2.6, 2.6, OVEROL)
        l.capsula(m.p(14, t * 0.62), m.p(9, t * 0.96), 2.2, 2.2, lejano(OVEROL))
        for f in (3, 13):
            l.punto(m.p(f, t * 0.62), METAL[2], 2, 2)

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        l.elipse(m.o, r, r, self.PIEL)
        l.elipse(m.p(-4, 0), 3, 3.5, self.PIEL)                  # oreja
        boca = sk.pose.boca
        # barba grande que cae sobre el pecho
        l.poligono(m.puntos([(-5, 2), (0, -2), (6, -2), (r + 2, -3), (r + 4, -10), (r, -17),
                             (5, -19), (-1, -14), (-6, -6)]), BARBA, luz=3)
        l.capsula(m.p(3, -2), m.p(r + 1, -3), 2.2, 2.2, BARBA)   # bigote
        if boca in ("grito", "dolor"):
            l.punto(m.p(5, -4), CONTORNO, 5, 4)
        elif boca == "sonrisa":
            l.punto(m.p(4, -5), BLANCO, 6, 2)
        l.elipse(m.p(r - 0.5, 0), 3, 3, self.PIEL)               # nariz
        l.punto(m.p(1, 5), BARBA[0], 9, 2)                        # ceja
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(3, 2), CONTORNO, 4, 1)
        else:
            l.punto(m.p(4, 2), CONTORNO, 2, 2)
