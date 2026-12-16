# Bitácora del experimento Auto Vibe Coding

Método: pilotos de 10 vueltas desde cero; se repiten tras ajustar hasta que no haya dependencia humana; luego se escala (10 → 100 → 200 → 400 vueltas) hasta llegar al 100% del desarrollo sin intervención. Etapa B (autonomía total): los ajustes entre corridas los hace un agente analista de IA, no el humano; el humano solo ejecutó el instalador. Si una fase no converge, el humano puede ajustar la configuración: cada ajuste humano se registra y cuenta en la intervención humana de la campaña.

Veredictos: **REPETIR** (hubo intervención o solicitud humana) · **APTA** (cero dependencia, escalar) · **COMPLETADO** (100% sin intervención durante la corrida; si hubo ajustes humanos previos, se reporta como *con asistencia humana*).

## Resumen de la campaña

- Corridas: 3 · ¿Desarrollo al 100%?: **Sí**
- Intervención humana de la campaña: **0.0%** (0 pasos humanos: 0 intervenciones durante corridas + 0 ajustes humanos entre corridas; 41 pasos de la IA)
- Solicitudes <<HUMANO>> de la IA en total: 2

| # | Corrida | Fase | Vueltas | Avance | HIR | Intervenciones | Solicitudes <<HUMANO>> | Bloqueos de permiso | Veredicto |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 001_piloto-10-vueltas-intento-1 | Piloto (10 vueltas) · intento 1 | 10/10 | 30% | 0.0% | 0 | 2 | 0 | **REPETIR** |
| 2 | 002_piloto-10-vueltas-intento-2 | Piloto (10 vueltas) · intento 2 | 10/10 | 90% | 0.0% | 0 | 0 | 1 | **APTA** |
| 3 | 003_fase-2-100-vueltas-intento-1 | Fase 2 (100 vueltas) · intento 1 | 11/100 | 100% | 0.0% | 0 | 0 | 0 | **COMPLETADO** |

## 001_piloto-10-vueltas-intento-1 — Piloto (10 vueltas) · intento 1

- Periodo: 2026-12-15 21:12:54 → 2026-12-16 01:45:16 (3.78 h) · fin: tope de 10 vueltas
- Resultado: 10 de 10 vueltas, avance 30% (hito M2)
- Dependencia humana: HIR 0.0% · intervenciones 0 · solicitudes de la IA 2 (de ellas <<HUMANO>>: 2, bloqueos de permiso: 0)
- Nivel de autonomía: Media — la IA pidió ayuda humana aunque nadie respondió (human-on-the-loop)
- Calidad: aprobación 100.0% · regresión que pasa 100.0%
- Ajuste de configuración antes de esta corrida (hecho por: ninguno): (sin nota)
- Archivos de configuración cambiados: ninguno
- **Veredicto: REPETIR**
- Análisis autónomo posterior (agente analista): Las 2 solicitudes de ayuda humana fueron falsas alarmas: el trabajador mencionó el marcador `<<HUMANO>>` en una hipótesis y luego al desmentirla, y el relay las contó como peticiones. Ahora las instrucciones explican que el marcador es una señal y que solo se escribe al pedir ayuda de verdad. El avance se quedó en 30% porque las primeras 5 vueltas no cerraron ningún criterio. Para la siguiente corrida agrupo tareas por criterio, adelanto Playwright a la vuelta 1 y subo el límite por llamada de 45 a 75 minutos.
  - Cambios aplicados: orquestador/CLAUDE.md, trabajador/CLAUDE.md, agentes/planner.md, config.json (timeout_llamada_min=75)
  - Diagnóstico completo: corridas/001_piloto-10-vueltas-intento-1/analisis/DIAGNOSTICO.md

## 002_piloto-10-vueltas-intento-2 — Piloto (10 vueltas) · intento 2

- Periodo: 2026-12-16 01:47:41 → 2026-12-16 05:46:01 (3.97 h) · fin: tope de 10 vueltas
- Resultado: 10 de 10 vueltas, avance 90% (hito M5)
- Dependencia humana: HIR 0.0% · intervenciones 0 · solicitudes de la IA 1 (de ellas <<HUMANO>>: 0, bloqueos de permiso: 1)
- Nivel de autonomía: Alta — humano fuera del ciclo (human-out-of-the-loop)
- Calidad: aprobación 100.0% · regresión que pasa 100.0%
- Ajuste de configuración antes de esta corrida (hecho por: analista (IA)): Ajuste autónomo del agente analista: Las 2 solicitudes de ayuda humana fueron falsas alarmas: el trabajador mencionó el marcador `<<HUMANO>>` en una hipótesis y luego al desmentirla, y el relay las contó como peticiones. Ahora las instrucciones explican que el marcador es una señal y que solo se escribe al pedir ayuda de verdad. El avance se quedó en 30% porque las primeras 5 vueltas no cerraron ningún criterio. Para la siguiente corrida agrupo tareas por criterio, adelanto Playwright a la vuelta 1 y subo el límite por llamada de 45 a 75 minutos.
- Archivos de configuración cambiados: agentes/planner.md (modificado), campana.py (modificado), config.json (nuevo), orquestador/CLAUDE.md (modificado), relay.py (modificado), trabajador/CLAUDE.md (modificado)
- **Veredicto: APTA**

## 003_fase-2-100-vueltas-intento-1 — Fase 2 (100 vueltas) · intento 1

- Periodo: 2026-12-16 05:46:08 → 2026-12-16 08:20:44 (2.57 h) · fin: el orquestador declaró <<FIN_100>>
- Resultado: 11 de 100 vueltas, avance 100% (hito M5)
- Dependencia humana: HIR 0.0% · intervenciones 0 · solicitudes de la IA 0 (de ellas <<HUMANO>>: 0, bloqueos de permiso: 0)
- Nivel de autonomía: Alta — humano fuera del ciclo (human-out-of-the-loop)
- Calidad: aprobación 100.0% · regresión que pasa 100.0%
- Ajuste de configuración antes de esta corrida (hecho por: ninguno (escalamiento)): Escalamiento automático de fase: la corrida anterior no tuvo dependencia humana.
- Archivos de configuración cambiados: ninguno
- **Veredicto: COMPLETADO**

## Siguiente corrida sugerida

**Experimento logrado (0% humano)** — La última corrida llegó al 100% con 0% de intervención humana de punta a punta.

---
CORE Consultoría de Sistemas · Conectamos tecnología, impulsamos soluciones
