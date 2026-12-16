"""Esqueleto 2D con cinematica directa (e inversa para las piernas apoyadas).

Coordenadas de mundo: X hacia adelante (derecha), Y hacia arriba, Y=0 = suelo.
Angulos en grados medidos desde "abajo", positivos hacia adelante:
0 = abajo, 90 = adelante, 180 = arriba, -90 = atras.
El torso usa otro convenio: inclinacion desde la vertical (positivo = adelante).
"""
import math
from dataclasses import dataclass, replace


@dataclass
class Proporciones:
    """Medidas en pixeles. Los radios son medio grosor."""
    muslo: float = 22
    espinilla: float = 22
    torso: float = 27        # cadera -> linea de hombros
    cuello: float = 3
    cabeza: float = 10       # radio
    brazo: float = 16
    antebrazo: float = 15
    hombros: float = 24      # ancho del torso arriba
    cadera: float = 17       # ancho del torso abajo
    r_muslo: float = 6.0
    r_espinilla: float = 4.5
    r_brazo: float = 5.0
    r_antebrazo: float = 4.2
    r_mano: float = 5.0
    r_pie: float = 3.8
    largo_pie: float = 9

    @property
    def pierna(self):
        return self.muslo + self.espinilla


def direccion(ang):
    a = math.radians(ang)
    return (math.sin(a), -math.cos(a))


def sumar(p, d, k=1.0):
    return (p[0] + d[0] * k, p[1] + d[1] * k)


def mezcla(a, b, t):
    """Punto a una fraccion t del segmento a-b."""
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


class Marco:
    """Sistema local (adelante, arriba) con origen y rotacion, para vestuario."""

    def __init__(self, origen, inclinacion):
        a = math.radians(inclinacion)
        self.o = origen
        self.arriba = (math.sin(a), math.cos(a))
        self.frente = (math.cos(a), -math.sin(a))

    def p(self, f, u):
        return (self.o[0] + self.frente[0] * f + self.arriba[0] * u,
                self.o[1] + self.frente[1] * f + self.arriba[1] * u)

    def puntos(self, lista):
        return [self.p(f, u) for f, u in lista]


def _ik(cadera, pie, l1, l2):
    """Rodilla y tobillo para alcanzar `pie` (la rodilla dobla hacia adelante)."""
    dx, dy = pie[0] - cadera[0], pie[1] - cadera[1]
    d = math.hypot(dx, dy) or 0.001
    d_c = min(max(d, abs(l1 - l2) + 0.01), l1 + l2 - 0.01)
    ux, uy = dx / d, dy / d
    a = (l1 * l1 - l2 * l2 + d_c * d_c) / (2 * d_c)
    h = math.sqrt(max(l1 * l1 - a * a, 0))
    rodilla = (cadera[0] + ux * a - uy * h, cadera[1] + uy * a + ux * h)
    fin = (cadera[0] + ux * d_c, cadera[1] + uy * d_c)
    return rodilla, fin


def _arrodillar(cadera, prop):
    """Rodilla y tobillo de una pierna trasera que apoya la rodilla en el suelo."""
    ry = prop.r_espinilla
    rodilla = (cadera[0] - math.sqrt(max(prop.muslo ** 2 - (cadera[1] - ry) ** 2, 0)), ry)
    atras = math.sqrt(max(prop.espinilla ** 2 - (ry - prop.r_pie) ** 2, 0))
    return rodilla, (rodilla[0] - atras, prop.r_pie)


class Esqueleto:
    """Posiciones de las articulaciones de una pose ya apoyada en el suelo.

    `pose` es un poses.Pose. Lados: "cerca" (delante) y "lejos" (detras).
    """

    def __init__(self, prop, pose):
        # `compr` acorta el torso (agachado, respiracion): truco clasico de pixel art
        prop = replace(prop, torso=prop.torso * pose.compr)
        self.prop = prop
        self.pose = pose
        L = prop.pierna
        cadera = (pose.x * L, pose.h * L + prop.r_pie)
        separa = prop.cadera * 0.14
        self.cadera = cadera
        self.torso = Marco(cadera, pose.torso)
        self.piernas, self.brazos = {}, {}
        for lado, spec, s in (("cerca", pose.pierna_c, 1), ("lejos", pose.pierna_l, -1)):
            raiz = (cadera[0] + s * separa, cadera[1])
            if spec[0] == "pie":      # ("pie", x, alto, angulo_pie) en fracciones de pierna
                tobillo = (spec[1] * L, spec[2] * L + prop.r_pie)
                rodilla, tobillo = _ik(raiz, tobillo, prop.muslo, prop.espinilla)
                ang_pie = spec[3]
                # Con la cadera muy baja, la rodilla de un pie retrasado caeria bajo
                # el suelo y _apoyar levantaria todo, dejando el otro pie en el aire.
                if tobillo[0] < raiz[0] and rodilla[1] < prop.r_espinilla - 0.5:
                    rodilla, tobillo = _arrodillar(raiz, prop)
            else:                      # ("ang", muslo, espinilla[, angulo_pie])
                rodilla = sumar(raiz, direccion(spec[1]), prop.muslo)
                tobillo = sumar(rodilla, direccion(spec[2]), prop.espinilla)
                ang_pie = spec[3] if len(spec) > 3 else spec[2] + 90
            punta = sumar(tobillo, direccion(ang_pie), prop.largo_pie)
            self.piernas[lado] = dict(raiz=raiz, rodilla=rodilla, tobillo=tobillo,
                                      punta=punta, ang_pie=ang_pie)
        for lado, spec, f in (("cerca", pose.brazo_c, -0.20), ("lejos", pose.brazo_l, 0.14)):
            hombro = self.torso.p(f * prop.hombros, prop.torso - prop.r_brazo * 0.8)
            k = pose.estira if lado == "cerca" else 1.0
            codo = sumar(hombro, direccion(spec[0]), prop.brazo * k)
            mano = sumar(codo, direccion(spec[1]), prop.antebrazo * k)
            self.brazos[lado] = dict(hombro=hombro, codo=codo, mano=mano, ang=spec[1])
        cuello = self.torso.p(prop.hombros * 0.06, prop.torso)
        incl = pose.torso * 0.35 + pose.cabeza
        if pose.torso < -60:           # tumbado: la cabeza acompana al torso
            incl = pose.torso + pose.cabeza
        self.cuello = cuello
        centro = Marco(cuello, incl).p(1, prop.cuello + prop.cabeza * 0.8)
        self.cabeza = Marco(centro, incl)
        self._apoyar()
        if pose.torso <= -55:          # cayendo o tumbado: centrar en el cuadro
            self._centrar()

    def _puntos_apoyo(self):
        p = self.prop
        for d in self.piernas.values():
            yield d["tobillo"], p.r_pie
            yield d["punta"], p.r_pie * 0.85
            yield d["rodilla"], p.r_espinilla
        for d in self.brazos.values():
            yield d["mano"], p.r_mano
            yield d["codo"], p.r_antebrazo
        yield self.cadera, p.cadera * 0.42
        yield self.torso.p(0, p.torso - p.hombros * 0.3), p.hombros * 0.36
        yield self.cabeza.o, p.cabeza

    def _apoyar(self):
        """Desplaza todo para que el punto mas bajo toque Y=0."""
        self._mover(0, -min(pt[1] - r for pt, r in self._puntos_apoyo()))

    def _centrar(self):
        puntos = list(self._puntos_apoyo())
        izq = min(pt[0] - r for pt, r in puntos)
        der = max(pt[0] + r for pt, r in puntos)
        self._mover(-(izq + der) / 2, 0)

    def _mover(self, dx, dy):
        def mover(pt):
            return (pt[0] + dx, pt[1] + dy)

        self.cadera = mover(self.cadera)
        self.cuello = mover(self.cuello)
        self.torso.o = mover(self.torso.o)
        self.cabeza.o = mover(self.cabeza.o)
        for grupo in (self.piernas, self.brazos):
            for d in grupo.values():
                for k, v in d.items():
                    if isinstance(v, tuple):
                        d[k] = mover(v)
