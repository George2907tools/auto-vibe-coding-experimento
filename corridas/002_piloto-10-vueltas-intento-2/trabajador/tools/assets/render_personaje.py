"""Rasterizado de un personaje en un cuadro de 128x128 (pixel art, sin suavizado).

COMO ANADIR UN PERSONAJE (solo se crea `personajes_arte/<id>.py`)
-----------------------------------------------------------------
El modulo define una clase `Arte(Personaje)`:

* Atributos: `ID`, `PROP` (esqueleto.Proporciones), `ESPECIALES` (1 o 2; con 2
  se genera `especial2`), `ANCHO` (ancho del cuerpo para la logica).
* Postura y poses: `ajustar(anim, i, pose) -> pose` retoca cada pose (encorvar,
  bajar la cadera...) con `pose.con(...)`. `ANIMACIONES = {nombre: lista_de_poses}`
  sustituye una animacion completa (con el mismo numero de cuadros).
* Dibujo: redefinir cualquiera de las piezas `pierna(l, sk, lado)`,
  `brazo(l, sk, lado)`, `mano(l, sk, lado, color)`, `torso_base(l, sk)`,
  `cabeza(l, sk)`, `cara(l, sk)`, `atras(l, sk)` (capas, colas, mochilas) y
  `delante(l, sk)`. `lado` es "cerca" o "lejos", asi que un vestuario asimetrico
  (un solo guante gigante) es un `if`. El orden de capas es `ORDEN`.

`l` es un `Lienzo`: `l.capsula/elipse/poligono` en coordenadas de mundo (X
adelante, Y arriba, suelo en 0) con un color "rampa" creado con `rampa("#rrggbb")`.
Cada grupo de `ORDEN` recibe su contorno de 1 px, que separa piezas superpuestas.
Los marcos `sk.torso` (origen en la cadera) y `sk.cabeza` (origen en el centro)
dan coordenadas locales (adelante, arriba) que giran con la pose.
Despues: `python tools/assets/generar_sprites.py <id>` y `hoja_contactos.py <id>`.
"""
import math
from contextlib import contextmanager

from PIL import Image

from esqueleto import Esqueleto, direccion, sumar

W = H = 128
ANCLA = (64, 120)
CONTORNO = (22, 16, 30, 255)
ESTELA = (255, 244, 200, 255)


def rampa(hexa):
    """(sombra, base, luz) a partir de un color base."""
    r, g, b = (int(hexa[i:i + 2], 16) for i in (1, 3, 5))
    sombra = (int(r * 0.66), int(g * 0.62), int(b * 0.74), 255)
    luz = (min(255, int(r * 1.16 + 26)), min(255, int(g * 1.16 + 24)), min(255, int(b * 1.1 + 18)), 255)
    return (sombra, (r, g, b, 255), luz)


def lejano(r):
    """Version oscurecida de una rampa, para las extremidades del fondo."""
    return tuple((int(c[0] * 0.70), int(c[1] * 0.68), int(c[2] * 0.78), 255) for c in r)


def tinte(lado):
    """Funcion que oscurece la rampa solo si la pieza es del lado lejano."""
    return lejano if lado == "lejos" else (lambda r: r)


class Lienzo:
    def __init__(self):
        self.pix = {}
        self._grupo = None
        self.fuera = 0              # pixeles que cayeron fuera del cuadro

    @contextmanager
    def grupo(self):
        self._grupo = {}
        yield
        g, self._grupo = self._grupo, None
        for (x, y) in g:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in g:
                    self._poner(q, CONTORNO)
        for q, c in g.items():
            self._poner(q, c)

    def _poner(self, q, c):
        if 0 <= q[0] < W and 0 <= q[1] < H:
            self.pix[q] = c
        else:
            self.fuera += 1

    # --- conversion y sombreado -------------------------------------------
    @staticmethod
    def a_px(p):
        return (ANCLA[0] + p[0], ANCLA[1] - p[1])

    def _pintar(self, mascara, color, plano=False, luz=2):
        # nada atraviesa el suelo: la fila ANCLA.y queda para el contorno
        mascara = {q for q in mascara if q[1] < ANCLA[1]}
        for (x, y) in mascara:
            if plano:
                c = color[1]
            elif (x - luz, y + luz) not in mascara:
                c = color[0]
            elif (x + luz - 1, y - luz + 1) not in mascara:
                c = color[2]
            else:
                c = color[1]
            self._grupo[(x, y)] = c

    # --- primitivas --------------------------------------------------------
    def capsula(self, a, b, ra, rb, color, **kw):
        (ax, ay), (bx, by) = self.a_px(a), self.a_px(b)
        dx, dy = bx - ax, by - ay
        d2 = dx * dx + dy * dy or 1e-6
        r = max(ra, rb)
        m = set()
        for y in range(int(min(ay, by) - r) - 1, int(max(ay, by) + r) + 2):
            for x in range(int(min(ax, bx) - r) - 1, int(max(ax, bx) + r) + 2):
                px, py = x + 0.5, y + 0.5
                t = min(1, max(0, ((px - ax) * dx + (py - ay) * dy) / d2))
                if math.hypot(px - ax - dx * t, py - ay - dy * t) <= ra + (rb - ra) * t:
                    m.add((x, y))
        self._pintar(m, color, **kw)

    def elipse(self, c, rx, ry, color, **kw):
        cx, cy = self.a_px(c)
        m = {(x, y)
             for y in range(int(cy - ry) - 1, int(cy + ry) + 2)
             for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
             if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1}
        self._pintar(m, color, **kw)

    def poligono(self, puntos, color, **kw):
        pts = [self.a_px(p) for p in puntos]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        m = set()
        for y in range(int(min(ys)) - 1, int(max(ys)) + 2):
            py = y + 0.5
            cortes = sorted(
                x1 + (py - y1) * (x2 - x1) / (y2 - y1)
                for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1])
                if (y1 <= py) != (y2 <= py))
            for x0, x1 in zip(cortes[::2], cortes[1::2]):
                m.update((x, y) for x in range(math.ceil(x0 - 0.5), math.floor(x1 - 0.5) + 1))
        self._pintar(m, color, **kw)

    def punto(self, p, color, w=1, h=1):
        """Detalle suelto (ojos, hebillas) de w x h pixeles."""
        x, y = (int(math.floor(c)) for c in self.a_px(p))
        for i in range(w):
            for j in range(h):
                if y + j < ANCLA[1]:
                    self._grupo[(x + i, y + j)] = color

    def imagen(self):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for q, c in self.pix.items():
            im.putpixel(q, c)
        return im


class Personaje:
    ID = None
    ESPECIALES = 2
    ANCHO = 34
    PROP = None
    ANIMACIONES = {}
    ORDEN = ("atras", "brazo_lejos", "pierna_lejos", "pierna_cerca", "torso_base",
             "cabeza", "delante", "brazo_cerca")

    PIEL = rampa("#c98d62")
    PANTALON = rampa("#444a66")
    CAMISA = rampa("#8a8f9e")
    BOTA = rampa("#4a3428")
    GUANTE = rampa("#c98d62")

    def ajustar(self, anim, i, pose):
        return pose

    # --- piezas genericas --------------------------------------------------
    def atras(self, l, sk):
        pass

    def delante(self, l, sk):
        pass

    def pierna(self, l, sk, lado):
        p, d, t = sk.prop, sk.piernas[lado], tinte(lado)
        l.capsula(d["raiz"], d["rodilla"], p.r_muslo, p.r_espinilla * 1.05, t(self.PANTALON))
        l.capsula(d["rodilla"], d["tobillo"], p.r_espinilla, p.r_espinilla * 0.85, t(self.PANTALON))
        l.capsula(d["tobillo"], d["punta"], p.r_pie, p.r_pie * 0.85, t(self.BOTA))

    def brazo(self, l, sk, lado):
        p, d, t = sk.prop, sk.brazos[lado], tinte(lado)
        l.capsula(d["hombro"], d["codo"], p.r_brazo, p.r_antebrazo, t(self.PIEL))
        l.capsula(d["codo"], d["mano"], p.r_antebrazo, p.r_antebrazo * 0.8, t(self.PIEL))
        self.mano(l, sk, lado, t(self.GUANTE))

    def mano(self, l, sk, lado, color):
        p, d = sk.prop, sk.brazos[lado]
        forma = sk.pose.mano_c if lado == "cerca" else sk.pose.mano_l
        u = direccion(d["ang"])
        c = sumar(d["mano"], u, p.r_mano * 0.3)
        if forma == "abierta":
            n = (-u[1], u[0])
            l.capsula(sumar(c, n, p.r_mano * 0.6), sumar(c, n, -p.r_mano * 0.6),
                      p.r_mano * 0.7, p.r_mano * 0.7, color)
        else:
            l.elipse(c, p.r_mano, p.r_mano, color)

    def torso_base(self, l, sk):
        p, m = sk.prop, sk.torso
        a, b = p.hombros / 2, p.cadera / 2
        l.poligono(m.puntos([(-b, -3), (b, -3), (a, p.torso * 0.72), (a * 0.6, p.torso + 1),
                             (-a * 0.6, p.torso + 1), (-a, p.torso * 0.72)]), self.CAMISA, luz=3)

    def cabeza(self, l, sk):
        r = sk.prop.cabeza
        l.elipse(sk.cabeza.o, r, r, self.PIEL)
        self.cara(l, sk)

    def cara(self, l, sk):
        r, m = sk.prop.cabeza, sk.cabeza
        if sk.pose.ojos == "cerrados":
            l.punto(m.p(r * 0.3, 1), CONTORNO, 4, 1)
        else:
            l.punto(m.p(r * 0.4, 2), CONTORNO, 2, 2)

    # --- composicion -------------------------------------------------------
    def dibujar(self, pose):
        sk = Esqueleto(self.PROP, pose)
        l = Lienzo()
        # punto de contacto (suela) de cada pie, en pixeles: [cercano, lejano]
        l.pies = []
        for lado in ("cerca", "lejos"):
            x, y = sk.piernas[lado]["tobillo"]
            px, py = l.a_px((x, y - sk.prop.r_pie))
            l.pies.append([round(px), round(py) - 1])
        for capa in self.ORDEN:
            with l.grupo():
                if capa.startswith("pierna_"):
                    self.pierna(l, sk, capa[7:])
                elif capa.startswith("brazo_"):
                    self.brazo(l, sk, capa[6:])
                else:
                    getattr(self, capa)(l, sk)
        self._estela(l, sk)
        return l

    def _estela(self, l, sk):
        """Trazos de velocidad detras de la mano o el pie que golpea."""
        for tipo in sk.pose.estela:
            if tipo == "carga":       # lineas horizontales detras de la espalda
                base = sk.torso.p(-sk.prop.hombros * 0.5 - 6, sk.prop.torso * 0.5)
                for j, dy in enumerate((12, 2, -9)):
                    for k in range(18 - 3 * j):
                        x, y = (int(math.floor(c)) for c in l.a_px((base[0] - k - 3 * j, base[1] + dy)))
                        if 0 < x < W - 1 and 0 < y < ANCLA[1] and (x, y) not in l.pix:
                            l.pix[(x, y)] = ESTELA
                continue
            if tipo == "suelo":       # escombros y onda donde golpean los punos
                mx = sk.brazos["cerca"]["mano"][0] + sk.prop.r_mano
                with l.grupo():
                    for dx, alto, lado in ((3, 9, 4), (9, 16, 3), (14, 6, 5)):
                        x = min(mx + dx, W - ANCLA[0] - 5)
                        l.poligono([(x - lado / 2, alto), (x + 1, alto + lado),
                                    (x + lado, alto + 1), (x + 1, alto - 2)], rampa("#c9b48a"))
                    l.poligono([(mx - 4, 0), (min(mx + 14, W - ANCLA[0] - 3), 0), (mx + 4, 4)],
                               rampa("#fff0b0"), plano=True)
                continue
            if tipo == "mano":
                d = sk.brazos["cerca"]
                fin, ini, r = d["mano"], d["codo"], sk.prop.r_mano
            else:
                d = sk.piernas["cerca"]
                fin, ini, r = d["tobillo"], d["rodilla"], sk.prop.r_espinilla
            dx, dy = fin[0] - ini[0], fin[1] - ini[1]
            n = math.hypot(dx, dy) or 1
            u, v = (dx / n, dy / n), (-dy / n, dx / n)
            for s in (-1, 1):
                a = sumar(sumar(fin, v, s * (r + 3)), u, -2)
                for k in range(14):
                    x, y = (int(math.floor(c)) for c in l.a_px(sumar(a, u, -k)))
                    if 0 < x < W - 1 and 0 < y < ANCLA[1] and (x, y) not in l.pix:
                        l.pix[(x, y)] = ESTELA
