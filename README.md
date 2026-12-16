# Auto Vibe Coding: un videojuego sin manos humanas

Experimento de **Jorge Mendoza** (CORE Consultoría de Sistemas, Ciudad de México), diciembre de 2026.

Tres agentes de IA (Claude Code) construyeron solos un juego de peleas 2D completo, a partir de un solo documento de especificaciones. Un programa en Python les pasaba los mensajes. Durante la ejecución no intervino ninguna persona.

- **Artículo completo:** [Un videojuego sin manos humanas: el experimento Auto Vibe Coding](https://www.solucionescore.com/un-videojuego-sin-manos-humanas-el-experimento-auto-vibe-coding)
- **Jugar RUDOS: Pixel Arena (solo en PC):** [george2907tools.github.io/auto-vibe-coding-experimento](https://george2907tools.github.io/auto-vibe-coding-experimento/)

## Resultados en corto

| Corrida | Vueltas | Avance | Duración | Intervención humana | Veredicto |
|---|---|---|---|---|---|
| 001 (piloto) | 10 / 10 | 30% | 3 h 47 min | 0 (2 solicitudes falsas) | REPETIR |
| 002 (piloto) | 10 / 10 | 90% | 3 h 58 min | 0 | APTA |
| 003 (fase 2) | 11 / 100 | 100% | 2 h 35 min | 0 | COMPLETADO |

Entre la corrida 1 y la 2, un agente analista reescribió las instrucciones de los demás agentes. Ninguna persona las tocó. Con el mismo límite de 10 vueltas, el avance pasó de 30% a 90%.

## Cómo funciona

```
Humano (una sola vez: SPEC + permisos + instalador)
        │
Orquestador (Opus)  ⇄  Relay (Python)  ⇄  Trabajador (Sonnet)
                          │                    └─ subagentes: lector (Haiku), planner (Opus), coder (Sonnet)
                   Veredicto por corrida
        ┌─────────────┼──────────────┐
   REPETIR →      APTA →        COMPLETADO
   Analista       escalar fase   (100% con 0% humano)
   (Opus)
```

## Estructura del repositorio

| Ruta | Contenido |
|---|---|
| `SPEC.md` | La única instrucción humana: 34 criterios en 6 hitos |
| `DISENO.md`, `LEEME.md` | Diseño del experimento y guía de instalación |
| `relay.py`, `campana.py`, `corridas.py`, `reporte.py` | El relay, la campaña autónoma, el registro de corridas y los reportes |
| `instalar.ps1`, `iniciar.ps1`, `observador.ps1`, `jugar.ps1` | Scripts de Windows para instalar, arrancar y jugar |
| `orquestador/`, `trabajador/`, `agentes/`, `analista/`, `politicas/` | Instrucciones de cada agente y sus políticas de permisos |
| `trabajador/` | **El juego terminado** (corrida 003), con su código, pruebas y documentación |
| `corridas/` | Las corridas 001 y 002 archivadas, la bitácora y el reporte comparativo |
| `logs/` | Conversación completa entre agentes, eventos y métricas de la corrida 003 |
| `OBSERVACIONES.md` | Cuaderno de observaciones del investigador |
| `INFORME_TECNICO_CAMPANA_1.md` | Informe técnico detallado |
| `VALIDACION_HUMANA.md` | Resultado de la prueba humana del juego |
| `CAMBIOS_INSTRUMENTO.md` | Cambios al instrumento de medición durante la campaña |

## Jugar en tu computadora

El juego no necesita instalación: es HTML, JavaScript y Canvas. Para jugarlo localmente, sirve la carpeta `trabajador/` con cualquier servidor estático. Por ejemplo:

```
cd trabajador
python -m http.server 8080
```

Luego abre `http://localhost:8080` en el navegador. Las teclas se pueden reasignar en Opciones.

## Notas

- Las rutas locales de la computadora del autor se reemplazaron por `<CARPETA_EXPERIMENTO>` en los registros.
- No se incluyen dependencias instaladas (`.venv`, `node_modules`) ni los repositorios git internos de cada corrida.
- La idea original era una parodia de políticos mexicanos. El asistente de IA no la hizo, conforme a los lineamientos de Anthropic sobre personas reales, y se usaron personajes originales. El autor sostiene que una parodia con nombres cambiados y un aviso es legal en México. El artículo documenta esa diferencia.
- Los gráficos, la música y los efectos del juego los generaron los agentes por código, con licencia CC0 (ver `trabajador/CREDITS.md`).
- El costo de referencia de la campaña fue de unos 87.70 USD a precios de API. El relay reportaba 484 USD por un error de suma que se dejó documentado y sin corregir.

## Licencia

Código bajo licencia MIT (ver `LICENSE`).

---

**CORE Consultoría de Sistemas** · *Conectamos tecnología, impulsamos soluciones.*
[solucionescore.com](https://www.solucionescore.com) · 55 5324 8080
