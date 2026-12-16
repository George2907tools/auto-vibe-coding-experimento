"""M2.1, M2.2, M2.3 y M2.5 con teclas reales: ataques, bloqueo, daño, energía y retroceso.

Cobalto contra Cobalto (multiplicadores 1) para que las cifras salgan de la tabla de movimientos.
"""

import unittest

from arena import Arena

# nombre: (teclas sostenidas, tecla de ataque, aéreo, daño, aturdimiento golpe, aturdimiento bloqueo,
#          energía pegar, recibir, bloquear, altura)
ATAQUES = {
    "golpe": ((), "f", False, 55, 16, 9, 8, 6, 2, "medio"),
    "patada": ((), "g", False, 75, 20, 12, 10, 7, 3, "medio"),
    "golpe_agachado": (("s",), "f", False, 45, 15, 8, 7, 5, 2, "bajo"),
    "patada_agachada": (("s",), "g", False, 70, 18, 11, 9, 7, 3, "bajo"),
    "ataque_aereo": ((), "f", True, 75, 20, 11, 10, 7, 3, "alto"),
}
# Teclas del defensor (J2, a la derecha): atrás = ArrowRight.
GUARDIAS = {"de pie": ("ArrowRight",), "agachada": ("ArrowRight", "ArrowDown")}


def debe_bloquear(altura, guardia):
    return altura == "medio" or (altura == "alto") == (guardia == "de pie")


class PruebaCombate(Arena):
    INFORME = "combate.txt"

    def preparar(self, j, errores, esquina):
        if not j.pagina.url.startswith(self.base):  # una sola carga por prueba
            j.pagina.goto(f"{self.base}index.html?prueba=1&semilla=7&p1=cobalto&p2=cobalto&cajas=1&veloz=3")
            j.listo()
        e = j.estado()
        # contra el borde derecho el defensor puede sostener "atrás" sin alejarse
        x = [e["limites"]["der"] - 60, e["limites"]["der"]] if esquina else [546, 612]
        self.assertTrue(j.pagina.evaluate("o => window.__rudos.reiniciar(o)", {"x": x}))
        return j.esperar("a.estado === 'reposo' && b.estado === 'reposo'")

    def atacar(self, j, nombre, guardia, captura=None):
        sostenidas, tecla, aereo, *_ = ATAQUES[nombre]
        j.bajar(*guardia)
        if guardia:
            j.esperar("b.entrada.der")
        antes = j.estado()
        j.bajar(*sostenidas)
        if sostenidas:
            j.esperar("a.estado === 'agacharse'")
        if aereo:
            j.bajar("w")
            j.esperar("a.estado === 'saltar'")
            j.soltar("w")
            j.esperar("a.vy >= -1")
        j.pagina.keyboard.press(tecla)
        r = j.pagina.wait_for_function(
            """() => { const ev = window.__rudos.eventos().find(x => x.tipo === 'golpe' || x.tipo === 'bloqueo');
                return ev ? { ev, e: window.__rudos.estado() } : null; }""",
            timeout=8000,
        ).json_value()
        if captura:
            self.capturar(j, captura, "e.hitstop > 0 || a.estado !== 'reposo'")
        j.soltar(*sostenidas)
        fin = j.esperar("b.aturdido === 0 && b.empujeX === 0 && a.empujeX === 0 && a.y === 0 && !a.ataque")
        j.soltar(*guardia)
        return antes, r["ev"], r["e"], fin

    def comprobar(self, nombre, guardia, antes, ev, golpe, fin, esquina):
        _, _, _, danio, at_golpe, at_bloqueo, pegar, recibir, bloquear, altura = ATAQUES[nombre]
        a0, b0 = antes["luchadores"]
        a1, b1 = golpe["luchadores"]
        a2, b2 = fin["luchadores"]
        bloqueado = guardia is not None and debe_bloquear(altura, guardia)
        tipo = "bloqueo" if bloqueado else "golpe"
        perdido = b0["vida"] - b1["vida"]
        movido = (a0["x"] - a2["x"]) if esquina else (b2["x"] - b0["x"])
        self.anotar(
            f"- {nombre} ({altura}) contra guardia {guardia or 'ninguna'}: {ev['tipo']} {ev['movimiento']} "
            f"vida {b0['vida']}->{b1['vida']} energia P1 {a0['energia']}->{a1['energia']} P2 {b0['energia']}->{b1['energia']} "
            f"aturdido={b1['aturdido']} estado={b1['estado']} retroceso {'del atacante' if esquina else 'del defensor'}={movido:.1f}px"
        )
        self.ok(ev["movimiento"] == nombre and ev["tipo"] == tipo, f"  resultado esperado: {tipo}")
        self.ok(perdido == (0 if bloqueado else danio), f"  daño {perdido}")
        esperado = (0, bloquear) if bloqueado else (pegar, recibir)
        self.ok((a1["energia"], b1["energia"]) == esperado, f"  energía (atacante, defensor) = {esperado}")
        if nombre == "patada_agachada" and not bloqueado:
            self.ok(b1["estado"] == "caer", "  derriba")
        else:
            aturdido = at_bloqueo if bloqueado else at_golpe
            self.ok(b1["aturdido"] == aturdido, f"  aturdimiento {aturdido} ticks")
        if not (nombre == "patada_agachada" and not bloqueado):
            self.ok(movido > 10, f"  retroceso {movido:.1f} px")

    def test_1_cada_ataque_conecta(self):
        self.anotar("== Cada ataque conecta sin guardia (centro del escenario) ==")
        j, errores = self.navegador()
        for nombre in ATAQUES:
            self.preparar(j, errores, False)
            r = self.atacar(j, nombre, (), "cajas" if nombre == "patada" else "hud" if nombre == "golpe" else None)
            self.comprobar(nombre, None, *r, esquina=False)
        self.assertEqual(errores, [])

    def test_2_bloqueo_correcto_e_incorrecto(self):
        self.anotar("== Bloqueo de pie y agachado (defensor contra el borde) ==")
        j, errores = self.navegador()
        for nombre in ATAQUES:
            for guardia, teclas in GUARDIAS.items():
                self.preparar(j, errores, True)
                captura = {("golpe", "de pie"): "bloqueo-alto", ("patada_agachada", "agachada"): "bloqueo-bajo"}
                antes, ev, golpe, fin = self.atacar(j, nombre, teclas, captura.get((nombre, guardia)))
                self.comprobar(nombre, guardia, antes, ev, golpe, fin, esquina=True)
        self.assertEqual(errores, [])


if __name__ == "__main__":
    unittest.main()
