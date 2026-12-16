"""M4.6: efectos, pistas y señal real de cada bus (AnalyserNode, solo con ?prueba=1).

Los efectos se provocan jugando con teclas reales. El volumen y la atenuación se comprueban con
otra instancia del mismo motor y WebAudio real, para no depender de las pantallas de opciones.
"""
import unittest

from helpers import VENTANA, VigilanteErrores, abrir_pelea, esperar, estado, navegador, servidor_local
from test_especiales import PULSO, libres, puno_igneo

SENAL = 0.01
SILENCIO = 0.0001
# Algo más que la ventana de medición del analizador.
VENTANA_MS = 800


class PruebaAudio(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._servidor = servidor_local()
        cls.url = cls._servidor.__enter__()
        cls._navegador = navegador()
        cls.chrome = cls._navegador.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls._navegador.__exit__(None, None, None)
        cls._servidor.__exit__(None, None, None)

    def setUp(self):
        self.page = self.chrome.new_page(viewport=VENTANA)
        self.addCleanup(self.page.close)
        self.vigilante = VigilanteErrores(self.page)

    def audio(self):
        return self.page.evaluate("() => window.__rudos.audio()")

    def hasta(self, condicion, timeout=8000):
        """Espera a que `condicion` (JS sobre el audio `a`) se cumpla y devuelve `a`."""
        return self.page.wait_for_function(
            f"() => {{ const a = window.__rudos.audio(); return ({condicion}) ? a : null; }}",
            timeout=timeout, polling=30).json_value()

    def efecto(self, nombre, provocar):
        """Desde el silencio del bus, el efecto se cuenta y se oye."""
        antes = self.hasta(f"a.niveles.efectos < {SILENCIO}")["reproducidos"][nombre]
        provocar()
        a = self.hasta(f"a.reproducidos.{nombre} > {antes} && a.niveles.efectos > {SENAL}")
        print(f"[efecto] {nombre}: reproducidos={a['reproducidos'][nombre]}"
              f" pico_efectos={a['niveles']['efectos']:.4f}")

    def pista(self, nombre):
        a = self.hasta(f"a.musica === '{nombre}' && a.fuentesMusica === 1 && a.niveles.musica > {SENAL}")
        print(f"[pista] {nombre}: fuentes={a['fuentesMusica']} pico_musica={a['niveles']['musica']:.4f}")

    def test_pista_de_menu_y_efecto_menu(self):
        page = self.page
        page.goto(f"{self.url}?prueba=1", wait_until="load")
        page.wait_for_selector("canvas#juego[data-listo='1']", timeout=10000)
        page.wait_for_function("() => window.__rudos.fps().ticks > 3")
        page.keyboard.press("f", delay=PULSO)
        page.wait_for_function("() => window.__rudos.escena === 'menu'")
        self.pista("menu")
        page.wait_for_timeout(700)  # el menú no acepta órdenes al entrar
        self.efecto("menu", lambda: page.keyboard.press("s", delay=PULSO))
        self.vigilante.comprobar()

    def test_pista_de_pelea_y_efectos_de_combate(self):
        page = self.page
        abrir_pelea(page, self.url, p1="brasa", p2="tundra", escenario="puerto")

        # P1 se acerca; este primer teclazo es además el gesto que activa el audio.
        page.keyboard.down("d")
        esperar(page, "b.x - a.x <= 50")
        page.keyboard.up("d")
        self.pista("pelea")
        libres(page)
        self.efecto("golpe", lambda: page.keyboard.press("f", delay=PULSO))

        libres(page)

        def atacar_al_que_bloquea():
            page.keyboard.down("ArrowRight")  # P2 mira a la izquierda: atrás es la derecha
            page.keyboard.press("f", delay=PULSO)

        self.efecto("bloqueo", atacar_al_que_bloquea)
        page.keyboard.up("ArrowRight")
        libres(page)
        self.efecto("especial", lambda: puno_igneo(page))
        self.vigilante.comprobar()

    def test_efecto_ko(self):
        page = self.page
        # P1 lo controla la IA y P2 no hace nada; el reloj se adelanta hasta poco antes del KO.
        page.clock.install()
        abrir_pelea(page, self.url, p1="brasa", p2="tundra", ia1="dificil", semilla=4)
        page.keyboard.press("Shift")
        for _ in range(400):
            if estado(page)["luchadores"][1]["vida"] <= 120:
                break
            page.clock.run_for(250)
        self.assertEqual(self.audio()["reproducidos"]["ko"], 0)
        a = self.hasta(f"a.reproducidos.ko > 0 && a.niveles.efectos > {SENAL}", timeout=30000)
        print(f"[efecto] ko: reproducidos={a['reproducidos']['ko']} pico_efectos={a['niveles']['efectos']:.4f}")
        # BUG-016: con el volumen al máximo y todo sumándose, ni el bus ni la salida pasan de 1.0.
        self.page.evaluate("""async () => {
            const { crearAudio } = await import('/src/audio/audio.js');
            const motor = crearAudio({ almacen: { getItem: () => null, setItem() {} }, medir: true });
            motor.volumen('musica', 1);
            motor.volumen('efectos', 1);
            motor.musica('pelea');
            window.dispatchEvent(new Event('keydown'));
            window.motor = motor;
        }""")
        self.page.clock.resume()
        self.page.keyboard.press("Shift")
        self.page.wait_for_timeout(400)
        picos = self.page.evaluate("""async () => {
            const todos = ['golpe', 'bloqueo', 'especial', 'ko', 'menu'].map((tipo) => ({ tipo }));
            const max = { efectos: 0, salida: 0 };
            for (let i = 0; i < 20; i++) {
                if (i < 3) motor.eventos(todos);
                await new Promise((r) => setTimeout(r, 40));
                const n = motor.estado().niveles;
                for (const k in max) max[k] = Math.max(max[k], n[k]);
            }
            motor.destruir();
            return max;
        }""")
        print(f"[limitador] suma de todos los efectos al máximo: {picos}")
        for pico in (*picos.values(), a["niveles"]["efectos"]):
            self.assertLessEqual(pico, 1.0)
        self.assertGreater(picos["efectos"], 0.5)
        self.vigilante.comprobar()

    def test_volumen_por_bus_y_atenuacion(self):
        page = self.page
        page.goto(f"{self.url}?prueba=1", wait_until="load")
        page.evaluate("""async () => {
            const { crearAudio } = await import('/src/audio/audio.js');
            const datos = new Map();
            const almacen = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
            window.motor = crearAudio({ almacen });
            window.motor.musica('pelea');
        }""")
        page.keyboard.press("Shift")

        def medir(caso, musica, efectos, atenuar=False):
            """Ajusta el motor, deja pasar la ventana y devuelve los picos con un efecto sonando."""
            page.evaluate("""([m, e, at]) => {
                motor.volumen('musica', m); motor.volumen('efectos', e); motor.atenuarMusica(at);
            }""", [musica, efectos, atenuar])
            page.wait_for_timeout(VENTANA_MS)
            page.evaluate("() => motor.eventos([{ tipo: 'especial' }])")
            page.wait_for_timeout(250)
            a = page.evaluate("() => motor.estado()")
            n = a["niveles"]
            print(f"[bus] {caso}: volumen={a['volumen']} atenuada={a['atenuada']}"
                  f" fuentes={a['fuentesMusica']} pico_musica={n['musica']:.4f} pico_efectos={n['efectos']:.4f}")
            self.assertEqual(a["fuentesMusica"], 1)
            self.assertEqual(a["volumen"], {"musica": musica, "efectos": efectos})
            return n

        normal = medir("ambos", 0.6, 0.8)
        self.assertGreater(normal["musica"], SENAL)
        self.assertGreater(normal["efectos"], SENAL)
        sin_musica = medir("música a 0", 0, 0.8)
        self.assertLess(sin_musica["musica"], SILENCIO)
        self.assertGreater(sin_musica["efectos"], SENAL)
        sin_efectos = medir("efectos a 0", 0.6, 0)
        self.assertGreater(sin_efectos["musica"], SENAL)
        self.assertLess(sin_efectos["efectos"], SILENCIO)
        atenuada = medir("atenuada", 0.6, 0.8, atenuar=True)
        self.assertLess(atenuada["musica"], normal["musica"] * 0.5)
        self.assertGreater(atenuada["efectos"], SENAL)
        recuperada = medir("recuperada", 0.6, 0.8)
        self.assertGreater(recuperada["musica"], normal["musica"] * 0.5)
        page.evaluate("() => motor.destruir()")
        self.vigilante.comprobar()


if __name__ == "__main__":
    unittest.main()
