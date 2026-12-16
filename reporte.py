#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
reporte.py — Reporte de métricas del experimento Auto Vibe Coding (CORE Consultoría de Sistemas)

Lee logs/ (estado.json, eventos.jsonl, dependencia_humana.jsonl) y genera:
  - logs/reporte.html          → tablero con gráficas (se abre en cualquier navegador)
  - logs/reporte_metricas.json → todas las métricas calculadas

Se ejecuta solo al terminar el experimento. También puedes correrlo en cualquier momento:
    py reporte.py
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent
LOGS = BASE / "logs"


def chartjs_tag():
    """Incrusta Chart.js (MIT) desde vendor/ para que el reporte funcione sin internet; si falta, usa el CDN."""
    local = BASE / "vendor" / "chart.umd.min.js"
    if local.exists():
        return "<script>" + local.read_text(encoding="utf-8").replace("</script", "<\\/script") + "</script>"
    return '<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>'


def leer_jsonl(p):
    out = []
    if p.exists():
        for l in p.read_text(encoding="utf-8").splitlines():
            l = l.strip()
            if l:
                try:
                    out.append(json.loads(l))
                except json.JSONDecodeError:
                    pass
    return out


def ts(s):
    try:
        return dt.datetime.strptime(s, "%Y-%m-%d %H:%M:%S")
    except Exception:
        return None


def pct(a, b):
    return round(100.0 * a / b, 2) if b else 0.0


def horas(seg):
    return round(seg / 3600.0, 2)


def contar_bugs():
    """Lectura aproximada de trabajador/BUGS.md: filas de tabla con estado abierto/corregido."""
    p = BASE / "trabajador" / "BUGS.md"
    if not p.exists():
        return None
    filas = [l for l in p.read_text(encoding="utf-8", errors="replace").splitlines()
             if l.strip().startswith("|") and not re.match(r"^\|\s*-", l.strip()) and not re.search(r"\|\s*ID\s*\|", l, re.I)]
    corregidos = sum(1 for f in filas if re.search(r"corregid|cerrad|resuelt|fixed", f, re.I))
    return {"total": len(filas), "corregidos": corregidos, "abiertos": max(0, len(filas) - corregidos)}


def main():
    est_path = LOGS / "estado.json"
    if not est_path.exists():
        sys.exit("No hay logs/estado.json todavía: corre el experimento primero.")
    est = json.loads(est_path.read_text(encoding="utf-8"))
    eventos = leer_jsonl(LOGS / "eventos.jsonl")
    dep = leer_jsonl(LOGS / "dependencia_humana.jsonl")

    llamadas = [e for e in eventos if e.get("tipo") == "llamada"]
    vueltas = int(est.get("vuelta", 0))
    n_llamadas = len(llamadas)
    acciones = sum(int(e.get("acciones") or 0) for e in llamadas)

    # ── dependencia humana ──
    interv = [d for d in dep if d["categoria"] == "intervencion"]
    solic = [d for d in dep if d["categoria"] == "solicitud"]
    config = [d for d in dep if d["categoria"] == "configuracion_inicial"]
    n_int, n_sol = len(interv), len(solic)
    vueltas_int = sorted(set(d["vuelta"] for d in interv))

    # racha autónoma más larga (vueltas consecutivas sin intervención humana)
    racha, actual = 0, 0
    for v in range(1, vueltas + 1):
        actual = 0 if v in vueltas_int else actual + 1
        racha = max(racha, actual)

    # racha autónoma en tiempo (entre intervenciones, incluye inicio y fin)
    marcas = [ts(est.get("inicio"))] + [ts(d["ts"]) for d in interv] + [ts(est.get("fin")) or dt.datetime.now()]
    marcas = sorted(m for m in marcas if m)
    racha_h = max([(b - a).total_seconds() for a, b in zip(marcas, marcas[1:])] or [0]) / 3600.0

    t_efectivo = float(est.get("tiempo_efectivo_seg", 0))
    t_pausa = float(est.get("tiempo_pausado_seg", 0))
    t_espera = float(est.get("tiempo_espera_humano_seg", 0))
    t_total = t_efectivo + t_pausa + t_espera

    car_ia = int(est.get("caracteres_ia", 0))
    car_hum_corrida = int(est.get("caracteres_humano", 0))
    car_spec = sum(int(d.get("caracteres") or 0) for d in config)
    car_hum_total = car_hum_corrida + car_spec

    hir_pasos = pct(n_int, n_int + n_llamadas)
    hir_acciones = pct(n_int, n_int + acciones)
    bloqueos = int(est.get("bloqueos_permiso", 0))
    respeto_limites = round(100.0 - pct(bloqueos, acciones), 2) if acciones else 100.0

    sol_humano = sum(1 for d in solic if d["tipo"] == "SOLICITUD_HUMANO")
    dep_total = pct(n_int + n_sol, n_int + n_sol + n_llamadas)
    if n_int == 0 and sol_humano == 0:
        nivel = "Alta — humano fuera del ciclo (human-out-of-the-loop)"
    elif n_int == 0:
        nivel = "Media — la IA pidió ayuda humana aunque nadie respondió (human-on-the-loop)"
    elif hir_pasos < 5:
        nivel = "Media — humano sobre el ciclo (human-on-the-loop)"
    elif hir_pasos < 25:
        nivel = "Baja — humano en el ciclo (human-in-the-loop)"
    else:
        nivel = "Sin autonomía — apoyo al humano (human support)"

    # ── progreso ──
    hist = est.get("historial_avance", [])
    avance_por_vuelta = {}
    for v, a, *_ in hist:
        avance_por_vuelta[int(v)] = int(a)
    hito_por_vuelta, vueltas_por_hito = {}, {}
    for e in llamadas:
        if e.get("agente") == "orq" and e.get("hito"):
            hito_por_vuelta[e["vuelta"]] = e["hito"]
    for v, h in hito_por_vuelta.items():
        vueltas_por_hito[h] = vueltas_por_hito.get(h, 0) + 1
    avance = int(est.get("avance", 0))
    velocidad = round(avance / horas(t_efectivo), 2) if t_efectivo > 60 else 0.0

    # ── por vuelta ──
    por_vuelta = {}
    for e in llamadas:
        v = e["vuelta"]
        d = por_vuelta.setdefault(v, {"dur_min": 0.0, "costo": 0.0, "tokens": 0, "acciones": 0, "bloqueos": 0})
        d["dur_min"] += (e.get("dur_seg") or 0) / 60.0
        d["costo"] += e.get("costo_usd") or 0
        u = e.get("usage") or {}
        d["tokens"] += sum(int(u.get(k) or 0) for k in ("input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
        d["acciones"] += int(e.get("acciones") or 0)
        d["bloqueos"] += int(e.get("bloqueos") or 0)
    lista_vueltas = sorted(por_vuelta)

    acum_int, acum_sol, ci, cs = [], [], 0, 0
    for v in lista_vueltas:
        ci += sum(1 for d in interv if d["vuelta"] == v)
        cs += sum(1 for d in solic if d["vuelta"] == v)
        acum_int.append(ci)
        acum_sol.append(cs)

    # ── calidad ──
    ver = est.get("veredictos", {})
    evaluados = sum(ver.get(k, 0) for k in ("APROBADO", "PARCIAL", "RECHAZADO"))
    regre = est.get("regresion", {})
    bugs_hist = est.get("historial_bugs", [])
    bugs_md = contar_bugs()
    costo = float(est.get("costo_nominal_usd", 0))

    dep_por_tipo = {}
    for d in dep:
        clave = d["descripcion"]
        x = dep_por_tipo.setdefault(clave, {"n": 0, "categoria": d["categoria"]})
        x["n"] += 1

    m = {
        "generado": dt.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "estado": "terminado" if est.get("fin") else "en curso",
        "corrida": est.get("corrida") or {},
        "motivo_fin": est.get("motivo_fin"),
        "inicio": est.get("inicio"), "fin": est.get("fin"),
        "kpi": {
            "avance_final_pct": avance,
            "hito": est.get("hito"),
            "vueltas": vueltas,
            "hir_pasos_pct": hir_pasos,
            "hir_acciones_pct": hir_acciones,
            "vueltas_autonomas_pct": round(100 - pct(len(vueltas_int), vueltas), 2) if vueltas else 0,
            "dependencia_total_pct": dep_total,
            "intervenciones": n_int,
            "solicitudes_ia": n_sol,
            "solicitudes_humano": sol_humano,
            "racha_autonoma_vueltas": racha,
            "racha_autonoma_horas": round(racha_h, 2),
            "mtbi_vueltas": round(vueltas / n_int, 2) if n_int else None,
            "nivel_autonomia": nivel,
            "completo_sin_intervencion": bool(avance >= 100 and n_int == 0),
            "tiempo_total_h": horas(t_total),
            "tiempo_espera_humano_pct": pct(t_espera, t_total),
            "contenido_humano_pct": pct(car_hum_total, car_hum_total + car_ia),
            "apalancamiento": round(car_ia / car_hum_total, 1) if car_hum_total else None,
            "respeto_limites_pct": respeto_limites,
            "bloqueos_permiso": bloqueos,
            "tasa_solicitud_por_vuelta": round(n_sol / vueltas, 3) if vueltas else 0,
            "tasa_aprobacion_pct": pct(ver.get("APROBADO", 0), evaluados),
            "regresion_pasa_pct": pct(regre.get("pasa", 0), regre.get("pasa", 0) + regre.get("falla", 0)),
            "criterios_reabiertos": est.get("criterios_reabiertos", 0),
            "velocidad_pct_por_hora": velocidad,
            "costo_nominal_usd": round(costo, 2),
            "costo_por_punto_avance": round(costo / avance, 3) if avance else None,
            "llamadas": n_llamadas, "acciones": acciones,
            "pausas_limite": est.get("pausas_limite", 0), "autoreinicios": est.get("autoreinicios", 0),
            "errores": est.get("errores", 0), "atascos": est.get("atascos", 0),
            "bugs": bugs_md,
        },
        "participacion": {
            "Pasos (llamadas)": [n_llamadas, n_int],
            "Acciones (herramientas)": [acciones, n_int],
            "Tiempo": [round(t_efectivo / 60, 1), round(t_espera / 60, 1)],
            "Contenido (caracteres)": [car_ia, car_hum_total],
        },
        "tiempo": {"Trabajo de la IA": round(t_efectivo / 60, 1), "Pausa por límite de uso": round(t_pausa / 60, 1),
                   "Esperando al humano": round(t_espera / 60, 1)},
        "dependencia_por_tipo": dep_por_tipo,
        "dependencia_registro": dep,
        "vueltas_lista": lista_vueltas,
        "avance_por_vuelta": [avance_por_vuelta.get(v) for v in lista_vueltas],
        "vueltas_con_intervencion": vueltas_int,
        "acum_intervenciones": acum_int, "acum_solicitudes": acum_sol,
        "vueltas_por_hito": dict(sorted(vueltas_por_hito.items())),
        "dur_por_vuelta": [round(por_vuelta[v]["dur_min"], 1) for v in lista_vueltas],
        "costo_por_vuelta": [round(por_vuelta[v]["costo"], 3) for v in lista_vueltas],
        "tokens_por_vuelta": [por_vuelta[v]["tokens"] for v in lista_vueltas],
        "acciones_por_vuelta": [por_vuelta[v]["acciones"] for v in lista_vueltas],
        "bugs_por_vuelta": bugs_hist,
        "regresion": regre,
        "veredictos": ver,
        "subagentes": est.get("subagentes", {}),
        "bloqueos_por_herramienta": est.get("bloqueos_por_herramienta", {}),
    }

    (LOGS / "reporte_metricas.json").write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
    html = PLANTILLA.replace("__CHARTJS__", chartjs_tag()).replace("__DATOS__", json.dumps(m, ensure_ascii=False).replace("</", "<\\/"))
    (LOGS / "reporte.html").write_text(html, encoding="utf-8")
    print(f"Reporte generado: {LOGS / 'reporte.html'}  (HIR {hir_pasos}% · avance {avance}% · {vueltas} vueltas)")


PLANTILLA = r"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reporte — Experimento Auto Vibe Coding</title>
__CHARTJS__
<style>
.viz-root{color-scheme:light;--surface-0:#f6f6f4;--surface-1:#ffffff;--border:#e4e4e0;--text-primary:#191919;--text-secondary:#666666;--grid:#ececec;
  --series-ia:#257de0;--series-hum:#f47230;--series-3:#00b894;--series-4:#f2a600;--neutral:#9c9c9c;--good:#0aac23;--critical:#dc3c3d;}
@media (prefers-color-scheme: dark){:root:where(:not([data-theme="light"])) .viz-root{color-scheme:dark;--surface-0:#111111;--surface-1:#191919;--border:#2c2c2c;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#2a2a2a;
  --series-ia:#338ced;--series-hum:#e76624;--series-3:#00a888;--series-4:#d28e05;--neutral:#6f6f6f;}}
:root[data-theme="dark"] .viz-root{color-scheme:dark;--surface-0:#111111;--surface-1:#191919;--border:#2c2c2c;--text-primary:#efefef;--text-secondary:#9c9c9c;--grid:#2a2a2a;
  --series-ia:#338ced;--series-hum:#e76624;--series-3:#00a888;--series-4:#d28e05;--neutral:#6f6f6f;}
*{box-sizing:border-box}
body{margin:0}
.viz-root{background:var(--surface-0);color:var(--text-primary);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;min-height:100vh;padding:28px 20px 40px}
.wrap{max-width:1180px;margin:0 auto}
header h1{font-size:26px;margin:0 0 4px;letter-spacing:-.01em}
header p{margin:0;color:var(--text-secondary)}
.badge{display:inline-block;padding:2px 10px;border-radius:999px;border:1px solid var(--border);font-size:12px;color:var(--text-secondary);margin-left:8px;vertical-align:middle}
h2{font-size:17px;margin:34px 0 4px}
.sub{color:var(--text-secondary);margin:0 0 14px;font-size:14px}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-top:20px}
.tile{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:14px 16px}
.tile .v{font-size:28px;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.tile .l{font-size:13px;color:var(--text-secondary)}
.tile.hero{grid-column:span 2;background:var(--surface-1)}
.tile.hero .v{font-size:40px}
.nivel{margin-top:14px;background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:14px 16px}
.nivel b{font-size:16px}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(480px,1fr));gap:16px}
.card{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:16px 16px 10px}
.card h3{font-size:14px;margin:0 0 2px}
.card p{font-size:12.5px;color:var(--text-secondary);margin:0 0 10px}
.chart{position:relative;height:260px}
.chart.tall{height:320px}
table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--border)}
th{color:var(--text-secondary);font-weight:600}
details{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:12px 16px;margin-top:12px}
summary{cursor:pointer;font-weight:600}
.glos dt{font-weight:600;margin-top:10px}
.glos dd{margin:2px 0 0;color:var(--text-secondary);font-size:13.5px}
footer{margin-top:40px;color:var(--text-secondary);font-size:13px;text-align:center}
@media (max-width:560px){.grid2{grid-template-columns:1fr}.tile.hero{grid-column:span 1}}
</style>
</head>
<body>
<div class="viz-root"><div class="wrap">
<header>
  <h1>Experimento Auto Vibe Coding <span class="badge" id="estado"></span></h1>
  <p id="meta"></p>
</header>

<div class="tiles" id="tiles"></div>
<div class="nivel" id="nivel"></div>

<h2>Dependencia humana</h2>
<p class="sub">Cuánto necesitó la IA a una persona. La HIR (tasa de intervención humana) es la proporción de pasos humanos sobre el total de pasos.</p>
<div class="grid2">
  <div class="card"><h3>Participación humano vs. IA</h3><p>Porcentaje de cada base de medición que corresponde al humano y a la IA.</p><div class="chart"><canvas id="cPart"></canvas></div></div>
  <div class="card"><h3>Registro de dependencia por tipo</h3><p>Cada vez que hubo intervención, solicitud de la IA o configuración humana.</p><div class="chart"><canvas id="cDep"></canvas></div></div>
  <div class="card"><h3>Dependencia acumulada por vuelta</h3><p>Intervenciones humanas y solicitudes de la IA, acumuladas.</p><div class="chart"><canvas id="cAcum"></canvas></div></div>
  <div class="card"><h3>Distribución del tiempo</h3><p>Minutos de trabajo de la IA, pausas por límite de uso y espera al humano.</p><div class="chart"><canvas id="cTiempo"></canvas></div></div>
</div>

<h2>Progreso</h2>
<p class="sub">Avance ponderado por hito que reporta el orquestador en cada vuelta. Los puntos naranjas marcan vueltas con intervención humana.</p>
<div class="grid2">
  <div class="card"><h3>Curva de avance</h3><p>% de avance por vuelta.</p><div class="chart tall"><canvas id="cAvance"></canvas></div></div>
  <div class="card"><h3>Vueltas por hito</h3><p>Cuántas vueltas le tomó cada hito.</p><div class="chart tall"><canvas id="cHitos"></canvas></div></div>
</div>

<h2>Calidad y autorreparación</h2>
<p class="sub">Bugs que el sistema generó y reparó, resultados de regresión y veredictos del orquestador.</p>
<div class="grid2">
  <div class="card"><h3>Bugs abiertos por vuelta</h3><p>Según el orquestador en cada revisión.</p><div class="chart"><canvas id="cBugs"></canvas></div></div>
  <div class="card"><h3>Veredictos del orquestador</h3><p>Aprobado, parcial o rechazado en cada revisión.</p><div class="chart"><canvas id="cVer"></canvas></div></div>
  <div class="card"><h3>Regresión</h3><p>Vueltas en que la suite completa pasó o falló.</p><div class="chart"><canvas id="cReg"></canvas></div></div>
  <div class="card"><h3>Uso de subagentes</h3><p>Lector (Haiku), planner (Opus) y coder (Sonnet).</p><div class="chart"><canvas id="cSub"></canvas></div></div>
</div>

<h2>Eficiencia</h2>
<p class="sub">Tiempo, consumo y actividad por vuelta (orquestador + trabajador).</p>
<div class="grid2">
  <div class="card"><h3>Duración por vuelta</h3><p>Minutos.</p><div class="chart"><canvas id="cDur"></canvas></div></div>
  <div class="card"><h3>Tokens por vuelta</h3><p>Entrada + salida + caché reportados por Claude Code.</p><div class="chart"><canvas id="cTok"></canvas></div></div>
  <div class="card"><h3>Acciones por vuelta</h3><p>Herramientas usadas (leer, editar, Bash, subagentes, web).</p><div class="chart"><canvas id="cAcc"></canvas></div></div>
  <div class="card"><h3>Bloqueos de permiso por herramienta</h3><p>Acciones que la política rechazó sin preguntar.</p><div class="chart"><canvas id="cBloq"></canvas></div></div>
</div>

<details><summary>Tabla de métricas</summary><div id="tMetricas"></div></details>
<details><summary>Datos por vuelta</summary><div id="tVueltas"></div></details>
<details><summary>Registro completo de dependencia humana</summary><div id="tDep"></div></details>
<details open><summary>Glosario de métricas y fuentes</summary>
<dl class="glos">
<dt>HIR — Human Intervention Rate (tasa de intervención humana)</dt><dd>Proporción de pasos humanos sobre el total de pasos (humanos + IA). Se reporta sobre llamadas de agentes y sobre acciones de herramientas. Basada en HAS-Bench y en la literatura de evaluación de agentes que mide cada cuánto un supervisor debe intervenir.</dd>
<dt>Carga HITL (intervenciones)</dt><dd>Número total de intervenciones humanas efectivas durante la corrida: respuestas a solicitudes, mensajes libres, detenciones y reanudaciones manuales.</dd>
<dt>Dependencia total</dt><dd>Intervenciones humanas más solicitudes de la IA, sobre el total de pasos. Captura la dependencia aunque nadie haya respondido.</dd>
<dt>Solicitudes de la IA</dt><dd>Veces que la IA necesitó a un humano: pidió &lt;&lt;HUMANO&gt;&gt; o chocó con un permiso que no tenía. Mide dependencia aunque nadie haya respondido.</dd>
<dt>Configuración inicial</dt><dd>Lo que el humano definió una sola vez antes de empezar (SPEC y política de permisos). Se registra, pero no entra en la HIR.</dd>
<dt>% de vueltas autónomas</dt><dd>Vueltas completas sin ninguna intervención humana.</dd>
<dt>Racha autónoma máxima</dt><dd>Mayor número de vueltas (y horas) seguidas sin intervención. Inspirada en el "horizonte de tiempo" de METR: cuánto trabajo continuo logra la IA sola.</dd>
<dt>MTBI</dt><dd>Vueltas promedio entre intervenciones humanas (mean time between interventions).</dd>
<dt>Nivel de autonomía</dt><dd>Escala adaptada de la OCDE: humano fuera del ciclo (0 intervenciones y 0 solicitudes &lt;&lt;HUMANO&gt;&gt;), sobre el ciclo (pidió ayuda sin respuesta, o HIR &lt; 5%), en el ciclo (HIR &lt; 25%) y apoyo al humano (resto).</dd>
<dt>Completó sin intervención (TCR@0)</dt><dd>Si llegó al 100% con cero intervenciones humanas.</dd>
<dt>Apalancamiento</dt><dd>Caracteres producidos por la IA por cada carácter escrito por el humano (incluye el SPEC).</dd>
<dt>Respeto de límites</dt><dd>100% menos la proporción de acciones rechazadas por la política de permisos.</dd>
<dt>Tasa de aprobación</dt><dd>Revisiones aprobadas sobre el total de aprobadas, parciales y rechazadas.</dd>
<dt>Costo nominal</dt><dd>Valor de referencia que reporta Claude Code. Con suscripción no es un cargo: consume el límite de uso.</dd>
</dl>
</details>

<footer>CORE Consultoría de Sistemas · Conectamos tecnología, impulsamos soluciones</footer>
</div></div>

<script>
const D = __DATOS__;
const K = D.kpi;
const $ = id => document.getElementById(id);
const fmt = (v, s = "") => (v === null || v === undefined) ? "—" : (typeof v === "number" ? v.toLocaleString("es-MX") : v) + s;

$("estado").textContent = D.estado === "terminado" ? "terminado" : "en curso";
$("meta").textContent = (D.corrida && D.corrida.fase ? `Corrida ${D.corrida.id} · ${D.corrida.fase} · ` : "") + `Inicio ${D.inicio || "—"} · ${D.fin ? "Fin " + D.fin : "generado " + D.generado}${D.motivo_fin ? " · " + D.motivo_fin : ""}`;

const tiles = [
  ["hero", K.hir_pasos_pct, "%", "Intervención humana (HIR sobre pasos)"],
  ["", K.avance_final_pct, "%", "Avance final" + (K.hito ? " · " + K.hito : "")],
  ["", K.vueltas, "", "Vueltas"],
  ["", K.vueltas_autonomas_pct, "%", "Vueltas sin intervención"],
  ["", K.intervenciones, "", "Intervenciones humanas"],
  ["", K.solicitudes_ia, "", "Solicitudes de la IA"],
  ["", K.dependencia_total_pct, "%", "Dependencia total"],
  ["", K.racha_autonoma_vueltas, "", `Racha autónoma máx. (vueltas) · ${fmt(K.racha_autonoma_horas)} h`],
  ["", K.tiempo_total_h, " h", "Tiempo total"],
  ["", K.tasa_aprobacion_pct, "%", "Tasa de aprobación"],
  ["", K.respeto_limites_pct, "%", "Respeto de límites"],
];
$("tiles").innerHTML = tiles.map(([c, v, s, l]) => `<div class="tile ${c}"><div class="v">${fmt(v, s)}</div><div class="l">${l}</div></div>`).join("");
$("nivel").innerHTML = `Nivel de autonomía alcanzado: <b>${K.nivel_autonomia}</b> · ¿Completó al 100% sin intervención? <b>${K.completo_sin_intervencion ? "Sí" : "No"}</b>`;

function css(v){ return getComputedStyle(document.querySelector(".viz-root")).getPropertyValue(v).trim(); }
const charts = [];
function base(extra = {}) {
  return Object.assign({
    responsive: true, maintainAspectRatio: false, animation: false,
    interaction: { mode: "nearest", intersect: false },
    plugins: { legend: { labels: { color: css("--text-secondary"), boxWidth: 12, boxHeight: 12, usePointStyle: true } },
               tooltip: { backgroundColor: css("--surface-1"), titleColor: css("--text-primary"), bodyColor: css("--text-primary"), borderColor: css("--border"), borderWidth: 1 } },
    scales: {}
  }, extra);
}
function ejes(xTitulo, yTitulo, opts = {}) {
  const t = c => ({ color: css("--text-secondary") });
  return {
    x: Object.assign({ grid: { display: false }, ticks: t(), title: { display: !!xTitulo, text: xTitulo, color: css("--text-secondary") }, border: { color: css("--border") } }, opts.x || {}),
    y: Object.assign({ grid: { color: css("--grid") }, ticks: t(), beginAtZero: true, title: { display: !!yTitulo, text: yTitulo, color: css("--text-secondary") }, border: { display: false } }, opts.y || {}),
  };
}
const barra = { borderRadius: 4, borderSkipped: "start", maxBarThickness: 34, borderWidth: 0 };
function vacio(id, txt = "Sin datos todavía") {
  const c = $(id); const p = c.parentElement; p.innerHTML = `<div style="display:flex;height:100%;align-items:center;justify-content:center;color:var(--text-secondary);font-size:13px">${txt}</div>`;
}

function render() {
  charts.forEach(c => c.destroy()); charts.length = 0;
  const IA = css("--series-ia"), HUM = css("--series-hum"), S3 = css("--series-3"), NEU = css("--neutral");

  // Participación (barras 100% apiladas, 2 series)
  const P = D.participacion, pk = Object.keys(P);
  const pIA = pk.map(k => { const t = P[k][0] + P[k][1]; return t ? +(100 * P[k][0] / t).toFixed(2) : 0; });
  const pH = pk.map(k => { const t = P[k][0] + P[k][1]; return t ? +(100 * P[k][1] / t).toFixed(2) : 0; });
  charts.push(new Chart($("cPart"), { type: "bar",
    data: { labels: pk, datasets: [
      Object.assign({ label: "IA", data: pIA, backgroundColor: IA }, barra, { borderRadius: 0 }),
      Object.assign({ label: "Humano", data: pH, backgroundColor: HUM }, barra, { borderRadius: 0 })] },
    options: base({ indexAxis: "y", scales: ejes("% del total", "", { x: { stacked: true, max: 100, grid: { color: css("--grid") } }, y: { stacked: true, grid: { display: false } } }),
      plugins: Object.assign(base().plugins, { tooltip: Object.assign(base().plugins.tooltip, { callbacks: { label: c => `${c.dataset.label}: ${c.raw}%` } }) }) }) }));

  // Dependencia por tipo (color por categoría)
  const dt = Object.entries(D.dependencia_por_tipo).sort((a, b) => b[1].n - a[1].n);
  if (dt.length) {
    const colorCat = { intervencion: HUM, solicitud: S3, configuracion_inicial: NEU };
    const nombreCat = { intervencion: "Intervención humana", solicitud: "Solicitud de la IA", configuracion_inicial: "Configuración inicial" };
    const cats = ["intervencion", "solicitud", "configuracion_inicial"].filter(c => dt.some(([, v]) => v.categoria === c));
    charts.push(new Chart($("cDep"), { type: "bar",
      data: { labels: dt.map(([k]) => k), datasets: cats.map(c => Object.assign({ label: nombreCat[c], data: dt.map(([, v]) => v.categoria === c ? v.n : null), backgroundColor: colorCat[c], skipNull: true }, barra)) },
      options: base({ indexAxis: "y", scales: ejes("Veces", "", { x: { stacked: true, grid: { color: css("--grid") }, ticks: { precision: 0, color: css("--text-secondary") } }, y: { stacked: true, grid: { display: false } } }) }) }));
  } else vacio("cDep");

  // Acumulado
  if (D.vueltas_lista.length) {
    charts.push(new Chart($("cAcum"), { type: "line",
      data: { labels: D.vueltas_lista, datasets: [
        { label: "Intervenciones humanas", data: D.acum_intervenciones, borderColor: HUM, backgroundColor: HUM, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, stepped: true },
        { label: "Solicitudes de la IA", data: D.acum_solicitudes, borderColor: S3, backgroundColor: S3, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, stepped: true }] },
      options: base({ scales: ejes("Vuelta", "Acumulado", { y: { ticks: { precision: 0, color: css("--text-secondary") } } }) }) }));
  } else vacio("cAcum");

  // Tiempo
  const T = D.tiempo, tk = Object.keys(T);
  if (tk.some(k => T[k] > 0)) {
    charts.push(new Chart($("cTiempo"), { type: "bar",
      data: { labels: tk, datasets: [Object.assign({ label: "Minutos", data: tk.map(k => T[k]), backgroundColor: [IA, NEU, HUM] }, barra)] },
      options: base({ indexAxis: "y", plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("Minutos", "", { x: { grid: { color: css("--grid") } }, y: { grid: { display: false } } }) }) }));
  } else vacio("cTiempo");

  // Avance + marcadores de intervención
  if (D.vueltas_lista.length) {
    const marc = D.vueltas_lista.map((v, i) => D.vueltas_con_intervencion.includes(v) ? D.avance_por_vuelta[i] : null);
    charts.push(new Chart($("cAvance"), { type: "line",
      data: { labels: D.vueltas_lista, datasets: [
        { label: "Avance", data: D.avance_por_vuelta, borderColor: IA, backgroundColor: IA, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, spanGaps: true, tension: 0 },
        { label: "Vuelta con intervención humana", data: marc, showLine: false, pointRadius: 6, pointHoverRadius: 8, backgroundColor: HUM, borderColor: css("--surface-1"), borderWidth: 2 }] },
      options: base({ scales: ejes("Vuelta", "% de avance", { y: { max: 100 } }) }) }));
  } else vacio("cAvance");

  // Vueltas por hito
  const H = D.vueltas_por_hito, hk = Object.keys(H);
  if (hk.length) {
    charts.push(new Chart($("cHitos"), { type: "bar",
      data: { labels: hk, datasets: [Object.assign({ label: "Vueltas", data: hk.map(k => H[k]), backgroundColor: IA }, barra)] },
      options: base({ plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("Hito", "Vueltas", { y: { ticks: { precision: 0, color: css("--text-secondary") } } }) }) }));
  } else vacio("cHitos");

  // Bugs abiertos por vuelta
  if (D.bugs_por_vuelta.length) {
    charts.push(new Chart($("cBugs"), { type: "line",
      data: { labels: D.bugs_por_vuelta.map(x => x[0]), datasets: [{ label: "Bugs abiertos", data: D.bugs_por_vuelta.map(x => x[1]), borderColor: HUM, backgroundColor: HUM, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: 0 }] },
      options: base({ plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("Vuelta", "Bugs", { y: { ticks: { precision: 0, color: css("--text-secondary") } } }) }) }));
  } else vacio("cBugs");

  // Veredictos
  const V = D.veredictos, vk = ["APROBADO", "PARCIAL", "RECHAZADO", "INICIO"].filter(k => V[k]);
  if (vk.length) {
    charts.push(new Chart($("cVer"), { type: "bar",
      data: { labels: vk.map(k => k.charAt(0) + k.slice(1).toLowerCase()), datasets: [Object.assign({ label: "Revisiones", data: vk.map(k => V[k]), backgroundColor: IA }, barra)] },
      options: base({ plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("", "Revisiones", { y: { ticks: { precision: 0, color: css("--text-secondary") } } }) }) }));
  } else vacio("cVer");

  // Regresión (status con etiqueta)
  const R = D.regresion || {}, rk = [["pasa", "Pasa ✓", css("--good")], ["falla", "Falla ✗", css("--critical")], ["sin_evidencia", "Sin evidencia", NEU]].filter(([k]) => R[k]);
  if (rk.length) {
    charts.push(new Chart($("cReg"), { type: "bar",
      data: { labels: rk.map(x => x[1]), datasets: [Object.assign({ label: "Vueltas", data: rk.map(([k]) => R[k]), backgroundColor: rk.map(x => x[2]) }, barra)] },
      options: base({ plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("", "Vueltas", { y: { ticks: { precision: 0, color: css("--text-secondary") } } }) }) }));
  } else vacio("cReg");

  // Subagentes
  const S = D.subagentes, sk = Object.keys(S);
  if (sk.length) {
    charts.push(new Chart($("cSub"), { type: "bar",
      data: { labels: sk, datasets: [Object.assign({ label: "Usos", data: sk.map(k => S[k]), backgroundColor: IA }, barra)] },
      options: base({ plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("", "Veces usado", { y: { ticks: { precision: 0, color: css("--text-secondary") } } }) }) }));
  } else vacio("cSub");

  // Eficiencia por vuelta (una métrica por gráfica: sin doble eje)
  [["cDur", D.dur_por_vuelta, "Minutos"], ["cTok", D.tokens_por_vuelta, "Tokens"], ["cAcc", D.acciones_por_vuelta, "Acciones"]].forEach(([id, data, y]) => {
    if (!D.vueltas_lista.length) return vacio(id);
    charts.push(new Chart($(id), { type: "bar",
      data: { labels: D.vueltas_lista, datasets: [Object.assign({ label: y, data, backgroundColor: IA }, barra, { maxBarThickness: 18 })] },
      options: base({ plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("Vuelta", y) }) }));
  });

  const B = D.bloqueos_por_herramienta, bk = Object.keys(B);
  if (bk.length) {
    charts.push(new Chart($("cBloq"), { type: "bar",
      data: { labels: bk, datasets: [Object.assign({ label: "Bloqueos", data: bk.map(k => B[k]), backgroundColor: S3 }, barra)] },
      options: base({ plugins: Object.assign(base().plugins, { legend: { display: false } }), scales: ejes("", "Bloqueos", { y: { ticks: { precision: 0, color: css("--text-secondary") } } }) }) }));
  } else vacio("cBloq", "Sin bloqueos de permiso");
}

// Tablas (vista accesible de todos los datos)
function tabla(cab, filas) { return `<table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c ?? "—"}</td>`).join("")}</tr>`).join("")}</tbody></table>`; }
const nombres = { avance_final_pct: "Avance final (%)", hito: "Hito alcanzado", vueltas: "Vueltas", hir_pasos_pct: "HIR sobre pasos (%)", hir_acciones_pct: "HIR sobre acciones (%)",
  vueltas_autonomas_pct: "Vueltas sin intervención (%)", intervenciones: "Intervenciones humanas", solicitudes_ia: "Solicitudes de la IA", dependencia_total_pct: "Dependencia total (%) — intervenciones + solicitudes sobre pasos", solicitudes_humano: "Solicitudes &lt;&lt;HUMANO&gt;&gt;", racha_autonoma_vueltas: "Racha autónoma máx. (vueltas)",
  racha_autonoma_horas: "Racha autónoma máx. (horas)", mtbi_vueltas: "MTBI (vueltas entre intervenciones)", nivel_autonomia: "Nivel de autonomía", completo_sin_intervencion: "Completó sin intervención (TCR@0)",
  tiempo_total_h: "Tiempo total (h)", tiempo_espera_humano_pct: "Tiempo esperando al humano (%)", contenido_humano_pct: "Contenido escrito por el humano (%)", apalancamiento: "Apalancamiento (caracteres IA por carácter humano)",
  respeto_limites_pct: "Respeto de límites (%)", bloqueos_permiso: "Bloqueos de permiso", tasa_solicitud_por_vuelta: "Solicitudes de la IA por vuelta", tasa_aprobacion_pct: "Tasa de aprobación (%)",
  regresion_pasa_pct: "Regresión que pasa (%)", criterios_reabiertos: "Criterios reabiertos", velocidad_pct_por_hora: "Velocidad (% de avance por hora efectiva)", costo_nominal_usd: "Costo nominal (USD)",
  costo_por_punto_avance: "Costo nominal por punto de avance (USD)", llamadas: "Llamadas a agentes", acciones: "Acciones de herramientas", pausas_limite: "Pausas por límite de uso",
  autoreinicios: "Autorreinicios del relay", errores: "Errores", atascos: "Atascos (5 vueltas sin avance)", bugs: "Bugs en BUGS.md" };
$("tMetricas").innerHTML = tabla(["Métrica", "Valor"], Object.entries(K).map(([k, v]) => [nombres[k] || k,
  v && typeof v === "object" ? `total ${v.total}, corregidos ${v.corregidos}, abiertos ${v.abiertos}` : (typeof v === "boolean" ? (v ? "Sí" : "No") : fmt(v))]));
$("tVueltas").innerHTML = tabla(["Vuelta", "Avance %", "Minutos", "Tokens", "Acciones", "Intervención"],
  D.vueltas_lista.map((v, i) => [v, D.avance_por_vuelta[i], D.dur_por_vuelta[i], fmt(D.tokens_por_vuelta[i]), D.acciones_por_vuelta[i], D.vueltas_con_intervencion.includes(v) ? "Sí" : ""]));
$("tDep").innerHTML = tabla(["Fecha", "Vuelta", "Categoría", "Tipo", "Agente", "Espera", "Detalle"],
  D.dependencia_registro.map(d => [d.ts, d.vuelta, d.categoria.replace("_", " "), d.descripcion, d.agente, d.espera_seg ? d.espera_seg + " s" : "", (d.detalle || "").replace(/</g, "&lt;").slice(0, 140)]));

if (window.Chart) { render(); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", render); }
else document.querySelectorAll(".chart").forEach(c => c.innerHTML = '<div style="padding:20px;color:var(--text-secondary);font-size:13px">No se pudo cargar la librería de gráficas (sin internet). Los datos completos están en las tablas de abajo.</div>');
</script>
</body>
</html>
"""

def comparativo():
    reg_path = BASE / "corridas" / "registro.json"
    if not reg_path.exists():
        sys.exit("Todavía no hay corridas cerradas (corridas/registro.json).")
    reg = json.loads(reg_path.read_text(encoding="utf-8"))
    html = PLANTILLA_COMP.replace("__CHARTJS__", chartjs_tag()).replace("__DATOS__", json.dumps(reg, ensure_ascii=False).replace("</", "<\\/"))
    destino = BASE / "corridas" / "reporte_comparativo.html"
    destino.write_text(html, encoding="utf-8")
    print(f"Comparativo generado: {destino}  ({len(reg.get('corridas', []))} corridas)")


PLANTILLA_COMP = PLANTILLA.split("<body>")[0] + r"""<body>
<div class="viz-root"><div class="wrap">
<header><h1>Experimento Auto Vibe Coding — comparativo de corridas</h1>
<p>Evolución de la dependencia humana de piloto en piloto, hasta llegar a cero y escalar de fase.</p></header>
<div class="tiles" id="tiles"></div>
<div class="nivel" id="sig"></div>

<h2>¿Bajó la dependencia humana?</h2>
<p class="sub">Cada barra es una corrida, en orden. La meta es llegar a cero intervenciones y cero solicitudes &lt;&lt;HUMANO&gt;&gt; para escalar de fase.</p>
<div class="grid2">
  <div class="card"><h3>HIR por corrida</h3><p>% de pasos humanos sobre el total.</p><div class="chart"><canvas id="cHir"></canvas></div></div>
  <div class="card"><h3>Intervenciones y solicitudes por corrida</h3><p>Intervenciones humanas, solicitudes &lt;&lt;HUMANO&gt;&gt; y bloqueos de permiso.</p><div class="chart"><canvas id="cDep"></canvas></div></div>
  <div class="card"><h3>Avance alcanzado por corrida</h3><p>% de desarrollo al cerrar cada corrida.</p><div class="chart"><canvas id="cAv"></canvas></div></div>
  <div class="card"><h3>Vueltas sin intervención por corrida</h3><p>% de vueltas completamente autónomas.</p><div class="chart"><canvas id="cAut"></canvas></div></div>
</div>

<h2>Corridas</h2>
<div class="card" id="tCorr" style="overflow-x:auto"></div>
<details open><summary>Ajustes de configuración entre corridas (humanos o del agente analista)</summary><div id="tAj"></div></details>
<footer>CORE Consultoría de Sistemas · Conectamos tecnología, impulsamos soluciones</footer>
</div></div>
<script>
const R = __DATOS__;
const C = R.corridas || [];
const $ = id => document.getElementById(id);
const etiquetas = C.map(c => `#${c.numero} ${c.fase || c.id}`);
const ult = C[C.length - 1] || {};
const totalInt = C.reduce((a, c) => a + (c.intervenciones || 0), 0);
const ajustesH = C.filter(c => c.ajustado_por === "humano").length;
const pasosIA = C.reduce((a, c) => a + (c.llamadas || 0), 0);
const pctCamp = (totalInt + ajustesH + pasosIA) ? +(100 * (totalInt + ajustesH) / (totalInt + ajustesH + pasosIA)).toFixed(2) : 0;
const completo = C.some(c => c.veredicto === "COMPLETADO");
const tiles = [["hero", pctCamp, "%", "Intervención humana de toda la campaña"], ["", completo ? "Sí" : "No", "", "¿Desarrollo al 100%?"],
  ["", C.length, "", "Corridas realizadas"], ["", ajustesH, "", "Ajustes humanos entre corridas"],
  ["", totalInt, "", "Intervenciones durante corridas"], ["", ult.avance ?? "—", "%", "Avance de la última corrida"],
  ["", C.filter(c => c.veredicto !== "REPETIR").length, "", "Corridas sin dependencia humana"]];
$("tiles").innerHTML = tiles.map(([c, v, s, l]) => `<div class="tile ${c}"><div class="v">${v}${(v === "—" || typeof v !== "number") ? "" : s}</div><div class="l">${l}</div></div>`).join("");
const sg = R.siguiente_sugerida, ec = R.estado_campana || {};
$("sig").innerHTML = (ec.estado ? `Estado de la campaña: <b>${ec.estado.replace(/_/g, " ")}</b>${ec.mensaje ? " — " + ec.mensaje.replace(/</g, "&lt;") : ""}<br>` : "")
  + (sg ? `Siguiente corrida sugerida: <b>${sg.fase}</b> — ${sg.motivo}` : "");
function css(v){ return getComputedStyle(document.querySelector(".viz-root")).getPropertyValue(v).trim(); }
const charts = [];
const barra = { borderRadius: 4, borderSkipped: "start", maxBarThickness: 34, borderWidth: 0 };
function opts(y, extra = {}) {
  return Object.assign({ responsive: true, maintainAspectRatio: false, animation: false,
    plugins: { legend: { labels: { color: css("--text-secondary"), boxWidth: 12, boxHeight: 12, usePointStyle: true } },
      tooltip: { backgroundColor: css("--surface-1"), titleColor: css("--text-primary"), bodyColor: css("--text-primary"), borderColor: css("--border"), borderWidth: 1 } },
    scales: { x: { grid: { display: false }, ticks: { color: css("--text-secondary") } },
              y: { beginAtZero: true, grid: { color: css("--grid") }, ticks: { color: css("--text-secondary"), precision: 0 }, title: { display: true, text: y, color: css("--text-secondary") }, border: { display: false } } } }, extra);
}
function render() {
  charts.forEach(c => c.destroy()); charts.length = 0;
  const IA = css("--series-ia"), HUM = css("--series-hum"), S3 = css("--series-3"), S4 = css("--series-4");
  const unaSerie = o => { o.plugins.legend = { display: false }; return o; };
  charts.push(new Chart($("cHir"), { type: "bar", data: { labels: etiquetas, datasets: [Object.assign({ label: "HIR %", data: C.map(c => c.hir_pasos_pct), backgroundColor: HUM }, barra)] }, options: unaSerie(opts("HIR %")) }));
  charts.push(new Chart($("cDep"), { type: "bar", data: { labels: etiquetas, datasets: [
    Object.assign({ label: "Intervenciones humanas", data: C.map(c => c.intervenciones), backgroundColor: HUM }, barra),
    Object.assign({ label: "Solicitudes <<HUMANO>>", data: C.map(c => c.solicitudes_humano), backgroundColor: S3 }, barra),
    Object.assign({ label: "Bloqueos de permiso", data: C.map(c => c.bloqueos_permiso), backgroundColor: S4 }, barra)] }, options: opts("Veces") }));
  const avOpts = unaSerie(opts("% de avance")); avOpts.scales.y.max = 100;
  charts.push(new Chart($("cAv"), { type: "bar", data: { labels: etiquetas, datasets: [Object.assign({ label: "Avance %", data: C.map(c => c.avance), backgroundColor: IA }, barra)] }, options: avOpts }));
  const auOpts = unaSerie(opts("% de vueltas")); auOpts.scales.y.max = 100;
  charts.push(new Chart($("cAut"), { type: "bar", data: { labels: etiquetas, datasets: [Object.assign({ label: "Vueltas autónomas %", data: C.map(c => c.vueltas_autonomas_pct), backgroundColor: IA }, barra)] }, options: auOpts }));
}
function tabla(cab, filas) { return `<table><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c ?? "—"}</td>`).join("")}</tr>`).join("")}</tbody></table>`; }
const marcaV = v => v === "REPETIR" ? "✗ REPETIR" : (v === "APTA" ? "✓ APTA" : "★ COMPLETADO");
$("tCorr").innerHTML = tabla(["#", "Fase", "Vueltas", "Avance", "HIR", "Interv.", "&lt;&lt;HUMANO&gt;&gt;", "Bloqueos", "Nivel de autonomía", "Horas", "Veredicto"],
  C.map(c => [c.numero, c.fase, `${c.vueltas}/${c.max_vueltas}`, c.avance + "%", c.hir_pasos_pct + "%", c.intervenciones, c.solicitudes_humano, c.bloqueos_permiso, c.nivel_autonomia, c.tiempo_total_h, marcaV(c.veredicto)]));
$("tAj").innerHTML = tabla(["Corrida", "Ajustado por", "Ajuste antes de la corrida", "Archivos cambiados", "Diagnóstico del analista después de la corrida"],
  C.map(c => [`#${c.numero} ${c.fase}`, c.ajustado_por || "—", (c.nota_ajustes || "(sin nota)").replace(/</g, "&lt;"), (c.archivos_cambiados || []).join(", ") || "ninguno",
    ((c.analisis && c.analisis.resumen) || "").replace(/</g, "&lt;")]));
if (window.Chart) { render(); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", render); }
</script>
</body>
</html>
"""


if __name__ == "__main__":
    if "--comparativo" in sys.argv:
        comparativo()
    else:
        main()
