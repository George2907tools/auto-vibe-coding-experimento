# -*- coding: utf-8 -*-
"""
corridas.py — Gestión de corridas (pilotos y fases) del experimento Auto Vibe Coding.

Método del experimento:
  1. Piloto de 10 vueltas, desde cero.
  2. Si hubo intervención o solicitud humana → REPETIR el piloto (después de ajustar).
  3. Si no hubo ninguna → APTA: escalar a la siguiente fase (10 → 100 → 200 → 400 vueltas).
  4. Se repite hasta llegar al 100% del desarrollo sin intervención humana.

Cada corrida se archiva en corridas/<id>/ (logs + copia del juego) y se registra en
corridas/registro.json. Los ajustes humanos entre corridas también se documentan.
"""
import datetime as dt
import hashlib
import json
import re
import shutil
from pathlib import Path

BASE = Path(__file__).resolve().parent
DIR_CORRIDAS = BASE / "corridas"
REGISTRO = DIR_CORRIDAS / "registro.json"
DIR_LOGS = BASE / "logs"
DIR_TRAB = BASE / "trabajador"
MARCA = DIR_LOGS / "corrida_actual.json"

ESCALERA_DEFAULT = [10, 100, 200, 400]
NOMBRES_ETAPA = {0: "Piloto", 1: "Fase 2", 2: "Fase 3", 3: "Fase 4"}

# Archivos que definen el experimento: si cambian entre corridas, es un ajuste humano.
ARCHIVOS_CONFIG = ["SPEC.md", "orquestador/CLAUDE.md", "trabajador/CLAUDE.md", "analista/CLAUDE.md", "config.json",
                   "relay.py", "campana.py"]
CARPETAS_CONFIG = [("agentes", "*.md"), ("politicas", "*.json")]

CONSERVAR_TRAB = {"CLAUDE.md"}          # al empezar desde cero, solo se conserva esto en trabajador/
IGNORAR_COPIA = shutil.ignore_patterns("node_modules", "test-results", "playwright-report", ".cache")


def ahora():
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def leer_registro():
    if REGISTRO.exists():
        try:
            return json.loads(REGISTRO.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"corridas": []}


def guardar_registro(reg):
    DIR_CORRIDAS.mkdir(exist_ok=True)
    REGISTRO.write_text(json.dumps(reg, ensure_ascii=False, indent=2), encoding="utf-8")


def leer_marca():
    if MARCA.exists():
        try:
            return json.loads(MARCA.read_text(encoding="utf-8"))
        except Exception:
            pass
    return None


def guardar_marca(m):
    DIR_LOGS.mkdir(exist_ok=True)
    MARCA.write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")


def huellas_config():
    h = {}
    for rel in ARCHIVOS_CONFIG:
        p = BASE / rel
        if p.exists():
            h[rel] = hashlib.sha256(p.read_bytes()).hexdigest()[:16]
    for carpeta, patron in CARPETAS_CONFIG:
        for p in sorted((BASE / carpeta).glob(patron)):
            h[f"{carpeta}/{p.name}"] = hashlib.sha256(p.read_bytes()).hexdigest()[:16]
    return h


def cambios_vs(prev_huellas, nuevas):
    if not prev_huellas:
        return []
    claves = sorted(set(prev_huellas) | set(nuevas))
    out = []
    for k in claves:
        if k not in prev_huellas:
            out.append(f"{k} (nuevo)")
        elif k not in nuevas:
            out.append(f"{k} (eliminado)")
        elif prev_huellas[k] != nuevas[k]:
            out.append(f"{k} (modificado)")
    return out


def slug(t):
    t = re.sub(r"[^\w\s-]", "", t, flags=re.UNICODE).strip().lower()
    return re.sub(r"[\s_]+", "-", t)[:40] or "corrida"


# ───────────────────────── sugerencia de la siguiente corrida ─────────────────────────
def sugerir(escalera=None):
    """Devuelve la siguiente corrida sugerida según el resultado de la última."""
    escalera = escalera or ESCALERA_DEFAULT
    reg = leer_registro()["corridas"]
    if not reg:
        return {"etapa": 0, "intento": 1, "max_vueltas": escalera[0],
                "fase": f"{NOMBRES_ETAPA[0]} ({escalera[0]} vueltas) · intento 1",
                "motivo": "Primera corrida del experimento."}
    u = reg[-1]
    etapa = int(u.get("etapa", 0))
    if u.get("veredicto") == "COMPLETADO":
        asistido = any(c.get("ajustado_por") == "humano" or int(c.get("intervenciones") or 0) > 0 for c in reg)
        return {"etapa": etapa, "intento": u.get("intento", 1), "max_vueltas": u.get("max_vueltas"),
                "fase": "Desarrollo al 100% con asistencia humana" if asistido else "Experimento logrado (0% humano)",
                "motivo": ("La última corrida llegó al 100% sin intervención durante la corrida; hubo asistencia humana en la campaña."
                           if asistido else "La última corrida llegó al 100% con 0% de intervención humana de punta a punta."),
                "logrado": True}
    if u.get("veredicto") == "APTA":
        etapa = min(etapa + 1, len(escalera) - 1)
        intento = 1
        motivo = f"La corrida {u['id']} no necesitó intervención humana: se escala a la siguiente fase."
    else:
        intento = int(u.get("intento", 1)) + 1
        motivo = f"La corrida {u['id']} tuvo dependencia humana: se repite la misma fase después de ajustar."
    mv = escalera[etapa]
    nombre = NOMBRES_ETAPA.get(etapa, f"Fase {etapa + 1}")
    return {"etapa": etapa, "intento": intento, "max_vueltas": mv,
            "fase": f"{nombre} ({mv} vueltas) · intento {intento}", "motivo": motivo}


# ───────────────────────── iniciar / archivar ─────────────────────────
def _logs_con_contenido():
    return DIR_LOGS.exists() and any(
        f.is_file() and f.stat().st_size > 0 and f.name != MARCA.name for f in DIR_LOGS.iterdir())


def archivar_corrida_previa():
    """Mueve logs/ y copia trabajador/ (sin node_modules) a corridas/<id>/; deja trabajador/ desde cero."""
    marca = leer_marca() or {}
    cid = marca.get("id") or f"sin-id_{dt.datetime.now().strftime('%Y%m%d_%H%M%S')}"
    destino = DIR_CORRIDAS / cid
    n = 2
    # la carpeta puede existir ya con el análisis del analista; solo se cambia de nombre si ya tiene logs archivados
    while (destino / "logs").exists() and any((destino / "logs").iterdir()):
        destino = DIR_CORRIDAS / f"{cid}_{n}"
        n += 1
    (destino / "logs").mkdir(parents=True, exist_ok=True)
    if DIR_LOGS.exists():
        for f in DIR_LOGS.iterdir():
            if f.is_file():
                shutil.move(str(f), str(destino / "logs" / f.name))
    if DIR_TRAB.exists():
        shutil.copytree(DIR_TRAB, destino / "trabajador", ignore=IGNORAR_COPIA, dirs_exist_ok=True)
    limpiar_trabajador()
    return destino


def limpiar_trabajador():
    if not DIR_TRAB.exists():
        return
    for p in DIR_TRAB.iterdir():
        if p.name in CONSERVAR_TRAB:
            continue
        if p.is_dir():
            shutil.rmtree(p, ignore_errors=True)
        else:
            try:
                p.unlink()
            except OSError:
                pass


def preparar_corrida(fase=None, max_vueltas=None, nota="", reanudar=False, ajustado_por=None):
    """
    Idempotente. Si no se reanuda y no hay una corrida preparada sin iniciar:
    archiva la corrida anterior, deja trabajador/ desde cero y crea la marca de la nueva corrida.
    Devuelve la marca de la corrida actual.
    """
    marca = leer_marca()
    estado_existe = (DIR_LOGS / "estado.json").exists()

    if reanudar and marca:
        if max_vueltas and int(max_vueltas) != int(marca.get("max_vueltas", 0)):
            marca.setdefault("ampliaciones", []).append({"ts": ahora(), "de": marca.get("max_vueltas"), "a": int(max_vueltas)})
            marca["max_vueltas"] = int(max_vueltas)
            guardar_marca(marca)
        return marca

    # ya hay una corrida preparada que aún no arranca: reutilizarla (actualizando nombre/vueltas si se dieron)
    if marca and not estado_existe:
        if fase:
            marca["fase"] = fase
        if max_vueltas:
            marca["max_vueltas"] = int(max_vueltas)
        if nota:
            marca["nota_ajustes"] = nota
        if ajustado_por:
            marca["ajustado_por"] = ajustado_por
        guardar_marca(marca)
        return marca

    archivada = None
    if estado_existe or _logs_con_contenido():
        archivada = archivar_corrida_previa()
    else:
        limpiar_trabajador()

    sug = sugerir()
    reg = leer_registro()["corridas"]
    previa = reg[-1] if reg else None
    huellas = huellas_config()
    numero = len(reg) + 1
    fase = fase or sug["fase"]
    m = {
        "id": f"{numero:03d}_{slug(fase)}",
        "numero": numero,
        "fase": fase,
        "etapa": sug["etapa"] if not previa or fase == sug["fase"] else _etapa_de(max_vueltas or sug["max_vueltas"]),
        "intento": sug["intento"] if fase == sug["fase"] else 1,
        "max_vueltas": int(max_vueltas or sug["max_vueltas"]),
        "creado": ahora(),
        "nota_ajustes": nota or "",
        "ajustado_por": ajustado_por or ("humano" if nota else "ninguno"),
        "archivos_cambiados": cambios_vs(previa.get("huellas") if previa else None, huellas),
        "huellas": huellas,
        "corrida_previa": previa["id"] if previa else None,
        "archivada_en": str(archivada.relative_to(BASE)) if archivada else None,
    }
    guardar_marca(m)
    return m


def _etapa_de(mv):
    esc = ESCALERA_DEFAULT
    mv = int(mv)
    for i, v in enumerate(esc):
        if mv <= v:
            return i
    return len(esc) - 1


# ───────────────────────── cerrar ─────────────────────────
def veredicto(metricas, est):
    k = metricas.get("kpi", {})
    dep = est.get("dependencia", {})
    solicitudes_humano = dep.get("SOLICITUD_HUMANO", 0)
    error = (est.get("motivo_fin") or "").startswith("error")
    if k.get("intervenciones", 0) == 0 and solicitudes_humano == 0 and not error:
        return "COMPLETADO" if k.get("avance_final_pct", 0) >= 100 else "APTA"
    return "REPETIR"


def registrar_cierre(est, metricas):
    """Guarda/actualiza la corrida actual en corridas/registro.json y regenera la bitácora y el comparativo."""
    marca = leer_marca() or {"id": "sin-id", "fase": "sin fase", "max_vueltas": est.get("vuelta")}
    k = metricas.get("kpi", {})
    dep = est.get("dependencia", {})
    v = veredicto(metricas, est)
    fila = {
        "id": marca["id"], "numero": marca.get("numero"), "fase": marca.get("fase"), "etapa": marca.get("etapa", 0),
        "intento": marca.get("intento", 1), "max_vueltas": marca.get("max_vueltas"),
        "inicio": est.get("inicio"), "fin": est.get("fin"), "motivo_fin": est.get("motivo_fin"),
        "vueltas": k.get("vueltas"), "avance": k.get("avance_final_pct"), "hito": k.get("hito"),
        "hir_pasos_pct": k.get("hir_pasos_pct"), "hir_acciones_pct": k.get("hir_acciones_pct"),
        "intervenciones": k.get("intervenciones"), "solicitudes_ia": k.get("solicitudes_ia"),
        "solicitudes_humano": dep.get("SOLICITUD_HUMANO", 0), "bloqueos_permiso": k.get("bloqueos_permiso"),
        "vueltas_autonomas_pct": k.get("vueltas_autonomas_pct"), "racha_autonoma_vueltas": k.get("racha_autonoma_vueltas"),
        "nivel_autonomia": k.get("nivel_autonomia"), "tiempo_total_h": k.get("tiempo_total_h"),
        "tasa_aprobacion_pct": k.get("tasa_aprobacion_pct"), "regresion_pasa_pct": k.get("regresion_pasa_pct"),
        "bugs": k.get("bugs"), "costo_nominal_usd": k.get("costo_nominal_usd"),
        "dependencia_por_tipo": dep, "veredicto": v,
        "nota_ajustes": marca.get("nota_ajustes", ""), "archivos_cambiados": marca.get("archivos_cambiados", []),
        "ampliaciones": marca.get("ampliaciones", []), "huellas": marca.get("huellas", {}),
        "ajustado_por": marca.get("ajustado_por", "ninguno"),
        "llamadas": k.get("llamadas"), "acciones": k.get("acciones"),
    }
    reg = leer_registro()
    previa = next((c for c in reg["corridas"] if c["id"] == fila["id"]), None)
    if previa and previa.get("analisis"):
        fila["analisis"] = previa["analisis"]
    reg["corridas"] = [c for c in reg["corridas"] if c["id"] != fila["id"]] + [fila]
    guardar_registro(reg)
    sig = sugerir()
    reg["siguiente_sugerida"] = sig
    guardar_registro(reg)
    escribir_bitacora(reg)
    return v, sig


def estado_campana(estado, mensaje):
    reg = leer_registro()
    reg["estado_campana"] = {"estado": estado, "mensaje": mensaje, "ts": ahora()}
    guardar_registro(reg)
    escribir_bitacora(reg)


def resumen_campana(reg):
    """Métricas de toda la campaña, incluidos los ajustes humanos entre corridas."""
    c = reg.get("corridas", [])
    ajustes = sum(1 for x in c if x.get("ajustado_por") == "humano")
    interv = sum(int(x.get("intervenciones") or 0) for x in c)
    soli = sum(int(x.get("solicitudes_humano") or 0) for x in c)
    pasos = sum(int(x.get("llamadas") or 0) for x in c)
    humanos = interv + ajustes
    return {"corridas": len(c), "ajustes_humanos": ajustes, "intervenciones_en_corridas": interv,
            "solicitudes_humano": soli, "pasos_ia": pasos, "pasos_humanos": humanos,
            "intervencion_humana_campana_pct": round(100.0 * humanos / (humanos + pasos), 2) if (humanos + pasos) else 0.0,
            "completado": any(x.get("veredicto") == "COMPLETADO" for x in c)}


def marcar_analisis(cid, info):
    """Guarda en el registro el resultado del agente analista sobre la corrida cid."""
    reg = leer_registro()
    for c in reg["corridas"]:
        if c["id"] == cid:
            c["analisis"] = info
    reg["siguiente_sugerida"] = sugerir()
    guardar_registro(reg)
    escribir_bitacora(reg)


def escribir_bitacora(reg):
    lineas = [
        "# Bitácora del experimento Auto Vibe Coding",
        "",
        "Método: pilotos de 10 vueltas desde cero; se repiten tras ajustar hasta que no haya dependencia humana; "
        "luego se escala (10 → 100 → 200 → 400 vueltas) hasta llegar al 100% del desarrollo sin intervención. "
        "Etapa B (autonomía total): los ajustes entre corridas los hace un agente analista de IA, no el humano; "
        "el humano solo ejecutó el instalador. Si una fase no converge, el humano puede ajustar la configuración: "
        "cada ajuste humano se registra y cuenta en la intervención humana de la campaña.",
        "",
        "Veredictos: **REPETIR** (hubo intervención o solicitud humana) · **APTA** (cero dependencia, escalar) · "
        "**COMPLETADO** (100% sin intervención durante la corrida; si hubo ajustes humanos previos, se reporta como "
        "*con asistencia humana*).",
        "",
    ]
    rc = resumen_campana(reg)
    est = reg.get("estado_campana") or {}
    lineas += [
        "## Resumen de la campaña",
        "",
        f"- Corridas: {rc['corridas']} · ¿Desarrollo al 100%?: **{'Sí' if rc['completado'] else 'Todavía no'}**",
        f"- Intervención humana de la campaña: **{rc['intervencion_humana_campana_pct']}%** "
        f"({rc['pasos_humanos']} pasos humanos: {rc['intervenciones_en_corridas']} intervenciones durante corridas + "
        f"{rc['ajustes_humanos']} ajustes humanos entre corridas; {rc['pasos_ia']} pasos de la IA)",
        f"- Solicitudes <<HUMANO>> de la IA en total: {rc['solicitudes_humano']}",
    ]
    if est.get("estado"):
        lineas.append(f"- Estado de la campaña: **{est['estado']}** ({est.get('ts')}) {est.get('mensaje', '')}")
    lineas += [
        "",
        "| # | Corrida | Fase | Vueltas | Avance | HIR | Intervenciones | Solicitudes <<HUMANO>> | Bloqueos de permiso | Veredicto |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]
    for c in reg["corridas"]:
        lineas.append(f"| {c.get('numero')} | {c['id']} | {c.get('fase')} | {c.get('vueltas')}/{c.get('max_vueltas')} | "
                      f"{c.get('avance')}% | {c.get('hir_pasos_pct')}% | {c.get('intervenciones')} | {c.get('solicitudes_humano')} | "
                      f"{c.get('bloqueos_permiso')} | **{c.get('veredicto')}** |")
    for c in reg["corridas"]:
        lineas += ["", f"## {c['id']} — {c.get('fase')}", "",
                   f"- Periodo: {c.get('inicio')} → {c.get('fin')} ({c.get('tiempo_total_h')} h) · fin: {c.get('motivo_fin')}",
                   f"- Resultado: {c.get('vueltas')} de {c.get('max_vueltas')} vueltas, avance {c.get('avance')}% (hito {c.get('hito')})",
                   f"- Dependencia humana: HIR {c.get('hir_pasos_pct')}% · intervenciones {c.get('intervenciones')} · "
                   f"solicitudes de la IA {c.get('solicitudes_ia')} (de ellas <<HUMANO>>: {c.get('solicitudes_humano')}, "
                   f"bloqueos de permiso: {c.get('bloqueos_permiso')})",
                   f"- Nivel de autonomía: {c.get('nivel_autonomia')}",
                   f"- Calidad: aprobación {c.get('tasa_aprobacion_pct')}% · regresión que pasa {c.get('regresion_pasa_pct')}%",
                   f"- Ajuste de configuración antes de esta corrida (hecho por: {c.get('ajustado_por', 'ninguno')}): {c.get('nota_ajustes') or '(sin nota)'}",
                   f"- Archivos de configuración cambiados: {', '.join(c.get('archivos_cambiados') or []) or 'ninguno'}"]
        if c.get("ampliaciones"):
            lineas.append(f"- Ampliaciones de vueltas durante la corrida: {c['ampliaciones']}")
        lineas.append(f"- **Veredicto: {c.get('veredicto')}**")
        a = c.get("analisis")
        if a:
            lineas.append(f"- Análisis autónomo posterior (agente analista): {a.get('resumen', '')}")
            if a.get("aplicados"):
                lineas.append(f"  - Cambios aplicados: {', '.join(a['aplicados'])}")
            if a.get("rechazados"):
                lineas.append(f"  - Cambios rechazados por los candados de integridad: {'; '.join(a['rechazados'])}")
            lineas.append(f"  - Diagnóstico completo: corridas/{c['id']}/analisis/DIAGNOSTICO.md")
    s = reg.get("siguiente_sugerida")
    if s:
        lineas += ["", "## Siguiente corrida sugerida", "", f"**{s['fase']}** — {s['motivo']}"]
    lineas += ["", "---", "CORE Consultoría de Sistemas · Conectamos tecnología, impulsamos soluciones", ""]
    (DIR_CORRIDAS / "BITACORA_EXPERIMENTO.md").write_text("\n".join(lineas), encoding="utf-8")
