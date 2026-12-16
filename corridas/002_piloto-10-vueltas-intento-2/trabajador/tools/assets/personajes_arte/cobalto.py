"""Cobalto: luchador de plancha. Mascara con cresta de aleta, capa corta, botas altas."""
from esqueleto import Proporciones, mezcla
from poses import BASE, ang, pie
from render_personaje import CONTORNO, Personaje, rampa, tinte

AZUL = rampa("#2a62d8")
CIAN = rampa("#4fd8e8")
CAPA = rampa("#d8344a")
ORO = rampa("#e8b63a")
BLANCO = (245, 248, 255, 255)


def _plancha():
    """Especial 2: salto y caida en plancha, cuerpo casi horizontal."""
    abierto = dict(mano_c="abierta", mano_l="abierta")
    return [
        BASE.con(h=0.55, torso=30, brazo_c=(-50, 10), brazo_l=(-20, 40),
                 pierna_c=pie(0.34), pierna_l=pie(-0.34)),
        BASE.con(torso=15, brazo_c=(125, 155), brazo_l=(-120, -150), boca="grito",
                 pierna_c=ang(20, -35, 30), pierna_l=ang(-15, -55, 10), **abierto),
        BASE.con(torso=68, x=0.05, cabeza=-18, brazo_c=(105, 100), brazo_l=(130, 125), boca="grito",
                 pierna_c=ang(-65, -95, -80), pierna_l=ang(-45, -110, -100), **abierto),
        BASE.con(torso=82, x=0.05, cabeza=-30, brazo_c=(75, 80), brazo_l=(100, 100), boca="grito",
                 pierna_c=ang(-82, -100, -90), pierna_l=ang(-65, -120, -110), **abierto),
        BASE.con(h=0.45, torso=40, brazo_c=(35, 60), brazo_l=(60, 90),
                 pierna_c=pie(0.45), pierna_l=pie(-0.45)),
    ]


class Arte(Personaje):
    ID = "cobalto"
    ANCHO = 34
    PROP = Proporciones(muslo=22, espinilla=20, torso=26, cuello=2, cabeza=10, brazo=16,
                        antebrazo=15, hombros=26, cadera=16, r_muslo=6.2, r_espinilla=4.6,
                        r_brazo=5.0, r_antebrazo=4.2, r_mano=4.8)
    ANIMACIONES = {"especial2": _plancha()}
    PIEL = rampa("#d09468")

    def atras(self, l, sk):
        """Capa corta: cae de los hombros y se levanta con la accion."""
        m, t = sk.torso, sk.prop.torso
        if sk.pose.torso < -60:        # tumbado: la capa queda bajo la espalda
            l.poligono(m.puntos([(0, t), (-9, t - 3), (-10, 2), (0, 4)]), CAPA, luz=3)
            return
        vuelo = 5 + max(0, sk.pose.torso) * 0.3
        l.poligono([m.p(2, t), m.p(-10, t - 1), m.p(-13 - vuelo * 0.6, t - 14),
                    m.p(-13 - vuelo, -4), m.p(-7 - vuelo * 0.5, 1), m.p(-3, -3), m.p(2, 8)],
                   CAPA, luz=3)

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        r, a = d["rodilla"], d["tobillo"]
        l.capsula(d["raiz"], r, p.r_muslo, p.r_espinilla * 1.05, t(AZUL))
        l.capsula(r, a, p.r_espinilla, p.r_espinilla, t(AZUL))
        alto = mezcla(a, r, 0.72)
        l.capsula(alto, a, p.r_espinilla + 0.9, p.r_espinilla, t(CIAN))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie * 0.85, t(CIAN))
        l.capsula(alto, mezcla(a, r, 0.76), p.r_espinilla + 1, p.r_espinilla + 1, t(ORO), plano=True)

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, b, t = p.hombros / 2, p.cadera / 2, p.torso
        l.poligono(m.puntos([(-b, -3), (b, -3), (b - 1, t * 0.3), (a, t * 0.68), (a - 3, t),
                             (2, t + 2), (-a * 0.7, t), (-a * 0.85, t * 0.6), (-b + 1, t * 0.3)]),
                   AZUL, luz=3)
        # emblema: cometa dorado en el pecho
        l.poligono(m.puntos([(8, t * 0.80), (10, t * 0.60), (5, t * 0.55), (-3, t * 0.42),
                             (3, t * 0.68)]), ORO)
        # calzon y cinturon
        l.poligono(m.puntos([(-b - 0.5, -4), (b + 0.5, -4), (b + 0.5, 3), (-b - 0.5, 3)]), CIAN)
        l.poligono(m.puntos([(-b - 0.5, 2), (b + 0.5, 2), (b + 0.5, 6), (-b - 0.5, 6)]), ORO)

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        c, m = d["codo"], d["mano"]
        l.capsula(d["hombro"], c, p.r_brazo, p.r_antebrazo, t(self.PIEL))
        l.capsula(c, m, p.r_antebrazo, p.r_antebrazo * 0.85, t(self.PIEL))
        l.capsula(mezcla(c, m, 0.4), m, p.r_antebrazo + 0.6, p.r_antebrazo, t(CIAN))
        self.mano(l, sk, lado, t(CIAN))

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        # cresta de aleta: distintiva en la silueta
        l.poligono(m.puntos([(6, r - 2), (1, r + 6), (-7, r + 7), (-12, r + 3), (-14, r - 5),
                             (-8, 2), (-4, r - 2)]), ORO)
        l.elipse(m.o, r, r, AZUL)
        # abertura de la boca y antifaz
        l.poligono(m.puntos([(3, -3), (r - 1, -2.5), (r - 3, -7), (3, -8)]), self.PIEL, plano=True)
        l.poligono(m.puntos([(0, 4), (r - 0.5, 4.5), (r, 0), (2, -0.5)]), CIAN, plano=True)
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(3, 2.5), CONTORNO, 5, 1)
        else:
            l.punto(m.p(4, 3), BLANCO, 3, 2)
            l.punto(m.p(6, 3), CONTORNO, 1, 2)
        if sk.pose.boca in ("grito", "dolor"):
            l.punto(m.p(5, -4), CONTORNO, 3, 2)
        else:
            l.punto(m.p(5, -5), CONTORNO, 3, 1)
