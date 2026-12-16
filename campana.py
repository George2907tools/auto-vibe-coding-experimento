#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
campana.py — Campaña autónoma del experimento Auto Vibe Coding (etapa B: 0% de intervención humana).

Encadena corridas sin preguntar nada a nadie:
    corrida → veredicto → (si REPETIR) el agente ANALISTA diagnostica y reescribe la configuración
            → nueva corrida desde cero → (si APTA) escala de fase → ... → COMPLETADO.

Se detiene sola cuando:
  - una corrida llega al 100% sin intervención humana (COMPLETADO), o
  - una fase no converge tras `max_intentos_por_etapa` intentos, o
  - se alcanzan `max_corridas`, o
  - el humano presiona Ctrl+C (queda registrado).

Es reanudable: si se cae o se apaga la PC, al volver a correrla continúa donde iba.
"""
import datetime as dt
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
from pathlib import Path

BASE = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE))
import corridas  # noqa: E402

DIR_LOGS = BASE / "logs"
DIR_ANALISTA = BASE / "analista"
DIR_ESPEJO = BASE / "espejo"
ESTADO = DIR_LOGS / "estado.json"
LOG_CAMPANA = corridas.DIR_CORRIDAS / "campana.log"

CFG = {
    "max_corridas": 30,
    "max_intentos_por_etapa": 8,
    "modelo_analista": "opus",
    "timeout_analista_min": 40,
    "pausa_limite_min": 10,
    "escalera_vueltas": corridas.ESCALERA_DEFAULT,
}
CLAVES_CONFIG_ANALISTA = {"timeout_llamada_min", "rotar_sesion_cada", "vueltas_atasco", "pausa_limite_min",
                          "modelo_orq", "modelo_trab"}
MARCAS_OBLIGATORIAS_ORQ = ["HITO:", "AVANCE:", "VEREDICTO:", "REGRESI", "BUGS ABIERTOS:", "<<FIN_100>>"]
RE_LIMITE = re.compile(r"usage limit|limit reached|rate.?limit|overloaded|too many requests|\b429\b|\b529\b|resets? (at|in)", re.I)


def ahora():
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def log(msg, espejo=True):
    linea = f"[{dt.datetime.now().strftime('%H:%M:%S')}] {msg}"
    print(linea, flush=True)
    corridas.DIR_CORRIDAS.mkdir(exist_ok=True)
    with open(LOG_CAMPANA, "a", encoding="utf-8") as f:
        f.write(f"{ahora()} · {msg}\n")
    if espejo:
        DIR_ESPEJO.mkdir(exist_ok=True)
        for nombre in ("orquestador.log", "trabajador.log"):
            with open(DIR_ESPEJO / nombre, "a", encoding="utf-8") as f:
                f.write(f"\n■ CAMPAÑA · {ahora()} · {msg}\n")


def leer_estado():
    if ESTADO.exists():
        try:
            return json.loads(ESTADO.read_text(encoding="utf-8"))
        except Exception:
            return None
    return None


def ultima_corrida():
    reg = corridas.leer_registro()["corridas"]
    return reg[-1] if reg else None


# ───────────────────────── relay ─────────────────────────
def correr_relay(reanudar):
    """Ejecuta una corrida (o la continúa) con autorreinicio. Devuelve el motivo de fin."""
    while True:
        args = [sys.executable, str(BASE / "relay.py"), "--sin-humano"]
        if reanudar:
            args.append("--reanudar")
        env = dict(os.environ, RELAY_AUTOREINICIO="1" if reanudar == "auto" else "0")
        # Ctrl+C lo atiende el relay (registra la detención y cierra la corrida); la campaña lo ignora mientras tanto
        anterior = signal.signal(signal.SIGINT, signal.SIG_IGN)
        try:
            codigo = subprocess.call(args, cwd=str(BASE), env=env)
        finally:
            signal.signal(signal.SIGINT, anterior)
        est = leer_estado() or {}
        if codigo == 0 and est.get("fin"):
            return est.get("motivo_fin") or ""
        if codigo == 0:
            return est.get("motivo_fin") or "terminado"
        espera = 900 if codigo == 3 else 60
        log(f"El relay salió con código {codigo}. Autorreinicio en {espera} s.")
        time.sleep(espera)
        reanudar = "auto"


# ───────────────────────── analista ─────────────────────────
def preparar_entrada_analista(fila):
    """Copia a analista/entrada/ todo lo que el analista necesita leer (y nada fuera de su carpeta)."""
    entrada = DIR_ANALISTA / "entrada"
    propuesta = DIR_ANALISTA / "propuesta"
    for d in (entrada, propuesta):
        if d.exists():
            shutil.rmtree(d, ignore_errors=True)
        d.mkdir(parents=True, exist_ok=True)
    (propuesta / "agentes").mkdir(exist_ok=True)

    archivo = corridas.DIR_CORRIDAS / fila["id"]
    origen_logs = archivo / "logs" if (archivo / "logs").exists() else DIR_LOGS
    (entrada / "corrida").mkdir()
    for nombre in ("dependencia_humana.md", "resumen.json", "reporte_metricas.json", "conversacion.md",
                   "intervenciones.md", "bloqueos_permiso.md", "eventos.jsonl", "corrida_actual.json"):
        if (origen_logs / nombre).exists():
            shutil.copyfile(origen_logs / nombre, entrada / "corrida" / nombre)

    (entrada / "trabajador").mkdir()
    origen_trab = archivo / "trabajador" if (archivo / "trabajador").exists() else BASE / "trabajador"
    for nombre in ("BITACORA.md", "BUGS.md", "PROGRESO.md", "PLAN.md"):
        if (origen_trab / nombre).exists():
            shutil.copyfile(origen_trab / nombre, entrada / "trabajador" / nombre)

    cfg = entrada / "config_actual"
    (cfg / "agentes").mkdir(parents=True)
    pares = [("orquestador/CLAUDE.md", "orquestador_CLAUDE.md"), ("trabajador/CLAUDE.md", "trabajador_CLAUDE.md"),
             ("SPEC.md", "SPEC.md"), ("config.json", "config.json"),
             ("politicas/settings_trabajador.json", "politica_trabajador.json")]
    for src, dst in pares:
        if (BASE / src).exists():
            shutil.copyfile(BASE / src, cfg / dst)
    for f in (BASE / "agentes").glob("*.md"):
        shutil.copyfile(f, cfg / "agentes" / f.name)

    hist = entrada / "historial"
    hist.mkdir()
    if corridas.REGISTRO.exists():
        shutil.copyfile(corridas.REGISTRO, hist / "registro.json")
    for d in sorted(corridas.DIR_CORRIDAS.glob("*/analisis/DIAGNOSTICO.md")):
        shutil.copyfile(d, hist / f"diagnostico_{d.parent.parent.name}.md")

    # política de permisos del analista
    pol = BASE / "politicas" / "settings_analista.json"
    if pol.exists():
        (DIR_ANALISTA / ".claude").mkdir(exist_ok=True)
        shutil.copyfile(pol, DIR_ANALISTA / ".claude" / "settings.json")


def llamar_analista(fila):
    claude = os.environ.get("CLAUDE_BIN") or shutil.which("claude")
    msg = (f"Analiza la corrida {fila['id']} ({fila.get('fase')}). Veredicto: {fila.get('veredicto')}. "
           f"Avance {fila.get('avance')}%, HIR {fila.get('hir_pasos_pct')}%, intervenciones {fila.get('intervenciones')}, "
           f"solicitudes <<HUMANO>> {fila.get('solicitudes_humano')}, bloqueos de permiso {fila.get('bloqueos_permiso')}. "
           f"Fin: {fila.get('motivo_fin')}. Sigue tu CLAUDE.md: lee entrada/, diagnostica y escribe propuesta/.")
    cmd = [claude, "-p", "--output-format", "stream-json", "--verbose", "--model", CFG["modelo_analista"],
           "--permission-mode", "acceptEdits",
           "--allowedTools", "Read,Grep,Glob,Write,Edit,MultiEdit,TodoWrite",
           "--disallowedTools", "Bash,WebFetch,WebSearch,NotebookEdit"]
    sesion_log = DIR_ANALISTA / "sesion.log"
    for intento in range(1, 4):
        log(f"ANALISTA ({CFG['modelo_analista']}) analizando la corrida {fila['id']} (intento {intento})...")
        p = subprocess.Popen(cmd, cwd=str(DIR_ANALISTA), stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                             stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace", bufsize=1)
        p.stdin.write(msg)
        p.stdin.close()
        err = []
        threading.Thread(target=lambda: err.extend(p.stderr), daemon=True).start()
        vencido = threading.Event()

        def vigilante():
            try:
                p.wait(timeout=CFG["timeout_analista_min"] * 60)
            except subprocess.TimeoutExpired:
                vencido.set()
                p.kill()
        threading.Thread(target=vigilante, daemon=True).start()

        final = None
        with open(sesion_log, "a", encoding="utf-8") as sl:
            sl.write(f"\n===== {ahora()} · corrida {fila['id']} · intento {intento} =====\n")
            for linea in p.stdout:
                try:
                    ev = json.loads(linea)
                except json.JSONDecodeError:
                    continue
                if ev.get("type") == "assistant":
                    for b in (ev.get("message") or {}).get("content") or []:
                        if b.get("type") == "tool_use":
                            inp = b.get("input") or {}
                            det = str(inp.get("file_path") or inp.get("pattern") or inp.get("path") or "")[:120]
                            print(f"   >> analista [{b.get('name')}] {det}", flush=True)
                            sl.write(f">> [{b.get('name')}] {det}\n")
                        elif b.get("type") == "text" and b.get("text", "").strip():
                            sl.write(b["text"].strip() + "\n")
                elif ev.get("type") == "result":
                    final = ev
        p.wait()
        texto = (final or {}).get("result") or ""
        diag = texto + "".join(err)
        if final and not final.get("is_error") and not vencido.is_set():
            return {"ok": True, "resumen": texto.strip()[:1500], "costo": final.get("total_cost_usd"),
                    "turnos": final.get("num_turns")}
        if RE_LIMITE.search(diag):
            log(f"Límite de uso durante el análisis. Pausa de {CFG['pausa_limite_min']} min.")
            time.sleep(CFG["pausa_limite_min"] * 60)
            continue
        log(f"El analista falló: {diag.strip()[-300:]}")
        time.sleep(30)
    return {"ok": False, "resumen": "El analista no pudo completar el análisis.", "costo": 0, "turnos": 0}


def aplicar_propuesta(fila):
    """Aplica SOLO los archivos permitidos de analista/propuesta/, con validación. Devuelve (aplicados, rechazados)."""
    prop = DIR_ANALISTA / "propuesta"
    destino_analisis = corridas.DIR_CORRIDAS / fila["id"] / "analisis"
    antes = destino_analisis / "antes"
    antes.mkdir(parents=True, exist_ok=True)
    aplicados, rechazados = [], []

    def respaldar(rel):
        src = BASE / rel
        if src.exists():
            dst = antes / rel.replace("/", "__")
            shutil.copyfile(src, dst)

    mapa = {"orquestador_CLAUDE.md": "orquestador/CLAUDE.md", "trabajador_CLAUDE.md": "trabajador/CLAUDE.md"}
    for nombre, rel in mapa.items():
        f = prop / nombre
        if not f.exists():
            continue
        txt = f.read_text(encoding="utf-8", errors="replace")
        if len(txt.strip()) < 200:
            rechazados.append(f"{rel} (demasiado corto)")
            continue
        if nombre.startswith("orquestador"):
            faltan = [m for m in MARCAS_OBLIGATORIAS_ORQ if m not in txt]
            if faltan:
                rechazados.append(f"{rel} (quitó marcas obligatorias de medición: {', '.join(faltan)})")
                continue
        respaldar(rel)
        (BASE / rel).write_text(txt, encoding="utf-8")
        aplicados.append(rel)

    for f in sorted((prop / "agentes").glob("*.md")) if (prop / "agentes").exists() else []:
        if not re.fullmatch(r"[a-z0-9\-_]{2,40}\.md", f.name):
            rechazados.append(f"agentes/{f.name} (nombre no válido)")
            continue
        txt = f.read_text(encoding="utf-8", errors="replace")
        if not txt.lstrip().startswith("---") or "name:" not in txt:
            rechazados.append(f"agentes/{f.name} (sin frontmatter válido)")
            continue
        rel = f"agentes/{f.name}"
        respaldar(rel)
        (BASE / rel).write_text(txt, encoding="utf-8")
        aplicados.append(rel)

    fc = prop / "config.json"
    if fc.exists():
        try:
            nuevo = json.loads(fc.read_text(encoding="utf-8"))
            actual = json.loads((BASE / "config.json").read_text(encoding="utf-8")) if (BASE / "config.json").exists() else {}
            cambios = {k: v for k, v in nuevo.items() if k in CLAVES_CONFIG_ANALISTA and actual.get(k) != v}
            ignoradas = [k for k in nuevo if k not in CLAVES_CONFIG_ANALISTA]
            if cambios:
                respaldar("config.json")
                actual.update(cambios)
                (BASE / "config.json").write_text(json.dumps(actual, ensure_ascii=False, indent=2), encoding="utf-8")
                aplicados.append(f"config.json ({', '.join(f'{k}={v}' for k, v in cambios.items())})")
            if ignoradas:
                rechazados.append(f"config.json: claves no permitidas ignoradas ({', '.join(ignoradas)})")
        except Exception as e:
            rechazados.append(f"config.json (JSON inválido: {e})")

    # cualquier otro archivo en propuesta/ se ignora y se documenta
    permitidos = set(mapa) | {"config.json", "DIAGNOSTICO.md", "agentes"}
    for f in prop.iterdir():
        if f.name not in permitidos:
            rechazados.append(f"{f.name} (fuera de la lista permitida)")

    # archivar el análisis completo
    if (prop / "DIAGNOSTICO.md").exists():
        shutil.copyfile(prop / "DIAGNOSTICO.md", destino_analisis / "DIAGNOSTICO.md")
    shutil.copytree(prop, destino_analisis / "propuesta", dirs_exist_ok=True)
    if (DIR_ANALISTA / "sesion.log").exists():
        shutil.copyfile(DIR_ANALISTA / "sesion.log", destino_analisis / "sesion.log")
        (DIR_ANALISTA / "sesion.log").unlink()
    return aplicados, rechazados


def resumen_diagnostico(fila, fallback):
    d = corridas.DIR_CORRIDAS / fila["id"] / "analisis" / "DIAGNOSTICO.md"
    if d.exists():
        txt = d.read_text(encoding="utf-8", errors="replace")
        m = re.search(r"##\s*Resumen\s*\n(.+?)(\n##|\Z)", txt, re.S)
        if m:
            return " ".join(m.group(1).split())[:600]
    return " ".join((fallback or "").split())[:600]


# ───────────────────────── campaña ─────────────────────────
INFRAESTRUCTURA = {"relay.py", "campana.py"}   # cambios del instrumento: no se cuentan como ajuste humano
NOTA_HUMANA = BASE / "NOTA_AJUSTE.md"


def cambios_humanos(u):
    """Archivos de configuración cambiados desde que EMPEZÓ la última corrida, que no cambió el analista.
    Si existe NOTA_AJUSTE.md, también cuenta como ajuste humano aunque no se detecten archivos."""
    if not u:
        return ["NOTA_AJUSTE.md"] if NOTA_HUMANA.exists() else []
    a = u.get("analisis") or {}
    del_analista = {x.split(" (")[0] for x in a.get("aplicados", [])}
    out = []
    for c in corridas.cambios_vs(u.get("huellas") or {}, corridas.huellas_config()):
        archivo = c.split(" (")[0]
        if archivo in INFRAESTRUCTURA or archivo in del_analista:
            continue
        out.append(c)
    if not out and NOTA_HUMANA.exists():
        out.append("NOTA_AJUSTE.md (nota sin cambios detectados)")
    return out


def contar_desde_ajuste_humano(reg, etapa):
    """(intentos REPETIR seguidos en la fase actual, corridas totales) desde el último ajuste humano."""
    intentos = 0
    for c in reversed(reg):
        if c.get("etapa") != etapa or c.get("veredicto") != "REPETIR":
            break
        intentos += 1
        if c.get("ajustado_por") == "humano":
            break
    total = 0
    for c in reversed(reg):
        total += 1
        if c.get("ajustado_por") == "humano":
            break
    return intentos, total


def siguiente_corrida():
    """Decide y prepara la siguiente corrida. Devuelve False si la campaña terminó o quedó en pausa."""
    u = ultima_corrida()
    reg = corridas.leer_registro()["corridas"]
    if u and u.get("veredicto") == "COMPLETADO":
        ajustes = sum(1 for c in reg if c.get("ajustado_por") == "humano")
        interv = sum(int(c.get("intervenciones") or 0) for c in reg)
        if ajustes or interv:
            log(f"★ DESARROLLO AL 100%: la corrida {u['id']} terminó sin intervención durante la corrida, "
                f"con asistencia humana en la campaña ({ajustes} ajuste(s) entre corridas, {interv} intervención(es) en corridas previas).")
        else:
            log(f"★ OBJETIVO LOGRADO: la corrida {u['id']} llegó al 100% con 0% de intervención humana de punta a punta.")
        corridas.estado_campana("terminada", "Objetivo alcanzado.")
        return False

    # 1) análisis autónomo de la corrida anterior (siempre que haya sido REPETIR y no se haya hecho)
    resumen_analista = None
    if u and u.get("veredicto") == "REPETIR" and not (u.get("motivo_fin") or "").startswith("detenido manualmente") \
            and not u.get("analisis"):
        preparar_entrada_analista(u)
        r = llamar_analista(u)
        aplicados, rechazados = aplicar_propuesta(u) if r["ok"] else ([], [])
        resumen_analista = resumen_diagnostico(u, r["resumen"])
        corridas.marcar_analisis(u["id"], {"hecho": True, "ok": r["ok"], "ts": ahora(), "resumen": resumen_analista,
                                           "aplicados": aplicados, "rechazados": rechazados,
                                           "costo_nominal_usd": r.get("costo"), "turnos": r.get("turnos"),
                                           "huellas_post": corridas.huellas_config()})
        log(f"ANALISTA: {resumen_analista}")
        if aplicados:
            log(f"Cambios aplicados por el analista: {', '.join(aplicados)}")
        if rechazados:
            log(f"Cambios rechazados por los candados de integridad: {'; '.join(rechazados)}")
        u = ultima_corrida()
        reg = corridas.leer_registro()["corridas"]

    # 2) ¿hubo ajustes humanos desde la última corrida?
    humanos = cambios_humanos(u)
    sug = corridas.sugerir(CFG["escalera_vueltas"])
    intentos, total = contar_desde_ajuste_humano(reg, sug["etapa"])
    agotado = intentos >= CFG["max_intentos_por_etapa"] or total >= CFG["max_corridas"]

    nota, ajustado_por = "", "ninguno"
    if humanos:
        nota_txt = ""
        if NOTA_HUMANA.exists():
            nota_txt = " ".join(NOTA_HUMANA.read_text(encoding="utf-8", errors="replace").split())[:800]
            if u:
                destino = corridas.DIR_CORRIDAS / u["id"]
                destino.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(NOTA_HUMANA, destino / "NOTA_AJUSTE_HUMANO.md")
            NOTA_HUMANA.unlink()
        nota = (f"AJUSTE HUMANO ({'tras no convergencia' if agotado else 'entre corridas'}): "
                f"{nota_txt or '(sin nota)'} · archivos: {', '.join(humanos)}")
        ajustado_por = "humano"
        log(f"Se detectó un ajuste humano en: {', '.join(humanos)}. Cuenta como intervención humana de la campaña.")
    elif agotado:
        motivo = (f"la fase no convergió tras {intentos} intentos" if intentos >= CFG["max_intentos_por_etapa"]
                  else f"se alcanzaron {total} corridas sin ajuste humano")
        mensaje = (f"Campaña en pausa: {motivo}. Para continuar, ajusten la configuración (prompts en orquestador/ "
                   f"y trabajador/, agentes/, SPEC.md, politicas/...), describan el cambio en NOTA_AJUSTE.md y vuelvan "
                   f"a ejecutar instalar.ps1. El ajuste contará como intervención humana. El último diagnóstico "
                   f"del analista está en corridas/{u['id'] if u else '-'}/analisis/DIAGNOSTICO.md")
        log(mensaje)
        corridas.estado_campana("pausada_no_convergio", mensaje)
        return False
    elif u:
        if u.get("veredicto") == "REPETIR" and (u.get("motivo_fin") or "").startswith("detenido manualmente"):
            nota = "La corrida anterior fue detenida manualmente; se repite sin cambios de configuración."
        elif u.get("veredicto") == "REPETIR":
            nota = f"Ajuste autónomo del agente analista: {resumen_analista or (u.get('analisis') or {}).get('resumen', '')}"
            ajustado_por = "analista (IA)"
        elif u.get("veredicto") == "APTA":
            nota = "Escalamiento automático de fase: la corrida anterior no tuvo dependencia humana."
            ajustado_por = "ninguno (escalamiento)"

    corridas.estado_campana("en_curso", "")
    marca = corridas.preparar_corrida(fase=sug["fase"], max_vueltas=sug["max_vueltas"], nota=nota,
                                      ajustado_por=ajustado_por)
    log(f"Nueva corrida: {marca['id']} · {marca['fase']} · tope {marca['max_vueltas']} vueltas. {sug['motivo']}")
    return True


def main():
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8")
        except Exception:
            pass
    cfg_file = BASE / "config.json"
    if cfg_file.exists():
        user = json.loads(cfg_file.read_text(encoding="utf-8"))
        for k in ("max_corridas", "max_intentos_por_etapa", "modelo_analista", "timeout_analista_min",
                  "pausa_limite_min", "escalera_vueltas"):
            if k in user:
                CFG[k] = user[k]
    corridas.ESCALERA_DEFAULT[:] = CFG["escalera_vueltas"]
    DIR_ESPEJO.mkdir(exist_ok=True)
    for n in ("orquestador.log", "trabajador.log"):
        (DIR_ESPEJO / n).touch(exist_ok=True)
    if "--preparar" in sys.argv:
        return 0

    print("=" * 64)
    print(" CAMPAÑA AUTÓNOMA — objetivo: 100% del desarrollo con 0% de intervención humana")
    print(f" Escalera de vueltas: {CFG['escalera_vueltas']} · máx. {CFG['max_intentos_por_etapa']} intentos por fase")
    print(" Tecla i = intervenir (queda registrado) · Ctrl+C = detener")
    print("=" * 64)
    log("Campaña iniciada/reanudada.", espejo=False)

    try:
        while True:
            est = leer_estado()
            marca = corridas.leer_marca()
            if est and not est.get("fin"):
                log(f"Continuando la corrida en curso {(marca or {}).get('id')} (vuelta {est.get('vuelta')}).")
                # si la campaña se reinició sola (observador.ps1), es autorreinicio; si la arrancó el humano, se registra como reanudación manual
                modo = "auto" if os.environ.get("CAMPANA_AUTOREINICIO") == "1" else True
                os.environ["CAMPANA_AUTOREINICIO"] = "1"
                motivo = correr_relay(modo)
            elif marca and not est:
                os.environ["CAMPANA_AUTOREINICIO"] = "1"
                motivo = correr_relay(False)
            else:
                if est and est.get("fin"):
                    u = ultima_corrida()
                    if not u or u["id"] != (marca or {}).get("id"):
                        log("La última corrida terminó sin registrarse; se registra ahora.")
                        subprocess.call([sys.executable, str(BASE / "reporte.py")], cwd=str(BASE))
                        try:
                            m = json.loads((DIR_LOGS / "reporte_metricas.json").read_text(encoding="utf-8"))
                            corridas.registrar_cierre(est, m)
                        except Exception as e:
                            log(f"No se pudo registrar: {e}")
                if not siguiente_corrida():
                    subprocess.call([sys.executable, str(BASE / "reporte.py"), "--comparativo"], cwd=str(BASE))
                    log("Campaña terminada. Ver corridas/BITACORA_EXPERIMENTO.md y corridas/reporte_comparativo.html")
                    return 0
                continue

            if motivo.startswith("detenido manualmente"):
                log("Detenido manualmente por el humano. La campaña se pausa (vuelve a ejecutar instalar.ps1 para seguir).")
                return 0
    except KeyboardInterrupt:
        log("Campaña detenida con Ctrl+C.")
        return 0


if __name__ == "__main__":
    sys.exit(main() or 0)
