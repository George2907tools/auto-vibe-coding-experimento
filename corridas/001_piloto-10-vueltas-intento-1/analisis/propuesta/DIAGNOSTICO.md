# Diagnóstico de la corrida 001_piloto-10-vueltas-intento-1
## Resumen
Las 2 solicitudes de ayuda humana fueron falsas alarmas: el trabajador mencionó el marcador `<<HUMANO>>` en una hipótesis y luego al desmentirla, y el relay las contó como peticiones. Ahora las instrucciones explican que el marcador es una señal y que solo se escribe al pedir ayuda de verdad.
El avance se quedó en 30% porque las primeras 5 vueltas no cerraron ningún criterio. Para la siguiente corrida agrupo tareas por criterio, adelanto Playwright a la vuelta 1 y subo el límite por llamada de 45 a 75 minutos.

## Causas raíz
- **Marcador escrito como texto (2 de 2 solicitudes).** Ninguna necesidad real lo motivó. — evidencia: `conversacion.md`, vuelta 1: "Si tampoco se pudiera instalar, M5.2 pasaría a `<<HUMANO>>`"; y después: "Respuesta del relay a un `<<HUMANO>>` que no emití". Las instrucciones no avisaban que el relay reacciona a cualquier aparición. Cuando el trabajador lo dedujo, no se repitió en las 9 vueltas siguientes.
- **Vueltas sin criterios cerrados.** La regla "una tarea mediana por vuelta" separó preparación, Playwright, generador y personajes en 5 vueltas; M0 ocupó 7 de las 10. — evidencia: `resumen.json`, `historial_avance`: 0, 0, 0, 0, 0, 3, 6, 15, 19, 30. Las vueltas 7 y 9, que agruparon tareas, cerraron 3 criterios cada una en 22 a 25 minutos.
- **Corte por tiempo en la vuelta 5.** Cuatro personajes, 11 efectos y B-007 no cupieron en 45 minutos; reanudar tomó 16 más. — evidencia: `eventos.jsonl`: `"tipo": "error", "subtipo": "timeout", "agente": "trab", "vuelta": 5`; el reporte dice "la sesión se cortó con T-03B a medias". También influyó una suite lenta: 168,7 s antes de acelerarla (`t04-tiempos.txt`, citado en la vuelta 6).
- **Tiempo perdido con npm.** Cuatro intentos fallidos antes de usar Python, y la primera instalación quedó fuera de `trabajador/`. — evidencia: vuelta 2: "npm falló 4 veces con ECONNRESET" y "El `pip install` es a nivel de sistema".
- **Atasco de la vuelta 5: sin bloqueo real.** El relay lo marcó tras 5 vueltas en 0%, aunque había trabajo aprobado en cada una. Es consecuencia de la segunda causa. — evidencia: `eventos.jsonl`: `"tipo": "atasco", "vuelta": 5, "avance": 0`.
- **Trabajo final sin revisar.** El tope llegó antes de que el orquestador evaluara M2.1, M2.2 y M2.3, entregados en la vuelta 10 con 237 de 237 pruebas. No cuentan en el 30%. — evidencia: `conversacion.md`, reporte de la vuelta 10.

## Cambios aplicados
- `trabajador_CLAUDE.md`:
  - Regla 7: cuándo usar el marcador, cómo hablar de ayuda humana sin activarlo y qué hacer ante una falsa alarma. Sigue siendo obligatorio usarlo si hay un bloqueo real.
  - Regla 4: agotar otras fuentes y la generación por script antes de pedir una descarga a una persona. Los letreros usan palabras genéricas (B-010).
  - Datos comprobados del equipo: Playwright para Python en `.venv`, patrón de pruebas en Node 24 y pruebas de navegador en serie.
  - Manejo del tiempo por vuelta y uso de varios coder en paralelo con archivos separados.
- `orquestador_CLAUDE.md`:
  - La misma aclaración sobre el marcador.
  - Nueva sección "Tamaño de cada instrucción": al menos un criterio por vuelta, unos 40 minutos como máximo y sin extras que el SPEC no pide.
  - Playwright pasa a la primera vuelta, y la primera tarea de M0 arranca al aprobar el plan.
  - Corregí el último ID de criterio, que decía M5.5 y es M5.8.
  - El formato de respuesta, el cálculo del avance y la exigencia de evidencia no cambian.
- `agentes/planner.md`: tareas agrupadas por criterio, partes paralelas identificadas y riesgos redactados sin el marcador.
- `config.json`: `timeout_llamada_min` de 45 a 75, por el corte de la vuelta 5 y porque las tareas serán algo mayores.
- Sin cambios: `coder.md`, `lector.md`, los modelos y el resto de la configuración. Funcionaron: 15 de 15 bugs corregidos, ninguna regresión y ningún bloqueo de permisos.

## Expectativa para la siguiente corrida
- **Dependencia:** `solicitudes_ia` debería bajar de 2 a 0, salvo que aparezca un bloqueo real, que sí debe reportarse.
- **Avance:** primer criterio aprobado hacia la vuelta 3 o 4 en lugar de la 6, M0 cerrado en unas 5 vueltas en lugar de 7 y avance final por encima del 30%. Es una estimación.
- **Estabilidad:** sin errores por `timeout` ni atascos por vueltas en 0%. Las vueltas serán más largas, así que conviene vigilar `dur_por_vuelta`.
- **Riesgo:** con tareas mayores podrían aparecer veredictos `PARCIAL`. Si son frecuentes, habrá que reducir el tamaño.
- **Nota sobre la medición, que no modifiqué:** `costo_nominal_usd` (147,78) parece inflado. Los costos por llamada en `eventos.jsonl` son acumulados por sesión y el total los suma. Los últimos valores de cada agente (19,78 y 5,08) indican un costo real cercano a 24,85 USD.
