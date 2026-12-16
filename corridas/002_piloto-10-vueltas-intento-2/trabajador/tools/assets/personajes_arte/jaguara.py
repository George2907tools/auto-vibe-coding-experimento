"""Jaguara: acrobata de garras. Postura baja, capucha con orejas, cola larga y garras."""
from esqueleto import Proporciones, direccion, mezcla, sumar
from poses import AGACHADO, BASE, ang, pie
from render_personaje import CONTORNO, Personaje, rampa, tinte

PELAJE = rampa("#e39a2b")
CREMA = rampa("#f2dfae")
FAJA = rampa("#1f9e8a")
MANCHA = (84, 44, 30, 255)
GARRA = (255, 250, 232, 255)
OJO = (150, 255, 90, 255)

ABIERTO = dict(mano_c="abierta", mano_l="abierta")


def _zarpazo():
    """Especial 1: deslizamiento a ras de suelo, de cabeza, con las garras por delante."""
    liso = dict(torso=76, h=0.20, cabeza=-60, compr=1.0, boca="grito", **ABIERTO,
                pierna_c=ang(-48, -102, -90), pierna_l=ang(-30, -112, -100))
    return [
        AGACHADO.con(x=-0.2, torso=36, brazo_c=(-60, -20), brazo_l=(-30, 30), **ABIERTO),
        BASE.con(h=0.36, torso=60, x=-0.15, cabeza=-36, brazo_c=(20, 80), brazo_l=(-70, -30),
                 pierna_c=pie(0.30), pierna_l=pie(-0.65), **ABIERTO),
        BASE.con(x=-0.16, brazo_c=(70, 96), brazo_l=(58, 86), estela=("carga", "mano"), **liso),
        BASE.con(x=-0.16, brazo_c=(62, 92), brazo_l=(74, 98), estela=("carga",), **liso),
        AGACHADO.con(brazo_c=(40, 110), brazo_l=(50, 120), **ABIERTO),
    ]


def _salto_felino():
    """Especial 2: salta y cae en picado desde arriba, garras hacia abajo."""
    return [
        AGACHADO.con(h=0.32, torso=52, brazo_c=(-55, -15), brazo_l=(-75, -35), **ABIERTO),
        BASE.con(h=1.0, torso=12, brazo_c=(140, 166), brazo_l=(158, 180), boca="grito",
                 pierna_c=ang(12, -30, 30), pierna_l=ang(-24, -55, 5), **ABIERTO),
        BASE.con(h=0.95, torso=112, cabeza=-55, x=-0.22, brazo_c=(48, 40), brazo_l=(28, 24),
                 boca="grito", pierna_c=ang(-128, -168, -150), pierna_l=ang(-105, -150, -130), **ABIERTO),
        BASE.con(h=0.75, torso=104, cabeza=-52, x=-0.06, brazo_c=(62, 46), brazo_l=(40, 30),
                 boca="grito", estela=("mano",),
                 pierna_c=ang(-112, -150, -130), pierna_l=ang(-90, -135, -115), **ABIERTO),
        AGACHADO.con(torso=50, brazo_c=(45, 45), brazo_l=(65, 70), **ABIERTO),
    ]


def _victoria():
    """Se yergue y se lame la garra, meneando la cola."""
    return [BASE.con(torso=2, h=0.90 - 0.015 * d, cabeza=12 + 3 * d, boca="sonrisa", ojos="cerrados",
                     brazo_c=(38, 148 + 6 * d), brazo_l=(-48 - 8 * d, -20 - 10 * d), mano_c="abierta",
                     pierna_c=pie(0.22), pierna_l=pie(-0.24))
            for d in (0, 1, 2, 1)]


class Arte(Personaje):
    ID = "jaguara"
    ANCHO = 34
    PROP = Proporciones(muslo=24, espinilla=23, torso=27, cuello=2, cabeza=9.5, brazo=16,
                        antebrazo=15, hombros=21, cadera=14, r_muslo=5.6, r_espinilla=3.6,
                        r_brazo=3.9, r_antebrazo=3.6, r_mano=4.6, r_pie=3.4)
    ANIMACIONES = {"especial": _zarpazo(), "especial2": _salto_felino(), "victoria": _victoria()}
    PIEL = rampa("#b9774f")
    ORDEN = ("atras", "brazo_lejos", "pierna_lejos", "pierna_cerca", "torso_base",
             "cabeza", "delante", "brazo_cerca")

    def ajustar(self, anim, i, pose):
        # postura felina: cuerpo inclinado y rodillas flexionadas en las poses erguidas
        if anim in ("reposo", "caminar", "bloqueo"):
            extra = 24 if anim != "bloqueo" else 6
            p = pose.con(torso=pose.torso + extra, h=pose.h - 0.13, cabeza=pose.cabeza - 10,
                         x=pose.x - 0.20)
            if anim == "bloqueo":
                return p
            dc, dl = pose.brazo_c[0] - 20, pose.brazo_l[0] - 30
            return p.con(brazo_c=(12 + dc, 112 + dc), brazo_l=(48 + dl, 124 + dl),
                         mano_c="abierta", mano_l="abierta")
        if anim in ("golpe", "golpe_agachado") and i == 1:   # las garras alargan el alcance
            return pose.con(x=pose.x - 0.09, mano_c="abierta", mano_l="abierta")
        if anim in ("golpe", "golpe_agachado", "ataque_aereo"):
            return pose.con(mano_c="abierta", mano_l="abierta")
        if anim == "caer" and i == 1:
            return pose.con(x=0.12)
        return pose

    def atras(self, l, sk):
        """Cola larga anillada que nace de la cadera."""
        t = sk.pose.torso
        x, y = sk.cadera
        x -= 4
        if t < -55:                      # tumbada: la cola queda en el suelo, junto a las piernas
            pts = [(x, y), (x + 6, 3), (x + 16, 2.5), (x + 26, 4)]
        elif t > 52:                     # lanzada: cola hacia arriba para equilibrar
            pts = [(x, y), (x - 8, y + 6), (x - 9, y + 17), (x - 2, y + 25)]
        else:
            onda = max(-6, min(8, (sk.pose.brazo_l[0] - 40) * 0.25))
            pts = [(x, y), (x - 13, y - 8 + onda * 0.3), (x - 26, y - 2 + onda),
                   (x - 28, y + 14 + onda), (x - 20, y + 25 + onda)]
        pts = [(max(px, -58), max(py, 3)) for px, py in pts]
        for k, (a, b) in enumerate(zip(pts, pts[1:])):
            l.capsula(a, b, 3.2, 2.9, PELAJE)
        for a, b in zip(pts[1:], pts[2:]):
            c = mezcla(a, b, 0.45)
            l.capsula(a, mezcla(a, b, 0.18), 3.2, 3.2, (MANCHA,) * 3, plano=True)
            l.punto((c[0], c[1] + 1), MANCHA, 2, 2)
        l.capsula(mezcla(pts[-2], pts[-1], 0.5), pts[-1], 3.3, 3.0, (MANCHA,) * 3, plano=True)

    def _motas(self, l, a, b, lado):
        color = MANCHA if lado == "cerca" else (66, 34, 30, 255)
        for f, dx in ((0.25, -2), (0.55, 1), (0.82, -1)):
            x, y = mezcla(a, b, f)
            l.punto((x + dx, y + 1), color, 2, 2)

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        h, r, a = d["raiz"], d["rodilla"], d["tobillo"]
        l.capsula(h, r, p.r_muslo, p.r_espinilla * 1.1, t(PELAJE))
        l.capsula(r, a, p.r_espinilla * 1.1, p.r_espinilla * 0.85, t(PELAJE))
        self._motas(l, h, r, lado)
        l.capsula(mezcla(a, r, 0.4), a, p.r_espinilla + 0.4, p.r_espinilla, t(FAJA))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie, t(CREMA))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        h, c, m = d["hombro"], d["codo"], d["mano"]
        l.capsula(h, c, p.r_brazo, p.r_antebrazo, t(self.PIEL))
        l.capsula(c, m, p.r_antebrazo, p.r_antebrazo * 0.85, t(self.PIEL))
        l.capsula(mezcla(c, m, 0.3), m, p.r_antebrazo + 0.8, p.r_antebrazo + 0.5, t(PELAJE))
        self._motas(l, c, m, lado)
        # zarpa y tres garras curvas
        u = direccion(d["ang"])
        n = (-u[1], u[0])
        z = sumar(m, u, 1.5)
        l.elipse(z, p.r_mano, p.r_mano, t(PELAJE))
        largo = 6 if (sk.pose.mano_c if lado == "cerca" else sk.pose.mano_l) == "abierta" else 3
        for s in (-1, 0, 1):
            base = sumar(sumar(z, u, p.r_mano * 0.7), n, s * 3)
            punta = sumar(sumar(base, u, largo), n, s * 1.2 - 1)
            l.capsula(base, punta, 1.1, 0.6, (GARRA,) * 3, plano=True)

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, b, t = p.hombros / 2, p.cadera / 2, p.torso
        l.poligono(m.puntos([(-b, -3), (b, -3), (b - 2, t * 0.35), (a, t * 0.72), (a - 3, t + 1),
                             (-a * 0.7, t + 1), (-a, t * 0.68), (-b + 1.5, t * 0.32)]), PELAJE, luz=3)
        l.poligono(m.puntos([(a - 2, t * 0.82), (b - 1, t * 0.18), (1, t * 0.2), (2, t * 0.74)]),
                   CREMA, luz=2)
        for f, u in ((-5, 0.72), (-3, 0.47), (-7, 0.55)):
            l.punto(m.p(f, t * u), MANCHA, 3, 2)
        # faja turquesa con el cabo colgando
        l.poligono(m.puntos([(-b - 0.5, -1), (b + 0.5, -1), (b + 0.5, 4), (-b - 0.5, 4)]), FAJA)
        l.poligono(m.puntos([(1, 1), (5, 1), (4, -9), (0, -7)]), FAJA)

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        # orejas puntiagudas de la capucha
        l.poligono(m.puntos([(-9, 4), (-8, r + 8), (-1, r - 1)]), PELAJE)
        l.poligono(m.puntos([(0, r - 2), (6, r + 8), (8, 3)]), PELAJE)
        l.poligono(m.puntos([(2.5, r - 1), (5.5, r + 4), (6, r - 3)]), CREMA, plano=True)
        l.elipse(m.o, r, r, PELAJE)
        l.punto(m.p(-5, 4), MANCHA, 3, 2)
        l.punto(m.p(-1, 8), MANCHA, 2, 2)
        # rostro dentro de la capucha
        l.poligono(m.puntos([(1, 4), (r - 1, 4), (r + 0.5, -2), (r - 3, -7), (2, -6)]), self.PIEL,
                   plano=True)
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(4, 1), CONTORNO, 4, 1)
        else:
            l.punto(m.p(4, 2), OJO, 3, 2)
            l.punto(m.p(5.5, 2), CONTORNO, 1, 2)
        l.punto(m.p(2, 0), MANCHA, 2, 1)
        if sk.pose.boca in ("grito", "dolor"):
            l.punto(m.p(5, -3), CONTORNO, 4, 3)
            l.punto(m.p(6, -3), GARRA, 1, 1)
        else:
            l.punto(m.p(5, -4), CONTORNO, 3, 1)
