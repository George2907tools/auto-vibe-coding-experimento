"""Ventisca: patadas de remolino. Delgada, piernas largas, coleta y bufanda larga que ondea."""
import math

from esqueleto import Proporciones, mezcla, sumar
from poses import BASE, ang, pie
from render_personaje import ANCLA, CONTORNO, W, Personaje, rampa, tinte

TOP = rampa("#22b89c")
MALLA = rampa("#dfe8f6")
BUFANDA = rampa("#ff5c9d")
PELO = rampa("#f4f0ff")
BOTA = rampa("#7a3fc0")
HIELO = (190, 245, 255, 255)
BLANCO = (255, 255, 255, 255)


def _remolino():
    """Especial 1: patada giratoria que avanza."""
    abiertos = dict(mano_c="abierta", mano_l="abierta")
    return [
        BASE.con(h=0.70, torso=20, brazo_c=(-60, -20), brazo_l=(70, 130),
                 pierna_c=pie(0.30), pierna_l=pie(-0.34)),
        BASE.con(h=0.96, x=0.02, torso=-30, brazo_c=(-95, -80), brazo_l=(100, 110), boca="grito",
                 pierna_c=ang(95, 95, 155), pierna_l=ang(5, -20, 40), estela=("remolino",), **abiertos),
        BASE.con(h=0.96, x=0.10, torso=34, cabeza=-22, brazo_c=(85, 95), brazo_l=(-95, -100), boca="grito",
                 pierna_c=ang(8, -15, 45), pierna_l=ang(-98, -100, -150), estela=("remolino2",), **abiertos),
        BASE.con(h=0.96, x=0.18, torso=-32, brazo_c=(-105, -95), brazo_l=(95, 100), boca="grito",
                 pierna_c=ang(100, 100, 160), pierna_l=ang(0, -40, 30), estela=("remolino",), **abiertos),
        BASE.con(h=0.76, x=0.14, torso=14, brazo_c=(-40, 30), brazo_l=(60, 110),
                 pierna_c=pie(0.52), pierna_l=pie(-0.30)),
    ]


def _agujas():
    """Especial 2: tres patadas rapidas (alta, media y baja) con agujas de hielo."""
    apoyo = pie(-0.16)
    g = dict(brazo_c=(25, 150), brazo_l=(45, 160), pierna_l=apoyo)
    return [
        BASE.con(torso=-6, h=0.93, pierna_c=ang(105, -40, 30), **g),
        BASE.con(torso=-38, h=0.93, x=-0.02, pierna_c=ang(132, 132, 185), boca="grito",
                 estela=("aguja",), **g),
        BASE.con(torso=-22, h=0.93, x=0.02, pierna_c=ang(92, 92, 140), boca="grito",
                 estela=("aguja",), **g),
        BASE.con(torso=-8, h=0.90, x=0.04, pierna_c=ang(55, 55, 105), boca="grito",
                 estela=("aguja",), **g),
        BASE.con(torso=4, h=0.90, pierna_c=ang(55, -20, 60), **g),
    ]


def _victoria():
    """Saludo con dos dedos en la sien, mano en la cadera y un pie levantado atras."""
    return [BASE.con(torso=4, h=0.94 - 0.02 * d, cabeza=8 + 3 * d, boca="sonrisa", ojos="cerrados",
                     brazo_c=(100 + 4 * d, 212), brazo_l=(-55, 55), mano_c="dedos",
                     pierna_c=pie(0.04), pierna_l=ang(-8, -118 - 8 * d, -70))
            for d in (0, 1, 2, 1)]


class Arte(Personaje):
    ID = "ventisca"
    ANCHO = 28
    PROP = Proporciones(muslo=22, espinilla=22, torso=20, cuello=2, cabeza=8.5, brazo=15,
                        antebrazo=14, hombros=17, cadera=13, r_muslo=5.0, r_espinilla=3.4,
                        r_brazo=3.6, r_antebrazo=3.0, r_mano=3.6, r_pie=3.2, largo_pie=8)
    ANIMACIONES = {"especial": _remolino(), "especial2": _agujas(), "victoria": _victoria()}
    PIEL = rampa("#e8b08a")

    def ajustar(self, anim, i, pose):
        if anim in ("golpe", "golpe_agachado") and pose.estira > 1:
            return pose.con(x=pose.x + 0.04)
        return pose

    def atras(self, l, sk):
        """Cola larga de la bufanda y coleta: ondean segun la accion."""
        m, c, t = sk.torso, sk.cabeza, sk.prop.torso
        r = sk.prop.cabeza
        cuello = m.p(-2, t)
        if sk.pose.torso < -60:
            l.capsula(cuello, sumar(cuello, (14, 3)), 3, 2, BUFANDA)
        else:
            fase = sk.pose.h * 40 + sk.pose.x * 20 + sk.pose.brazo_c[0] * 0.05
            onda = math.sin(fase) * 3
            vuelo = max(0, sk.pose.torso) * 0.2
            p1 = (cuello[0] - 11, cuello[1] - 1 + onda)
            p2 = (cuello[0] - 21, max(6, cuello[1] - 7 - onda + vuelo))
            p3 = (cuello[0] - 31, max(5, cuello[1] - 5 + onda + vuelo))
            l.capsula(cuello, p1, 3.4, 3.0, BUFANDA)
            l.capsula(p1, p2, 3.0, 2.6, BUFANDA)
            l.capsula(p2, p3, 2.6, 1.6, BUFANDA)
        # coleta alta
        a, b = c.p(-r + 1, r - 2), c.p(-r - 9, r - 4)
        d = c.p(-r - 14, -9)
        b = (b[0], max(5, b[1]))
        d = (d[0], max(4, d[1]))
        l.capsula(a, b, 2.0, 4.0, PELO)
        l.capsula(b, d, 4.0, 0.8, PELO)
        l.capsula(a, mezcla(a, b, 0.25), 2.6, 2.6, BUFANDA, plano=True)     # liga

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        r, a = d["rodilla"], d["tobillo"]
        l.capsula(d["raiz"], r, p.r_muslo, p.r_espinilla * 1.1, t(MALLA))
        l.capsula(r, a, p.r_espinilla, p.r_espinilla * 0.85, t(MALLA))
        l.capsula(mezcla(a, r, 0.45), a, p.r_espinilla + 0.8, p.r_pie, t(BOTA))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie * 0.8, t(BOTA))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        c, m = d["codo"], d["mano"]
        l.capsula(d["hombro"], c, p.r_brazo, p.r_antebrazo, t(self.PIEL))
        l.capsula(c, m, p.r_antebrazo, p.r_antebrazo * 0.85, t(self.PIEL))
        l.capsula(mezcla(c, m, 0.45), m, p.r_antebrazo + 0.6, p.r_antebrazo, t(BOTA))
        forma = sk.pose.mano_c if lado == "cerca" else sk.pose.mano_l
        self.mano(l, sk, lado, t(self.PIEL))
        if forma == "dedos":
            l.capsula(m, (m[0] - 3, m[1] + 8), 1.4, 1.2, t(self.PIEL))

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, b, t = p.hombros / 2, p.cadera / 2, p.torso
        l.poligono(m.puntos([(-b, -3), (b, -3), (b - 2.5, t * 0.35), (a, t * 0.72), (a - 3, t + 1),
                             (-a * 0.7, t + 1), (-a * 0.8, t * 0.65), (-b + 2, t * 0.3)]), TOP, luz=3)
        l.poligono(m.puntos([(-b - 0.5, -4), (b + 0.5, -4), (b, 3), (-b, 3)]), MALLA)
        l.poligono(m.puntos([(-b, 2), (b, 2), (b, 5), (-b, 5)]), BUFANDA, plano=True)

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        l.elipse(m.o, r, r, self.PIEL)
        l.poligono(m.puntos([(r, 2), (r - 1, r - 1), (3, r + 2), (-4, r + 2), (-r - 1, r - 4),
                             (-r - 1, -3), (-r + 3, -5), (-3, 3), (3, 4), (6, 2)]), PELO, luz=2)
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(3, 0.5), CONTORNO, 4, 1)
        else:
            l.punto(m.p(3, 1), CONTORNO, 2, 3)
        if sk.pose.boca in ("grito", "dolor"):
            l.punto(m.p(4, -4), CONTORNO, 3, 2)
        elif sk.pose.boca == "sonrisa":
            l.punto(m.p(3, -4), CONTORNO, 4, 1)

    def delante(self, l, sk):
        """Vuelta de la bufanda al cuello, por encima de la cabeza y el torso."""
        m, t = sk.torso, sk.prop.torso
        l.capsula(m.p(-5, t + 1), m.p(5, t - 0.5), 3.2, 3.2, BUFANDA)

    def _estela(self, l, sk):
        def punto(p, color):
            x, y = (int(math.floor(v)) for v in l.a_px(p))
            if 1 <= x < W - 1 and 1 <= y < ANCLA[1] and (x, y) not in l.pix:
                l.pix[(x, y)] = color

        for tipo in sk.pose.estela:
            if tipo.startswith("remolino"):
                cx, cy = sk.cadera
                giro = 0 if tipo == "remolino" else math.pi
                for radio, alto, dy in ((36, 9, 4), (28, 7, -14), (22, 5, 20)):
                    for k in range(120):
                        a = giro + math.radians(-70 + k * 1.7)
                        p = (cx + radio * math.cos(a), cy + dy + alto * math.sin(a))
                        punto(p, HIELO)
                        punto((p[0], p[1] + 1), BLANCO)
            elif tipo == "aguja":
                fin = sk.piernas["cerca"]["punta"]
                rod = sk.piernas["cerca"]["rodilla"]
                dx, dy = fin[0] - rod[0], fin[1] - rod[1]
                n = math.hypot(dx, dy) or 1
                u, v = (dx / n, dy / n), (-dy / n, dx / n)
                for lado, desde in ((-6, 3), (0, 7), (6, 3)):
                    a = sumar(sumar(fin, u, desde), v, lado)
                    for k in range(11):
                        punto(sumar(a, u, k), BLANCO if k > 6 else HIELO)
                        if 1 < k < 7:
                            punto(sumar(sumar(a, u, k), v, 1), HIELO)
            else:
                pose = sk.pose
                sk.pose = pose.con(estela=(tipo,))
                super()._estela(l, sk)
                sk.pose = pose
