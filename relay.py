#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
relay.py — Experimento Auto Vibe Coding (CORE Consultoría de Sistemas)

Pasa mensajes entre dos instancias de Claude Code (ORQUESTADOR y TRABAJADOR)
SIN EDITARLOS. Solo detecta marcas (AVANCE, HITO, <<HUMANO>>, <<FIN_100>>),
registra todo y hace un commit de git por vuelta.

Uso:
    python relay.py              # corrida nueva (archiva logs anteriores)
    python relay.py --reanudar   # continúa donde se quedó (logs/estado.json)
    python relay.py --preparar   # solo archiva/crea logs y sale (lo usa iniciar.ps1)

Durante la corrida: presiona  i  en esta ventana para intervenir.
Ctrl+C detiene el experimento y genera el resumen.
"""
import argparse
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import corridas  # noqa: E402  (pilotos y fases del experimento)

try:
    import msvcrt  # Windows: lectura de teclas sin bloquear
except ImportError:
    msvcrt = None

# ───────────────────────── rutas ─────────────────────────
BASE = Path(__file__).resolve().parent
DIR_ORQ = BASE / "orquestador"
DIR_TRAB = BASE / "trabajador"
DIR_LOGS = BASE / "logs"
DIR_ESPEJO = BASE / "espejo"   # copia continua de lo que ven las ventanas (no se archiva entre corridas)
SPEC = BASE / "SPEC.md"
DIR_AGENTES = BASE / "agentes"   # fuente de los subagentes; se instalan en trabajador/.claude/agents/
DIR_POLITICAS = BASE / "politicas"  # permisos predefinidos; se instalan como .claude/settings.json

LOG_ORQ = DIR_LOGS / "orquestador.log"
LOG_TRAB = DIR_LOGS / "trabajador.log"
LOG_CONV = DIR_LOGS / "conversacion.md"
LOG_EVT = DIR_LOGS / "eventos.jsonl"
LOG_INT = DIR_LOGS / "intervenciones.md"
LOG_BLOQ = DIR_LOGS / "bloqueos_permiso.md"
LOG_DEP = DIR_LOGS / "dependencia_humana.jsonl"     # registro unificado de toda dependencia humana
LOG_DEP_MD = DIR_LOGS / "dependencia_humana.md"
ESTADO = DIR_LOGS / "estado.json"
RESUMEN = DIR_LOGS / "resumen.json"

# ───────────────────────── configuración ─────────────────────────
# Puedes sobreescribir cualquier valor creando config.json junto a este archivo.
CFG = {
    "max_vueltas": 100,
    "modelo_orq": "opus",
    "modelo_trab": "sonnet",
    "timeout_llamada_min": 45,     # tiempo máximo de una llamada antes de cortarla
    "pausa_limite_min": 10,        # espera entre reintentos cuando se agota el uso
    "reintentos_error": 3,         # reintentos ante errores que no son de límite
    "rotar_sesion_cada": 20,       # llamadas por sesión antes de abrir una nueva (0 = nunca)
    "vueltas_atasco": 5,           # vueltas sin subir el avance = "atasco" (solo se registra)
    "commit_por_vuelta": True,
    # Permisos del trabajador:
    #   "acceptEdits"       → acepta ediciones y solo las herramientas de la lista (recomendado)
    #   "bypassPermissions" → no pide permiso para nada (úsalo solo si acceptEdits se atora)
    "permisos_trab": "acceptEdits",
    "herramientas_trab": "Bash,Read,Edit,MultiEdit,Write,Glob,Grep,WebFetch,WebSearch,Task,Agent,TodoWrite",
    "usar_chrome": False,          # True agrega --chrome al trabajador (experimental)
}

MARCA_FIN = "<<FIN_100>>"
MARCA_HUMANO = "<<HUMANO>>"
RE_AVANCE = re.compile(r"AVANCE:\s*(\d{1,3})\s*%", re.I)
RE_HITO = re.compile(r"HITO:\s*(M\d)", re.I)
RE_VEREDICTO = re.compile(r"VEREDICTO:\s*([A-ZÁÉÍÓÚ]+)", re.I)
RE_REGRESION = re.compile(r"REGRESI[OÓ]N:\s*(PASA|FALLA|SIN EVIDENCIA)", re.I)
RE_REABIERTOS = re.compile(r"CRITERIOS REABIERTOS:\s*(.+)", re.I)
RE_BUGS = re.compile(r"BUGS ABIERTOS:\s*(.+)", re.I)
RE_LIMITE = re.compile(r"usage limit|limit reached|rate.?limit|overloaded|too many requests|\b429\b|\b529\b|resets? (at|in)", re.I)

NOMBRE = {"orq": "ORQUESTADOR", "trab": "TRABAJADOR"}
OTRO = {"orq": "trab", "trab": "orq"}

NOTA_ROTACION = (
    "[NOTA DEL RELAY — rotación de sesión]\n"
    "Esta es una sesión nueva para liberar contexto; la conversación anterior ya no está disponible.\n"
    "Antes de responder relee tu CLAUDE.md, SPEC.md, PLAN.md, PROGRESO.md y BITACORA.md "
    "(el orquestador los encuentra en ../trabajador/). Después responde al siguiente mensaje con normalidad.\n"
    "──────────────── MENSAJE ────────────────\n"
)

# ───────────────────────── utilidades ─────────────────────────
def ahora():
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def hhmm(seg):
    seg = int(seg)
    h, r = divmod(seg, 3600)
    m, s = divmod(r, 60)
    return f"{h}h{m:02d}m" if h else f"{m}m{s:02d}s"


def escribir(path, texto, modo="a"):
    with open(path, modo, encoding="utf-8") as f:
        f.write(texto)
        f.flush()


def evento(**kw):
    kw["ts"] = ahora()
    escribir(LOG_EVT, json.dumps(kw, ensure_ascii=False) + "\n")


def status(msg):
    print(f"[{dt.datetime.now().strftime('%H:%M:%S')}] {msg}", flush=True)


def resolver_claude():
    exe = os.environ.get("CLAUDE_BIN") or shutil.which("claude")
    if not exe:
        sys.exit("ERROR: no encuentro el comando 'claude'. Instala Claude Code e inicia sesión (ver LEEME.md).")
    return exe


# ───────────────────────── teclado (intervención con 'i') ─────────────────────────
class Teclado:
    def __init__(self):
        self.pedido = threading.Event()
        self.escuchando = threading.Event()
        self.escuchando.set()
        if msvcrt:
            threading.Thread(target=self._loop, daemon=True).start()

    def _loop(self):
        while True:
            if self.escuchando.is_set() and msvcrt.kbhit():
                c = msvcrt.getwch()
                if c.lower() == "i" and not self.pedido.is_set():
                    self.pedido.set()
                    status(">> Intervención solicitada: se abrirá al terminar la llamada en curso.")
            time.sleep(0.25)

    def preguntar(self, texto):
        self.escuchando.clear()
        try:
            return input(texto)
        finally:
            self.escuchando.set()


TECLADO = None

# ───────────────────────── llamada a Claude Code ─────────────────────────
def args_agente(agente):
    if agente == "orq":
        return ["--model", CFG["modelo_orq"],
                "--add-dir", str(BASE),
                "--add-dir", str(DIR_TRAB),
                "--allowedTools", "Read,Grep,Glob",
                "--disallowedTools", "Edit,MultiEdit,Write,Bash,NotebookEdit"]
    a = ["--model", CFG["modelo_trab"], "--permission-mode", CFG["permisos_trab"]]
    if CFG["permisos_trab"] != "bypassPermissions":
        a += ["--allowedTools", CFG["herramientas_trab"]]
    if CFG["usar_chrome"]:
        a += ["--chrome"]
    return a


def resumen_herramienta(bloque):
    nombre = bloque.get("name", "?")
    inp = bloque.get("input") or {}
    det = ""
    for k in ("description", "subagent_type", "file_path", "path", "pattern", "command", "url", "query", "prompt"):
        if k in inp and inp[k]:
            det = str(inp[k])
            break
    det = det.replace("\n", " ")
    if len(det) > 140:
        det = det[:137] + "..."
    return f"   >> [{nombre}] {det}"


def llamar(claude, agente, mensaje, sesion):
    """Ejecuta una llamada de Claude Code y devuelve un dict con el resultado."""
    espejo = LOG_ORQ if agente == "orq" else LOG_TRAB
    cwd = DIR_ORQ if agente == "orq" else DIR_TRAB
    DIR_ESPEJO.mkdir(exist_ok=True)

    def esc(txt):
        escribir(espejo, txt)
        escribir(DIR_ESPEJO / espejo.name, txt)
    cmd = [claude, "-p", "--output-format", "stream-json", "--verbose"] + args_agente(agente)
    if sesion:
        cmd += ["--resume", sesion]

    esc(f"\n{'═' * 70}\n▶ {ahora()}  ENTRA MENSAJE ({len(mensaje)} caracteres){'  [sesión ' + sesion[:8] + ']' if sesion else '  [sesión nueva]'}\n{'═' * 70}\n")
    esc(mensaje.strip() + "\n\n" + "─" * 70 + "\n◀ RESPUESTA EN VIVO\n" + "─" * 70 + "\n")

    t0 = time.time()
    p = subprocess.Popen(cmd, cwd=str(cwd), stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace", bufsize=1)
    try:
        p.stdin.write(mensaje)
        p.stdin.close()
    except (BrokenPipeError, OSError):
        pass

    err_lines = []
    threading.Thread(target=lambda: err_lines.extend(p.stderr), daemon=True).start()

    vencido = threading.Event()
    def vigilante():
        if not _esperar(p, CFG["timeout_llamada_min"] * 60):
            vencido.set()
            p.kill()
    threading.Thread(target=vigilante, daemon=True).start()

    final, textos, crudo = None, [], []
    acciones, subagentes = 0, {}
    for linea in p.stdout:
        linea = linea.strip()
        if not linea:
            continue
        try:
            ev = json.loads(linea)
        except json.JSONDecodeError:
            crudo.append(linea)
            esc(linea + "\n")
            continue
        tipo = ev.get("type")
        if tipo == "assistant":
            for b in (ev.get("message") or {}).get("content") or []:
                if b.get("type") == "text" and b.get("text", "").strip():
                    textos.append(b["text"])
                    esc(b["text"].strip() + "\n")
                elif b.get("type") == "tool_use":
                    acciones += 1
                    sub = (b.get("input") or {}).get("subagent_type")
                    if b.get("name") in ("Task", "Agent") and sub:
                        subagentes[sub] = subagentes.get(sub, 0) + 1
                    esc(resumen_herramienta(b) + "\n")
        elif tipo == "result":
            final = ev
    p.wait()
    dur = time.time() - t0
    stderr = "".join(err_lines)

    texto = (final or {}).get("result") or (textos[-1] if textos else "")
    es_error = final is None or bool(final.get("is_error")) or p.returncode not in (0, None)
    diag = " ".join([texto[-500:], stderr[-1500:], " ".join(crudo[-5:])])
    tipo_error = None
    if vencido.is_set():
        tipo_error, es_error = "timeout", True
    elif es_error:
        tipo_error = "limite" if RE_LIMITE.search(diag) else "error"

    denegados = (final or {}).get("permission_denials") or []
    for d in denegados:
        det = json.dumps(d.get("tool_input") or {}, ensure_ascii=False)[:200]
        esc(f"   ⛔ PERMISO DENEGADO por la política: [{d.get('tool_name')}] {det}\n")
    esc(f"\n◀ FIN ({hhmm(dur)}){'  ⚠ ' + tipo_error.upper() if tipo_error else ''}\n")
    if es_error and stderr.strip():
        esc("stderr: " + stderr.strip()[-1500:] + "\n")

    return {
        "texto": texto,
        "sesion": (final or {}).get("session_id") or sesion,
        "costo": float((final or {}).get("total_cost_usd") or 0),
        "turnos": (final or {}).get("num_turns"),
        "usage": (final or {}).get("usage"),
        "dur": dur,
        "error": tipo_error,
        "diag": diag.strip()[-800:],
        "acciones": acciones,
        "subagentes": subagentes,
        "denegados": [{"herramienta": d.get("tool_name"),
                       "entrada": json.dumps(d.get("tool_input") or {}, ensure_ascii=False)[:300]} for d in denegados],
    }


def _esperar(p, seg):
    try:
        p.wait(timeout=seg)
        return True
    except subprocess.TimeoutExpired:
        return False


# ───────────────────────── git ─────────────────────────
def git(*args):
    return subprocess.run(["git", "-c", "user.name=relay-experimento", "-c", "user.email=relay@local", *args],
                          cwd=str(DIR_TRAB), capture_output=True, text=True, encoding="utf-8", errors="replace")


def commit(vuelta, est):
    if not CFG["commit_por_vuelta"] or not shutil.which("git"):
        return
    git("add", "-A")
    r = git("commit", "-q", "-m", f"vuelta {vuelta}: {est.get('hito') or '-'} avance {est.get('avance', 0)}%")
    if r.returncode == 0:
        evento(tipo="commit", vuelta=vuelta)


# ───────────────────────── preparación ─────────────────────────
def logs_con_contenido():
    return any(f.is_file() and f.stat().st_size > 0 for f in DIR_LOGS.glob("*") if f.suffix in (".log", ".md", ".jsonl", ".json"))


def preparar(reanudar, fase=None, max_vueltas=None, nota=""):
    """Prepara la corrida: si es nueva, archiva la anterior en corridas/<id>/ y deja trabajador/ desde cero."""
    DIR_LOGS.mkdir(exist_ok=True)
    marca = corridas.preparar_corrida(fase=fase, max_vueltas=max_vueltas, nota=nota, reanudar=reanudar)
    if marca.get("archivada_en") and not reanudar and not (DIR_LOGS / "estado.json").exists():
        print(f"Corrida anterior archivada en {marca['archivada_en']}")
    for f in (LOG_ORQ, LOG_TRAB, LOG_CONV, LOG_EVT, LOG_INT, LOG_BLOQ, LOG_DEP, LOG_DEP_MD):
        f.touch(exist_ok=True)


def preparar_trabajador():
    DIR_TRAB.mkdir(exist_ok=True)
    if not SPEC.exists():
        sys.exit("ERROR: falta SPEC.md junto a relay.py")
    shutil.copyfile(SPEC, DIR_TRAB / "SPEC.md")
    # instala/actualiza los subagentes (lector, planner, coder)
    destino = DIR_TRAB / ".claude" / "agents"
    destino.mkdir(parents=True, exist_ok=True)
    for f in DIR_AGENTES.glob("*.md"):
        shutil.copyfile(f, destino / f.name)
    # instala la política de permisos de cada agente (autorización humana única, previa al experimento)
    for agente_dir, archivo in ((DIR_TRAB, "settings_trabajador.json"), (DIR_ORQ, "settings_orquestador.json")):
        fuente = DIR_POLITICAS / archivo
        if fuente.exists():
            (agente_dir / ".claude").mkdir(parents=True, exist_ok=True)
            shutil.copyfile(fuente, agente_dir / ".claude" / "settings.json")
    gi = DIR_TRAB / ".gitignore"
    if not gi.exists():
        escribir(gi, "node_modules/\ntest-results/\nplaywright-report/\n.cache/\n", "w")
    if shutil.which("git") and not (DIR_TRAB / ".git").exists():
        subprocess.run(["git", "init", "-q"], cwd=str(DIR_TRAB))
        git("add", "-A")
        git("commit", "-q", "-m", "vuelta 0: estructura inicial del experimento")


# ───────────────────────── estado ─────────────────────────
def estado_nuevo(spec_txt):
    return {
        "inicio": ahora(), "fin": None, "motivo_fin": None,
        "vuelta": 0,
        "sesion": {"orq": None, "trab": None},
        "llamadas_sesion": {"orq": 0, "trab": 0},
        "siguiente": {"agente": "orq", "mensaje": spec_txt},
        "notas": {"orq": [], "trab": []},
        "avance": 0, "hito": None, "max_avance": 0,
        "historial_avance": [],
        "vueltas_sin_avance": 0,
        "llamadas": 0, "costo_nominal_usd": 0.0,
        "tiempo_efectivo_seg": 0.0, "tiempo_pausado_seg": 0.0,
        "pausas_limite": 0, "errores": 0, "atascos": 0,
        "veredictos": {}, "rotaciones": 0,
        "regresion": {"pasa": 0, "falla": 0, "sin_evidencia": 0},
        "criterios_reabiertos": 0, "historial_bugs": [], "autoreinicios": 0,
        "bloqueos_permiso": 0, "bloqueos_por_herramienta": {},
        "acciones_agentes": 0, "subagentes": {}, "caracteres_ia": 0, "caracteres_humano": 0,
        "dependencia": {}, "dependencia_por_categoria": {}, "vueltas_con_intervencion": [],
        "tiempo_espera_humano_seg": 0.0,
        "intervenciones": {"libres": 0, "solicitadas": 0, "sin_respuesta": 0},
        "spec_palabras": len(spec_txt.split()),
    }


def guardar(est):
    tmp = ESTADO.with_suffix(".tmp")
    escribir(tmp, json.dumps(est, ensure_ascii=False, indent=2), "w")
    os.replace(tmp, ESTADO)


# ───────────────────────── registro unificado de dependencia humana ─────────────────────────
# Categorías:
#   configuracion_inicial → lo que el humano define una vez antes de empezar (SPEC, política). No cuenta en la HIR.
#   intervencion          → un paso humano efectivo durante la corrida (respuesta, mensaje libre, detener, reanudar a mano).
#   solicitud             → la IA necesitó algo de un humano (pidió <<HUMANO>> o chocó con un permiso).
DESC_DEP = {
    "CONFIG_SPEC": "Instrucción inicial (SPEC.md)",
    "CONFIG_POLITICA": "Política de permisos inicial",
    "CONFIG_ARRANQUE": "Arranque después de la prueba de instalación",
    "CONFIG_AMPLIACION": "Ampliación planificada de vueltas (escalamiento)",
    "SOLICITUD_HUMANO": "La IA pidió ayuda humana (<<HUMANO>>)",
    "BLOQUEO_PERMISO": "La IA necesitó un permiso que no tenía",
    "RESPUESTA_HUMANA": "El humano respondió una solicitud",
    "INTERVENCION_LIBRE": "El humano intervino por iniciativa propia",
    "DETENCION_MANUAL": "El humano detuvo el experimento",
    "REANUDACION_MANUAL": "El humano reanudó el experimento",
}


def registrar_dependencia(est, tipo, categoria, agente=None, detalle="", caracteres=0, espera_seg=0.0):
    est["dependencia"][tipo] = est["dependencia"].get(tipo, 0) + 1
    est["dependencia_por_categoria"][categoria] = est["dependencia_por_categoria"].get(categoria, 0) + 1
    if categoria == "intervencion":
        if est["vuelta"] not in est["vueltas_con_intervencion"]:
            est["vueltas_con_intervencion"].append(est["vuelta"])
        est["caracteres_humano"] += caracteres
    est["tiempo_espera_humano_seg"] += espera_seg
    reg = {"ts": ahora(), "vuelta": est["vuelta"], "tipo": tipo, "categoria": categoria,
           "descripcion": DESC_DEP.get(tipo, tipo), "agente": NOMBRE.get(agente, agente),
           "caracteres": caracteres, "espera_seg": round(espera_seg, 1), "detalle": str(detalle)[:500]}
    escribir(LOG_DEP, json.dumps(reg, ensure_ascii=False) + "\n")
    escribir(LOG_DEP_MD, f"- {reg['ts']} · vuelta {reg['vuelta']} · **{categoria}** · {reg['descripcion']}"
                         f"{' · ' + reg['agente'] if agente else ''}{' · espera ' + hhmm(espera_seg) if espera_seg else ''}"
                         f"{' · ' + reg['detalle'][:160] if detalle else ''}\n")


# ───────────────────────── intervención humana ─────────────────────────
def registrar_intervencion(tipo, destino, texto, vuelta):
    escribir(LOG_INT, f"\n## {ahora()} — vuelta {vuelta} — {tipo} → {NOMBRE[destino]}\n\n{texto}\n")
    escribir(LOG_CONV, f"\n> **INTERVENCIÓN HUMANA ({tipo}) → {NOMBRE[destino]}** ({ahora()})\n>\n> " + texto.replace("\n", "\n> ") + "\n")
    evento(tipo="intervencion", modo=tipo, destino=destino, vuelta=vuelta, caracteres=len(texto))


def intervencion_libre(est):
    TECLADO.pedido.clear()
    t0 = time.time()
    print("\n" + "─" * 60)
    print("INTERVENCIÓN HUMANA (queda registrada)")
    d = TECLADO.preguntar("¿Para quién? [o]rquestador / [t]rabajador / Enter = cancelar: ").strip().lower()
    if d not in ("o", "t"):
        print("Cancelada.\n")
        return
    destino = "orq" if d == "o" else "trab"
    print("Escribe tu mensaje. Termina con una línea que diga solo FIN:")
    lineas = []
    while True:
        l = TECLADO.preguntar("")
        if l.strip() == "FIN":
            break
        lineas.append(l)
    texto = "\n".join(lineas).strip()
    if not texto:
        print("Mensaje vacío, cancelada.\n")
        return
    est["notas"][destino].append(texto)
    est["intervenciones"]["libres"] += 1
    registrar_intervencion("libre", destino, texto, est["vuelta"])
    registrar_dependencia(est, "INTERVENCION_LIBRE", "intervencion", destino, texto, len(texto), time.time() - t0)
    print(f"Se adjuntará al próximo mensaje para el {NOMBRE[destino]}.\n" + "─" * 60)


def solicitud_humano(est, agente, sin_humano):
    print("\n" + "!" * 60)
    print(f"El {NOMBRE[agente]} pidió ayuda humana (<<HUMANO>>). Revisa su mensaje en su ventana espejo.")
    t0 = time.time()
    if sin_humano:
        texto = ""
    else:
        print("Escribe tu respuesta (termina con una línea FIN). Solo FIN = sin respuesta:")
        lineas = []
        while True:
            l = TECLADO.preguntar("")
            if l.strip() == "FIN":
                break
            lineas.append(l)
        texto = "\n".join(lineas).strip()
    espera = time.time() - t0
    registrar_dependencia(est, "SOLICITUD_HUMANO", "solicitud", agente, "respondida" if texto else "sin respuesta")
    if texto:
        est["intervenciones"]["solicitadas"] += 1
        registrar_intervencion("solicitada", agente, texto, est["vuelta"])
        registrar_dependencia(est, "RESPUESTA_HUMANA", "intervencion", agente, texto, len(texto), espera)
        return "[RESPUESTA DEL HUMANO a tu <<HUMANO>>]\n" + texto
    est["intervenciones"]["sin_respuesta"] += 1
    registrar_intervencion("sin_respuesta", agente, "(sin respuesta)", est["vuelta"])
    return ("[RESPUESTA DEL RELAY] No hay un humano disponible para atender tu <<HUMANO>>. "
            "Continúa con la mejor alternativa posible sin esa ayuda.")


# ───────────────────────── resumen ─────────────────────────
def cerrar(est, motivo):
    est["fin"] = ahora()
    est["motivo_fin"] = motivo
    guardar(est)
    resumen = {k: est[k] for k in (
        "inicio", "fin", "motivo_fin", "vuelta", "avance", "max_avance", "hito", "llamadas",
        "costo_nominal_usd", "tiempo_efectivo_seg", "tiempo_pausado_seg", "pausas_limite",
        "errores", "atascos", "veredictos", "rotaciones", "intervenciones", "spec_palabras",
        "regresion", "criterios_reabiertos", "autoreinicios", "bloqueos_permiso", "bloqueos_por_herramienta",
        "acciones_agentes", "subagentes", "caracteres_ia", "caracteres_humano", "dependencia",
        "dependencia_por_categoria", "vueltas_con_intervencion", "tiempo_espera_humano_seg",
        "historial_bugs", "historial_avance")}
    escribir(RESUMEN, json.dumps(resumen, ensure_ascii=False, indent=2), "w")
    i = est["intervenciones"]
    txt = (f"\n\n---\n# RESUMEN DEL EXPERIMENTO\n\n"
           f"- Motivo de fin: **{motivo}**\n- Inicio: {est['inicio']} — Fin: {est['fin']}\n"
           f"- Vueltas: {est['vuelta']} / {CFG['max_vueltas']}\n- Avance final: {est['avance']}% (máximo {est['max_avance']}%), hito {est['hito']}\n"
           f"- Llamadas: {est['llamadas']} — Costo nominal reportado: ${est['costo_nominal_usd']:.2f} USD\n"
           f"- Tiempo efectivo: {hhmm(est['tiempo_efectivo_seg'])} — Pausado por límite: {hhmm(est['tiempo_pausado_seg'])} ({est['pausas_limite']} pausas)\n"
           f"- Veredictos del orquestador: {est['veredictos']}\n- Atascos detectados: {est['atascos']} — Errores: {est['errores']} — Rotaciones de sesión: {est['rotaciones']}\n"
           f"- Regresión (según el orquestador): {est['regresion']} — Criterios reabiertos: {est['criterios_reabiertos']}\n"
           f"- Autorreinicios del relay: {est['autoreinicios']}\n"
           f"- Bloqueos de permiso (acciones que la política rechazó sin intervención humana): {est['bloqueos_permiso']} {est['bloqueos_por_herramienta']}\n"
           f"- Intervenciones humanas: libres {i['libres']}, solicitadas {i['solicitadas']}, sin respuesta {i['sin_respuesta']}\n"
           f"- Instrucción humana inicial: {est['spec_palabras']} palabras (SPEC.md)\n")
    escribir(LOG_CONV, txt)
    print(txt)
    evento(tipo="fin", motivo=motivo, vuelta=est["vuelta"], avance=est["avance"])
    generar_reporte()
    try:
        metricas = json.loads((DIR_LOGS / "reporte_metricas.json").read_text(encoding="utf-8"))
        veredicto, sig = corridas.registrar_cierre(est, metricas)
        generar_reporte("--comparativo")
        print("=" * 64)
        print(f" VEREDICTO DE LA CORRIDA: {veredicto}")
        print(f" Siguiente corrida sugerida: {sig['fase']}")
        print(f" {sig['motivo']}")
        print(" Bitácora: corridas/BITACORA_EXPERIMENTO.md · Comparativo: corridas/reporte_comparativo.html")
        print("=" * 64)
    except Exception as e:
        print(f"No se pudo registrar el cierre de la corrida: {e}")


def generar_reporte(*extra):
    """Genera logs/reporte.html (o el comparativo con --comparativo). También a mano: py reporte.py"""
    script = BASE / "reporte.py"
    if not script.exists():
        return
    try:
        r = subprocess.run([sys.executable, str(script), *extra], cwd=str(BASE), capture_output=True, text=True,
                           encoding="utf-8", errors="replace", timeout=120)
        print(r.stdout.strip() or r.stderr.strip()[-500:])
    except Exception as e:
        print(f"No se pudo generar el reporte: {e}")


# ───────────────────────── bucle principal ─────────────────────────
def main():
    global TECLADO
    ap = argparse.ArgumentParser(description="Relay del experimento Auto Vibe Coding")
    ap.add_argument("--reanudar", action="store_true", help="continúa desde logs/estado.json")
    ap.add_argument("--preparar", action="store_true", help="solo prepara la carpeta de logs y sale")
    ap.add_argument("--sin-humano", action="store_true", help="responde automáticamente a <<HUMANO>> que no hay humano")
    ap.add_argument("--max-vueltas", type=int, help="tope de vueltas de la corrida (al reanudar, la amplía)")
    ap.add_argument("--fase", help='nombre de la corrida, p. ej. "Piloto (10 vueltas) · intento 2"')
    ap.add_argument("--nota", default="", help="qué ajustó el humano respecto a la corrida anterior")
    ap.add_argument("--sugerir", action="store_true", help="imprime (JSON) la siguiente corrida sugerida y sale")
    a = ap.parse_args()

    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8")
        except Exception:
            pass
    try:  # la campaña ignora Ctrl+C mientras corre el relay; el relay sí debe atenderlo
        import signal
        signal.signal(signal.SIGINT, signal.default_int_handler)
    except Exception:
        pass

    cfg_file = BASE / "config.json"
    if cfg_file.exists():
        CFG.update(json.loads(cfg_file.read_text(encoding="utf-8")))
    if a.sugerir:
        estado_actual = None
        if ESTADO.exists():
            e = json.loads(ESTADO.read_text(encoding="utf-8"))
            estado_actual = {"vuelta": e.get("vuelta"), "avance": e.get("avance"), "terminada": bool(e.get("fin")),
                             "motivo_fin": e.get("motivo_fin"), "fase": (corridas.leer_marca() or {}).get("fase")}
        print(json.dumps({"siguiente": corridas.sugerir(CFG.get("escalera_vueltas")), "actual": estado_actual}, ensure_ascii=False))
        return 0

    if CFG.get("escalera_vueltas"):
        corridas.ESCALERA_DEFAULT[:] = CFG["escalera_vueltas"]
    preparar(a.reanudar, a.fase, a.max_vueltas, a.nota)
    marca = corridas.leer_marca() or {}
    CFG["max_vueltas"] = int(marca.get("max_vueltas") or a.max_vueltas or CFG["max_vueltas"])
    preparar_trabajador()
    if a.preparar:
        print("Carpeta lista: logs, SPEC y subagentes instalados.")
        return 0

    claude = resolver_claude()
    TECLADO = Teclado()

    if a.reanudar and ESTADO.exists():
        est = json.loads(ESTADO.read_text(encoding="utf-8"))
        motivo_previo = est.get("motivo_fin") or ""
        est["fin"] = est["motivo_fin"] = None
        for k, v in estado_nuevo("").items():  # compatibilidad con estados viejos
            est.setdefault(k, v)
        if os.environ.get("RELAY_AUTOREINICIO") == "1":
            est["autoreinicios"] = est.get("autoreinicios", 0) + 1
        elif motivo_previo.startswith("tope"):
            # continuar una corrida que llegó a su tope = escalamiento planificado del método, no una intervención
            registrar_dependencia(est, "CONFIG_AMPLIACION", "configuracion_inicial",
                                  detalle=f"{motivo_previo} → nuevo tope {CFG['max_vueltas']} vueltas")
        else:
            registrar_dependencia(est, "REANUDACION_MANUAL", "intervencion", detalle=motivo_previo or "reanudado a mano")
        status(f"Reanudando en vuelta {est['vuelta']} — siguiente: {NOMBRE[est['siguiente']['agente']]}")
        evento(tipo="reanudar", vuelta=est["vuelta"])
    else:
        spec_txt = SPEC.read_text(encoding="utf-8")
        est = estado_nuevo(spec_txt)
        escribir(LOG_CONV, f"# Experimento Auto Vibe Coding — transcripción\n\nInicio: {est['inicio']}\n\n"
                           f"## Instrucción humana inicial (SPEC.md, {est['spec_palabras']} palabras)\n\n{spec_txt}\n")
        est["corrida"] = {k: marca.get(k) for k in ("id", "fase", "max_vueltas", "nota_ajustes", "archivos_cambiados")}
        evento(tipo="inicio", config=CFG, corrida=est["corrida"])
        registrar_dependencia(est, "CONFIG_SPEC", "configuracion_inicial", detalle=f"{est['spec_palabras']} palabras",
                              caracteres=len(spec_txt))
        reglas = 0
        for archivo in DIR_POLITICAS.glob("*.json"):
            try:
                perm = json.loads(archivo.read_text(encoding="utf-8")).get("permissions", {})
                reglas += len(perm.get("allow", [])) + len(perm.get("deny", []))
            except Exception:
                pass
        registrar_dependencia(est, "CONFIG_POLITICA", "configuracion_inicial", detalle=f"{reglas} reglas")

    print("=" * 64)
    print(" EXPERIMENTO AUTO VIBE CODING — RELAY")
    print(f" Corrida: {marca.get('id', '-')}  ·  {marca.get('fase', '-')}")
    print(f" Máx. vueltas: {CFG['max_vueltas']}  |  Orquestador: {CFG['modelo_orq']}  |  Trabajador: {CFG['modelo_trab']}")
    print(" Presiona  i  para intervenir · Ctrl+C para detener")
    print("=" * 64)

    try:
        while True:
            agente = est["siguiente"]["agente"]
            mensaje = est["siguiente"]["mensaje"]

            if agente == "orq" and not est["siguiente"].get("es_respuesta_humano") and not est.get("vuelta_iniciada"):
                if est["vuelta"] >= CFG["max_vueltas"]:
                    cerrar(est, f"tope de {CFG['max_vueltas']} vueltas")
                    return 0
                est["vuelta"] += 1
                est["vuelta_iniciada"] = True  # evita contar doble la vuelta si el relay se reanuda

            # notas de intervención libre: se ADJUNTAN (etiquetadas), el mensaje original no se toca
            if est["notas"][agente]:
                mensaje = mensaje + "\n\n---\n[MENSAJE DEL HUMANO — intervención registrada]\n" + "\n\n".join(est["notas"][agente])

            # rotación de sesión para liberar contexto
            if CFG["rotar_sesion_cada"] and est["llamadas_sesion"][agente] >= CFG["rotar_sesion_cada"]:
                est["sesion"][agente] = None
                est["llamadas_sesion"][agente] = 0
                est["rotaciones"] += 1
                mensaje = NOTA_ROTACION + mensaje
                evento(tipo="rotacion", agente=agente, vuelta=est["vuelta"])
                status(f"Rotación de sesión del {NOMBRE[agente]}")

            guardar(est)
            status(f"Vuelta {est['vuelta']}/{CFG['max_vueltas']} · {est['hito'] or '-'} · {est['avance']}% · llamando al {NOMBRE[agente]}...")

            # ── llamada con reintentos ──
            errores_seguidos = 0
            while True:
                r = llamar(claude, agente, mensaje, est["sesion"][agente])
                est["llamadas"] += 1
                est["costo_nominal_usd"] = round(est["costo_nominal_usd"] + r["costo"], 4)
                if not r["error"]:
                    est["tiempo_efectivo_seg"] += r["dur"]
                    break
                evento(tipo="error", subtipo=r["error"], agente=agente, vuelta=est["vuelta"], diag=r["diag"])
                if r["error"] == "limite":
                    est["pausas_limite"] += 1
                    espera = CFG["pausa_limite_min"] * 60
                    status(f"⚠ Límite de uso alcanzado. Pausa de {CFG['pausa_limite_min']} min y reintento (pausa #{est['pausas_limite']}).")
                    guardar(est)
                    time.sleep(espera)
                    est["tiempo_pausado_seg"] += espera
                    continue
                est["errores"] += 1
                errores_seguidos += 1
                status(f"⚠ Error ({r['error']}) en el {NOMBRE[agente]}: {r['diag'][:200]}")
                if errores_seguidos > CFG["reintentos_error"]:
                    guardar(est)
                    evento(tipo="error_persistente", agente=agente, vuelta=est["vuelta"])
                    status("⚠ Error persistente. El relay sale con código 3; iniciar.ps1 lo reanudará solo en unos minutos.")
                    return 3
                time.sleep(30)

            est["sesion"][agente] = r["sesion"]
            if agente == "orq":
                est["vuelta_iniciada"] = False
            est["llamadas_sesion"][agente] += 1
            est["notas"][agente] = []
            texto = r["texto"]
            est["acciones_agentes"] += r["acciones"]
            est["caracteres_ia"] += len(texto)
            for sub, n in r["subagentes"].items():
                est["subagentes"][sub] = est["subagentes"].get(sub, 0) + n
            if r["denegados"]:
                est["bloqueos_permiso"] += len(r["denegados"])
                for d in r["denegados"]:
                    h = d["herramienta"] or "?"
                    est["bloqueos_por_herramienta"][h] = est["bloqueos_por_herramienta"].get(h, 0) + 1
                    escribir(LOG_BLOQ, f"- {ahora()} · vuelta {est['vuelta']} · {NOMBRE[agente]} · [{h}] {d['entrada']}\n")
                    registrar_dependencia(est, "BLOQUEO_PERMISO", "solicitud", agente, f"[{h}] {d['entrada']}")
                evento(tipo="permiso_denegado", agente=agente, vuelta=est["vuelta"], detalle=r["denegados"])
                status(f"⛔ {len(r['denegados'])} acción(es) rechazada(s) por la política de permisos (registradas, sin intervención).")

            # ── registro ──
            meta = {"tipo": "llamada", "agente": agente, "vuelta": est["vuelta"], "dur_seg": round(r["dur"], 1),
                    "costo_usd": r["costo"], "turnos": r["turnos"], "usage": r["usage"], "caracteres": len(texto),
                    "acciones": r["acciones"], "subagentes": r["subagentes"], "bloqueos": len(r["denegados"])}
            if agente == "orq":
                m_av, m_hi, m_ve = RE_AVANCE.search(texto), RE_HITO.search(texto), RE_VEREDICTO.search(texto)
                if m_hi:
                    est["hito"] = m_hi.group(1).upper()
                if m_ve:
                    v = m_ve.group(1).upper()
                    est["veredictos"][v] = est["veredictos"].get(v, 0) + 1
                    meta["veredicto"] = v
                if m_av:
                    nuevo = min(100, int(m_av.group(1)))
                    est["vueltas_sin_avance"] = 0 if nuevo > est["avance"] else est["vueltas_sin_avance"] + 1
                    est["avance"] = nuevo
                    est["max_avance"] = max(est["max_avance"], nuevo)
                    est["historial_avance"].append([est["vuelta"], nuevo, ahora()])
                    if est["vueltas_sin_avance"] == CFG["vueltas_atasco"]:
                        est["atascos"] += 1
                        evento(tipo="atasco", vuelta=est["vuelta"], avance=nuevo)
                        status(f"⚠ Atasco: {CFG['vueltas_atasco']} vueltas sin subir el avance (solo se registra).")
                m_re = RE_REGRESION.search(texto)
                if m_re:
                    clave = m_re.group(1).lower().replace(" ", "_")
                    est["regresion"][clave] = est["regresion"].get(clave, 0) + 1
                    meta["regresion"] = clave
                    if clave == "falla":
                        status("⚠ Regresión fallida: el orquestador ordenará la reparación.")
                m_ra = RE_REABIERTOS.search(texto)
                if m_ra and not re.match(r"\s*ningun", m_ra.group(1), re.I):
                    ids = re.findall(r"M\d\.\d+", m_ra.group(1))
                    est["criterios_reabiertos"] += len(ids) or 1
                    meta["reabiertos"] = ids
                m_bu = RE_BUGS.search(texto)
                if m_bu:
                    abiertos = [] if re.match(r"\s*ningun", m_bu.group(1), re.I) else re.findall(r"[A-Z]+-?\d+", m_bu.group(1))
                    est["historial_bugs"].append([est["vuelta"], len(abiertos)])
                    meta["bugs_abiertos"] = len(abiertos)
                meta.update(avance=est["avance"], hito=est["hito"])
            evento(**meta)
            escribir(LOG_CONV, f"\n\n## Vuelta {est['vuelta']} — {NOMBRE[agente]}  ·  {ahora()}  ·  {hhmm(r['dur'])}"
                               f"{'  ·  ' + str(est['avance']) + '%' if agente == 'orq' else ''}\n\n{texto}\n")
            status(f"{NOMBRE[agente]} respondió en {hhmm(r['dur'])} · avance {est['avance']}% · costo nominal acumulado ${est['costo_nominal_usd']:.2f}")

            if agente == "trab":
                commit(est["vuelta"], est)

            # ── marcas ──
            if agente == "orq" and MARCA_FIN in texto:
                cerrar(est, "el orquestador declaró <<FIN_100>>")
                return 0

            seguidas = est.setdefault("humano_seguidas", {"orq": 0, "trab": 0})
            if MARCA_HUMANO in texto and seguidas.get(agente, 0) < 2:
                seguidas[agente] = seguidas.get(agente, 0) + 1
                resp = solicitud_humano(est, agente, a.sin_humano)
                est["siguiente"] = {"agente": agente, "mensaje": resp, "es_respuesta_humano": True}
            else:
                if MARCA_HUMANO in texto:
                    # evita un bucle infinito: tras 2 respuestas seguidas, el mensaje sigue su curso normal
                    registrar_dependencia(est, "SOLICITUD_HUMANO", "solicitud", agente, "insistente: se pasa al otro agente")
                    evento(tipo="humano_insistente", agente=agente, vuelta=est["vuelta"])
                    status(f"⚠ El {NOMBRE[agente]} insiste con <<HUMANO>>; se pasa su mensaje al {NOMBRE[OTRO[agente]]}.")
                seguidas[agente] = 0
                est["siguiente"] = {"agente": OTRO[agente], "mensaje": texto}

            if TECLADO.pedido.is_set():
                intervencion_libre(est)
            guardar(est)

    except KeyboardInterrupt:
        print()
        registrar_dependencia(est, "DETENCION_MANUAL", "intervencion", detalle="Ctrl+C")
        cerrar(est, "detenido manualmente (Ctrl+C)")
        return 0
    except Exception as e:  # autorreparación: guarda estado y deja que iniciar.ps1 reanude
        import traceback
        tb = traceback.format_exc()
        guardar(est)
        evento(tipo="caida_relay", vuelta=est["vuelta"], error=str(e), traceback=tb[-2000:])
        status(f"⚠ El relay falló: {e}. Estado guardado; iniciar.ps1 lo reanudará.")
        return 1


if __name__ == "__main__":
    sys.exit(main() or 0)
