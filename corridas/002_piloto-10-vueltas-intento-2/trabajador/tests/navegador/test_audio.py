"""M4.6: señal real, un efecto por evento, una sola música, volumen 0 y persistencia."""

import unittest

from base_m4 import BaseM4

# Cuenta las fuentes en bucle (música) vivas a la vez, por fuera del módulo de audio.
ESPIA = """(() => {
    const m = window.__musicas = { vivas: new Set(), max: 0, total: 0 };
    const P = AudioBufferSourceNode.prototype;
    const start = P.start, stop = P.stop;
    P.start = function (...a) {
        if (this.loop) { m.vivas.add(this); m.total += 1; m.max = Math.max(m.max, m.vivas.size); }
        return start.apply(this, a);
    };
    P.stop = function (...a) { m.vivas.delete(this); return stop.apply(this, a); };
})()"""
# Máximo del nivel de salida durante `ms`.
PICO = """(ms) => new Promise((fin) => {
    let pico = 0; const t0 = performance.now();
    const mirar = () => {
        pico = Math.max(pico, window.__rudos.audio().nivel);
        if (performance.now() - t0 < ms) setTimeout(mirar, 20); else fin(pico);
    };
    mirar();
})"""


class PruebaAudio(BaseM4):
    INFORME = "audio.txt"
    INICIO = ESPIA

    def audio(self):
        return self.pagina.evaluate("window.__rudos.audio()")

    def nivel(self, ms=1500):
        return self.pagina.evaluate(PICO, ms)

    def contadores(self):
        return self.audio()["contadores"]

    def eventos(self, tipo):
        return [e for e in self.pagina.evaluate("window.__rudos.eventos()") if e["tipo"] == tipo]

    def test_1_musica_menu_volumen_y_persistencia(self):
        self.abrir()
        self.assertFalse(self.audio()["desbloqueado"])
        self.tecla("Enter")
        self.en("menu")
        self.cuando("window.__rudos.audio().fuentesMusica === 1")
        nivel = self.nivel()
        self.ok(self.audio()["musica"] == "menu" and nivel > 0.005, f"música de menú con señal real (pico {nivel:.4f})")
        antes = self.contadores()["menu"]
        self.tecla("s")
        self.ok(self.contadores()["menu"] == antes + 1, "mover el cursor suena 'menu' una vez")
        self.menu_a("opciones")
        self.en("opciones")
        self.tecla(*["a"] * 10, "s", *["a"] * 10)
        volumen = self.audio()["volumen"]
        self.ok(volumen == {"musica": 0, "efectos": 0}, f"volumen a cero desde la pantalla: {volumen}")
        self.pagina.wait_for_timeout(500)
        nivel = self.nivel()
        self.ok(nivel < 0.0005, f"volumen 0 silencia la salida (pico {nivel:.6f})")
        self.abrir("?prueba=1&menu=1", limpiar=False)
        a = self.pagina.evaluate("window.__rudos.ajustes()")
        self.ok(a["musica"] == 0 and a["efectos"] == 0, "el volumen persiste tras recargar")
        self.tecla("Enter")
        self.en("menu")
        self.ok(self.nivel(800) < 0.0005, "sigue en silencio tras recargar")

    def test_2_efectos_y_una_sola_musica(self):
        self.abrir()
        self.a_versus("cobalto", "tonelada")
        self.tecla("f")
        self.en("pelea")
        self.combate()
        self.cuando("window.__rudos.audio().musica === 'pelea' && window.__rudos.audio().fuentesMusica === 1")
        self.ok(self.nivel() > 0.005, "música de pelea con señal real")

        def una_vez(tipo, accion):
            self.pagina.wait_for_timeout(700)
            antes, previos = self.contadores()[tipo], len(self.eventos(tipo))
            accion()
            self.pagina.wait_for_timeout(1500)
            sonidos, sucesos = self.contadores()[tipo] - antes, len(self.eventos(tipo)) - previos
            self.ok(sonidos == sucesos == 1, f"{tipo}: {sucesos} evento, {sonidos} sonido")

        def golpear():
            self.pagina.evaluate("window.__rudos.reiniciar({ x: [480, 530] })")
            self.tecla("f")

        una_vez("golpe", golpear)

        def bloquear():
            self.pagina.evaluate("window.__rudos.reiniciar({ x: [480, 530] })")
            self.pagina.keyboard.down("ArrowRight")
            self.pagina.wait_for_timeout(50)
            self.tecla("f")
            self.pagina.wait_for_timeout(300)
            self.pagina.keyboard.up("ArrowRight")

        una_vez("bloqueo", bloquear)

        def especial():
            self.pagina.evaluate("window.__rudos.reiniciar({ x: [350, 650], energia: 100 })")
            self.pagina.wait_for_timeout(100)
            for orden, t in (("down", "s"), ("up", "s"), ("down", "d"), ("down", "f"), ("up", "f"), ("up", "d")):
                getattr(self.pagina.keyboard, orden)(t)
                self.pagina.wait_for_timeout(35)

        una_vez("especial", especial)
        m = self.pagina.evaluate("({ max: window.__musicas.max, total: window.__musicas.total, vivas: window.__musicas.vivas.size })")
        self.tecla("p")
        self.en("pausa")
        self.tecla("s", "s", "f")
        self.en("menu")
        self.cuando("window.__rudos.audio().musica === 'menu' && window.__rudos.audio().fuentesMusica === 1")
        m = self.pagina.evaluate("({ max: window.__musicas.max, total: window.__musicas.total, vivas: window.__musicas.vivas.size })")
        self.ok(m["max"] == 1 and m["vivas"] == 1 and m["total"] >= 3, f"nunca dos músicas a la vez: {m}")

    def test_3_ko(self):
        self.abrir("?prueba=1&menu=1&veloz=5")
        self.a_versus("tonelada", "chispa")
        self.tecla("f")
        self.en("pelea")
        self.combate()
        self.pagina.keyboard.down("d")
        for _ in range(900):
            if self.pelea()["victorias"][0] >= 1:
                break
            self.pagina.keyboard.press("f", delay=20)
            self.pagina.wait_for_timeout(25)
        self.pagina.keyboard.up("d")
        self.pagina.wait_for_timeout(300)
        rounds = self.pelea()["victorias"][0]
        sonidos = self.contadores()["ko"]
        self.ok(rounds == 1 and sonidos == 1, f"ko: {rounds} round ganado por KO, {sonidos} sonido")


if __name__ == "__main__":
    unittest.main()
