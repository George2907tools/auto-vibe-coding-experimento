# Cambios al instrumento de medición durante el experimento

Registro transparente de cambios al código del sistema (relay, campaña, registro y reportes) hechos después de iniciada la campaña. Ninguno modifica los prompts ni el comportamiento de los agentes orquestador, trabajador o analista.

## 2026-12-15 ~21:45 (durante la corrida 001, piloto 10 vueltas, intento 1)

Aplican desde la siguiente corrida (los procesos en curso conservan el código anterior):

1. **Ajuste humano tras no convergencia:** si una fase no converge, la campaña se pausa; el humano puede ajustar la configuración y reanudar. El ajuste se detecta automáticamente, se registra como intervención humana de la campaña y reinicia el conteo de intentos de la fase. El resultado final distingue "0% humano" de "con asistencia humana".
2. **Protección contra bucles de `<<HUMANO>>`:** tras 2 respuestas automáticas seguidas al mismo agente, su mensaje pasa al otro agente (antes podía quedar en un bucle infinito dentro de la misma vuelta). Cada insistencia se registra como solicitud.
3. **Métricas de campaña:** intervención humana total de la campaña (incluye ajustes entre corridas) en la bitácora y en el reporte comparativo.

Problemas detectados y documentados, **sin corregir por decisión del investigador**:
- **Costo nominal sobreestimado:** Claude Code reporta el costo acumulado de la sesión al retomarla; el relay lo suma como si fuera por llamada. Afecta solo la métrica de costo nominal (no HIR, avance ni dependencia).
- **Falsos positivos de `<<HUMANO>>`:** el relay cuenta la marca aunque el agente solo la mencione (corrida 001, vuelta 1: el trabajador la mencionó de forma condicional). Se deja que el analista lo resuelva por instrucciones, como parte del experimento.
