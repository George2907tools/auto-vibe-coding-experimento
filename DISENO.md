# Diseño del experimento — Auto Vibe Coding

## 0. Objetivo, hipótesis e indicadores

**Objetivo:** documentar cómo, con pocas instrucciones humanas, la IA puede generar un videojuego completo con la mínima intervención humana y, si es posible, llegar a **0% de intervención humana**.

**Pregunta de investigación:** ¿hasta dónde llega la IA construyendo un proyecto grande en modo automático, con una sola instrucción humana inicial?

**Hipótesis:** mediante pilotos iterativos y ajustes a la configuración, la dependencia humana tiende a cero, y es posible completar el desarrollo al 100% sin intervención humana durante la corrida.

**Variables:**
- *Independientes (lo que se ajusta entre corridas):* instrucciones (SPEC), prompts de los agentes, política de permisos y número de vueltas.
- *Dependientes (lo que se mide):* tasa de intervención humana (HIR), dependencia total, avance del desarrollo, calidad (regresión, bugs) y tiempo.
- *Controladas:* el mismo proyecto (juego de peleas 2D), los mismos modelos, cada corrida desde cero.

**Indicador principal:** porcentaje de intervención humana (HIR) por corrida y su evolución hasta 0%.

**Criterio de éxito:** una corrida que llegue al 100% del SPEC con 0 intervenciones y 0 solicitudes `<<HUMANO>>` (veredicto COMPLETADO).

**Cierre del estudio:** conclusiones técnicas y una evaluación del posible impacto en la sociedad (trabajo, acceso a la creación de software, calidad y seguridad, educación, propiedad intelectual).

---

## 1. Actores

| Actor | Herramienta | Modelo | Qué hace | Qué NO hace |
|---|---|---|---|---|
| **Orquestador** | Claude Code (sin interfaz, `claude -p`) | Opus | Lee el plan, el código y la evidencia; aprueba o rechaza; da la siguiente instrucción; lleva el % de avance | No edita archivos ni ejecuta código |
| **Trabajador** | Claude Code (sin interfaz, `claude -p`) | Sonnet como principal | Planea, programa, prueba y reporta | No decide cuándo terminó el proyecto |
| ↳ subagente *lector* | dentro del trabajador | Haiku | Lee archivos y .md, y resume | — |
| ↳ subagente *planner* | dentro del trabajador | Opus | Escribe y actualiza `PLAN.md` | — |
| ↳ subagente *coder* | dentro del trabajador | Sonnet | Programa y corre pruebas | — |
| **Relay** | Script de Python | — | Copia la respuesta de uno al otro **sin editarla**; registra todo; hace un commit por vuelta | No agrega, quita ni resume texto |
| **Humano** | Terminal del relay | — | Escribe el SPEC; puede intervenir cuando quiera | — |

## 2. Flujo de una vuelta

```
SPEC.md ──► Orquestador ──(instrucción)──► Relay ──► Trabajador
                ▲                                        │
                └────── Relay ◄──(reporte + evidencia)───┘
                      + commit git + registro
```

1. **Vuelta 0:** el relay le entrega el `SPEC.md` al orquestador, tal cual.
2. El orquestador responde con una instrucción. El relay la pega al trabajador.
3. El trabajador trabaja con sus subagentes y responde con un reporte. El relay la pega al orquestador.
4. El relay hace un commit y anota métricas.
5. Se repite hasta `<<FIN_100>>` o 100 vueltas.

## 3. Protocolo de mensajes (marcas que el relay solo *detecta*, nunca escribe)

| Marca | Quién la usa | Efecto en el relay |
|---|---|---|
| `AVANCE: NN%` | Orquestador, en cada vuelta | Se registra para la gráfica de progreso |
| `HITO: Mx` | Orquestador | Se registra el hito en curso |
| `<<HUMANO>>` | Cualquiera | Se pausa y pide intervención humana (cuenta como intervención) |
| `<<FIN_100>>` | Solo el orquestador | Termina el experimento y genera el resumen |

## 4. Las tres ventanas de PowerShell

| Ventana | Qué muestra |
|---|---|
| 1 — ORQUESTADOR | Lo que revisa y ordena el orquestador, en vivo |
| 2 — TRABAJADOR | Lo que hace el trabajador y sus subagentes, en vivo |
| 3 — OBSERVADOR | La campaña: relay (vuelta, hito, % de avance, pausas), veredictos, trabajo del analista e intervenciones |

Las tres se abren como administrador desde `iniciar.ps1` (un solo aviso de UAC).

Para intervenir: en la ventana OBSERVADOR presionas `i`. El relay espera a que termine la llamada en curso, te pregunta a quién va el mensaje y lo registra como intervención libre.

## 5. Autorreparación en tres niveles

| Nivel | Qué se repara solo | Cómo |
|---|---|---|
| **Juego** | Bugs y regresiones que el propio sistema va creando | En cada vuelta se corre la suite completa (`evidencia/regresion/vuelta-NNN.txt`). Si algo se rompe, repararlo es prioridad antes que cualquier función nueva. Cada bug va a `BUGS.md` con causa raíz y deja una prueba de regresión. Los criterios que se rompen se reabren y el avance baja. |
| **Agentes** | Enfoques que no funcionan | Si una corrección falla 3 veces, el orquestador ordena replantearla con el *planner* y se documenta en `docs/DECISIONES.md`. |
| **Relay** | Caídas, cortes de luz, errores de Claude Code | El estado se guarda tras cada paso (`logs/estado.json`). Si el relay se cae, `observador.ps1` lo reanuda solo en 1 minuto; ante un error persistente espera 15 minutos. Ante límite de uso, pausa y reintenta cada 10 minutos. |

El relay también registra, según lo que reporta el orquestador cada vuelta: regresiones que pasan o fallan, criterios reabiertos, bugs abiertos por vuelta y autorreinicios.

## 6. Política de permisos (sin clics de "Permitir")

Para que nadie tenga que autorizar acciones durante la corrida, los permisos se definen **una sola vez antes de empezar**, igual que el SPEC. Forman parte de la configuración humana inicial y no cuentan como intervención:

- `politicas/settings_trabajador.json`: autoriza Bash, edición, escritura, web y subagentes. Prohíbe acciones peligrosas (borrar fuera de la carpeta, formatear, apagar, registro de Windows, `git push`, leer llaves y `.env`).
- `politicas/settings_orquestador.json`: solo lectura. Edición, escritura y Bash quedan bloqueados.

El relay las instala como `.claude/settings.json` de cada agente. En modo automático, **cualquier acción fuera de la política se rechaza sola, sin preguntar**. El relay registra cada rechazo en `logs/bloqueos_permiso.md` y en la métrica `bloqueos_permiso`, para que quede documentado qué intentó hacer la IA y no pudo.

## 7. Método: pilotos y escalamiento gradual

El experimento no se corre una sola vez: avanza por **corridas**.

1. **Piloto de 10 vueltas, desde cero.**
2. Al cerrar, cada corrida recibe un **veredicto automático**:
   - **REPETIR**: hubo al menos una intervención humana o una solicitud `<<HUMANO>>`. Se ajusta la configuración (prompts, SPEC, políticas) y se repite la misma fase desde cero.
   - **APTA**: cero dependencia humana. Se escala a la siguiente fase.
   - **COMPLETADO**: llegó al 100% del desarrollo sin intervención humana. Objetivo del experimento logrado.
3. Escalera de fases: **10 → 100 → 200 → 400 vueltas** (configurable en `config.json` con `escalera_vueltas`).

Cada corrida nueva **empieza desde cero**, para que los pilotos se comparen en igualdad de condiciones. La anterior se archiva completa en `corridas/<id>/` (logs + copia del juego sin `node_modules`). También se puede continuar una corrida que llegó a su tope ampliando las vueltas; eso se registra como escalamiento planificado, no como intervención.

**Los ajustes humanos entre corridas también se documentan:** el sistema detecta solo qué archivos de configuración cambiaron (comparando huellas SHA-256) y el humano agrega una nota de qué ajustó y por qué. Todo queda en `corridas/registro.json` y en `corridas/BITACORA_EXPERIMENTO.md`, que se escribe sola.

### Etapa B — autonomía total (modo actual)

Para que el 0% sea defendible de punta a punta, **los ajustes entre corridas también los hace la IA**. El humano solo ejecuta `instalar.ps1` una vez; la campaña (`campana.py`) encadena sola:

```
corrida → veredicto → si REPETIR: AGENTE ANALISTA (Opus) diagnostica y reescribe prompts
        → nueva corrida desde cero → si APTA: escalar de fase → ... → COMPLETADO
```

**Agente analista (meta-autoprompting):** trabaja en su propia carpeta (`analista/`), sin Bash ni web. Recibe una copia de los logs de la corrida, los archivos del trabajador (BITÁCORA, BUGS, PROGRESO, PLAN), la configuración actual y el historial de diagnósticos. Entrega `DIAGNOSTICO.md` (causas raíz con evidencia, cambios y expectativa) y versiones nuevas de los archivos que decida cambiar.

**Candados de integridad** (aplicados por código, no por confianza en el analista):
- Solo se aplican archivos de una lista blanca: `orquestador/CLAUDE.md`, `trabajador/CLAUDE.md`, `agentes/*.md` y ciertas claves de `config.json` (tiempos, rotación de sesión, modelos).
- **Nunca** se aplican cambios al SPEC (la meta), a la política de permisos ni al código que mide (relay, campaña, reportes).
- Si el prompt del orquestador pierde las marcas de medición (`HITO`, `AVANCE`, `VEREDICTO`, `REGRESIÓN`, `BUGS ABIERTOS`, `<<FIN_100>>`), se rechaza.
- Todo lo aplicado y lo rechazado queda en `corridas/<id>/analisis/` (diagnóstico, propuesta completa, respaldo de los archivos anteriores y la sesión del analista).

**Fin o pausa de la campaña:** COMPLETADO (objetivo logrado), o pausa por no convergencia (`max_intentos_por_etapa` intentos seguidos en una fase, 8 por defecto, o `max_corridas` sin ajuste humano, 30 por defecto). Cualquier desenlace queda documentado.

### Si no converge: ajuste humano (cuenta como intervención)

1. La campaña se pausa y deja escrito en la bitácora qué pasó y dónde está el último diagnóstico del analista.
2. El humano modifica lo que considere necesario (prompts, agentes, SPEC, políticas) y, opcionalmente, describe el cambio en `NOTA_AJUSTE.md`.
3. Vuelve a ejecutar `instalar.ps1`. La campaña detecta sola los archivos cambiados desde que empezó la última corrida (excepto los que cambió el analista), registra un **ajuste humano entre corridas**, archiva la nota en `corridas/<id>/NOTA_AJUSTE_HUMANO.md` y reinicia el conteo de intentos de la fase.
4. Así se sigue hasta llegar al 100%.

**Cómo se reporta el resultado:**
- *COMPLETADO, 0% humano*: ninguna intervención ni ajuste humano en toda la campaña.
- *COMPLETADO con asistencia humana*: el desarrollo llegó al 100%, pero hubo ajustes humanos entre corridas o intervenciones en corridas previas.
- **Intervención humana de la campaña** = (intervenciones durante corridas + ajustes humanos entre corridas) / (esos pasos + pasos de la IA en todas las corridas).

**Protección contra bucles:** si un agente escribe `<<HUMANO>>` más de 2 veces seguidas, el relay deja de responderle y pasa su mensaje al otro agente; cada insistencia queda registrada como solicitud.

## 8. Registro de dependencia humana y métricas

Toda dependencia humana queda en un registro unificado (`logs/dependencia_humana.jsonl` y `.md`), con fecha, vuelta, agente, tiempo de espera y detalle, en tres categorías:

| Categoría | Qué incluye | ¿Cuenta en la HIR? |
|---|---|---|
| Configuración inicial | SPEC, política de permisos, ampliaciones planificadas de vueltas | No (se reporta aparte) |
| Intervención humana | Respuestas a `<<HUMANO>>`, mensajes libres (tecla `i`), detener (Ctrl+C), reanudar a mano | Sí |
| Solicitud de la IA | La IA pidió `<<HUMANO>>` o chocó con un permiso que no tenía | En la dependencia total |

Al cerrar cada corrida, `reporte.py` genera `logs/reporte.html` (tablero con gráficas) y `corridas/reporte_comparativo.html` (evolución entre corridas). Métricas principales, basadas en la literatura de evaluación de agentes:

- **HIR (Human Intervention Rate)**: pasos humanos / (pasos humanos + pasos de la IA), sobre llamadas y sobre acciones de herramientas.
- **Dependencia total**: intervenciones + solicitudes de la IA, sobre el total de pasos.
- **Carga HITL**, **% de vueltas autónomas**, **MTBI** (vueltas entre intervenciones).
- **Racha autónoma máxima** en vueltas y horas (inspirada en el horizonte de tiempo de METR).
- **Nivel de autonomía** (escala adaptada de la OCDE) y **TCR@0** (¿llegó al 100% sin intervención?).
- **% del tiempo esperando al humano**, **% del contenido escrito por el humano** y **apalancamiento** (caracteres de la IA por carácter humano).
- **Respeto de límites** (acciones no rechazadas por la política).
- Progreso (curva de avance, vueltas por hito, velocidad), calidad (aprobación, regresión, bugs, criterios reabiertos), eficiencia (minutos, tokens, acciones y costo nominal por vuelta) y resiliencia (pausas, autorreinicios, errores, atascos).

## 9. Estructura de la carpeta

```
EXPERIMENTO-AUTOVIBE/
├── SPEC.md                 ← instrucción humana única
├── DISENO.md               ← este documento
├── relay.py
├── iniciar.ps1             ← abre las 3 ventanas como administrador
├── observador.ps1          ← ventana OBSERVADOR (relay con autorreinicio)
├── agentes/                ← lector.md, planner.md, coder.md (el relay los instala)
├── politicas/              ← permisos predefinidos de cada agente (el relay los instala)
├── campana.py              ← campaña autónoma: encadena corridas, analista y escalamiento
├── analista/               ← CLAUDE.md del agente analista (entrada/ y propuesta/ se generan en cada análisis)
├── espejo/                 ← lo que muestran las ventanas ORQUESTADOR y TRABAJADOR (continuo entre corridas)
├── corridas.py             ← pilotos, veredictos, escalamiento y bitácora
├── reporte.py              ← métricas y gráficas (por corrida y comparativo)
├── vendor/                 ← Chart.js (MIT) para que los reportes funcionen sin internet
├── corridas/               ← registro.json, BITACORA_EXPERIMENTO.md, reporte_comparativo.html y cada corrida archivada
├── orquestador/
│   └── CLAUDE.md           ← rol y reglas del orquestador
├── trabajador/             ← aquí vive el juego (repo git)
│   ├── CLAUDE.md           ← rol y reglas del trabajador
│   ├── .claude/agents/     ← copia instalada de agentes/
│   ├── SPEC.md             ← copia que pone el relay
│   ├── PLAN.md             ← lo mantiene el planner
│   ├── PROGRESO.md         ← checklist de criterios (M0.1 … M5.n)
│   ├── BITACORA.md         ← memoria persistente entre vueltas
│   ├── BUGS.md             ← registro de bugs y correcciones
│   ├── CREDITS.md          ← licencias de assets
│   ├── docs/               ← ARQUITECTURA.md, DECISIONES.md
│   └── evidencia/          ← pruebas, capturas; regresion/ por vuelta
└── logs/
    ├── conversacion.md     ← transcripción completa, legible
    ├── eventos.jsonl       ← un evento por línea (para análisis)
    ├── intervenciones.md   ← cada intervención humana
    ├── estado.json         ← estado para reanudar
    ├── corrida_actual.json ← id, fase, tope de vueltas y ajustes de la corrida
    ├── dependencia_humana.jsonl / .md ← registro unificado de dependencia humana
    ├── bloqueos_permiso.md ← acciones rechazadas por la política
    ├── reporte.html        ← tablero de métricas de la corrida
    ├── orquestador.log     ← espejo en vivo
    ├── trabajador.log      ← espejo en vivo
    ├── resumen.json        ← métricas finales
    └── reporte_metricas.json
```

## 10. Qué se documenta

- Vueltas totales y vueltas por hito.
- % de avance por vuelta (curva de progreso).
- Veces que el orquestador rechazó un plan o un entregable.
- Errores que se repiten y vueltas en que el trabajo se atoró sin avanzar.
- Pausas por límite de uso y tiempo detenido.
- Intervenciones humanas: cuándo, a quién y por qué.
- Tiempo total y tiempo efectivo.
- Hito máximo alcanzado y criterios cumplidos o pendientes.
- Uso reportado por cada llamada (tokens y costo nominal).
- Bugs encontrados, corregidos y abiertos por vuelta; regresiones fallidas; criterios reabiertos.
- Autorreinicios del relay y su causa.
- Acciones rechazadas por la política de permisos (qué herramienta y qué intentó).

## 11. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Límite de uso de la suscripción | El relay detecta el error, pausa y reintenta cada 10 minutos; la pausa se registra |
| Contexto lleno en sesiones largas | `PLAN.md` y `BITACORA.md` como memoria en disco; el relay rota la sesión cada N vueltas y le pide releerlos |
| Bucle sin avance | Si el % no sube en 5 vueltas, se registra un "atasco" (el relay no interviene, solo lo marca) |
| Auto-aprobación | El orquestador solo puede cerrar hitos con evidencia verificable |
| Descarga de assets sin navegador | Plan A: extensión de Chrome. Plan B: `curl` a enlaces de descarga directa. Si ambos fallan, se pide `<<HUMANO>>` |
| Daño fuera de la carpeta | El trabajador solo tiene permisos dentro de `trabajador/`; git permite regresar a cualquier vuelta |

## 12. Requisitos en la PC

- Claude Code instalado y con sesión iniciada (`claude` en PowerShell).
- Python 3.10 o superior.
- Git.
- Node.js (para el servidor local y Playwright).
