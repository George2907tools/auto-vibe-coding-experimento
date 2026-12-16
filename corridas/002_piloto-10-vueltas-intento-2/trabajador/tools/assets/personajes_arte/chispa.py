"""Chispa: inventora electrica. Casco con gafas, mochila con antena y UN guante enorme."""
import math

from esqueleto import Proporciones, direccion, mezcla, sumar
from poses import BASE, pie
from render_personaje import ANCLA, CONTORNO, W, Personaje, rampa, tinte

MONO = rampa("#a9d832")
CHALECO = rampa("#54627e")
CASCO = rampa("#f4f1e6")
LAPIZ = rampa("#f2d23c")
METAL = rampa("#a9bccb")
GOMA = rampa("#8a4bd0")
BOTA = rampa("#5a4a66")
PAPEL = rampa("#f2ead2")
RAYO = (120, 240, 255, 255)
BLANCO = (255, 255, 255, 255)
R_GUANTE = 10.0


def _bobina():
    """Especial 1: carga una bola electrica atras y la lanza despacio."""
    pies = dict(pierna_c=pie(0.46), pierna_l=pie(-0.46))
    return [
        BASE.con(torso=-4, h=0.82, brazo_c=(-45, 10), brazo_l=(60, 100), estela=("bola",), **pies),
        BASE.con(torso=-14, h=0.76, brazo_c=(-80, -35), brazo_l=(80, 95), mano_l="abierta",
                 estela=("bola_g",), **pies),
        BASE.con(torso=22, h=0.72, x=0.02, brazo_c=(70, 92), brazo_l=(-40, 30), boca="grito",
                 mano_c="abierta", estela=("bola_g",), **pies),
        BASE.con(torso=26, h=0.72, x=0.02, brazo_c=(76, 96), brazo_l=(-55, 10), boca="grito",
                 mano_c="abierta", **pies),
        BASE.con(torso=10, h=0.84, brazo_c=(20, 80), brazo_l=(30, 120), **pies),
    ]


def _descarga():
    """Especial 2: campo electrico alrededor del cuerpo."""
    pies = dict(pierna_c=pie(0.54), pierna_l=pie(-0.54))
    abiertos = dict(mano_c="abierta", mano_l="abierta")
    return [
        BASE.con(torso=24, h=0.60, cabeza=-8, brazo_c=(40, 140), brazo_l=(60, 150), estela=("arcos",), **pies),
        BASE.con(torso=30, h=0.55, cabeza=-12, brazo_c=(30, 150), brazo_l=(50, 160), ojos="cerrados",
                 estela=("arcos",), **pies),
        BASE.con(torso=-6, h=0.82, boca="grito", brazo_c=(70, 140), brazo_l=(-95, -150),
                 estela=("campo",), **abiertos, **pies),
        BASE.con(torso=-8, h=0.82, boca="grito", brazo_c=(62, 150), brazo_l=(-105, -140),
                 estela=("campo2",), **abiertos, **pies),
        BASE.con(torso=8, h=0.84, brazo_c=(20, 80), brazo_l=(30, 120), estela=("arcos",), **pies),
    ]


def _victoria():
    """Anota los resultados: el guante sostiene la tabla y la otra mano escribe."""
    pies = dict(pierna_c=pie(0.22), pierna_l=pie(-0.30))
    return [BASE.con(torso=2, h=0.94 - 0.012 * (d == 2), cabeza=12, boca="sonrisa",
                     brazo_c=(10, 100), brazo_l=(55 + 3 * d, 100 + 9 * d), mano_c="tabla",
                     mano_l="lapiz", **pies)
            for d in (0, 1, 2, 1)]


class Arte(Personaje):
    ID = "chispa"
    ANCHO = 34
    PROP = Proporciones(muslo=19, espinilla=18, torso=25, cuello=0, cabeza=11, brazo=15,
                        antebrazo=14, hombros=22, cadera=18, r_muslo=6.2, r_espinilla=4.8,
                        r_brazo=4.2, r_antebrazo=3.6, r_mano=4.2, r_pie=4.2, largo_pie=10)
    ANIMACIONES = {"especial": _bobina(), "especial2": _descarga(), "victoria": _victoria()}
    ORDEN = ("atras", "brazo_lejos", "pierna_lejos", "pierna_cerca", "torso_base",
             "cabeza", "delante", "brazo_cerca")
    PIEL = rampa("#b87650")

    def ajustar(self, anim, i, pose):
        if anim in ("reposo", "caminar"):     # el guante pesa: cuelga bajo y adelantado
            a, b = pose.brazo_c
            return pose.con(brazo_c=(a - 5, b - 45))
        if anim in ("golpe", "golpe_agachado") and pose.estira > 1:
            return pose.con(x=pose.x - 0.14, estira=1.15)
        if anim == "recibir_golpe":
            return pose.con(x=pose.x + 0.08)
        if anim == "caer" and i >= 2:           # el guante no debe salirse del cuadro
            return pose.con(brazo_c=(40, 95))
        if anim == "saltar" and i == 1:
            return pose.con(brazo_c=(85, 140))
        if anim in ("agacharse", "golpe_agachado", "bloqueo_agachado") and pose.h < 0.45:
            return pose.con(x=pose.x - 0.08, h=pose.h * 0.86, compr=pose.compr * 0.9, cabeza=pose.cabeza - 8)
        return pose

    def atras(self, l, sk):
        m, t = sk.torso, sk.prop.torso
        if sk.pose.torso < -60:
            l.poligono(m.puntos([(-6, 6), (-13, 6), (-13, t - 4), (-6, t - 4)]), METAL, luz=3)
            return
        l.poligono(m.puntos([(-6, 4), (-20, 6), (-22, t - 3), (-17, t + 1), (-6, t)]), METAL, luz=3)
        l.poligono(m.puntos([(-19, 9), (-12, 9), (-12, 16), (-19, 16)]), GOMA, plano=True)
        base, punta = m.p(-19, t - 2), m.p(-24, t + 17)
        l.capsula(base, punta, 1.2, 1.0, METAL)
        l.elipse(punta, 3.2, 3.2, rampa("#ff5050"))

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        r, a = d["rodilla"], d["tobillo"]
        l.capsula(d["raiz"], r, p.r_muslo, p.r_espinilla * 1.15, t(MONO))
        l.capsula(r, a, p.r_espinilla, p.r_espinilla, t(MONO))
        l.capsula(mezcla(a, r, 0.3), a, p.r_espinilla + 1.3, p.r_pie + 0.8, t(BOTA))
        l.capsula(a, d["punta"], p.r_pie, p.r_pie, t(BOTA))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        c, m = d["codo"], d["mano"]
        l.capsula(d["hombro"], c, p.r_brazo, p.r_antebrazo, t(MONO))
        l.capsula(c, m, p.r_antebrazo, p.r_antebrazo * 0.9, t(self.PIEL))
        if lado == "lejos":
            self.mano(l, sk, lado, t(BOTA))
            if sk.pose.mano_l == "lapiz":
                l.capsula(m, (m[0] + 6, m[1] + 7), 1.3, 1.0, LAPIZ)
            return
        # guante enorme: solo en el brazo cercano
        u = direccion(d["ang"])
        g = sumar(m, u, 4)
        g = (g[0], max(g[1], R_GUANTE + 0.5))
        muneca = mezcla(c, g, 0.35)
        l.capsula(muneca, g, 6.0, R_GUANTE - 1.5, GOMA)
        l.capsula(muneca, mezcla(muneca, g, 0.2), 6.8, 7.0, METAL)
        n = (-u[1], u[0])
        if n[1] < 0:
            n = (-n[0], -n[1])                    # n apunta hacia arriba

        def q(a, b):
            x, y = g[0] + u[0] * a + n[0] * b, g[1] + u[1] * a + n[1] * b
            return (x, max(y, 0.5))

        l.poligono([q(-8, -7), q(-5, -9.5), q(6, -9.5), q(10, -6), q(10, 6), q(6, 9.5),
                    q(-5, 9.5), q(-8, 7)], GOMA, luz=3)
        if sk.pose.mano_c != "abierta":
            for b in (-6.3, -2.1, 2.1, 6.3):      # cuatro nudillos metalicos
                l.elipse(q(9, b), 2.4, 2.4, METAL)
            for b in (-4.2, 0, 4.2):              # separacion entre dedos
                l.capsula(q(3, b), q(9, b), 0.6, 0.6, CHALECO, plano=True)
            l.capsula(q(-3, -8), q(5, -5), 3.0, 2.6, GOMA)     # pulgar
            l.capsula(q(-3, -5), q(5, -2.5), 0.6, 0.6, CHALECO, plano=True)
        if sk.pose.mano_c == "abierta":
            for k in (-6, 0, 6):
                a = sumar(sumar(g, u, 5), n, k)
                a = (a[0], max(a[1], 3))
                b = sumar(a, u, 7)
                l.capsula(a, (b[0], max(b[1], 3)), 3.0, 2.4, METAL)
        rayo = [q(-5, 5), q(1, 1), q(-2, 1), q(3, -3)]        # emblema de rayo
        for a, b in zip(rayo, rayo[1:]):
            l.capsula(a, b, 1.0, 1.0, LAPIZ, plano=True)
        if sk.pose.mano_c == "tabla":
            x, y = g[0] + 2, g[1] + 4
            l.poligono([(x - 6, y - 2), (x + 9, y + 2), (x + 5, y + 21), (x - 10, y + 17)], BOTA)
            l.poligono([(x - 5, y + 1), (x + 7, y + 4), (x + 4, y + 18), (x - 7, y + 15)], PAPEL)
            for k in (6, 10, 14):
                l.capsula((x - 4, y + k), (x + 3, y + k + 2), 0.6, 0.6, CHALECO, plano=True)

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, b, t = p.hombros / 2, p.cadera / 2, p.torso
        l.poligono(m.puntos([(-b, -3), (b, -3), (b + 1, t * 0.4), (a, t * 0.75), (a - 4, t + 1),
                             (-a * 0.7, t + 1), (-a, t * 0.6), (-b, t * 0.3)]), MONO, luz=3)
        l.poligono(m.puntos([(-a + 1, t * 0.35), (1, t * 0.4), (4, t), (-a * 0.7, t)]), CHALECO, luz=3)
        l.poligono(m.puntos([(-b - 1, -2), (b + 1, -2), (b + 1, 4), (-b - 1, 4)]), BOTA)
        l.punto(m.p(3, 3), METAL[2], 4, 4)

    def cabeza(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        l.elipse(m.o, r - 1, r - 1, self.PIEL)
        # casco redondo con visera
        l.poligono(m.puntos([(r + 2, 3), (r, 7), (6, r + 1), (0, r + 3), (-7, r + 1), (-r - 1, 4),
                             (-r - 1, -4), (-r + 4, -5), (-4, 3)]), CASCO, luz=3)
        # gafas sobre los ojos
        l.capsula(m.p(-7, 2), m.p(2, 2), 1.2, 1.2, BOTA)
        l.elipse(m.p(6, 1.5), 4.2, 4.2, METAL)
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(4, 2), CONTORNO, 5, 1)
        else:
            l.punto(m.p(4.5, 3.5), RAYO, 4, 4)
            l.punto(m.p(6.5, 2.5), CONTORNO, 2, 2)
        if sk.pose.boca in ("grito", "dolor"):
            l.punto(m.p(4, -5), CONTORNO, 4, 3)
        elif sk.pose.boca == "sonrisa":
            l.punto(m.p(3, -5), BLANCO, 5, 2)
        else:
            l.punto(m.p(4, -6), CONTORNO, 3, 1)

    def _estela(self, l, sk):
        def punto(p, color):
            x, y = (int(math.floor(v)) for v in l.a_px(p))
            if 1 <= x < W - 1 and 1 <= y < ANCLA[1]:
                l.pix[(x, y)] = color

        def rayo(a, b, amp=3.5, pasos=5):
            dx, dy = b[0] - a[0], b[1] - a[1]
            n = math.hypot(dx, dy) or 1
            pts = [a]
            for i in range(1, pasos):
                s = amp if i % 2 else -amp
                pts.append((a[0] + dx * i / pasos - dy / n * s, a[1] + dy * i / pasos + dx / n * s))
            pts.append(b)
            for p, q in zip(pts, pts[1:]):
                largo = int(math.hypot(q[0] - p[0], q[1] - p[1])) + 1
                for k in range(largo + 1):
                    c = mezcla(p, q, k / largo)
                    punto(c, BLANCO)
                    punto((c[0] + 1, c[1]), RAYO)
                    punto((c[0], c[1] - 1), RAYO)

        for tipo in sk.pose.estela:
            d = sk.brazos["cerca"]
            g = sumar(d["mano"], direccion(d["ang"]), 4)
            if tipo in ("bola", "bola_g"):
                radio = 4 if tipo == "bola" else 6.5
                c = sumar(g, direccion(d["ang"]), R_GUANTE + radio)
                for k in range(8):
                    a = math.radians(45 * k + 10)
                    rayo(c, (c[0] + math.cos(a) * radio * 1.8, c[1] + math.sin(a) * radio * 1.8), 1.5, 3)
                for dx in range(-7, 8):
                    for dy in range(-7, 8):
                        if math.hypot(dx, dy) <= radio:
                            punto((c[0] + dx, c[1] + dy), BLANCO if math.hypot(dx, dy) < radio - 2 else RAYO)
            elif tipo == "arcos":
                t = sk.prop.torso
                rayo(sk.torso.p(-24, t + 17), g, 4, 7)
                rayo(sumar(g, (0, -R_GUANTE)), (g[0] + 6, 3), 3, 4)
            elif tipo.startswith("campo"):
                cx, cy = 0, 46
                giro = 0 if tipo == "campo" else 15
                pts = []
                for k in range(12):
                    a = math.radians(30 * k + giro)
                    pts.append((cx + 55 * math.cos(a), max(2, cy + 58 * math.sin(a))))
                for i, (p, q) in enumerate(zip(pts, pts[1:] + pts[:1])):
                    if p[1] > 2 or q[1] > 2:
                        rayo(p, q, 4 if i % 2 else -4, 4)
                for i in (0, 2, 5, 7):
                    rayo(mezcla(sk.torso.p(0, 14), pts[i], 0.6), pts[i], 3, 4)
            elif tipo == "mano":          # trazos a los lados del guante
                for dy in (-R_GUANTE - 3, R_GUANTE + 3):
                    for k in range(16):
                        punto((g[0] - k, g[1] + dy), BLANCO)
            else:
                pose = sk.pose
                sk.pose = pose.con(estela=(tipo,))
                super()._estela(l, sk)
                sk.pose = pose
