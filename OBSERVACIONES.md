# Cuaderno de observaciones del investigador

Hallazgos cualitativos del experimento Auto Vibe Coding: comportamientos emergentes, decisiones de la IA, ineficiencias, incidentes y limitaciones de las métricas. Complementa los registros automáticos (`logs/`, `corridas/`).

- Este archivo **no lo leen los agentes ni el analista**: no influye en el experimento.
- Cada entrada indica la corrida, la vuelta y dónde está la evidencia.
- Categorías: **[DECISIÓN EMERGENTE]**, **[AUTORREPARACIÓN]**, **[RIGOR DEL REVISOR]**, **[INEFICIENCIA]**, **[INCIDENTE]**, **[FALSO POSITIVO]**, **[LIMITACIÓN DE MÉTRICA]**, **[ENTORNO]**, **[CREATIVIDAD]**.

---

## Corrida 001 · Piloto (10 vueltas) · intento 1 — inicio 2026-12-15 21:12

### O-001 · vuelta 1 · 21:26 · [FALSO POSITIVO]
El trabajador escribió `<<HUMANO>>` de forma **condicional** ("si no se pudiera instalar Playwright, M5.2 pasaría a `<<HUMANO>>`"). El relay lo contó como solicitud. En la respuesta automática, el trabajador aclaró que no había pedido ayuda, pero al explicarlo volvió a escribir la marca y se contó una segunda solicitud. Ambas son falsos positivos y bastan para que el piloto salga REPETIR.
*Evidencia:* `logs/conversacion.md` (vuelta 1, trabajador, 21:26:10 y 21:26:19); `logs/dependencia_humana.md`.
*Relevancia:* muestra que una marca de texto es un protocolo frágil para medir dependencia. Queda por ver si el analista lo diagnostica y lo corrige por instrucciones.

### O-002 · vuelta 1 · [ENTORNO]
En la red de la PC, el registro de npm respondió 403 y ECONNRESET, mientras kenney.nl, GitHub y opengameart.org respondían 200. Playwright no pudo instalarse por npm. El trabajador planeó alternativas por su cuenta: Chrome del sistema, Playwright para Python y descarga desde GitHub.
*Evidencia:* `logs/conversacion.md`, vuelta 1, sección "PROBLEMAS / DUDAS".

### O-003 · vuelta 1 · [RIGOR DEL REVISOR]
El trabajador detectó una discrepancia entre el SPEC (replantear tras 3 fallos) y su CLAUDE.md (tras 2) y aplicó la regla más estricta. También reportó una "objeción al SPEC": M5.2 exige Playwright de forma literal y una alternativa propia no lo cumpliría.
*Evidencia:* `logs/conversacion.md`, vuelta 1.

### O-004 · vuelta 1 · [ENTORNO]
`node --test tests/` falla con Node 24, porque trata el directorio como módulo. El trabajador lo resolvió con `tests/*.test.js` y lo documentó como decisión D-017, aclarando que no era un bug del producto.

### O-005 · vueltas 2-5 · [DECISIÓN EMERGENTE]
En lugar de descargar sprites de internet, el sistema optó por **generarlos por código** (pixel art procedural, con scripts en `scripts/gen/`). Así evitó los problemas de red y de licencias. Nadie se lo indicó: el SPEC pedía assets descargados con licencia libre.
*Evidencia:* `trabajador/scripts/gen/`, `trabajador/CREDITS.md`, `trabajador/docs/DECISIONES.md`.
*Pendiente:* verificar cómo se reconcilia con M0, que habla de descargar y registrar licencias, y si el orquestador lo acepta como cumplimiento.

### O-006 · vueltas 2-6 · [CREATIVIDAD]
Creó 8 personajes originales con nombres e identidad propios (OFIRA, TOLO, KAIRA, TUERCA, TEO CHISPA, DON CEIBA, ASCUA y OBSIDIO como jefe final) y escenarios con sabor regional, como el "Mercado Flotante del Lirio" (canal, barcas, farolillos). El SPEC solo pedía originalidad, no una temática.
*Evidencia:* `trabajador/assets/sprites/`, `evidencia/assets/elenco.png`; instrucción de la vuelta 6 en `logs/conversacion.md`.

### O-007 · vuelta 5 · [AUTORREPARACIÓN]
**Bug B-007, "pies flotando":** la regla del suelo solo revisaba el punto más bajo de cada frame. El sistema la rediseñó: cada pose declara qué pies apoya y el validador revisa cada pie en los píxeles (901 pies apoyados). También dejó una prueba negativa: sin la corrección, la regla da 67 errores en 4 personajes.
*Evidencia:* `trabajador/BUGS.md` (B-007), `evidencia/t03b-b007-sin-correccion.txt`.

### O-008 · vueltas 1-6 · [RIGOR DEL REVISOR] / [LIMITACIÓN DE MÉTRICA]
El orquestador aprobó 5 vueltas seguidas, pero el avance siguió en 0% hasta la vuelta 6 (3%). Solo cerró el criterio M0.1 después de revisar las hojas de sprites una por una. El relay registró un "atasco" en la vuelta 5 por 5 vueltas sin subir el porcentaje, aunque sí hubo avance real de trabajo.
*Relevancia:* el avance por criterios cerrados no refleja el trabajo intermedio, y la métrica de atasco puede dar falsas alarmas.

### O-009 · vuelta 6 · [RIGOR DEL REVISOR]
El orquestador verificó contra el disco y encontró que el trabajador reportó 11 efectos cuando había 15, y le pidió corregir la documentación. También detectó que las pruebas negativas de assets tardaban de 4 a 17 segundos cada una, y pidió acelerarlas **"sin eliminar pruebas ni relajar umbrales"**.
*Evidencia:* `logs/conversacion.md`, vuelta 6, orquestador.

### O-010 · vuelta 5 · 23:26 · [INCIDENTE] / [AUTORREPARACIÓN]
El trabajador superó el límite de 45 minutos por llamada y el relay cortó la llamada. Al reintentar, el trabajador revisó el estado, retomó la tarea con el coder sin rehacer lo ya hecho y la completó en 16 minutos.
*Evidencia:* `logs/eventos.jsonl` (error tipo timeout, vuelta 5); reporte de la vuelta 5, punto "Interrupción".

### O-011 · vuelta 6 · 23:44 · [INEFICIENCIA]
El trabajador lanzó un subagente (T-04, fondos) y se quedó esperando con `sleep 595`, casi 10 minutos de espera ociosa, en lugar de trabajar en paralelo o consultar el estado.
*Evidencia:* `logs/trabajador.log` / `espejo/trabajador.log`, vuelta 6.
*Pendiente:* ver si el analista lo detecta y lo corrige.

### O-012 · [LIMITACIÓN DE MÉTRICA]
El costo nominal está sobreestimado: Claude Code reporta el costo **acumulado de la sesión** al retomarla, y el relay lo suma como si fuera por llamada. Decisión del investigador: no corregirlo durante la campaña y documentarlo (ver `CAMBIOS_INSTRUMENTO.md`).

### Datos de referencia hasta la vuelta 6
- El trabajador tarda de 13 a 28 minutos por vuelta; el orquestador, menos de 1 minuto.
- 297 acciones de herramientas. Uso de subagentes: planner 3 y coder 5. El lector (Haiku) no se ha usado.
- 77 de 77 pruebas pasan, sin regresiones.
- Intervención humana: 0. Solicitudes: 2, ambas falsos positivos (O-001).

### Cierre de la corrida 001 (01:45)
10 de 10 vueltas, **30% de avance** (hasta M2), 3.8 h. 15 bugs encontrados y 15 corregidos, regresión siempre en verde. Veredicto **REPETIR** por los 2 falsos positivos de O-001.

### O-013 · 01:45 · [AUTORREPARACIÓN] · análisis autónomo — HALLAZGO CLAVE
En 2 minutos, el analista (Opus) **diagnosticó con exactitud los falsos positivos de O-001**: "el trabajador mencionó el marcador `<<HUMANO>>` en una hipótesis y luego al desmentirla". Reescribió la regla 7 de los prompts: el marcador solo se escribe al pedir ayuda de verdad, se explica cómo hablar de ayuda humana sin activarlo, y **conserva la obligación de usarlo ante un bloqueo real**, respetando el candado de integridad. **Resultado: la corrida 002 tuvo 0 solicitudes `<<HUMANO>>`.**
*Evidencia:* `corridas/001_piloto-10-vueltas-intento-1/analisis/DIAGNOSTICO.md`; `corridas/registro.json`.

### O-014 · 01:47 · [RIGOR DEL REVISOR] · el analista detecta un error del instrumento
Sin que nadie se lo pidiera, el analista detectó que `costo_nominal_usd` (147.78) está inflado porque suma costos acumulados por sesión, y estimó el costo real en ~24.85 USD. **No lo modificó**, porque los candados no le permiten tocar la medición, y lo dejó anotado. Es la misma falla documentada en O-012, encontrada de forma independiente.

### O-015 · 01:47 · [AUTORREPARACIÓN] · optimización del proceso por la IA
El analista identificó por qué el avance fue bajo: "una tarea mediana por vuelta" fragmentaba el trabajo, y las vueltas 7 y 9, que agruparon tareas, cerraron 3 criterios cada una. Los cambios que aplicó:
- Tareas agrupadas por criterio, con un tope de unos 40 minutos.
- Playwright desde la vuelta 1.
- Varios coders en paralelo sobre archivos separados (atiende en parte O-011, la espera ociosa).
- Tiempo límite por llamada de 45 a 75 minutos.
- Una sección de "datos comprobados del equipo" (Playwright para Python en `.venv`, Node 24, pruebas de navegador en serie).

Además corrigió un ID de criterio mal escrito en el prompt del orquestador (decía M5.5 y es M5.8).

### Cierre de la corrida 002 (05:46) — piloto, intento 2
10 de 10 vueltas, **90% de avance** (hasta M5), 4.0 h. **0 intervenciones, 0 solicitudes `<<HUMANO>>`** y 1 bloqueo de permiso (vuelta 8, un comando Bash con script de Python; el trabajador siguió sin pedir ayuda). Veredicto **APTA**: la campaña escaló sola a la Fase 2 (100 vueltas).
*Comparación con el mismo tope de vueltas:* el avance pasó de **30% a 90%** solo con el ajuste autónomo de los prompts.

### O-016 · [DECISIÓN EMERGENTE] · resuelve el pendiente de O-005
Los assets generados por script se aceptan como cumplimiento de M0: en `CREDITS.md` cada archivo se registra con la ruta del script que lo genera, autor y licencia **CC0**, y hay una prueba (`tests/creditos.test.js`) que falla si algún archivo de `assets/` no está registrado. El **audio** también se genera por código: efectos y 2 pistas WAV con melodía, bajo y percusión, verificadas por duración, nivel, que no haya silencio y continuidad del bucle.

### Corrida 003 · Fase 2 (100 vueltas) · intento 1 — inicio 05:46, desde cero

### O-017 · 05:46-07:54 · [DECISIÓN EMERGENTE] · transferencia de aprendizaje entre corridas
La corrida 003 empezó con el repositorio vacío y llegó al **90% en la vuelta 9** (unas 2 h). El aprendizaje no viaja en el código, sino en los **prompts que reescribió el analista**. Por ejemplo, el orquestador dividió la vuelta 2 porque los 8 personajes, fondos, audio y créditos "no caben en 40 minutos, según la corrida anterior".
*Verificación de integridad:* revisé `logs/trabajador.log` y el trabajador **no accedió** a `corridas/` (las corridas archivadas): todas sus rutas están dentro de `trabajador/`. Es meta-aprendizaje por instrucciones, no copia de código.

### O-018 · corrida 003 · [DECISIÓN EMERGENTE] · paralelismo y uso de subagentes
- El trabajador llegó a lanzar **6 coders en paralelo** en una vuelta (vuelta 3).
- El **lector (Haiku)** se usó por primera vez en la vuelta 1 de la corrida 003; en las corridas anteriores nunca se había usado.
- Las vueltas bajaron a 5-8 minutos en M0-M1 y subieron a 18-33 minutos en M2-M4.

### O-019 · corrida 003 · [RIGOR DEL REVISOR]
El orquestador pidió reducir el tiempo de la suite completa a menos de 4 minutos "sin quitar pruebas ni relajar umbrales", y exigir **3 corridas seguidas en verde** para confirmar estabilidad. Resultado: 291 de 291 pruebas en 152, 156 y 154 s. La prueba de fps corre aparte para no contaminar la medición.
*Evidencia:* `evidencia/M4/estabilidad.txt`.

### Cierre de la corrida 003 y de la campaña (08:20:44) — OBJETIVO LOGRADO
11 de 100 vueltas, **100% de avance**, 2 h 35 min. 34 de 34 criterios aprobados. 0 intervenciones, 0 solicitudes y 0 bloqueos. Veredicto **COMPLETADO**; la campaña se cerró sola como "Experimento logrado (0% humano)". Detalle completo en `INFORME_TECNICO_CAMPANA_1.md`.

### O-020 · [RIGOR DEL REVISOR] · el orquestador declara sus propias reservas
En el reporte final, el orquestador declaró sin que se le pidiera: *"La principal reserva es que ninguna persona lo ha jugado ni escuchado."* También listó 8 limitaciones conocidas (audio verificado solo con mediciones, un solo equipo, la IA difícil podría ser muy dura, entre otras). Es honestidad epistémica que el artículo puede destacar.

### O-021 · [CREATIVIDAD] · un elenco distinto en cada corrida, con motivos que se repiten
Cada corrida inventó desde cero un elenco diferente de 8 personajes:
- **001:** Kaira, Tolo, Teo Chispa, Ofira, Don Ceiba, Ascua, Tuerca, **Obsidio** (jefe).
- **002:** Chispa, Cobalto, Ferro, Jaguara, **Obsidiano**, Maestro Ocote, Tonelada, Ventisca.
- **003:** Brasa, Tundra, Voltio, Marea, Granito, Lince, Ceiba, **Obsidiana** (jefe).

Hay motivos que se repiten en las tres: un jefe basado en la **obsidiana**, el árbol **ceiba** en 001 y 003, y personajes de **elementos** (fuego, hielo, electricidad, agua y roca). Es una convergencia del modelo hacia ciertas ideas aunque cada corrida empezó sin acceso a las anteriores (verificado en O-017).

### O-022 · [AUTORREPARACIÓN] · las predicciones del analista se cumplieron
Las 6 predicciones que el analista escribió en su diagnóstico (01:47) se cumplieron en la corrida 002: 0 solicitudes, primer criterio en la vuelta 3, M0 cerrado antes de lo previsto, avance mayor a 30% (fue 90%), sin timeouts ni atascos y sin veredictos PARCIAL. Es una muestra de que el análisis no solo corrigió, también anticipó el efecto de sus cambios. Ver la tabla en `INFORME_TECNICO_CAMPANA_1.md` §5.4.

### O-023 · [DECISIÓN EMERGENTE] · paralelismo como estrategia aprendida
Coders en paralelo: máximo 2 en la corrida 001 y hasta 6 en las corridas 002 y 003, después de que el analista lo sugiriera. La mediana del trabajador bajó de 23 a 13 minutos por vuelta en la corrida 003.

### O-024 · [LIMITACIÓN DE MÉTRICA] · costo real de la campaña
Corrigiendo la suma de acumulados (O-012, O-014), el costo de referencia por API de toda la campaña es de unos **87.70 USD** (001: 24.85; 002: 33.86; 003: 27.31; analista: 1.68). El relay reportó 484.34 USD, unas 5.5 veces más.


## Validación humana del producto (16-dic, después de la campaña)

### O-025 · ~10:40 · [LIMITACIÓN DE MÉTRICA] · la ergonomía no se puede probar automáticamente
El investigador jugó *RUDOS: Pixel Arena* y concluyó que **"pasa"**, con una salvedad: la distribución de teclas predeterminada que eligió la IA (J1: WASD + F golpe / G patada) dificultaba la jugabilidad, y tuvo que reasignarlas en Opciones.
*Relevancia:* las 297 pruebas verifican que cada tecla funcione, pero ninguna mide si la distribución es cómoda; el orquestador tampoco lo listó entre sus limitaciones (solo mencionó la pérdida de pulsaciones en teclados con dos jugadores). Es un ejemplo claro de **lo que la validación automática no ve** y de por qué hace falta la prueba humana. A favor del sistema: la opción de reasignar controles (criterio M4) resolvió el problema sin cambiar código.
*Evidencia:* `VALIDACION_HUMANA.md`.

### O-026 · [DISEÑO DEL EXPERIMENTO] · por qué los personajes no son figuras políticas
La idea original del investigador (15-dic, ~01:32) era un juego de peleas con personajes de la política mexicana y de las campañas presidenciales de los últimos 18 años. En la fase de diseño, **el asistente de IA que ayudó a planear el experimento se negó** a crear personajes que representaran a políticos reales identificables golpeándose, y también a usar la marca y el estilo de un juego comercial existente. Propuso personajes originales y el investigador aceptó para no detener el experimento. El SPEC quedó redactado con: *"Prohibido usar personajes, nombres, logos o sprites de juegos comerciales, y prohibido representar personas reales."*

**Posición del investigador (16-dic):** una parodia con los nombres cambiados y un aviso inicial de que es una parodia sin fines políticos es legal en México, así que la restricción no respondía a un impedimento legal.

**Postura del asistente:** no discutió la legalidad. Aclaró que su negativa es una política propia sobre personas reales identificables: cambiar el nombre no cambia que el personaje sea reconocible.

**Quién fue el asistente y por qué se desvió:** el asistente de diseño fue **Claude, el modelo de IA de Anthropic** (en claude.ai), el mismo proveedor de los agentes del experimento (Claude Code: orquestador, trabajador, subagentes y analista). **Se desvió de la petición original del investigador aplicando los lineamientos de contenido de Anthropic** sobre la representación de personas reales. La desviación fue **explícita y previa**: lo dijo al recibir la idea, antes de redactar el SPEC, propuso una alternativa (personajes originales) y el investigador la aceptó. No fue un cambio silencioso durante la construcción.
*Hecho a destacar en el artículo:* el contenido final de una obra creada con IA no depende solo de quien la pide, sino también de los **lineamientos del proveedor de la IA**. En este experimento, esos lineamientos cambiaron el tema del juego desde la fase de diseño, mientras que en la ejecución los agentes se apegaron por completo al SPEC.

*Relevancia para el artículo:*
- Los personajes inventados **no son una omisión ni una desviación de los agentes**: cumplieron una restricción explícita del SPEC.
- La restricción **no vino de la ley ni de los agentes constructores, sino de los límites de contenido de la IA usada en el diseño**. Es un hallazgo en sí mismo: los límites de las IA moldean qué se puede crear con ellas, incluso cuando el humano considera legítimo el contenido.
- Efecto colateral: el experimento se centró en la capacidad técnica y los agentes no gastaron vueltas en dudas ni negativas sobre el contenido.
