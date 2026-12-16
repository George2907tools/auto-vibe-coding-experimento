"""M2.4 y M2.6 con teclas reales: los 16 especiales, energía ganada peleando y combo de 3."""

import base64
import unittest

from arena import CARPETA, Arena
from comun import pagina_vigilada
from test_movimiento import Juego

# id: (personaje, secuencia, botón, distancia inicial entre centros)
CASOS = {
    "cometa_azul": ("cobalto", "abajo adelante", "golpe", 180),
    "plancha_cobalto": ("cobalto", "adelante abajo adelante", "patada", 130),
    "remolino": ("ventisca", "abajo atras", "patada", 80),
    "aguja_de_hielo": ("ventisca", "atras adelante", "patada", 65),
    "terremoto": ("tonelada", "abajo abajo", "golpe", 160),
    "embestida": ("tonelada", "atras adelante", "golpe", 110),
    "bobina": ("chispa", "abajo adelante", "golpe", 150),
    "descarga_total": ("chispa", "abajo atras", "golpe", 60),
    "palmada_del_abuelo": ("ocote", "adelante abajo adelante", "golpe", 55),
    "siesta_enganosa": ("ocote", "abajo abajo", "patada", 55),
    "zarpazo_rasante": ("jaguara", "abajo adelante", "patada", 90),
    "salto_felino": ("jaguara", "abajo arriba", "golpe", 130),
    "martillo": ("ferro", "atras adelante", "golpe", 75),
    "piston_doble": ("ferro", "abajo abajo", "golpe", 55),
    "esfera_eclipse": ("obsidiano", "abajo adelante", "golpe", 200),
    "noche_total": ("obsidiano", "adelante abajo adelante", "golpe", 65),
}
CON_J2 = ("cometa_azul", "embestida", "salto_felino", "piston_doble", "noche_total")
TECLAS = (
    {"arriba": "w", "abajo": "s", "izq": "a", "der": "d", "golpe": "f", "patada": "g"},
    {"arriba": "ArrowUp", "abajo": "ArrowDown", "izq": "ArrowLeft", "der": "ArrowRight",
     "golpe": "k", "patada": "l"},
)
ENERGIA = 60

# Vigía en la página: estados vistos y foto del canvas en la fase activa (mejor la del impacto).
VIGIA = """id => {
    cancelAnimationFrame(window.__cuadro);
    const v = window.__v = { estados: [], proyectil: false, foto: null, peso: 0, impactos: {}, activo: null };
    const mirar = () => {
        const e = window.__rudos.estado();
        for (const l of e.luchadores) {
            if (l.ataque?.id !== id) continue;
            const clave = l.estado + (l.ataque.respuesta ? ' (respuesta)' : '');
            if (!v.estados.includes(clave)) v.estados.push(clave);
            const t = l.tickEstado - l.ataque.arranque;
            const activo = t >= 0 && t < l.ataque.activo;
            const lanza = e.proyectiles.some(p => p.especialId === id);
            if (activo && !lanza) {
                const contra = id === 'siesta_enganosa' && !l.ataque.respuesta;
                const peso = contra ? 1 : e.hitstop > 0 ? 3 : 2;
                if (peso > v.peso) { v.peso = peso; v.foto = document.querySelector('canvas').toDataURL(); v.activo = l.x; }
                const n = l.ataque.hechos.length;
                if (e.hitstop > 0 && !v.impactos[n]) v.impactos[n] = document.querySelector('canvas').toDataURL();
            }
        }
        const p = e.proyectiles.find(q => q.especialId === id);
        if (p) {
            v.proyectil = true;
            if (p.tick >= 8 && v.peso < 3) { v.peso = 3; v.foto = document.querySelector('canvas').toDataURL();
                v.activo = p.x + p.w / 2; }
        }
        window.__cuadro = requestAnimationFrame(mirar);
    };
    mirar();
}"""

ESPERADO = """async ([id, atacante, defensor]) => {
    const { ESPECIALES } = await import('/src/datos/especiales.js');
    const { PERSONAJES } = await import('/src/datos/personajes.js');
    const e = ESPECIALES.find(x => x.id === id);
    const m = e.contra ? e.contra.respuesta : e;
    const golpes = e.proyectil ? 1 : m.impactos.length;
    let danio = 0;
    for (let i = 0; i < golpes; i += 1) {
        danio += Math.round(m.danio * PERSONAJES[atacante].danio / PERSONAJES[defensor].defensa
            * Math.max(0.5, 1 - 0.1 * i));
    }
    return { nombre: e.nombre, ranura: e.ranura, costo: e.costo, golpes, danio,
        proyectil: !!e.proyectil, gana: e.costo ? 0 : 9 * PERSONAJES[atacante].energia };
}"""

FIN = ("a.aturdido === 0 && b.aturdido === 0 && !a.ataque && !b.ataque && a.y === 0 && b.y === 0"
       " && e.proyectiles.length === 0 && e.hitstop === 0")


def guardar(ruta, datos_url):
    ruta.write_bytes(base64.b64decode(datos_url.split(",", 1)[1]))


class PruebaEspeciales(Arena):
    INFORME = "especiales.txt"
    filas = []
    fotos = {}

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        contexto = pagina_vigilada()
        cls.pagina, cls.errores = contexto.__enter__()
        cls.addClassCleanup(contexto.__exit__, None, None, None)

    def cargar(self, p1, p2):
        j = Juego(self.pagina)
        self.pagina.goto(f"{self.base}index.html?prueba=1&semilla=7&p1={p1}&p2={p2}&cajas=1&veloz=2")
        self.pagina.wait_for_function("window.__rudos?.estado()?.listo === true", timeout=15000)
        return j

    def reiniciar(self, j, distancia, energia=None):
        opciones = {"x": [400, 400 + distancia]}
        if energia is not None:
            opciones["energia"] = energia
        self.assertTrue(self.pagina.evaluate("o => window.__rudos.reiniciar(o)", opciones))
        return j.esperar("a.estado === 'reposo' && b.estado === 'reposo'")

    def secuencia(self, j, quien, secuencia, boton):
        """Pulsa las direcciones (relativas a la orientación) y el botón con teclas reales."""
        teclas = TECLAS[quien]
        mira = j.estado()["luchadores"][quien]["orientacion"]
        nombres = {"adelante": "der" if mira == 1 else "izq", "atras": "izq" if mira == 1 else "der"}
        pulsadas = []
        for paso in secuencia.split():
            tecla = teclas[nombres.get(paso, paso)]
            self.pagina.keyboard.press(tecla)
            pulsadas.append(tecla)
            j.pasar_ticks(2)
        self.pagina.keyboard.press(teclas[boton])
        return " ".join(pulsadas + [teclas[boton]])

    def usar(self, j, ident, quien):
        personaje, secuencia, boton, distancia = CASOS[ident]
        rival = 1 - quien
        dato = self.pagina.evaluate(ESPERADO, [ident, personaje, "cobalto"])
        energia = [0, 0]
        energia[quien] = ENERGIA
        antes = self.reiniciar(j, distancia, energia)
        self.pagina.evaluate(VIGIA, ident)
        teclas = self.secuencia(j, quien, secuencia, boton)
        j.esperar(f"window.__rudos.eventos().some(x => x.tipo === 'especial')", plazo=4000)
        if ident == "siesta_enganosa":
            j.esperar(f"e.luchadores[{quien}].tickEstado >= 8")
            self.pagina.keyboard.press(TECLAS[rival]["golpe"])
            teclas += f" (rival: {TECLAS[rival]['golpe']})"
        fin = j.esperar(FIN, plazo=8000)
        eventos = self.pagina.evaluate("window.__rudos.eventos()")
        vista = self.pagina.evaluate("window.__v")

        salio = [e for e in eventos if e["tipo"] == "especial"]
        golpes = [e for e in eventos if e["tipo"] == "golpe" and e["atacante"] == quien]
        perdido = antes["luchadores"][rival]["vida"] - fin["luchadores"][rival]["vida"]
        e0 = antes["luchadores"][quien]["energia"]
        e1 = fin["luchadores"][quien]["energia"]
        esperada = round(e0 - dato["costo"] + dato["gana"] * len(golpes), 2)
        estado = "especial" if dato["ranura"] == 1 else "especial2"
        fallos = []
        if [(e["id"], e["jugador"], e["costo"]) for e in salio] != [(ident, quien, dato["costo"])]:
            fallos.append(f"salió {salio}")
        if estado not in vista["estados"]:
            fallos.append(f"estado {vista['estados']}")
        if dato["proyectil"] != vista["proyectil"]:
            fallos.append("proyectil")
        if (len(golpes), perdido) != (dato["golpes"], dato["danio"]):
            fallos.append(f"golpes/daño esperado {dato['golpes']}/{dato['danio']}")
        if abs(e1 - esperada) > 0.01:
            fallos.append(f"energía esperada {esperada}")
        if ident == "siesta_enganosa":
            if not any(e["tipo"] == "contraataque" for e in eventos):
                fallos.append("sin contraataque")
            if fin["luchadores"][quien]["vida"] != antes["luchadores"][quien]["vida"]:
                fallos.append("el contraataque recibió daño")
        efecto = "proyectil" if dato["proyectil"] else "contraataque" if ident == "siesta_enganosa" else "cuerpo"
        self.filas.append(
            f"| J{quien + 1} | {personaje} | {dato['nombre']} | {secuencia} + {boton} [{teclas}] "
            f"| {efecto}, {estado} | {len(golpes)} | {perdido} | {dato['costo']} | {e0}->{e1} "
            f"| {'OK' if not fallos else 'FALLA: ' + '; '.join(fallos)} |"
        )
        if quien == 0 and vista["foto"]:
            self.fotos[ident] = (dato["nombre"], vista["foto"], vista["activo"], antes["camara"]["x"])
        return fallos

    def recorrer(self, idents, quien):
        cargado = None
        fallos = {}
        for ident in idents:
            personaje = CASOS[ident][0]
            if personaje != cargado:
                p1, p2 = (personaje, "cobalto") if quien == 0 else ("cobalto", personaje)
                j = self.cargar(p1, p2)
                cargado = personaje
            try:
                f = self.usar(j, ident, quien)
            except Exception as error:  # se informa y se sigue con los demás
                f = [str(error).splitlines()[0]]
                self.filas.append(f"| J{quien + 1} | {personaje} | {ident} | - | - | - | - | - | - | FALLA: {f[0]} |")
            if f:
                fallos[ident] = f
        return fallos

    def test_1_los_16_especiales_j1(self):
        fallos = self.recorrer(CASOS, 0)
        self.rejilla()
        self.assertEqual(fallos, {})
        self.assertEqual(self.errores, [])

    def test_2_especiales_j2(self):
        self.assertEqual(self.recorrer(CON_J2, 1), {})
        self.assertEqual(self.errores, [])

    def test_3_energia_ganada_peleando(self):
        j = self.cargar("cobalto", "cobalto")
        antes = self.reiniciar(j, 66)
        self.assertEqual(antes["luchadores"][0]["energia"], 0)
        patadas = 0
        while j.estado()["luchadores"][0]["energia"] < 50 and patadas < 8:
            j.bajar("d")
            j.esperar("b.x - a.x <= 66")
            j.soltar("d")
            vida = j.estado()["luchadores"][1]["vida"]
            self.pagina.keyboard.press("g")
            j.esperar(f"b.vida < {vida}", plazo=4000)
            j.esperar(FIN)
            patadas += 1
        antes = j.estado()
        energia = antes["luchadores"][0]["energia"]
        self.ok(energia >= 50, f"sin atajo: {patadas} patadas (G) dan {energia} de energía")
        j.bajar("d")
        j.esperar("b.x - a.x <= 130")
        j.soltar("d")
        j.esperar("a.estado === 'reposo'")
        teclas = self.secuencia(j, 0, "adelante abajo adelante", "patada")
        j.esperar("window.__rudos.eventos().some(x => x.tipo === 'especial' && x.id === 'plancha_cobalto')", 4000)
        fin = j.esperar(FIN)
        perdido = antes["luchadores"][1]["vida"] - fin["luchadores"][1]["vida"]
        resto = fin["luchadores"][0]["energia"]
        self.ok(perdido > 0 and resto == energia - 50,
                f"Plancha Cobalto [{teclas}]: daño {perdido}, energía {energia}->{resto}")
        self.assertEqual(self.errores, [])

    def test_4_combo_de_3(self):
        j = self.cargar("cobalto", "cobalto")
        antes = self.reiniciar(j, 56)
        hubo = "window.__rudos.eventos().filter(x => x.tipo === 'golpe').length >= "
        j.bajar("s")
        j.esperar("a.estado === 'agacharse'")
        self.pagina.keyboard.press("f")
        j.esperar(hubo + "1", 3000)
        j.soltar("s")
        self.pagina.keyboard.press("f")
        j.esperar(hubo + "2", 3000)
        self.pagina.keyboard.press("g")
        self.capturar(j, "combo-3", "e.hitstop > 0 && a.avisoCombo?.golpes >= 3")
        fin = j.esperar(FIN)
        golpes = [e for e in self.pagina.evaluate("window.__rudos.eventos()") if e["tipo"] == "golpe"]
        total = antes["luchadores"][1]["vida"] - fin["luchadores"][1]["vida"]
        texto = [f"Combo con teclas reales (cobalto a cobalto): S+F, F, G -> {len(golpes)} golpes, daño {total}"]
        texto += [f"  golpe {e['combo']}: {e['movimiento']} daño {e['danio']} (tick {e['tick']})" for e in golpes]
        (CARPETA / "combo.txt").write_text("\n".join(texto) + "\n", encoding="utf-8")
        self.assertEqual([e["combo"] for e in golpes], [1, 2, 3])
        self.assertEqual(self.errores, [])

    def rejilla(self):
        celdas = [{"nombre": n, "png": png, "x": x - camara} for n, png, x, camara in
                  (self.fotos[i] for i in CASOS if i in self.fotos)]
        png = self.pagina.evaluate(
            """async celdas => {
                const W = 360, H = 260, c = document.createElement('canvas');
                c.width = W * 4; c.height = H * 4;
                const g = c.getContext('2d');
                g.imageSmoothingEnabled = false;
                g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
                for (const [i, celda] of celdas.entries()) {
                    const img = new Image(); img.src = celda.png; await img.decode();
                    const k = img.width / 640;
                    const izq = Math.max(0, Math.min(640 - W, celda.x - W / 2 + 30));
                    const x = (i % 4) * W, y = Math.floor(i / 4) * H;
                    g.drawImage(img, izq * k, 100 * k, W * k, H * k, x, y, W, H);
                    g.strokeStyle = '#fff'; g.strokeRect(x + 0.5, y + 0.5, W - 1, H - 1);
                    g.fillStyle = '#000'; g.fillRect(x + 1, y + 1, 210, 20);
                    g.fillStyle = '#fff'; g.font = 'bold 15px monospace';
                    g.fillText(`${i + 1}. ${celda.nombre}`, x + 6, y + 16);
                }
                return c.toDataURL();
            }""",
            celdas,
        )
        guardar(CARPETA / "especiales.png", png)

    @classmethod
    def tearDownClass(cls):
        cabecera = [
            "M2.6 - especiales con teclas reales en Chrome (defensor: cobalto sin guardia).",
            f"Los 16 con J1 y {len(CON_J2)} con J2, con energía inicial {ENERGIA} puesta por el gancho de pruebas;",
            "la última sección gana la energía peleando, sin atajo.",
            "",
            "| J | Personaje | Especial | Secuencia + botón [teclas] | Efecto, estado | Golpes | Daño | Costo | Energía | Resultado |",
            "|---|---|---|---|---|---|---|---|---|---|",
        ]
        cls.lineas = cabecera + cls.filas + ["", "== Energía ganada peleando =="] + cls.lineas
        super().tearDownClass()


if __name__ == "__main__":
    unittest.main()
