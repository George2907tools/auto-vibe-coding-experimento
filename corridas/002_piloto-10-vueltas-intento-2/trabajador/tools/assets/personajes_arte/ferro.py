"""Ferro: boxeador de acero. Triangulo invertido: hombreras y puños enormes, piernas delgadas."""
from esqueleto import Proporciones, direccion, mezcla, sumar
from poses import BASE, pie
from render_personaje import CONTORNO, Personaje, rampa, tinte

ACERO = rampa("#8d9db5")
OSCURO = rampa("#343c52")
COBRE = rampa("#c8713a")
ROJO = rampa("#d23a2e")
VISOR = (255, 196, 60, 255)
BRILLO = (236, 244, 255, 255)


def _martillo():
    """Especial 1: arma el brazo atras y avanza con un puñetazo de cuerpo entero."""
    return [
        BASE.con(torso=-10, x=-0.06, h=0.82, brazo_c=(-72, -40), brazo_l=(60, 125),
                 pierna_c=pie(0.20), pierna_l=pie(-0.50)),
        BASE.con(torso=12, x=-0.04, h=0.70, brazo_c=(-80, 30), brazo_l=(75, 130), boca="grito",
                 pierna_c=pie(0.55), pierna_l=pie(-0.60)),
        BASE.con(torso=30, x=0.04, h=0.66, cabeza=-16, estira=1.18, brazo_c=(84, 90),
                 brazo_l=(-60, 0), boca="grito", estela=("carga", "mano"),
                 pierna_c=pie(0.62), pierna_l=pie(-0.72)),
        BASE.con(torso=34, x=-0.02, h=0.64, cabeza=-20, estira=1.18, brazo_c=(80, 84),
                 brazo_l=(-70, -20), boca="grito", estela=("carga",),
                 pierna_c=pie(0.66), pierna_l=pie(-0.66)),
        BASE.con(torso=14, h=0.80, brazo_c=(30, 110), brazo_l=(50, 130),
                 pierna_c=pie(0.40), pierna_l=pie(-0.42)),
    ]


def _piston():
    """Especial 2: dos golpes plantado: directo bajo al cuerpo y gancho ascendente."""
    pies = dict(pierna_c=pie(0.52), pierna_l=pie(-0.54))
    return [
        BASE.con(torso=4, h=0.70, brazo_c=(-75, 70), brazo_l=(-55, 85), **pies),
        BASE.con(torso=34, h=0.58, x=0.04, cabeza=-22, estira=1.2, brazo_c=(64, 80),
                 brazo_l=(-70, 30), boca="grito", estela=("mano",), **pies),
        BASE.con(torso=12, h=0.60, brazo_c=(-20, 95), brazo_l=(-80, -10), boca="grito", **pies),
        BASE.con(torso=-10, h=0.90, x=0.10, cabeza=4, brazo_c=(-45, 50), brazo_l=(100, 152),
                 boca="grito", estela=("gancho",), **pies),
        BASE.con(torso=8, h=0.82, brazo_c=(25, 115), brazo_l=(60, 130), **pies),
    ]


def _victoria():
    """Alza el guante y lo bombea; saltan chispas."""
    return [BASE.con(torso=-8, h=0.92 - 0.01 * d, cabeza=-6, boca="sonrisa",
                     brazo_c=(86 - 9 * d, 166 - 5 * d), brazo_l=(-20, 70),
                     estela=("chispas",) if d == 0 else (),
                     pierna_c=pie(0.36), pierna_l=pie(-0.38))
            for d in (0, 1, 2, 1)]


class Arte(Personaje):
    ID = "ferro"
    ANCHO = 44
    PROP = Proporciones(muslo=24, espinilla=23, torso=33, cuello=4, cabeza=7.2, brazo=17,
                        antebrazo=17, hombros=38, cadera=12, r_muslo=4.2, r_espinilla=3.0,
                        r_brazo=6.0, r_antebrazo=6.6, r_mano=9.0, r_pie=3.6, largo_pie=8)
    ANIMACIONES = {"especial": _martillo(), "especial2": _piston(), "victoria": _victoria()}
    PIEL = rampa("#a9704c")
    ORDEN = ("atras", "brazo_lejos", "pierna_lejos", "pierna_cerca", "torso_base",
             "cabeza", "delante", "brazo_cerca")

    def ajustar(self, anim, i, pose):
        if anim == "reposo":
            d = pose.brazo_c[0] - 20
            return pose.con(torso=10, x=-0.04, brazo_c=(-4 + d, 118 + d), brazo_l=(34 + d, 132 + d))
        if anim == "golpe" and i == 1:
            return pose.con(x=0.14, estira=1.22)
        if anim == "saltar" and i == 1:          # guantes pesados: no suben sobre la cabeza
            return pose.con(brazo_c=(60, 130), brazo_l=(-30, 20))
        if anim == "caer" and i < 2:
            return pose.con(x=pose.x + 0.08, brazo_c=(95, 130), brazo_l=(70, 110))
        if anim == "levantarse" and i == 1:
            return pose.con(x=-0.15, brazo_c=(10, 20), brazo_l=(40, 70))
        if anim == "golpe_agachado" and i == 1:
            return pose.con(x=-0.08, estira=1.12)
        if anim == "caer" and i >= 2:           # guantes pegados al cuerpo
            return pose.con(brazo_c=(50, 90), brazo_l=(70, 90))
        return pose

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        r, a = d["rodilla"], d["tobillo"]
        l.capsula(d["raiz"], r, p.r_muslo, p.r_espinilla, t(OSCURO))
        l.capsula(r, a, p.r_espinilla, p.r_espinilla * 0.9, t(OSCURO))
        l.elipse(r, 4, 4, t(ACERO))
        l.capsula(mezcla(a, r, 0.4), a, p.r_pie, p.r_pie + 0.8, t(ROJO))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie, t(ROJO))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        h, c, m = d["hombro"], d["codo"], d["mano"]
        l.capsula(h, c, p.r_brazo * 0.75, p.r_brazo * 0.75, t(OSCURO))
        l.capsula(c, m, p.r_antebrazo * 0.8, p.r_antebrazo, t(ACERO))
        l.capsula(mezcla(c, m, 0.55), mezcla(c, m, 0.68), p.r_antebrazo + 0.6,
                  p.r_antebrazo + 0.6, t(COBRE))
        # guante de acero al rojo
        u = direccion(d["ang"])
        g = sumar(m, u, 2)
        l.elipse(g, p.r_mano, p.r_mano, t(ROJO))
        n = (-u[1], u[0])
        l.capsula(sumar(sumar(g, u, 4), n, 4), sumar(sumar(g, u, 4), n, -4), 2, 2, t(ACERO))
        # hombrera enorme con remaches
        l.elipse((h[0], h[1]), 10.5, 8.5, t(ACERO))
        l.capsula((h[0] - 8, h[1] - 3), (h[0] + 8, h[1] - 3), 1.6, 1.6, t(COBRE))
        for dx in (-5, 0, 5):
            l.punto((h[0] + dx, h[1] + 4), t(ACERO)[2] if dx else BRILLO, 2, 2)

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, b, t = p.hombros / 2, p.cadera / 2, p.torso
        l.poligono(m.puntos([(-b, -3), (b, -3), (b, t * 0.28), (a - 1, t * 0.70), (a - 5, t + 1),
                             (-a + 4, t + 1), (-a, t * 0.72), (-b, t * 0.28)]), ACERO, luz=4)
        l.poligono(m.puntos([(-b + 1, t * 0.28), (b - 1, t * 0.28), (b + 2, t * 0.45),
                             (-b - 2, t * 0.45)]), OSCURO)
        l.elipse(m.p(6, t * 0.68), 4.5, 4.5, COBRE)              # manometro del pecho
        l.punto(m.p(5, t * 0.68 + 1), BRILLO, 2, 2)
        l.poligono(m.puntos([(-b - 1, -4), (b + 1, -4), (b + 1, 3), (-b - 1, 3)]), COBRE)
        l.poligono(m.puntos([(-b - 1, -4), (b + 1, -4), (b + 4, -11), (1, -8), (-b - 3, -11)]), ROJO)

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        l.elipse(m.o, r, r, self.PIEL)
        # casco redondo con cresta baja y protector de mandibula
        l.poligono(m.puntos([(-r - 1, -3), (-r - 1, 4), (-4, r + 2), (3, r + 2), (r + 1, 4),
                             (r + 1, 1), (-1, 1), (-2, -5)]), ACERO)
        l.capsula(m.p(-5, r + 2), m.p(3, r + 2), 1.5, 1.5, COBRE)
        l.punto(m.p(-4, 1), COBRE[1], 3, 3)
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(2, 0), CONTORNO, 5, 1)
        else:
            l.punto(m.p(2, 1), VISOR, 5, 2)
        if sk.pose.boca in ("grito", "dolor"):
            l.punto(m.p(3, -3), CONTORNO, 4, 3)
        elif sk.pose.boca == "sonrisa":
            l.punto(m.p(3, -3), BRILLO, 4, 1)
        else:
            l.punto(m.p(3, -4), CONTORNO, 3, 1)

    def _estela(self, l, sk):
        propios = [t for t in sk.pose.estela if t in ("gancho", "chispas")]
        sk.pose = sk.pose.con(estela=tuple(t for t in sk.pose.estela if t not in propios))
        super()._estela(l, sk)
        if "gancho" in propios:          # arco vertical bajo el puño lejano
            x, y = sk.brazos["lejos"]["mano"]
            with l.grupo():
                for s in (-1, 1):
                    l.capsula((x + 5 * s + 3, y - 6), (x + 5 * s - 4, y - 24), 1.4, 0.6,
                              rampa("#ffd070"), plano=True)
        if "chispas" in propios:          # destellos sobre el guante alzado
            x, y = sk.brazos["cerca"]["mano"]
            with l.grupo():
                for dx, dy in ((12, 3), (10, 11), (2, 14)):
                    l.capsula((x + dx * 0.75, y + dy * 0.75), (x + dx * 1.2, y + dy * 1.2), 1.3, 0.8,
                              rampa("#ffd070"), plano=True)
