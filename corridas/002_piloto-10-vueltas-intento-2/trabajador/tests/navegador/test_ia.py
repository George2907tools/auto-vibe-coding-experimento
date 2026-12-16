"""M3 en el navegador: J1 con teclas reales contra la CPU (?cpu=) en los 3 niveles."""

import base64
import time
import unittest

from comun import EVIDENCIA, pagina_vigilada, servidor
from test_movimiento import Juego

CARPETA = EVIDENCIA / "M3"
NIVELES = ("facil", "normal", "dificil")
CONDUCTAS = ("camina", "ataca", "bloquea", "especial")

# Vigía en la página: qué hace la CPU (jugador 2) y una foto de cada conducta.
VIGIA = """() => {
    cancelAnimationFrame(window.__cuadro);
    const v = window.__v = { camina: 0, ataca: 0, bloquea: 0, especial: 0, fotos: {} };
    const foto = (k) => { v.fotos[k] ??= document.querySelector('canvas').toDataURL(); };
    const mirar = () => {
        const e = window.__rudos.estado();
        const l = e.luchadores[1];
        if (l.estado === 'caminar') v.camina += 1;
        if (l.estado.startsWith('bloqueo')) { v.bloquea += 1; foto('bloquea'); }
        if (l.ataque) {
            const k = l.ataque.especial ? 'especial' : 'ataca';
            v[k] += 1;
            const t = l.tickEstado - l.ataque.arranque;
            if (t >= 2 && t < l.ataque.activo) foto(k);
        }
        window.__cuadro = requestAnimationFrame(mirar);
    };
    mirar();
}"""

PRIMER_GOLPE = """() => {
    const x = window.__rudos.eventos().find(x => (x.tipo === 'golpe' || x.tipo === 'bloqueo') && x.atacante === 1);
    return x ? JSON.stringify(x) : null;
}"""


class PruebaIA(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        CARPETA.mkdir(parents=True, exist_ok=True)
        cls.lineas = ["M3 en el navegador: J1 con teclas reales contra la CPU (semilla 7)"]
        cls.inicio = time.monotonic()
        for contexto, nombre in ((servidor(), "base"), (pagina_vigilada(), "vigilada")):
            setattr(cls, nombre, contexto.__enter__())
            cls.addClassCleanup(contexto.__exit__, None, None, None)
        cls.pagina, cls.errores = cls.vigilada

    @classmethod
    def tearDownClass(cls):
        cls.lineas.append(f"errores de consola/red: {len(cls.errores)}")
        cls.lineas.append(f"duración: {time.monotonic() - cls.inicio:.1f} s")
        (CARPETA / "ia-navegador.txt").write_text("\n".join(cls.lineas) + "\n", encoding="utf-8")

    def tearDown(self):
        self.assertEqual(self.errores, [])

    def ok(self, condicion, texto):
        self.lineas.append(f"[{'OK' if condicion else 'FALLA'}] {texto}")
        self.assertTrue(condicion, texto)

    def cargar(self, consulta, combate=True):
        self.pagina.goto(f"{self.base}index.html?prueba=1&semilla=7&{consulta}")
        j = Juego(self.pagina)
        if combate:
            j.listo()
        else:  # sin esperar "ROUND 1" y "FIGHT"
            self.pagina.wait_for_function("window.__rudos?.estado()?.listo === true", timeout=15000)
        return j

    def reiniciar(self, **opciones):
        self.assertTrue(self.pagina.evaluate("o => window.__rudos.reiniciar(o)", opciones))

    def pelear(self, j):
        """Un paso del J1 con teclas reales: de lejos lanza Cometa Azul, de cerca golpea."""
        e = j.estado()
        a, b = e["luchadores"]
        dx = b["x"] - a["x"]
        adelante = "d" if dx > 0 else "a"
        self.turno += 1
        if abs(dx) > 130:
            for tecla in ("s", adelante):
                self.pagina.keyboard.press(tecla)
                j.pasar_ticks(2)
            self.pagina.keyboard.press("f")
            self.pagina.wait_for_timeout(250)
        elif abs(dx) > 80:
            self.pagina.keyboard.down(adelante)
            self.pagina.wait_for_timeout(120)
            self.pagina.keyboard.up(adelante)
        else:
            self.pagina.keyboard.press("fg"[self.turno % 2])
            self.pagina.wait_for_timeout(200)
        return e

    def test_1_parametro(self):
        for consulta, esperado in (("", None), ("cpu=", None), ("cpu=__proto__", None),
                                   ("cpu=experto", None), ("cpu=normal", "normal")):
            j = self.cargar(consulta, combate=False)
            self.ok(j.estado()["cpu"] == esperado, f"'?{consulta}' -> cpu {esperado}")
        # Sin CPU el jugador 2 es humano; con CPU sus teclas se ignoran (fácil no actúa
        # en sus primeros 16 ticks, así que cualquier movimiento vendría del teclado).
        for consulta, se_mueve in (("", True), ("cpu=facil", False)):
            j = self.cargar(consulta)
            self.pagina.keyboard.down("ArrowLeft")
            self.reiniciar()
            x = j.estado()
            antes = x["luchadores"][1]["x"]
            despues = self.pagina.wait_for_function(
                "t => { const e = window.__rudos.estado(); return e.tick >= t ? e : null; }",
                arg=x["tick"] + 10,
            ).json_value()
            self.pagina.keyboard.up("ArrowLeft")
            movido = despues["luchadores"][1]["x"] != antes
            if se_mueve or despues["tick"] - x["tick"] <= 16:
                self.ok(movido == se_mueve, f"'?{consulta}': ArrowLeft mueve a J2 = {se_mueve}")

    def test_2_reproducible_al_reiniciar(self):
        j = self.cargar("cpu=dificil&p1=cobalto&p2=ferro&veloz=4")
        golpes = []
        for _ in range(2):
            self.reiniciar(x=[440, 560])
            golpes.append(self.pagina.wait_for_function(PRIMER_GOLPE, timeout=15000).json_value())
            j.pasar_ticks(20)
        self.ok(golpes[0] == golpes[1], f"misma semilla tras reiniciar: {golpes[0]} == {golpes[1]}")

    def test_3_conductas_en_los_3_niveles(self):
        self.turno = 0
        for nivel in NIVELES:
            j = self.cargar(f"cpu={nivel}&p1=cobalto&p2=ferro&cajas=1&veloz=3")
            self.reiniciar(energia=[0, 100])
            self.pagina.evaluate(VIGIA)
            # Primero J1 quieto (la CPU camina, ataca y usa su especial); luego J1 ataca
            # hasta verla bloquear. Con J1 quieto la semilla fija hace esa parte repetible.
            self.pagina.wait_for_function(
                "() => window.__v.camina && window.__v.ataca && window.__v.especial", timeout=15000)
            limite = time.monotonic() + 20
            while time.monotonic() < limite and not self.pagina.evaluate("window.__v.bloquea"):
                if self.pelear(j)["fase"] != "combate":
                    self.reiniciar(energia=[0, 100])
            v = self.pagina.evaluate("window.__v")
            self.ok(all(v[k] for k in CONDUCTAS),
                    f"{nivel}: cuadros vistos " + ", ".join(f"{k} {v[k]}" for k in CONDUCTAS))
            if nivel == "dificil":
                for k in ("ataca", "bloquea", "especial"):
                    self.assertIn(k, v["fotos"])
                    datos = base64.b64decode(v["fotos"][k].split(",", 1)[1])
                    (CARPETA / f"ia-{k}.png").write_bytes(datos)

    def test_4_dificil_bloquea_un_ataque_del_teclado(self):
        j = self.cargar("cpu=dificil&p1=tonelada&p2=ferro&veloz=3")
        bloqueado = 0  # patada de arranque 9: con retardo 6, difícil llega a verla
        for intento in range(1, 13):
            self.reiniciar(x=[480, 548])
            # Con la CPU libre y a tiro, para que el ataque salga y sea visible.
            j.pasar_ticks(20 + 7 * intento)
            j.esperar("!a.ataque && !b.ataque && a.aturdido === 0 && b.y === 0 && Math.abs(a.x - b.x) < 80")
            self.pagina.keyboard.press("g")
            j.pasar_ticks(30)
            eventos = self.pagina.evaluate("window.__rudos.eventos()")
            if any(x["tipo"] == "bloqueo" and x["defensor"] == 1 for x in eventos):
                bloqueado = intento
                break
        self.ok(bloqueado > 0, f"difícil bloquea la patada pulsada con 'g' (intento {bloqueado})")

    def test_5_pelea_completa(self):
        self.turno = 0
        inicio = time.monotonic()
        j = self.cargar("cpu=dificil&p1=chispa&p2=ferro&veloz=4")
        e = j.estado()
        while e["fase"] != "fin" and time.monotonic() - inicio < 60:
            # J1 pelea los primeros segundos y después deja que la CPU termine.
            if e["fase"] == "combate" and time.monotonic() - inicio < 2.5:
                self.pagina.keyboard.press("f")
            self.pagina.wait_for_timeout(200)
            e = j.estado()
        dura = time.monotonic() - inicio
        self.ok(e["fase"] == "fin" and e["ganador"] is not None,
                f"pelea completa contra difícil: fase {e['fase']}, ganador J{(e['ganador'] or 0) + 1}, "
                f"rounds {e['victorias']}, {dura:.1f} s")


if __name__ == "__main__":
    unittest.main()
