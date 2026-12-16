"""M5.3: las 12 pantallas principales en evidencia/capturas/.

Usa veloz y reiniciar() (resultados forzados) solo para llegar rápido a cada pantalla.
"""

import base64
import unittest

from base_m4 import BaseM4
from comun import EVIDENCIA

NOMBRES = (
    "titulo", "menu", "seleccion-personaje", "seleccion-escenario", "pelea", "pausa",
    "opciones", "controles", "fin-pelea", "arcade-progreso", "continuar", "final",
)


class PruebaCapturas(BaseM4):
    INFORME = "../capturas/indice.txt"

    def foto(self, nombre):
        self.capturar(f"../capturas/{nombre}")

    def foto_titulo(self):
        """«PULSA UNA TECLA» parpadea: toma el lienzo en un cuadro en el que se ve."""
        datos = self.pagina.wait_for_function("""() => {
            const c = document.querySelector('canvas');
            const fila = c.getContext('2d').getImageData(0, 280, c.width, 16).data;
            const colores = new Set();
            for (let i = 0; i < fila.length; i += 4) colores.add(`${fila[i]},${fila[i + 1]},${fila[i + 2]}`);
            return colores.size > 1 && c.toDataURL();
        }""").json_value()
        (EVIDENCIA / "capturas" / "titulo.png").write_bytes(base64.b64decode(datos.split(",", 1)[1]))
        self.lineas.append("  captura ../capturas/titulo.png")

    def forzar(self, gana):
        victorias, vida = ([1, 0], [None, 0]) if gana else ([0, 1], [0, None])
        self.combate()
        self.assertTrue(self.pagina.evaluate(
            "(o) => window.__rudos.reiniciar(o)", {"victorias": victorias, "vida": vida}))
        self.en("fin-pelea")
        self.cuando("window.__rudos.estado().activo")

    def test_doce_capturas(self):
        (EVIDENCIA / "capturas").mkdir(parents=True, exist_ok=True)
        self.abrir("?prueba=1&menu=1&veloz=5&semilla=7")
        self.foto_titulo()
        self.tecla("Enter")
        self.en("menu")
        self.foto("menu")

        self.menu_a("opciones")
        self.en("opciones")
        self.cuando("window.__rudos.estado().armado")
        self.foto("opciones")
        self.tecla("s", "s", "s", "d", "f")  # reasignar «Arriba» del jugador 2
        self.cuando("window.__rudos.estado().capturando !== null")
        self.foto("controles")
        self.tecla("Escape")
        self.cuando("window.__rudos.estado().armado")
        self.tecla("Escape")
        self.en("menu")

        self.menu_a("versus")
        self.en("seleccion-personaje")
        self.elegir(0, "jaguara")
        self.elegir(1, "ferro")
        self.foto("seleccion-personaje")
        self.tecla("f", "k")
        self.en("seleccion-escenario")
        self.escenario("volcan")
        self.foto("seleccion-escenario")
        self.tecla("f")
        self.en("pelea")
        self.combate()
        self.pagina.keyboard.down("d")
        self.pagina.keyboard.down("ArrowLeft")
        self.cuando("Math.abs(window.__rudos.pelea().luchadores[0].x - window.__rudos.pelea().luchadores[1].x) < 90")
        self.pagina.keyboard.up("d")
        self.pagina.keyboard.up("ArrowLeft")
        self.tecla("f")
        self.foto("pelea")
        self.tecla("Escape")
        self.en("pausa")
        self.foto("pausa")
        self.tecla("Escape")
        self.en("pelea")
        self.forzar(gana=True)
        self.foto("fin-pelea")

        self.abrir("?prueba=1&menu=1&veloz=5&semilla=7")
        self.tecla("Enter")
        self.en("menu")
        self.menu_a("arcade")
        self.en("seleccion-personaje")
        self.elegir(0, "chispa")
        self.tecla("f")
        for numero in range(1, 6):
            self.en("arcade-progreso")
            self.cuando("window.__rudos.estado().listo")
            if numero == 2:
                self.foto("arcade-progreso")
                self.tecla("f")
                self.en("pelea")
                self.forzar(gana=False)
                self.tecla("f")
                self.en("continuar")
                self.cuando("window.__rudos.estado().activo")
                self.foto("continuar")
                self.tecla("f")
                self.en("arcade-progreso")
                self.cuando("window.__rudos.estado().listo")
            self.tecla("f")
            self.en("pelea")
            self.forzar(gana=True)
            self.tecla("f")
        self.en("final-arcade")
        self.cuando("window.__rudos.estado().activo")
        self.foto("final")
        faltan = [n for n in NOMBRES if not (EVIDENCIA / "capturas" / f"{n}.png").is_file()]
        self.ok(faltan == [], f"{len(NOMBRES)} capturas generadas; faltan: {faltan}")


if __name__ == "__main__":
    unittest.main()
