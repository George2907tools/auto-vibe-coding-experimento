"""M1.3 y M1.4 (y teclas configurables de M1.2) con teclas reales en Chrome."""

import base64
import json
import unittest

from comun import EVIDENCIA, pagina_vigilada, servidor

CARPETA = EVIDENCIA / "M1"
INFORME = []
# Registra en cada cuadro los extremos vistos, para comprobar límites durante todo el recorrido.
VIGIA = """() => {
    const v = window.__vigia = { xMin: 1e9, xMax: -1e9, camMin: 1e9, camMax: -1e9, sepMax: 0, cuadros: 0 };
    const mirar = () => {
        const e = window.__rudos.estado();
        if (e.listo) {
            const [a, b] = e.luchadores;
            v.xMin = Math.min(v.xMin, a.x, b.x); v.xMax = Math.max(v.xMax, a.x, b.x);
            v.camMin = Math.min(v.camMin, e.camara.x); v.camMax = Math.max(v.camMax, e.camara.x);
            v.sepMax = Math.max(v.sepMax, Math.abs(a.x - b.x)); v.cuadros++;
        }
        requestAnimationFrame(mirar);
    };
    mirar();
}"""


def anotar(texto):
    INFORME.append(texto)


def cifras(e):
    partes = [
        f"{l['id']}(x={l['x']:.1f} y={l['y']:.1f} {l['estado']} mira={l['orientacion']:+d} alto={l['altoActual']})"
        for l in e["luchadores"]
    ]
    return f"tick={e['tick']} camara={e['camara']['x']:.1f} " + " ".join(partes)


class Juego:
    def __init__(self, pagina):
        self.pagina = pagina

    def estado(self):
        return self.pagina.evaluate("window.__rudos.estado()")

    def listo(self):
        self.pagina.wait_for_function("window.__rudos?.estado()?.listo === true", timeout=15000)
        # Las órdenes solo valen cuando terminan "ROUND 1" y "FIGHT".
        self.pagina.wait_for_function("window.__rudos.estado().fase === 'combate'", timeout=15000)

    def esperar(self, condicion, plazo=15000):
        """Espera a que se cumpla la expresión sobre a, b (luchadores) y e, y devuelve ese estado."""
        return self.pagina.wait_for_function(
            f"""() => {{ const e = window.__rudos.estado(); const [a, b] = e.luchadores;
                return ({condicion}) ? e : null; }}""",
            timeout=plazo,
        ).json_value()

    def pasar_ticks(self, n):
        return self.esperar(f"e.tick >= {self.estado()['tick'] + n}")

    def bajar(self, *teclas):
        for t in teclas:
            self.pagina.keyboard.down(t)

    def soltar(self, *teclas):
        for t in teclas:
            self.pagina.keyboard.up(t)

    def quietos(self):
        return self.esperar("a.estado === 'reposo' && b.estado === 'reposo'")

    def capturar(self, nombre, condicion):
        """Guarda el canvas del mismo cuadro en que se cumple la condición."""
        r = self.pagina.wait_for_function(
            f"""() => {{ const e = window.__rudos.estado(); const [a, b] = e.luchadores;
                return ({condicion}) ? {{ e, png: document.querySelector('canvas').toDataURL() }} : null; }}""",
            timeout=15000,
        ).json_value()
        (CARPETA / f"{nombre}.png").write_bytes(base64.b64decode(r["png"].split(",", 1)[1]))
        anotar(f"  captura {nombre}.png: {cifras(r['e'])}")
        return r["e"]


class PruebaMovimiento(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        CARPETA.mkdir(parents=True, exist_ok=True)
        contexto = servidor()
        cls.base = contexto.__enter__()
        cls.addClassCleanup(contexto.__exit__, None, None, None)
        vigilada = pagina_vigilada()
        cls.pagina, cls.errores = vigilada.__enter__()
        cls.addClassCleanup(vigilada.__exit__, None, None, None)

    @classmethod
    def tearDownClass(cls):
        (CARPETA / "movimiento.txt").write_text("\n".join(INFORME) + "\n", encoding="utf-8")

    def abrir(self, consulta):
        # Página compartida: cada carga empieza sin errores anotados ni datos guardados.
        pagina, errores = self.pagina, self.errores
        if pagina.url.startswith(self.base):
            self.assertEqual(errores, [])
            pagina.evaluate("localStorage.clear()")
        errores.clear()
        pagina.goto(f"{self.base}index.html?prueba=1&semilla=7&veloz=3{consulta}")
        juego = Juego(pagina)
        juego.listo()
        return juego, errores

    def ok(self, condicion, texto, e=None):
        anotar(f"[{'OK' if condicion else 'FALLA'}] {texto}" + (f" | {cifras(e)}" if e else ""))
        self.assertTrue(condicion, texto)

    def test_1_caminar_saltar_agacharse(self):
        j, errores = self.abrir("&p1=ventisca&p2=jaguara")
        anotar("== Caminar, saltar y agacharse (ventisca vs jaguara, mercado) ==")
        e = j.quietos()
        a, b = e["luchadores"]
        self.ok(a["orientacion"] == 1 and b["orientacion"] == -1, "al empezar se miran de frente", e)

        # Caminar los dos a la vez, alejándose (hacia atrás) y acercándose.
        x0 = (a["x"], b["x"])
        j.bajar("a", "ArrowRight")
        e = j.capturar("caminar", f"a.estado === 'caminar' && b.estado === 'caminar' && a.x < {x0[0] - 40} && b.x > {x0[1] + 40}")
        j.soltar("a", "ArrowRight")
        a, b = e["luchadores"]
        self.ok(a["x"] < x0[0] and b["x"] > x0[1], f"ambos caminan a la vez hacia atrás (desde {x0})", e)
        e = j.quietos()
        x0 = tuple(l["x"] for l in e["luchadores"])
        j.bajar("d", "ArrowLeft")
        e = j.esperar(f"a.x > {x0[0] + 30} && b.x < {x0[1] - 30}")
        j.soltar("d", "ArrowLeft")
        self.ok(all(l["estado"] == "caminar" for l in e["luchadores"]), "ambos caminan a la vez hacia delante", e)

        # Salto vertical de ambos.
        e = j.quietos()
        x0 = tuple(l["x"] for l in e["luchadores"])
        j.bajar("w", "ArrowUp")
        e = j.esperar("a.estado === 'saltar' && b.estado === 'saltar'")
        j.soltar("w", "ArrowUp")
        self.ok(True, "ambos saltan a la vez", e)
        e = j.capturar("salto", "a.y < -60 && b.y < -60")
        self.ok(tuple(l["x"] for l in e["luchadores"]) == x0, "el salto vertical no desplaza en x", e)
        e = j.quietos()
        self.ok(all(l["y"] == 0 for l in e["luchadores"]), "ambos aterrizan en y=0", e)

        # Salto diagonal, alejándose.
        x0 = tuple(l["x"] for l in e["luchadores"])
        j.bajar("a", "w", "ArrowRight", "ArrowUp")
        j.esperar("a.estado === 'saltar' && b.estado === 'saltar'")
        j.soltar("a", "w", "ArrowRight", "ArrowUp")
        e = j.esperar("a.y < -40 && b.y < -40")
        self.ok(e["luchadores"][0]["x"] < x0[0] and e["luchadores"][1]["x"] > x0[1], "salto diagonal: avanzan en x en el aire", e)
        e = j.quietos()

        # Agacharse los dos, y uno salta mientras el otro se agacha.
        j.bajar("s", "ArrowDown")
        e = j.capturar("agachado", "a.estado === 'agacharse' && b.estado === 'agacharse' && a.tickEstado > 6 && b.tickEstado > 6")
        self.ok(all(l["altoActual"] == l["altoAgachado"] < l["alto"] for l in e["luchadores"]), "ambos agachados con altura reducida", e)
        j.soltar("s", "ArrowDown")
        e = j.quietos()
        self.ok(all(l["altoActual"] == l["alto"] for l in e["luchadores"]), "al soltar recuperan la altura", e)
        for tecla_salto, tecla_abajo, quien in (("w", "ArrowDown", "a"), ("ArrowUp", "s", "b")):
            otro = "b" if quien == "a" else "a"
            j.bajar(tecla_salto, tecla_abajo)
            e = j.esperar(f"{quien}.estado === 'saltar' && {otro}.estado === 'agacharse'")
            j.soltar(tecla_salto, tecla_abajo)
            self.ok(True, f"a la vez: {quien} salta y {otro} se agacha", e)
            j.quietos()
        self.assertEqual(errores, [])

    def test_2_voltear_saltando_por_encima(self):
        j, errores = self.abrir("&p1=ventisca&p2=jaguara")
        anotar("== Volteo al saltar por encima ==")
        for turno, (saltador, lado) in enumerate((("a", 1), ("b", 1), ("a", -1), ("b", -1))):
            # Acercarse hasta casi tocarse.
            e = j.quietos()
            a, b = e["luchadores"]
            if abs(a["x"] - b["x"]) > 60:
                acercan = ("d", "ArrowLeft") if a["x"] < b["x"] else ("a", "ArrowRight")
                j.bajar(*acercan)
                j.esperar("Math.abs(a.x - b.x) <= 60")
                j.soltar(*acercan)
            e = j.quietos()
            a, b = e["luchadores"]
            yo, rival = (a, b) if saltador == "a" else (b, a)
            hacia = 1 if rival["x"] > yo["x"] else -1
            teclas = {"a": ("w", "a", "d"), "b": ("ArrowUp", "ArrowLeft", "ArrowRight")}[saltador]
            salto = (teclas[0], teclas[2] if hacia == 1 else teclas[1])
            antes = (a["orientacion"], b["orientacion"])
            j.bajar(*salto)
            j.esperar(f"{saltador}.estado === 'saltar'")
            j.soltar(*salto)
            otro = "b" if saltador == "a" else "a"
            if turno == 0:
                e = j.capturar("volteo-aire", f"{saltador}.estado === 'saltar' && ({saltador}.x - {otro}.x) * {hacia} > 0")
                self.ok(e["luchadores"][0]["orientacion"] == antes[0], "en el aire el saltador aún no gira", e)
            e = j.quietos()
            a, b = e["luchadores"]
            yo, rival = (a, b) if saltador == "a" else (b, a)
            cruzo = (yo["x"] - rival["x"]) * hacia > 0
            self.ok(cruzo, f"{yo['id']} cruza por encima de {rival['id']}", e)
            mirandose = a["orientacion"] == (1 if b["x"] > a["x"] else -1) == -b["orientacion"]
            self.ok(mirandose and (a["orientacion"], b["orientacion"]) != antes, "los dos voltean y vuelven a mirarse", e)
            if turno == 0:
                j.capturar("volteo", "a.estado === 'reposo' && b.estado === 'reposo'")
        self.assertEqual(errores, [])

    def test_3_bordes_camara_y_separacion(self):
        j, errores = self.abrir("&p1=ventisca&p2=jaguara")
        anotar("== Límites de escenario, cámara y separación ==")
        j.pagina.evaluate(VIGIA)
        limites = j.estado()["limites"]
        izq, der = limites["izq"], limites["der"]
        lejos, cerca = izq + 512, der - 512  # posiciones a la separación máxima desde cada borde

        j.bajar("a", "ArrowRight")
        e = j.esperar("Math.abs(b.x - a.x) >= 511.9")
        j.pasar_ticks(30)
        e = j.estado()
        j.soltar("a", "ArrowRight")
        a, b = e["luchadores"]
        self.ok(abs(abs(b["x"] - a["x"]) - 512) < 0.01, f"separación máxima {abs(b['x'] - a['x']):.2f} = 512", e)

        j.bajar("a", "ArrowLeft")
        j.esperar(f"a.x <= {izq} && e.camara.x === 0 && b.x <= {izq} + (a.anchoEmpuje + b.anchoEmpuje) / 2 + 0.01")
        j.pasar_ticks(30)
        e = j.capturar("borde-izquierdo", "true")
        j.soltar("a", "ArrowLeft")
        a, b = e["luchadores"]
        self.ok(a["x"] == izq and b["x"] >= izq and e["camara"]["x"] == 0, f"borde izquierdo: x={izq}, camara=0", e)
        j.bajar("ArrowRight")
        j.esperar(f"b.x >= {lejos - 0.1}")
        j.pasar_ticks(20)
        e = j.estado()
        j.soltar("ArrowRight")
        self.ok(abs(e["luchadores"][1]["x"] - lejos) < 0.01, f"con P1 en el borde, P2 se frena en {izq}+512={lejos}", e)

        j.bajar("d", "ArrowRight")
        j.esperar(f"b.x >= {der} && e.camara.x === 384 && a.x >= {der - 60}")
        j.pasar_ticks(30)
        e = j.capturar("borde-derecho", "true")
        j.soltar("d", "ArrowRight")
        a, b = e["luchadores"]
        self.ok(b["x"] == der and a["x"] <= der and e["camara"]["x"] == 384, f"borde derecho: x={der}, camara=384", e)
        j.bajar("a")
        j.esperar(f"a.x <= {cerca + 0.1}")
        j.pasar_ticks(20)
        e = j.estado()
        j.soltar("a")
        self.ok(abs(e["luchadores"][0]["x"] - cerca) < 0.01, f"con P2 en el borde, P1 se frena en {der}-512={cerca}", e)

        v = j.pagina.evaluate("window.__vigia")
        anotar(f"  extremos en {v['cuadros']} cuadros: {json.dumps(v)}")
        self.ok(v["xMin"] >= izq and v["xMax"] <= der, f"x siempre en [{izq}, {der}]")
        self.ok(v["camMin"] >= 0 and v["camMax"] <= 384, "cámara siempre en [0, 384]")
        self.ok(v["sepMax"] <= 512.001, "separación siempre <= 512")
        self.assertEqual(errores, [])

    def test_4_reasignar_tecla_y_recargar(self):
        j, errores = self.abrir("&p1=ventisca&p2=jaguara")
        anotar("== Reasignación de teclas con persistencia ==")
        cambios = (("j1", "der", "KeyH"), ("j2", "arriba", "KeyI"))
        for jugador, accion, code in cambios:
            r = j.pagina.evaluate("a => window.__rudos.controles.reasignar(...a)", [jugador, accion, code])
            self.ok(r == {"ok": True}, f"reasignar {jugador}.{accion} -> {code}: {r}")
        r = j.pagina.evaluate("window.__rudos.controles.reasignar('j1', 'golpe', 'KeyH')")
        self.ok(r["ok"] is False and r["motivo"] == "conflicto", f"una tecla en uso se rechaza: {r['motivo']}")
        j.pagina.reload()
        j.listo()
        mapa = j.pagina.evaluate("window.__rudos.controles.leer()")
        self.ok((mapa["j1"]["der"], mapa["j2"]["arriba"]) == ("KeyH", "KeyI"), "tras recargar persiste el mapa nuevo")

        x0 = j.quietos()["luchadores"][0]["x"]
        j.bajar("d", "ArrowUp")
        e = j.pasar_ticks(30)
        j.soltar("d", "ArrowUp")
        a, b = e["luchadores"]
        self.ok(a["x"] == x0 and a["estado"] == "reposo", "la tecla anterior KeyD ya no mueve a P1", e)
        self.ok(b["y"] == 0 and b["estado"] == "reposo", "la tecla anterior ArrowUp ya no hace saltar a P2", e)
        j.bajar("h", "i")
        e = j.esperar(f"a.x > {x0 + 20} && b.estado === 'saltar'")
        j.soltar("h", "i")
        self.ok(True, f"las teclas nuevas KeyH y KeyI mueven (x de P1 desde {x0:.1f})", e)
        self.assertEqual(errores, [])

    def test_5_identificadores_invalidos(self):
        anotar("== Parámetros de URL inválidos ==")
        for consulta in ("", "&p1=__proto__&p2=&escenario=constructor", "&p1=nadie&p2=toString&escenario=__proto__"):
            j, errores = self.abrir(consulta)
            e = j.pasar_ticks(20)
            ids = [l["id"] for l in e["luchadores"]] + [e["escenario"]]
            self.ok(ids == ["cobalto", "tonelada", "mercado"] and errores == [],
                    f"'{consulta}' -> {ids}, errores de consola: {len(errores)}", e)


if __name__ == "__main__":
    unittest.main()
