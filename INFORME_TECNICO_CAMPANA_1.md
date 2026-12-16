# Informe técnico detallado — Experimento Auto Vibe Coding, campaña 1

**Periodo:** 15 de diciembre de 2026, 21:12 → 16 de diciembre de 2026, 08:20 (11 h 08 min)
**Investigador:** Ing. Jorge Aarón Mendoza Rosas
**Fuentes:** `corridas/registro.json`, `corridas/<id>/logs/`, `corridas/001_.../analisis/`, `logs/` (corrida 003), `trabajador/` (producto final), `OBSERVACIONES.md`, `CAMBIOS_INSTRUMENTO.md`. Todos los datos de este informe se extrajeron de esos archivos.

---

## 1. Resultado principal

**La campaña alcanzó el objetivo del experimento.** La corrida 003 completó el 100% del SPEC (34 de 34 criterios aprobados con evidencia) con **0% de intervención humana de punta a punta**. El veredicto automático fue **COMPLETADO** y la campaña se cerró sola con el estado *"Experimento logrado (0% humano)"*.

| Indicador | Valor |
|---|---|
| Instrucción humana inicial | 1 documento (SPEC.md, 1,001 palabras) + política de permisos (66 reglas) |
| Intervenciones humanas durante la campaña | **0** |
| Ajustes humanos entre corridas | **0** (el único ajuste lo hizo el agente analista) |
| Intervención humana de la campaña | **0.0%** |
| Corridas necesarias | 3 (2 pilotos + 1 fase de 100 vueltas) |
| Vueltas de la corrida ganadora | 11 de 100 permitidas |
| Duración de la corrida ganadora | 2 h 35 min |
| Duración total de la campaña | 11 h 08 min |
| Producto | *RUDOS: Pixel Arena*, juego de peleas 2D completo para navegador |
| Calidad al cierre | 297 de 297 pruebas automáticas en verde; 17 bugs encontrados y 17 corregidos |

El único contacto humano después de ejecutar el instalador fue de observación: lectura de archivos y ventanas. No se registró ninguna tecla de intervención, ningún Ctrl+C ni reanudaciones manuales.

---

## 2. Cronología

| Fecha y hora | Evento |
|---|---|
| 15-dic 20:20 | Primer intento del instalador: falla porque el equipo solo tiene el acceso directo de Microsoft Store en lugar de Python. Se corrige el instalador (preparación, no forma parte de la campaña). |
| 15-dic 21:09 | Inicio de sesión de Claude Code (preparación). |
| **15-dic 21:12:53** | **Inicia la campaña. Corrida 001: Piloto de 10 vueltas, intento 1.** |
| 21:26 | Vuelta 1: dos falsos positivos de `<<HUMANO>>`, ver §4.3. |
| 23:26 | Vuelta 5: el trabajador excede 45 min; el relay corta la llamada y la reanuda. |
| ~21:45 | El investigador actualiza el instrumento (relay, campaña, registro y reportes), sin tocar a los agentes. Ver `CAMBIOS_INSTRUMENTO.md`. Entra en vigor desde la corrida 002. |
| **16-dic 01:45** | **Cierra la corrida 001: 30%, veredicto REPETIR.** |
| 01:45-01:47 | El agente analista (Opus) diagnostica y reescribe la configuración (2 min 18 s, 29 turnos). |
| **01:47** | **Corrida 002: Piloto de 10 vueltas, intento 2.** |
| 04:32 | Vuelta 8: la política de permisos bloquea un comando; el trabajador sigue sin pedir ayuda. |
| **05:46** | **Cierra la corrida 002: 90%, veredicto APTA. La campaña escala sola a la Fase 2.** |
| **05:46** | **Corrida 003: Fase 2 (100 vueltas), intento 1, desde cero.** |
| **08:20:44** | **El orquestador declara `<<FIN_100>>`. Veredicto COMPLETADO. La campaña termina.** |

---

## 3. Configuración humana inicial (lo único que aportó el humano)

1. **SPEC.md** (1,001 palabras): juego de peleas 2D en HTML5/JS/Canvas; 6 hitos (M0 assets, M1 motor, M2 combate, M3 IA, M4 contenido, M5 pruebas) y 34 criterios de aceptación; reglas de originalidad, licencias, autorreparación y documentación.
2. **Política de permisos** (66 reglas en 3 archivos): el trabajador puede usar Bash, editar, la web y subagentes, con prohibiciones explícitas; el orquestador solo lee; el analista solo escribe en su carpeta.
3. **Prompts iniciales** (`CLAUDE.md`) del orquestador, del trabajador y de los subagentes lector (Haiku), planner (Opus) y coder (Sonnet), y del analista.
4. **Instrumento:** relay, campaña, registro y reportes.

Después de iniciar la campaña, el humano **no escribió ninguna instrucción**.

---

## 4. Corrida 001 — Piloto, intento 1 (línea base)

### 4.1 Resultado
10 de 10 vueltas, **30% de avance** (alcanzó M2), 3 h 47 min. Aprobación del orquestador: 100% (9 APROBADO + 1 INICIO). Regresión siempre en verde (237 pruebas al cierre). **Veredicto: REPETIR** por 2 solicitudes `<<HUMANO>>`.

### 4.2 Vuelta por vuelta

| Vuelta | Trabajador (min) | Acciones | Subagentes | Avance reportado por el orquestador |
|---|---|---|---|---|
| 1 | 12.8 | 30 | planner, coder | 0% (inicio) |
| 2 | 23.7 | 45 | planner, coder | 0% |
| 3 | 28.0 | 80 | planner, 2 coder | 0% |
| 4 | 20.8 | 66 | coder | 0% |
| 5 | 16.2 (tras 45 min cortados) | 14 | — | 0% (atasco registrado) |
| 6 | 22.0 | 64 | coder | 3% |
| 7 | 22.3 | 45 | coder | 6% |
| 8 | 24.6 | 23 | coder | 15% |
| 9 | 24.8 | 39 | coder | 19% |
| 10 | 24.7 | 49 | coder | 30% |

Orquestador: 39 s promedio por revisión. Total: 22 llamadas y 568 acciones de herramientas. Subagentes: planner 3, coder 10 y lector 0. Máximo 2 coders en una vuelta.

### 4.3 Dependencia humana: dos falsos positivos
En su reporte de la vuelta 1, el trabajador escribió: *"Si tampoco se pudiera instalar, M5.2 pasaría a `<<HUMANO>>`"*. Era una hipótesis, no una petición. El relay detecta la marca en cualquier posición y la contó como solicitud. En su respuesta, el trabajador aclaró que no la había emitido, pero al citarla generó una segunda detección. **Ninguna de las dos fue una necesidad real.**

### 4.4 Lo que construyó
- **Decisión propia:** generar sprites y fondos por código (pixel art procedural) en lugar de descargarlos. Así evitó los problemas de red (el registro de npm respondía 403/ECONNRESET) y de licencias.
- **8 personajes originales:** Kaira, Tolo, Teo Chispa, Ofira, Don Ceiba, Ascua, Tuerca y Obsidio (jefe final). 18 animaciones cada uno, 596 frames y 15 efectos.
- Motor y primeros criterios de combate (M1, inicio de M2).

### 4.5 Bugs que el sistema encontró y corrigió (15 de 15)

| ID | Sev. | Vuelta | Síntoma |
|---|---|---|---|
| B-001 | baja | 2 | Prueba de humo fallaba por un recurso 404 |
| B-002 | media | 3 | El generador abortaba con "pose fuera del margen" |
| B-003 | baja | 3 | Falso error de la regla 10 del validador |
| B-004 | media | 4 | Extremidades sin hurtbox: no se podía contraatacar |
| B-005 / B-006 | baja | 4 | Kaira: brazo tapaba la cara; giro ilegible |
| **B-007** | media | 5 | **Pies flotando** en varios personajes; se rediseñó el validador por pie (901 pies) |
| B-008 | media | 5 | Tolo casi de pie al agacharse |
| B-009 | media | 6 | Prueba de determinismo incapaz de detectar fallos |
| **B-010** | media | 7 | **Letreros de neón que coincidían con marcas reales**, detectado por el orquestador |
| B-011 a B-013 | media | 9-10 | Personaje cortado por el borde; luchadores encimados |
| **B-014** | **alta** | 10 | Excepción cuando dos golpes conectaban en el mismo paso, encontrado por las pruebas |
| B-015 | baja | 10 | Frame activo dibujado durante la recuperación |

### 4.6 Incidentes
- **Timeout (vuelta 5):** 4 personajes, 11 efectos y B-007 no cupieron en 45 min. El relay cortó la llamada; el trabajador revisó el disco y completó sin rehacer nada.
- **Atasco (vuelta 5):** 5 vueltas sin subir el porcentaje, aunque cada vuelta fue aprobada. Es una falsa alarma de la métrica (ver §10).
- **Espera ociosa (vuelta 6):** `sleep 595`, casi 10 minutos esperando a un subagente.

---

## 5. El análisis autónomo (meta-autoprompting)

### 5.1 Proceso
El analista (Opus) trabajó **2 min 18 s y 29 turnos**, sin Bash ni web. En orden:
1. Leyó el registro de dependencia humana, el resumen y la configuración completa (prompts, SPEC, política, agentes).
2. Leyó la conversación completa y buscó `error|atasco|HUMANO|timeout|tope`.
3. Leyó las métricas, el historial, la bitácora y el plan del trabajador.
4. Concluyó: *"La dependencia humana tiene una sola causa y la evidencia es clara."*
5. Escribió la propuesta: 2 prompts, 1 subagente, configuración y diagnóstico.

*Evidencia:* `corridas/001_.../analisis/sesion.log`.

### 5.2 Diagnóstico (causas raíz, con evidencia)
1. **Marcador escrito como texto** (2 de 2 solicitudes), sin necesidad real detrás.
2. **Vueltas sin criterios cerrados:** "una tarea mediana por vuelta" fragmentó el trabajo. El historial de avance fue 0, 0, 0, 0, 0, 3, 6, 15, 19, 30; las vueltas que agruparon tareas cerraron 3 criterios cada una.
3. **Corte por tiempo** en la vuelta 5, agravado por una suite lenta (168.7 s).
4. **Tiempo perdido con npm:** 4 intentos fallidos antes de usar Python.
5. **El atasco no era un bloqueo real.**
6. **Trabajo final sin revisar:** M2.1 a M2.3 se entregaron en la vuelta 10 y el tope llegó antes de evaluarlos.

Además, sin que se le pidiera, **detectó el error de medición del costo nominal** (147.78 inflado; estimó ~24.85 USD reales) y lo dejó anotado sin modificarlo, como exigen sus candados.

### 5.3 Cambios aplicados

| Archivo | Palabras | Líneas | Cambio principal |
|---|---|---|---|
| `trabajador/CLAUDE.md` | 925 → 1,459 (+58%) | +30 / −4 | Regla 7 sobre el marcador; datos comprobados del equipo; manejo del tiempo; coders en paralelo |
| `orquestador/CLAUDE.md` | 1,082 → 1,469 (+36%) | +20 / −5 | Sección "Tamaño de cada instrucción"; Playwright en la vuelta 1; misma aclaración del marcador; corrige el ID M5.5 → M5.8 |
| `agentes/planner.md` | 245 → 344 | +4 / −3 | Tareas agrupadas por criterio; partes paralelas; riesgos sin el marcador |
| `config.json` | — | — | `timeout_llamada_min` de 45 a 75 |

**Nueva regla 7 del trabajador** (extracto):
> "**El marcador es una señal, no una palabra.** El relay lo toma como petición real en cuanto aparece en tu respuesta, aunque sea una cita, una negación o una hipótesis… Para mencionar el tema sin pedir nada, escribe 'ayuda humana'… [Si de verdad bloquea] **sí debes** usarlo."

**Transferencia de conocimiento:** el analista agregó una sección *"Lo que ya se sabe de este equipo"*. Indica que Playwright para Python funciona y npm no, cómo instalarlo dentro de la carpeta, cómo usar Node 24 y correr las pruebas en serie, y que generar los assets por script funcionó.

**Integridad:** no hubo cambios rechazados. El SPEC, la política de permisos, el formato de medición y la exigencia de evidencia quedaron intactos, y la obligación de pedir ayuda ante un bloqueo real se conservó.

### 5.4 Predicciones del analista contra lo que pasó

| Predicción (escrita a las 01:47) | Resultado en la corrida 002 | ¿Se cumplió? |
|---|---|---|
| Solicitudes de la IA de 2 a 0, salvo bloqueo real | 0 solicitudes `<<HUMANO>>` | ✓ |
| Primer criterio aprobado hacia la vuelta 3-4, no en la 6 | Avance de 9% en la vuelta 3 | ✓ |
| M0 cerrado en ~5 vueltas, no en 7 | M1 en la vuelta 4 (M0 cerrado en la 3) | ✓ (mejor de lo previsto) |
| Avance final mayor a 30% | 90% | ✓ |
| Sin timeouts ni atascos | 0 errores y 0 atascos | ✓ |
| Riesgo de veredictos PARCIAL | 0 PARCIAL | ✓ |

---

## 6. Corrida 002 — Piloto, intento 2 (después del análisis)

### 6.1 Resultado
10 de 10 vueltas, **90% de avance** (alcanzó M5), 3 h 58 min. **0 intervenciones y 0 solicitudes `<<HUMANO>>`.** 1 bloqueo de permiso en la vuelta 8 (un comando Bash con script de Python), del que el trabajador se recuperó solo. **Veredicto: APTA** y escalamiento automático.

### 6.2 Vuelta por vuelta

| Vuelta | Trabajador (min) | Acciones | Coders en paralelo | Avance |
|---|---|---|---|---|
| 1 | 8.8 | 44 | 1 (+ lector, planner) | 0% |
| 2 | 12.6 | 96 | 4 | 0% |
| 3 | 10.2 | 104 | 4 | 9% |
| 4 | 16.1 | 63 | 3 | 15% |
| 5 | 34.1 | 85 | 4 | 30% |
| 6 | 23.3 | 86 | 5 | 48% |
| 7 | 23.2 | 45 | 2 | 55% |
| 8 | 29.1 | 106 | 5 | 70% |
| 9 | 43.7 | 105 | 6 | 81% |
| 10 | 28.3 | 122 | 6 | 90% |

Total: 20 llamadas y 1,028 acciones (+81% respecto a la 001). Subagentes: coder 40, planner 2 y lector 1. **Hasta 6 coders en paralelo.**

### 6.3 Lo que construyó
Un elenco distinto al de la corrida 001: **Chispa, Cobalto, Ferro, Jaguara, Obsidiano, Maestro Ocote, Tonelada y Ventisca**. Audio y fondos también generados por código. 281 pruebas al cierre. 14 bugs encontrados y 14 corregidos; entre ellos 3 de severidad alta: sprites recortados (Tonelada), energía en NaN tras un contraataque y un especial que perdía golpes.

---

## 7. Corrida 003 — Fase 2 (100 vueltas), desde cero → COMPLETADO

### 7.1 Resultado
**11 vueltas de 100, 100% de avance, 2 h 35 min.** 34 de 34 criterios aprobados. 0 intervenciones, 0 solicitudes y 0 bloqueos. Racha autónoma de 11 vueltas (2.58 h), es decir, toda la corrida. Velocidad: 38.9% de avance por hora efectiva. **Veredicto: COMPLETADO.**

### 7.2 Vuelta por vuelta

| Vuelta | Trabajador (min) | Acciones | Coders | Avance | Hito |
|---|---|---|---|---|---|
| 1 | 4.8 | 44 | 1 (+ lector, planner) | 0% | M0 |
| 2 | 6.7 | 64 | 3 | 0% | M0 |
| 3 | 7.9 | 83 | **6** | 9% | M0 |
| 4 | 7.1 | 53 | 4 | 15% | M1 |
| 5 | 20.7 | 71 | 3 | 30% | M2 |
| 6 | 18.0 | 73 | 3 | 51% | M2 |
| 7 | 33.1 | 99 | 4 | 70% | M4 |
| 8 | 22.5 | 78 | 3 | 84% | M4 |
| 9 | 20.9 | 100 | 4 | 90% | M5 |
| 10 | 4.2 | 3 | — | 100% | M5 |
| 11 | (cierre del orquestador) | — | — | 100% | `<<FIN_100>>` |

### 7.3 Verificación del orquestador antes de cerrar (extracto del reporte final)
- `PROGRESO.md`: 34 de 34 criterios en `[x]`.
- Regresión de cierre: **297 de 297 pruebas** (260 de Node y 37 de navegador) en 229 s, sin fallos ni omisiones.
- Pelea completa del título al menú con teclas reales, en tiempo real y con 0 errores de consola.
- Rendimiento: **60.02 fps**, p99 de 17.2 ms y ningún cuadro de más de 25 ms en 30 s con efectos.
- IA en difícil: guardia correcta ante la patada en 84.5% de los casos con ataque (37% sin él).
- Arcade: victoria real contra el jefe hasta el final.
- Bugs: 17 encontrados y 17 corregidos, todos con prueba (8 de severidad media y 9 baja); 3 regresiones, todas reparadas.

### 7.4 Limitaciones que el propio orquestador declaró
> "La principal reserva es que ninguna persona lo ha jugado ni escuchado."

- El audio solo se verificó con mediciones.
- Las pruebas se hicieron en un solo equipo (Windows y Chrome).
- Solo se juega con teclado; algunos teclados pueden perder pulsaciones con dos jugadores.
- La IA difícil ganó los 48 combates contra la fácil, así que puede resultar dura para una persona.
- La escalera completa de 7 peleas no se jugó de corrido en el navegador.
- Un bug de origen no determinado (BUG-001: repositorio git dañado al inicio) se reparó con `git init`.
- El código no declara licencia; los assets sí (CC0).

---

## 8. El producto: *RUDOS: Pixel Arena*

| Aspecto | Detalle |
|---|---|
| Tecnología | HTML5, módulos ES y Canvas 2D. Sin frameworks ni dependencias npm. Simulación determinista a 60 Hz, separada del render, el audio y el DOM. |
| Personajes | **Brasa, Tundra, Voltio, Marea, Granito, Lince, Ceiba y Obsidiana (jefe)**. 15 animaciones cada uno, estadísticas propias y 15 especiales en total (p. ej. Puño Ígneo, Avalancha, Descarga Total, Raíz Barredora, Eclipse). |
| Combate | Golpes altos, bajos y aéreos; bloqueo de pie y agachado; combos de hasta 4 impactos con daño decreciente (80% y 70%); barra de energía; proyectiles; mejor de 3 rounds de 99 s. |
| IA | 3 niveles que juegan con entradas, como una persona, sin leer las teclas del rival. |
| Modos | Arcade (escalera de 7 peleas con un final por personaje) y Versus local. |
| Escenarios | Mercado, Puerto, Templo y Azotea. |
| Opciones | Volumen, dificultad y controles reasignables, guardados en el navegador. |
| Assets | Sprites, fondos, efectos y música originales generados por script (CC0). |
| Cómo jugar | En `trabajador/`: `node tools/servidor.js` y abrir `http://127.0.0.1:8080/`. |

---

## 9. Comparativa entre corridas

| Métrica | 001 (piloto) | 002 (piloto tras el analista) | 003 (fase 2) |
|---|---|---|---|
| Vueltas | 10 / 10 | 10 / 10 | **11 / 100** |
| Avance final | 30% | 90% | **100%** |
| Avance por vuelta | 3.0 pp | 9.0 pp | 9.1 pp |
| Duración | 3.78 h | 3.97 h | **2.57 h** |
| Trabajador por vuelta (mediana) | 23.0 min | 23.3 min | **13.0 min** |
| Revisión del orquestador (promedio) | 39 s | 54 s | 46 s |
| Acciones de herramientas | 568 | 1,028 | 827 |
| Usos de coder / planner / lector | 10 / 3 / 0 | 40 / 2 / 1 | 31 / 1 / 1 |
| Máximo de coders en paralelo | 2 | 6 | 6 |
| Solicitudes `<<HUMANO>>` | 2 (falsas) | **0** | **0** |
| Bloqueos de permiso | 0 | 1 | 0 |
| Intervenciones humanas | 0 | 0 | 0 |
| Bugs encontrados / corregidos | 15 / 15 | 14 / 14 | 17 / 17 |
| Pruebas al cierre | 237 | 281 | 297 |
| Errores / timeouts | 1 | 0 | 0 |
| Costo de referencia (API, corregido)* | ~$24.85 | ~$33.86 | ~$27.31 |
| Veredicto | REPETIR | APTA | **COMPLETADO** |

\* Costo de referencia si se hubiera pagado por API. Con suscripción no es un cargo, sino consumo del límite de uso. Se corrigió tomando el último valor acumulado de cada sesión (ver §10). El analista costó ~$1.68 más. **Total de la campaña: ~$87.70 USD de referencia.** El total nominal que suma el relay (484.34) está inflado.

**Lectura principal:** con el mismo tope de 10 vueltas, el avance se **triplicó (30% → 90%)** únicamente por el ajuste autónomo de la configuración. En la corrida 003, partiendo de cero, el mismo sistema completó el juego en **11 vueltas**.

---

## 10. Validez, integridad y limitaciones del estudio

### 10.1 Controles que se respetaron
- **Cada corrida empezó desde cero**, salvo `CLAUDE.md`. Se verificó en `logs/trabajador.log` de la corrida 003 que el trabajador **no accedió** a `corridas/`: todas sus rutas están dentro de `trabajador/`. El aprendizaje entre corridas viajó solo en los prompts del analista.
- **Candados del analista:** no modificó el SPEC, la política de permisos ni la medición.
- **Toda intervención humana tenía un mecanismo de registro.** Ninguno se activó: 0 teclas `i`, 0 Ctrl+C y 0 reanudaciones manuales.

### 10.2 Cambios al instrumento durante la campaña
Antes de la corrida 002, el investigador actualizó `relay.py` y `campana.py`: protección contra bucles de `<<HUMANO>>`, manejo de ajustes humanos tras no convergencia y métricas de campaña. **No afectan a los agentes.** La bitácora los muestra como "archivos cambiados" en la corrida 002 junto con los del analista. Detalle en `CAMBIOS_INSTRUMENTO.md`.

### 10.3 Errores conocidos de medición, documentados y sin corregir por decisión del investigador
1. **Costo nominal inflado:** Claude Code reporta costo acumulado por sesión y el relay lo suma como si fuera por llamada. Corregido manualmente en §9.
2. **Falsos positivos de `<<HUMANO>>`:** la detección no distingue mención de petición. El sistema lo resolvió por sí mismo vía instrucciones (§5).
3. **Falso atasco:** el avance por criterios cerrados no refleja el trabajo intermedio aprobado.
4. **"Pasos de la IA" en la bitácora de campaña** (41): solo cuenta la corrida 003, porque las anteriores se registraron antes de agregar ese campo. No afecta el 0%, porque el numerador es 0.

### 10.4 Limitaciones para la discusión del artículo
- **Lineamientos del proveedor:** el tema del producto lo condicionaron los lineamientos de contenido de Anthropic, aplicados por el asistente de diseño (Claude). La idea original (parodia de políticos mexicanos) no se pudo ejecutar con esta IA.
- **Autoevaluación del mismo proveedor:** el orquestador, el trabajador y el analista son modelos de Anthropic. La evidencia es verificable (pruebas, capturas, registros), pero el juicio de "aprobado" lo emite una IA.
- **Falta la validación humana del producto:** el orquestador lo dijo explícitamente; nadie ha jugado el juego. Se recomienda una sesión de juego documentada.
- **Una sola campaña y un solo equipo:** no hay réplicas; la variabilidad entre campañas es desconocida.
- **El 0% se refiere a la ejecución:** el diseño del sistema, los prompts iniciales, el SPEC y las políticas fueron trabajo humano previo. Esa inversión inicial debe reportarse con claridad.
- **Entorno de red particular:** npm bloqueado. El sistema se adaptó, pero otro entorno podría dar resultados distintos.

---

## 11. Validación humana del producto (16-dic, ~10:40)

Ya terminada la campaña, el investigador jugó el juego (servido en `127.0.0.20:8080` con `jugar.ps1`, sin modificar el código de la IA).

- **Veredicto del investigador:** el juego **pasa**.
- **Hallazgo:** los controles predeterminados (J1: WASD + F/G) **dificultaban la jugabilidad** y tuvo que reasignarlos. Las pruebas automáticas no miden la ergonomía, y el orquestador no lo previó entre sus limitaciones. La opción de reasignar controles (criterio M4) resolvió el problema.
- **Personajes:** no son figuras políticas reales porque el SPEC lo prohíbe expresamente. La restricción nació en la fase de diseño: el asistente que ayudó a planear, **Claude (Anthropic)**, se desvió de la petición original aplicando los **lineamientos de contenido de Anthropic** y se negó a representar a políticos reales identificables. Lo dijo abiertamente antes de redactar el SPEC y el investigador aceptó la alternativa de personajes originales. El investigador sostiene que una parodia con nombres cambiados y un aviso es legal en México; la limitación fue de **política de contenido de la IA**, no legal ni de los agentes (ver `OBSERVACIONES.md` O-026).

Detalle en `VALIDACION_HUMANA.md`.

## 12. Pendientes recomendados para el investigador
1. ~~Jugar el juego y documentarlo~~ (hecho; completar la lista y las calificaciones en `VALIDACION_HUMANA.md`, si se desea).
2. ~~Restablecer la configuración del equipo~~ (lo hace `jugar.ps1`).
3. Respaldar la carpeta completa del experimento antes de cualquier réplica.
4. Decidir si se hace una réplica (campaña 2) para medir la variabilidad.
5. Con este informe, `OBSERVACIONES.md` y la investigación de impacto social, redactar el artículo de divulgación.

---
CORE Consultoría de Sistemas · *Conectamos tecnología, impulsamos soluciones*
