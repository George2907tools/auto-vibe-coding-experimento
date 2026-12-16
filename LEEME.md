# Experimento Auto Vibe Coding — Guía de instalación y arranque

Dos Claude Code (orquestador y trabajador) construyen un juego de peleas 2D solos, unidos por un relay en Python que solo copia y pega. Todo queda documentado en `logs/`.

---

## ⚡ Opción rápida: todo automático

Abre PowerShell en esta carpeta y corre:

```powershell
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

(o clic derecho en `instalar.ps1` → **Ejecutar con PowerShell**).

El instalador pide permisos de administrador y hace todo por ti: evita que la PC se duerma, cierra OneDrive, instala lo que falte, revisa tu sesión de Claude y arranca la **campaña autónoma** en 3 ventanas. **No te pregunta nada** (salvo el login de Claude si no tienes sesión). Todo queda registrado en `instalacion.log`.

### Qué hace la campaña sola (etapa B: 0% de intervención humana)

1. Corre un **Piloto de 10 vueltas**, desde cero.
2. Lo califica: *REPETIR* (hubo dependencia humana), *APTA* (cero dependencia) o *COMPLETADO* (100% sin intervención).
3. Si hay que repetir, el **agente analista** (Opus) lee la corrida, diagnostica las causas y reescribe los prompts de los agentes. Tiene candados: no puede tocar el SPEC, ni los permisos, ni la medición.
4. Repite el piloto o escala (10 → 100 → 200 → 400 vueltas) hasta llegar al 100%. Cada corrida se archiva completa en `corridas\`.

**Si la campaña no converge** (una fase falla 8 veces seguidas), se pausa sola y te dice dónde está el diagnóstico del analista. Para continuar: ajusta lo que consideres (prompts, SPEC, etc.), escribe qué cambiaste en `NOTA_AJUSTE.md` y vuelve a ejecutar `instalar.ps1`. Ese ajuste cuenta como intervención humana de la campaña, y el resultado final se reportará como *con asistencia humana*.

**Tú no haces nada más.** Si la PC se apaga o algo se interrumpe, vuelve a ejecutar `instalar.ps1` y la campaña continúa donde iba (eso sí queda registrado como reanudación manual).

Los pasos manuales de abajo sirven si prefieres hacerlo a mano o si algo falla.

---

## Paso 0 — Antes de empezar (importante)

- **OneDrive:** esta carpeta está dentro de OneDrive. El juego va a generar miles de archivos (`node_modules`, git, capturas) y OneDrive intentará sincronizarlos todos. Recomendado: **pausa la sincronización** (ícono de OneDrive → engrane → *Pausar sincronización*) mientras corre el experimento, o mueve la carpeta `EXPERIMENTO-AUTOVIBE` a un lugar fuera de OneDrive (por ejemplo `C:\EXPERIMENTO-AUTOVIBE`).
- **Que la PC no se duerma:** en PowerShell, como administrador:
  ```powershell
  powercfg /change standby-timeout-ac 0
  ```
  (Al terminar, regrésalo con `powercfg /change standby-timeout-ac 30`.)

## Paso 1 — Requisitos

Abre PowerShell y verifica:

```powershell
claude --version
git --version
node --version
py --version      # o: python --version
```

Si falta alguno:

| Falta | Cómo instalar |
|---|---|
| Node.js | nodejs.org → versión LTS |
| Git | git-scm.com → Git for Windows (Claude Code lo usa como terminal) |
| Python | python.org → marca **"Add python.exe to PATH"** al instalar |
| Claude Code | `irm https://claude.ai/install.ps1 \| iex` (o `npm install -g @anthropic-ai/claude-code`) |

Luego inicia sesión una vez con tu cuenta de Claude:

```powershell
claude
```

Sigue el login en el navegador y sal con `/exit`.

## Paso 2 — Preparar la carpeta, confiar en ella y revisar los subagentes

Primero deja que el relay instale los subagentes (copia `agentes\*.md` a `trabajador\.claude\agents\`), copie el SPEC e inicie git:

```powershell
cd "<CARPETA_EXPERIMENTO>"
py relay.py --preparar
cd trabajador
claude
```

- Si pregunta si confías en la carpeta, responde que sí.
- Escribe `/agents` y verifica que aparezcan **lector**, **planner** y **coder**.
- Sal con `/exit`.

Repite lo mismo en la carpeta `orquestador` (solo para aceptar la confianza).

## Paso 3 — Arrancar la campaña autónoma

```powershell
cd ..
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
```

Windows te pide **una vez** permiso de administrador (UAC). Luego se abren **3 ventanas como administrador**:

| Ventana | Qué ves |
|---|---|
| ORQUESTADOR (azul) | Lo que revisa y ordena Opus, en vivo |
| TRABAJADOR (verde) | Lo que hace Sonnet y cada herramienta o subagente (Haiku, Opus, Sonnet) que usa, en vivo |
| OBSERVADOR | El relay: hace que los dos se comuniquen. Muestra vuelta, hito, % de avance, pausas y errores. Aquí intervienes |

> Cómo funciona por dentro: el OBSERVADOR ejecuta a cada Claude Code por turnos y le pega la respuesta del otro. Las ventanas ORQUESTADOR y TRABAJADOR muestran en vivo lo que cada uno hace. No escribas en ellas; si quieres intervenir, usa el OBSERVADOR.
>
> Ojo: como administrador, el trabajador tiene más alcance sobre tu PC. Sus instrucciones le prohíben salir de `trabajador\`, pero conviene no dejar abiertos documentos importantes en otras carpetas.

Ya puedes dejarlo solo.

> Para reiniciar el experimento completo desde cero: mueve o borra la carpeta `corridas\` y la carpeta `logs\`, y vuelve a ejecutar `instalar.ps1`.

## Mientras corre

- **Intervenir:** en la ventana OBSERVADOR presiona `i`. Al terminar la llamada en curso te pregunta a quién va (orquestador o trabajador); escribes tu mensaje y terminas con una línea que diga `FIN`. Queda registrado en `logs\intervenciones.md`.
- **Si la IA pide ayuda (`<<HUMANO>>`):** nadie le responde (es la etapa B). Se registra como solicitud, la corrida sale REPETIR y el analista corrige la causa.
- **Límite de uso:** el relay pausa y reintenta solo cada 10 minutos.
- **Si el relay se cae:** el OBSERVADOR lo reanuda solo.
- **Detener:** `Ctrl+C` en la ventana OBSERVADOR (cuenta como intervención humana). Se genera el resumen.
- **Continuar después:** vuelve a ejecutar `instalar.ps1` (o `iniciar.ps1`); la campaña sigue donde iba.

## Resultados (lo que documenta el experimento)

| Archivo | Contenido |
|---|---|
| `logs\conversacion.md` | Transcripción completa, vuelta por vuelta, y resumen final |
| `logs\resumen.json` | Métricas: vueltas, avance, veredictos, regresiones, bugs, pausas, intervenciones, tiempo |
| `logs\eventos.jsonl` | Un evento por línea (para gráficas y análisis) |
| `logs\intervenciones.md` | Cada intervención humana |
| `logs\bloqueos_permiso.md` | Acciones que la política de permisos rechazó sola (sin preguntarte) |
| `logs\dependencia_humana.md` | Registro unificado de toda dependencia humana (configuración, intervenciones, solicitudes) |
| `logs\reporte.html` | Tablero con métricas y gráficas de la corrida (se genera solo al terminar; a mano: `py reporte.py`) |
| `corridas\reporte_comparativo.html` | Cómo bajó la dependencia humana de corrida en corrida |
| `corridas\BITACORA_EXPERIMENTO.md` | Bitácora del experimento: cada corrida, sus ajustes, resultados y veredicto |
| `corridas\<id>\` | Cada corrida archivada: sus logs y una copia del juego |
| `corridas\<id>\analisis\` | Lo que hizo el agente analista: diagnóstico, propuesta, cambios aplicados y rechazados, respaldo |
| `corridas\campana.log` | Bitácora técnica de la campaña (decisiones, reinicios, análisis) |
| `trabajador\BUGS.md` | Bugs que el sistema creó y reparó solo |
| `trabajador\BITACORA.md` | Diario del trabajador |
| `trabajador\evidencia\` | Pruebas, capturas y regresión por vuelta |
| `git log` en `trabajador\` | Un commit por vuelta; puedes volver a cualquier punto |

El "costo nominal" que reporta el relay es el valor de referencia que da Claude Code. Con suscripción, no es un cargo: consume tu límite de uso.

## Problemas comunes

| Síntoma | Solución |
|---|---|
| Claude Code te pide "Permitir" en una ventana | No debería pasar en modo automático: los permisos vienen de `politicas\`. Si lo ves, probablemente abriste `claude` a mano; ciérralo y usa `iniciar.ps1`. Para autorizar algo nuevo, agrégalo a `politicas\settings_trabajador.json` y reanuda. |
| El trabajador dice que no tiene permiso para ejecutar algo | Crea `config.json` junto a `relay.py` con `{"permisos_trab": "bypassPermissions"}`. Esto le da permiso total **sin preguntar** (solo hazlo en esta carpeta aislada). Luego reanuda. |
| El límite de uso se agota muy rápido | En `config.json`: `{"modelo_orq": "sonnet"}` para que el orquestador use Sonnet en vez de Opus. |
| No descarga assets | Es esperado que falle a veces: el trabajador escribirá `<<HUMANO>>`. Nadie responde; el analista ajustará los prompts para que busque alternativas en la siguiente corrida. |
| `py` no existe | Usa `python` en su lugar. |
| La ventana espejo no muestra nada | Espera a la primera llamada; el texto aparece cuando el agente empieza a trabajar. |

## Ajustes opcionales (`config.json`)

```json
{
  "max_vueltas": 100,
  "modelo_orq": "opus",
  "modelo_trab": "sonnet",
  "timeout_llamada_min": 45,
  "pausa_limite_min": 10,
  "rotar_sesion_cada": 20,
  "permisos_trab": "acceptEdits",
  "usar_chrome": false
}
```

---
CORE Consultoría de Sistemas · *Conectamos tecnología, impulsamos soluciones*
