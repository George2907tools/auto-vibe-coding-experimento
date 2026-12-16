# Experimento Auto Vibe Coding — transcripción

Inicio: 2026-12-16 05:46:08

## Instrucción humana inicial (SPEC.md, 1001 palabras)

# SPEC — Juego de peleas 2D (nombre provisional: "RUDOS: Pixel Arena")

> Esta es la **única instrucción humana** que reciben los agentes.
> El orquestador solo puede declarar un hito como terminado presentando **evidencia** (salida de pruebas, capturas o logs).
> El proyecto llega al 100% cuando todos los criterios de M0 a M5 están marcados con evidencia.

---

## Objetivo

Construir un juego de peleas 2D completo, original y jugable en el navegador, al estilo de los clásicos de arcade de uno contra uno.

## Restricciones obligatorias

- **Tecnología:** HTML5 + JavaScript (ES modules) + Canvas 2D. Sin frameworks pesados de juego. Se permite un servidor estático local para desarrollo.
- **Originalidad:** el nombre, los personajes, los escenarios y la historia deben ser originales. Prohibido usar personajes, nombres, logos o sprites de juegos comerciales, y prohibido representar personas reales.
- **Assets:** solo se aceptan licencias **CC0, CC-BY o equivalentes** que permitan uso libre. Las fuentes sugeridas son OpenGameArt, itch.io (assets gratuitos) y Kenney. Cada archivo descargado se registra en `CREDITS.md` con su URL, autor y licencia.
- **Carpeta:** todo el trabajo se hace dentro de `trabajador/`. Nada fuera de ella.
- **Control de versiones:** git, con un commit por vuelta (lo hace el relay).

## Autorreparación y documentación (obligatorio en todo el proyecto)

El sistema trabaja en bucle y debe **detectar, corregir y documentar solo** los errores y bugs que vaya generando:

- **Regresión en cada vuelta:** antes de reportar, el trabajador corre la suite completa de pruebas y guarda la salida en `evidencia/regresion/vuelta-NNN.txt`. Si algo que antes pasaba ahora falla, corregirlo es la prioridad número uno, por encima de cualquier tarea nueva.
- **Registro de bugs:** todo bug encontrado (por pruebas, por revisión del orquestador o por errores en consola) se registra en `BUGS.md` con ID, vuelta en que apareció, síntoma, causa raíz, corrección, vuelta en que se corrigió y la prueba de regresión que lo cubre.
- **Cada bug corregido deja una prueba** que falla sin la corrección y pasa con ella, para que no vuelva a aparecer.
- **Criterios que se rompen se reabren:** si un criterio ya aprobado deja de cumplirse, vuelve a `[ ]` en `PROGRESO.md` hasta repararse.
- **Errores en consola = bug:** cualquier error de JavaScript en consola durante las pruebas de navegador se registra y se corrige.
- **Cambio de estrategia:** si una corrección falla 3 veces, se replantea el enfoque con el *planner* y se documenta por qué.
- **Documentación viva:** `BITACORA.md` (qué se hizo cada vuelta), `BUGS.md` (bugs y correcciones), `docs/ARQUITECTURA.md` (cómo está construido) y `docs/DECISIONES.md` (decisiones técnicas importantes y su motivo).

---

## Hitos y criterios de aceptación

### M0 — Assets
- [ ] Sprites para 8 personajes, cada uno con al menos estas animaciones: reposo, caminar, saltar, agacharse, golpe, patada, especial, recibir golpe, caer y victoria.
- [ ] 4 fondos de escenario.
- [ ] Efectos de sonido: golpe, bloqueo, especial, KO y menú.
- [ ] Al menos 2 pistas de música (menú y pelea).
- [ ] `CREDITS.md` completo, con URL, autor y licencia de cada archivo.

### M1 — Motor
- [ ] El juego corre a 60 fps en el navegador.
- [ ] Hay un controlador de entrada para 2 jugadores en el mismo teclado, con teclas configurables.
- [ ] Los personajes pueden caminar, saltar, agacharse y voltear hacia el rival.
- [ ] La cámara y los límites del escenario funcionan.

### M2 — Combate
- [ ] El sistema distingue hitboxes (zonas de ataque) y hurtboxes (zonas que reciben daño).
- [ ] Hay golpes altos y bajos, bloqueo de pie y agachado.
- [ ] Existen daño, retroceso y aturdimiento breve.
- [ ] Hay combos de al menos 3 golpes encadenados.
- [ ] Existe una barra de vida y una barra de energía que se llena al pegar o recibir golpes.
- [ ] Cada personaje tiene de 1 a 2 movimientos especiales, activados con secuencia de teclas, y uno de ellos consume energía.
- [ ] Las peleas son al mejor de 3 rounds, con cronómetro de 99 segundos y pantallas de "Round 1", "Fight" y "KO".

### M3 — IA del rival
- [ ] La computadora controla al rival con 3 niveles de dificultad: fácil, normal y difícil.
- [ ] La IA camina, ataca, bloquea y usa especiales.
- [ ] En difícil, la IA reacciona a los ataques del jugador.

### M4 — Contenido y modos
- [ ] 8 personajes originales, cada uno con nombre, estilo de pelea, estadísticas distintas y una frase de victoria.
- [ ] 4 escenarios.
- [ ] Pantalla de título, menú principal, selección de personaje y selección de escenario.
- [ ] Modo **Arcade**: escalera de peleas contra la computadora hasta un jefe final, con pantalla de final.
- [ ] Modo **Versus** local entre 2 jugadores.
- [ ] Música y efectos de sonido integrados, con control de volumen.
- [ ] Pausa y menú de opciones (volumen, dificultad, controles).

### M5 — Pruebas y calidad
- [ ] Pruebas automáticas de la lógica (colisiones, daño, rounds, entrada de especiales) que pasan al 100%.
- [ ] Una prueba con Playwright que abre el juego, elige personajes, juega una pelea completa simulando teclas y termina sin errores en consola.
- [ ] Capturas de pantalla de cada pantalla principal del juego guardadas en `evidencia/`.
- [ ] El juego mantiene 60 fps estables en una pelea con efectos.
- [ ] `README.md` con instrucciones para correr el juego y los controles.
- [ ] `BUGS.md` sin bugs abiertos críticos o altos; cada bug corregido tiene su prueba de regresión.
- [ ] `docs/ARQUITECTURA.md` y `docs/DECISIONES.md` actualizados y coherentes con el código final.
- [ ] La última corrida de regresión (`evidencia/regresion/`) pasa al 100%.

---

## Definición de terminado (100%)

Todos los criterios de M0 a M5 están marcados con evidencia, y el orquestador escribe `<<FIN_100>>` acompañado de un reporte final.



## Vuelta 1 — ORQUESTADOR  ·  2026-12-16 05:46:39  ·  0m31s  ·  0%

HITO: M0
AVANCE: 0%
VEREDICTO: INICIO
CRITERIOS APROBADOS ESTA VUELTA: ninguno
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: SIN EVIDENCIA
BUGS ABIERTOS: ninguno

REVISIÓN:
- `trabajador/` está limpio: solo contiene `CLAUDE.md`, `SPEC.md`, `.gitignore` y `.claude/`. No hay plan, código, pruebas ni evidencia, así que todo parte de cero.
- El SPEC tiene **34 criterios**: M0 = 5, M1 = 4, M2 = 7, M3 = 3, M4 = 7, M5 = 8.
- El repositorio git tiene objetos de historial previo. Esta corrida se construye desde cero: no restaures código ni assets de commits anteriores. Sí puedes usar las lecciones sobre el equipo que ya están en tu `CLAUDE.md`.

INSTRUCCIÓN PARA EL TRABAJADOR:
Esta vuelta es solo de preparación y plan. **No programes todavía el juego ni generes assets.** Sigue este orden de prioridad:

1. **Lectura.** Usa el subagente *lector* para leer `SPEC.md` completo y extraer los criterios y las restricciones.

2. **Plan y progreso.** Usa el subagente *planner*.
   - Crea `PROGRESO.md` con los 34 criterios, en el orden del SPEC y con su texto íntegro: M0.1–M0.5, M1.1–M1.4, M2.1–M2.7, M3.1–M3.3, M4.1–M4.7 y M5.1–M5.8. Todos van en `[ ]`, con una columna o línea para la evidencia.
   - Crea `PLAN.md` por hitos y tareas. Cada tarea indica los criterios que cubre, los archivos que toca, sus dependencias, la prueba y la ruta de evidencia. Debe caber en unos 40 minutos, incluida la regresión, y cerrar al menos un criterio siempre que sea posible.
   - `PLAN.md` debe definir además estos puntos:
     - **a) Arquitectura.** Módulos ES, con la lógica de combate separada del render, del audio y del DOM para poder probarla en Node. Simulación con paso fijo de 60 Hz y azar con semilla, para que las pruebas sean deterministas.
     - **b) Sprites.** Formato de hoja y esquema de `manifest.json`: tamaño de cuadro, ancla en los pies, cuadros y duración por animación. Incluye los nombres exactos de las 10 animaciones obligatorias. Contempla desde ahora las poses que M2 necesitará: bloqueo de pie y agachado, golpe y patada agachados, y ataque aéreo.
     - **c) Personajes.** Tabla de los 8, originales: nombre, estilo de pelea, silueta y paleta distinguibles, estadísticas, de 1 a 2 especiales con su secuencia (al menos uno consume energía) y frase de victoria. Indica quién es el jefe final.
     - **d) Escenarios y audio.** Los 4 escenarios, los 5 efectos de sonido y las 2 pistas de música.
     - **e) Datos de combate.** Formato de hitboxes y hurtboxes por cuadro, daño, aturdimiento, retroceso, altura del golpe y cancelaciones para combos.
     - **f) Medición de fps.** Método para M1.1 y M5.4: duración, umbral y métricas (promedio y percentil de tiempo por cuadro).
     - **g) Riesgos** con su plan alternativo.

3. **Estructura del proyecto.** Usa el subagente *coder*.
   - Crea `package.json`, un servidor estático local sin dependencias pesadas y un `index.html` mínimo con un canvas y un módulo ES que cargue sin errores. Basta una pantalla provisional.
   - Crea las carpetas de código, assets, herramientas y pruebas que defina el plan.

4. **Playwright.** Déjalo funcionando dentro de `trabajador/`.
   - Haz como mucho un intento corto con npm. Si falla, usa Python en `.venv` local con `channel="chrome"`, como indica tu `CLAUDE.md`.
   - Escribe una prueba mínima que levante el servidor, abra `index.html`, compruebe que el canvas existe y **falle** ante `console.error`, excepciones de página o recursos que no cargan. Debe cerrar el servidor y el navegador al terminar.
   - Comprueba que la prueba sí detecta errores: provoca uno de forma controlada y guarda la salida de ese fallo esperado.

5. **Regresión.** Crea `npm run regresion`.
   - Debe correr las pruebas de Node y la de navegador, y guardar todo en `evidencia/regresion/vuelta-NNN.txt` sin sobrescribir corridas anteriores.
   - El archivo debe mostrar la fecha, el resultado de cada prueba, los totales y un veredicto final. El comando debe devolver un código de salida distinto de 0 si algo falla.
   - Incluye al menos una prueba de Node real, por ejemplo que `PROGRESO.md` contenga los 34 IDs sin duplicados.

6. **Documentación.** Crea `BITACORA.md`, `CREDITS.md` (tabla con archivo, URL o ruta de origen, autor y licencia), `BUGS.md` (con las columnas de tu `CLAUDE.md`), `docs/ARQUITECTURA.md` y `docs/DECISIONES.md`. Registra como primeras decisiones la vía de Playwright y el origen de los assets. Confirma que `.gitignore` excluye `.venv/`, `__pycache__/` y `node_modules/`.

Evidencia a entregar:
- `evidencia/regresion/vuelta-001.txt`: suite completa en verde.
- `evidencia/M0/playwright-minimo.png`: captura de `index.html` abierto.
- `evidencia/M0/playwright-detecta-error.txt`: salida del fallo provocado.

No marques ningún criterio como `[x]`. En la siguiente vuelta revisaré `PLAN.md` a fondo.

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 1 — TRABAJADOR  ·  2026-12-16 05:51:28  ·  4m49s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: Vuelta 1, preparación y plan: lectura del SPEC, plan, progreso, esqueleto, Playwright, regresión y documentación, sin programar el juego ni generar assets.
ESTADO: COMPLETADA

QUÉ HICE:
- **Plan y progreso:** `PROGRESO.md` tiene los 34 criterios, todos en `[ ]`. `PLAN.md` cubre los puntos a) a g), con los 8 personajes (jefe: Obsidiana) y 4 escenarios. La vuelta 2 del plan cierra M0.1–M0.5.
- **Ajustes míos al plan:** se bloquea manteniendo atrás (abajo + atrás si es agachado), sin tecla aparte. Obsidiana se puede elegir en Versus, pero no en Arcade.
- **Esqueleto:** `index.html` con canvas, módulo ES, servidor local sin dependencias y las carpetas del plan.
- **Playwright:** el único intento con npm falló con `ECONNRESET`. Funciona Playwright 1.66.0 para Python en `.venv/`, con el Chrome del sistema.
- **Detección de errores:** el fallo provocado (`console.error`, excepción y recurso 404) hace fallar la prueba. Una prueba permanente del detector cubre además las peticiones fallidas.
- **Regresión:** `npm run regresion` numera las corridas, no sobrescribe y devuelve un código distinto de 0 si algo falla.

SUBAGENTES USADOS:
- **lector:** leer el SPEC.
- **planner:** `PLAN.md`, `PROGRESO.md` y `docs/ARQUITECTURA.md`.
- **coder:** esqueleto, Playwright, regresión y documentos base. Trabajó en paralelo con el planner, sobre archivos distintos.

ARCHIVOS CREADOS O MODIFICADOS:
- `PLAN.md`, `PROGRESO.md`, `BITACORA.md`, `BUGS.md`, `CREDITS.md`
- `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`
- `package.json`, `index.html`, `.gitignore`, `src/main.js`
- `tools/servidor.js`, `tools/regresion.js`
- `tests/progreso.test.js`, `tests/servidor.test.js`, `tests/regresion.test.js`
- `tests/browser/helpers.py`, `tests/browser/test_smoke.py`
- Carpetas de `src/`, `assets/` y `evidencia/`

EVIDENCIA:
- `evidencia/regresion/vuelta-001.txt`: suite completa en verde, corrida al final de la vuelta.
- `evidencia/M0/playwright-minimo.png`: `index.html` abierto.
- `evidencia/M0/playwright-detecta-error.txt`: el fallo esperado.
- `evidencia/M0/regresion-intermedia.txt`: una corrida anterior de esta misma vuelta, también en verde. La moví ahí para que `vuelta-001.txt` fuera la final.

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): ninguno

REGRESIÓN: PASA — 9 de 9 pruebas (7 de Node y 2 de navegador), `evidencia/regresion/vuelta-001.txt`
BUGS NUEVOS: ninguno
BUGS CORREGIDOS: ninguno
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **Git no funciona en `trabajador/`:** `git status` responde `not a git repository`, porque `.git/` solo contiene `objects` (no hay `HEAD`). No lo toqué. Conviene comprobar que el commit de cada vuelta del relay se esté haciendo; si no, no hay historial para revertir.
- **Riesgo principal de la vuelta 2:** generar 8 personajes con 15 animaciones cada uno puede no caber en una vuelta. En ese caso cerraría 4 personajes, reportaría `PARCIAL` y completaría los otros 4 después; M0.1 no se daría por cumplido hasta tener los 8.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ (`BUGS.md` creado, sin bugs registrados)


## Vuelta 2 — ORQUESTADOR  ·  2026-12-16 05:52:25  ·  0m57s  ·  0%

HITO: M0
AVANCE: 0%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: ninguno
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno registrado. La falla de git se registra en esta vuelta (paso 0).

REVISIÓN:
- **Preparación, aprobada.** `PROGRESO.md` tiene los 34 criterios en `[ ]`. `vuelta-001.txt` muestra 9 de 9 pruebas en verde. `tools/regresion.js` no sobrescribe y exige más de 0 pruebas por suite. `playwright-detecta-error.txt` demuestra que se detectan el `console.error`, la excepción y el 404.
- **`PLAN.md`, aprobado con correcciones.** La arquitectura, el determinismo, los personajes, las pruebas y los riesgos están bien resueltos. Encontré estos defectos:
  1. **Cuadro de 80×96 demasiado estrecho.** Con el ancla en x=40 solo hay 40 px hacia adelante, pero la hitbox de ejemplo `[20,-70,30,14]` llega a 50 px: golpearía fuera del dibujo. Tampoco caben bien `caer`, la capa de Obsidiana ni Granito.
  2. **Ejemplo de `golpe` incoherente.** La animación suma 13 ticks (3+4+6) y el movimiento 14 (3+3+8). Además, `cajas` usa el índice 3 en una animación con cuadros 0 a 2.
  3. **Combo imposible según los datos.** La cadena es `golpe → golpe → patada`, pero `cancelaEn` no incluye `golpe`.
  4. **Vuelta 2 sobrecargada.** Los 8 personajes, los fondos, el audio y los créditos no caben en 40 minutos, según la corrida anterior. La divido en dos.
- **Git.** Tu aviso es correcto y en mi revisión tampoco encuentro `HEAD` en `.git/`. El relay solo inicializa el repositorio si `.git` no existe, así que sus commits pueden estar fallando sin aviso. El SPEC exige control de versiones, y la reparación es segura y local.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M0.2, M0.3 y M0.4**, y dejar el generador de sprites probado con 3 personajes. Los pasos 2 y 3 van en paralelo, con archivos que no se crucen.

**0. Reparar git (primero, pocos minutos).**
- Corre `git status` en `trabajador/`. Si sigue fallando, ejecuta `git init` ahí mismo. No borres `.git/` ni restaures nada del historial anterior.
- Verifica que `git status` funcione y que `.venv/` quede ignorado. No hagas commits: los hace el relay.
- Registra el caso en `BUGS.md` como BUG-001, severidad media, con su causa raíz (o "no determinada", si no puedes comprobarla). Agrega una prueba de Node que verifique que `trabajador/` es la raíz de un repositorio git válido.
- Guarda la salida en `evidencia/M0/git.txt`.

**1. Corregir `PLAN.md` y `docs/ARQUITECTURA.md` (antes de dibujar).**
- Cambia el cuadro a **128×112 con ancla en (64, 104)**, y actualiza el manifest y las pruebas previstas.
- Define la relación entre fases y animación: la duración total de ambas debe coincidir, y las cajas activas se indexan por cuadro (desde 0) o por tick, sin ambigüedad. Corrige el ejemplo de `golpe`.
- Incluye `golpe` en su propio `cancelaEn` y limita la cadena para que no sea infinita.
- Reparte los sprites en dos vueltas: 3 personajes ahora y 5 en la siguiente, junto con M0.5. Recorre la numeración de las vueltas posteriores.

**2. [Coder A] Sprites, primera parte (M0.1 parcial).**
- Escribe primero `tools/lib/png.js`, porque el coder B lo necesita. Después, `tools/gen-sprites.js`, con un archivo de definición por personaje para poder repartir los otros 5 en paralelo.
- Genera **brasa, tundra y granito**, con las 15 animaciones cada uno y `manifest.json`. Son complexiones muy distintas y validan el generador.
- Calidad mínima: contorno legible, sombreado de al menos 2 tonos, cara y accesorios visibles, y siluetas distinguibles sin color. Los golpes y patadas deben extenderse claramente hacia adelante, `agacharse` debe bajar la altura y `caer` debe terminar tendido.
- Crea `tests/sprites.test.js`: dimensiones de hoja, duraciones, cuadros no vacíos, cuadros diferentes dentro de cada animación, pies en la línea del ancla en las poses de suelo y ningún dibujo cortado por el borde del cuadro.

**3. [Coder B] Audio y fondos (M0.2, M0.3, M0.4).**
- **Audio:** los 5 efectos y las 2 pistas del plan. La música debe tener melodía, bajo y percusión, con carácter distinto en menú y pelea, y cerrar el bucle sin chasquido. Prueba: formato WAV válido, duración, que no haya silencio ni saturación, archivos distintos entre sí y continuidad en el punto de bucle.
- **Fondos:** los 4 escenarios del plan, de 960×360 y con suelo en y=320. Deben tener al menos 3 planos de profundidad, paletas distintas y una zona de pelea despejada que no compita con los personajes. Prueba: dimensiones, variedad de color y archivos distintos entre sí.

**4. Cierre (un solo coder).**
- Registra en `CREDITS.md` cada archivo generado, con ruta del script, autor y licencia CC0. Agrega `tests/creditos.test.js`, que falle si falta algún archivo de `assets/`.
- Revisa tú mismo las imágenes antes de reportar, y corrige lo que se vea roto.
- Corre la regresión completa.

Si el tiempo aprieta, la prioridad es: 0, 1, 3 y después 2. No empieces los otros 5 personajes.

Evidencia a entregar:
- `evidencia/M0/git.txt`
- `evidencia/M0/audio.txt`: pruebas de audio, con duración y nivel máximo por archivo.
- `evidencia/M0/fondos.txt` y `evidencia/M0/fondos.png`: los 4 fondos juntos, a tamaño legible.
- `evidencia/M0/sprites.txt` y una hoja ampliada por personaje: `evidencia/M0/sprites-brasa.png`, `sprites-tundra.png` y `sprites-granito.png`, con las animaciones rotuladas.
- `evidencia/M0/creditos.txt`
- `evidencia/regresion/vuelta-002.txt`

No marques ningún criterio como `[x]` hasta que yo lo apruebe por su ID.

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 2 — TRABAJADOR  ·  2026-12-16 05:59:09  ·  6m43s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: Vuelta 2: reparar git, corregir el plan, crear audio y fondos, generar 3 personajes, registrar créditos y correr la regresión.
ESTADO: COMPLETADA

QUÉ HICE:
- **Git (BUG-001):** `git init` en `trabajador/`, sin borrar `.git/`, sin restaurar historial y sin commits. `git status` funciona, `.venv/` queda ignorado y una prueba de Node lo verifica.
- **Plan:** cuadro de 128×112 con ancla (64,104). La duración de cada ataque coincide con su animación y la hitbox se activa por tick, con el ejemplo de `golpe` corregido. `golpe` puede cancelar en sí mismo una vez y la cadena tiene un máximo de 4. Los sprites quedan en dos vueltas y renumeré las siguientes.
- **Sprites:** brasa, tundra y granito con las 15 animaciones y `manifest.json`. Tras revisar las hojas, se alargaron el golpe de granito y la patada de tundra.
- **Audio:** 5 efectos y 2 pistas originales (menú de 22.9 s y pelea de 24.6 s).
- **Fondos:** mercado, puerto, templo y azotea, de 960×360 con suelo en y=320.
- **Créditos:** 15 archivos registrados, con una prueba que falla si falta alguno.

SUBAGENTES USADOS:
- **coder A:** sprites.
- **coder B:** audio y fondos, en paralelo con A.
- **tercer coder:** retoques, créditos y regresión.
- **Sin lector ni planner:** las correcciones del plan eran concretas y las hice yo.

ARCHIVOS CREADOS O MODIFICADOS:
- `tools/lib/` (`png.js`, `wav.js`, `lienzo.js`, `dibujo.js`, `poses.js`, `hoja-fondos.js`)
- `tools/gen-sprites.js`, `tools/gen-muestrario.js`, `tools/gen-audio.js`, `tools/gen-fondos.js`
- `tools/personajes/` (`brasa.js`, `tundra.js`, `granito.js`)
- `assets/sprites/`, `assets/audio/`, `assets/fondos/`
- `tests/` (`git`, `sprites`, `audio`, `fondos` y `creditos`, todos `.test.js`)
- `PLAN.md`, `PROGRESO.md` (rutas de evidencia), `BITACORA.md`, `BUGS.md`, `CREDITS.md`
- `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`

EVIDENCIA (en `evidencia/`):
- `M0/git.txt`: el fallo de antes, la reparación y la prueba en verde.
- `M0/audio.txt`: pruebas y tabla de duración y nivel por archivo.
- `M0/fondos.txt` y `M0/fondos.png`: pruebas y los 4 fondos juntos.
- `M0/sprites.txt`: pruebas y alcance de los ataques en píxeles.
- `M0/sprites-brasa.png`, `M0/sprites-tundra.png` y `M0/sprites-granito.png`: hojas rotuladas.
- `M0/creditos.txt`: fallo provocado y corrida final en verde.
- `regresion/vuelta-002.txt`: suite completa.

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M0.2, M0.3, M0.4

REGRESIÓN: PASA — 58 de 58 (56 de Node y 2 de navegador), `evidencia/regresion/vuelta-002.txt`
BUGS NUEVOS: BUG-001 (git), BUG-002 (rendijas blancas en los fondos, severidad baja)
BUGS CORREGIDOS: BUG-001 (`tests/git.test.js`), BUG-002 (prueba de huecos sin pintar en `tests/fondos.test.js`)
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **Audio sin escuchar:** solo está validado con mediciones (formato, nivel, duración y bucle). Eso no garantiza que suene bien.
- **Parecido entre personajes:** los tres comparten poses y se distinguen por proporciones, accesorios y color. La pose de `especial` (un orbe en la mano) es igual en todos; los efectos propios quedan para M2.6.
- **Detalles visuales:** `reposo` se mueve muy poco (1–2 px), y el último cuadro de `caer` se ve compacto, sobre todo en tundra.
- **M0.1 y M0.5:** M0.1 va 3 de 8. M0.5 está al día con lo generado, pero lo propongo cuando estén los 5 personajes restantes.
- **Créditos de assets descargados:** la prueba exige que el origen exista como archivo en disco. Si algún día se descarga un asset, habrá que ajustarla para aceptar una URL.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 3 — ORQUESTADOR  ·  2026-12-16 05:59:49  ·  0m39s  ·  9%

HITO: M0
AVANCE: 9%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M0.2, M0.3, M0.4
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno (BUG-001 y BUG-002 corregidos, con prueba)

REVISIÓN:
- **M0.2, aprobado.** Revisé `fondos.png`: los 4 escenarios son distintos, tienen profundidad, la zona de pelea queda despejada y los letreros son genéricos. Las pruebas confirman 960×360 y que no hay huecos.
- **M0.3 y M0.4, aprobados.** Están los 5 efectos y las 2 pistas, con formato, nivel y bucle comprobados en `audio.txt`. En `gen-audio.js` la música tiene melodía, bajo, armonía y percusión, con tempo y modo distintos en cada pista. Nadie la ha escuchado: anótalo como limitación conocida en `BITACORA.md`.
- **M0.1, 3 de 8.** Brasa, tundra y granito tienen las 15 animaciones, con contorno, sombreado y proporciones bien diferenciadas. Coincido con tus observaciones: `reposo` casi no se mueve, `especial` es igual en todos y tundra termina `caer` muy compacto.
- **M0.5, pendiente.** Los 15 archivos actuales están registrados. Lo reviso cuando estén los 8 personajes.
- **Plan.** Las correcciones de cuadro, fases por tick y cadena limitada son coherentes.
- **Regresión.** `vuelta-002.txt`: 58 de 58. Entre esa corrida y la anterior pasaron unos 7 minutos, así que hay margen para adelantar el núcleo de M1, que no depende de los sprites nuevos y destraba el siguiente hito.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M0.1 y M0.5**, y con ellos M0. Como segunda prioridad, adelantar el núcleo de movimiento de M1.

**0. Progreso.** Marca `[x]` en M0.2, M0.3 y M0.4, con sus rutas de evidencia.

**1. Mejoras comunes de sprites (primero, un solo coder).** Toca `tools/lib/poses.js` y `tools/personajes/{brasa,tundra,granito}.js`.
- `reposo`: respiración visible, con unos 3 o 4 px de movimiento en torso y brazos y los pies fijos.
- `especial`: permite una pose propia por personaje, con la misma cantidad de cuadros y las mismas duraciones. Brasa conserva el puño con orbe, tundra embiste con el hombro y granito golpea el suelo.
- `caer`: el último cuadro de tundra debe verse tendido y estirado.

**2. Los 5 personajes restantes (coders en paralelo, un archivo de definición por personaje).** Respeta la tabla del plan:
- **voltio:** delgado y alto, cresta. `especial`: patada extendida.
- **marea:** ligera, cinta larga. `especial`: giro.
- **lince:** encorvado, orejeras. `especial`: zarpazo.
- **ceiba:** pantalón ancho. `especial`: barrida baja.
- **obsidiana:** alto, capa y máscara. `especial`: proyección oscura. Debe imponer como jefe final.

Cada uno necesita su propia postura de guardia, además de proporciones, accesorios y paleta propios. Deben distinguirse solo por la silueta. No imites a ningún personaje comercial. Un solo coder regenera las hojas y `manifest.json` al final.

**3. Pruebas y créditos (un solo coder).**
- `tests/sprites.test.js` debe exigir los 8 IDs exactos, las 10 animaciones obligatorias y las 5 extra. Agrega una prueba de que las siluetas de `reposo` difieren entre personajes, sin considerar el color.
- Completa `CREDITS.md`. Ajusta `tests/creditos.test.js` para aceptar como origen un script existente o una URL `https://`.
- Revisa tú mismo las hojas y corrige lo que se vea roto antes de reportar.

**4. Núcleo de movimiento, T1.1 del plan.** Puede ir en paralelo con el paso 2, en un coder aparte. No toques `src/main.js`, el render ni la entrada.
- Archivos: `src/core/{constantes,rng,cajas,luchador,fisica,camara,pelea}.js`, `src/data/personajes.js` con los 8, `tests/movimiento.test.js` y `tests/camara.test.js`.
- Usa la interfaz acordada en el plan: `crearPelea` y `pasoPelea`, con entradas por bits y sin DOM.
- Pruebas: caminar en ambos sentidos según la velocidad de cada personaje, saltar y aterrizar, agacharse, voltear cuando el rival cruza, separación entre cuerpos, límites del escenario, cámara acotada, ambos luchadores siempre visibles y mismo resultado con la misma semilla y entradas.

Si el tiempo aprieta, la prioridad es: 1, 2, 3 y después 4. Si el paso 4 queda incompleto, no dejes pruebas en rojo y repórtalo. M1.3 y M1.4 no se aprueban todavía: faltará verlos funcionar en el navegador.

Evidencia a entregar:
- `evidencia/M0/sprites.txt`: pruebas con los 8 personajes.
- Las 8 hojas rotuladas, `evidencia/M0/sprites-<id>.png`, regeneradas.
- `evidencia/M0/muestrario.png`: los 8 lado a lado en `reposo`, `golpe` y `especial`, más una fila con las siluetas de `reposo` en un solo color.
- `evidencia/M0/creditos.txt`
- `evidencia/M1/movimiento.txt`, si terminas el paso 4.
- `evidencia/regresion/vuelta-003.txt`

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 3 — TRABAJADOR  ·  2026-12-16 06:07:45  ·  7m55s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: Vuelta 3: cerrar M0.1 y M0.5 (mejoras de sprites, 5 personajes, pruebas y créditos) y adelantar el núcleo de movimiento de M1.
ESTADO: COMPLETADA

QUÉ HICE:
- **Progreso:** marqué M0.2, M0.3 y M0.4 como `[x]` y anoté en `BITACORA.md` que nadie ha escuchado el audio.
- **Mejoras comunes:** `reposo` ahora respira con los pies fijos, cada personaje puede tener guardia y especial propios, y tundra termina `caer` tendido.
- **Especiales de los 3 primeros:** brasa conserva el orbe, tundra embiste con el hombro y granito golpea el suelo.
- **5 personajes nuevos:** voltio, marea, lince, ceiba y obsidiana, con guardia, silueta, accesorios y especial propios. Ya son 8.
- **Pruebas y créditos:** la prueba de sprites exige los 8 IDs y las 15 animaciones. La diferencia mínima entre siluetas de `reposo` es 0.367 (tundra y lince), con umbral 0.2. `CREDITS.md` tiene los 20 archivos.
- **Núcleo de movimiento (T1.1):** completo, con 18 pruebas. No toqué `src/main.js`, el render ni la entrada.

SUBAGENTES USADOS:
- **1 coder:** mejoras comunes de sprites.
- **3 coders en paralelo:** voltio y marea; lince y ceiba; obsidiana.
- **1 coder en paralelo:** núcleo de movimiento.
- **1 coder al final:** integración, pruebas, créditos y regresión.

ARCHIVOS CREADOS O MODIFICADOS:
- `tools/personajes/` (8 definiciones y `LEEME.md`)
- `tools/gen-sprites.js`, `tools/gen-muestrario.js`, `tools/lib/poses.js`, `tools/lib/dibujo.js`
- `assets/sprites/` (8 hojas y `manifest.json`)
- `src/core/` (7 módulos), `src/data/personajes.js`
- `tests/sprites.test.js`, `tests/creditos.test.js`, `tests/movimiento.test.js`, `tests/camara.test.js`
- `CREDITS.md`, `BUGS.md`, `BITACORA.md`, `PROGRESO.md`, `docs/ARQUITECTURA.md`

EVIDENCIA (en `evidencia/`):
- `M0/sprites.txt`: pruebas con los 8, diferencias entre siluetas y alcance de ataques.
- `M0/sprites-<id>.png`: las 8 hojas rotuladas.
- `M0/muestrario.png`: los 8 en `reposo`, `golpe`, `especial` y silueta.
- `M0/creditos.txt`
- `M1/movimiento.txt`
- `regresion/vuelta-003.txt`

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M0.1, M0.5

REGRESIÓN: PASA — 110 de 110 pruebas (108 de Node y 2 de navegador), `evidencia/regresion/vuelta-003.txt`
BUGS NUEVOS: BUG-003 (las patadas de lince apenas sobresalían de sus garras), BUG-004 (parpadeo del pantalón de ceiba a ras de suelo)
BUGS CORREGIDOS: BUG-003 y BUG-004, con sus pruebas en `tests/sprites.test.js`
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **M0.5 y la columna de URL:** todos los assets son propios, así que el origen es la ruta del script que los genera, no una URL.
- **Prueba de pies fijos:** compara solo las dos filas de la suela (102 y 103). Más arriba, el pantalón de marea se mueve al respirar aunque los pies estén quietos.
- **Obsidiana:** en el último cuadro de `caer`, la capa forma un arco sobre el cuerpo que se ve algo raro. Se distingue que está tendido.
- **Para M2:** los tamaños de cuerpo en `src/data/personajes.js` son estimados y falta contrastarlos con los sprites.
- **M1.3 y M1.4:** solo está el núcleo, comprobado en Node; falta verlo en el navegador.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 4 — ORQUESTADOR  ·  2026-12-16 06:08:29  ·  0m43s  ·  15%

HITO: M1
AVANCE: 15%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M0.1, M0.5
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno (BUG-001 a BUG-004 corregidos, con prueba)

REVISIÓN:
- **M0.1, aprobado.** Revisé `muestrario.png` y las 5 hojas nuevas. Los 8 personajes tienen las 10 animaciones obligatorias y las 5 extra, con siluetas, guardias y especiales propios. Las pruebas cubren dimensiones, cuadros, apoyo de pies y alcance.
- **M0.5, aprobado.** `CREDITS.md` registra los 20 archivos de `assets/`, con autor y licencia CC0. Al ser originales, la ruta del script es un origen válido.
- **M0 queda cerrado**, sin bugs abiertos.
- **Núcleo de M1.** Leí `pelea.js`, `luchador.js`, `fisica.js`, `camara.js` y `constantes.js`. La simulación es pura, resuelve bien límites, separación, volteo y distancia máxima, y tiene 18 pruebas. M1.3 y M1.4 siguen pendientes hasta verlos en el navegador.
- **Detalle visual.** Confirmo lo de Obsidiana: en el último cuadro de `caer`, la capa forma un arco separado del cuerpo. Se corrige en esta vuelta, junto con los tamaños de cuerpo.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M1 completo (M1.1 a M1.4)**, con una escena jugable de movimiento para 2 jugadores en el navegador. Todavía sin combate.

**0. Progreso.** Marca `[x]` en M0.1 y M0.5, con sus rutas de evidencia.

**1. Bucle, render y escena (prioridad 1).** Archivos: `src/main.js`, `src/core/bucle.js` y `src/render/{cargador,sprites,escenario}.js`.
- Resolución lógica de 640×360, escalada sin suavizado y con la proporción conservada al cambiar el tamaño de la ventana.
- Paso fijo de 60 Hz con acumulador y máximo de 5 pasos por cuadro. Al volver de una pestaña oculta no debe haber un salto de simulación.
- Carga los 8 sprites y los 4 fondos. Si un asset falla, muestra un mensaje claro en pantalla.
- Dibuja el fondo según la cámara, los sprites desde su ancla, espejados según `mira`, y una sombra en el suelo.
- `main.js` pasa a `crearPelea` las duraciones del manifest. Agrega una prueba de que coinciden con las de `constantes.js`.
- Para probar, acepta `?p1=<id>&p2=<id>&escenario=<id>`. Un valor inválido usa el predeterminado, sin errores.
- `?prueba=1` expone `window.__rudos` en modo de solo lectura, como dice el plan.

**2. Entrada configurable (prioridad 1, en paralelo).** Archivos: `src/input/teclado.js` y `src/data/controles.js`.
- Usa `event.code`. Predeterminado: P1 con WASD + F/G; P2 con flechas + K/L, y teclado numérico como alternativa.
- Permite reasignar cada acción, rechaza teclas duplicadas entre ambos jugadores, guarda en `localStorage`, restaura los valores predeterminados y tolera datos guardados corruptos.
- Libera todas las teclas al perder el foco y evita que las teclas del juego desplacen la página.
- La pantalla para reasignar se hará en M4.7. Aquí debe quedar lista la función que usará.

**3. Ajustes de datos y arte (prioridad 2).**
- Contrasta `cuerpo.ancho`, `alto` y `altoAgachado` de los 8 personajes con sus sprites de `reposo` y `agacharse`. Corrige los estimados y agrega una prueba con tolerancia. No cuentes cintas, capas, colas ni crestas como cuerpo.
- Corrige la capa de Obsidiana en el último cuadro de `caer`, sin alterar el resto de su hoja.

**4. Pruebas de navegador, con teclas reales.** Todas deben fallar ante errores de consola.
- `test_movimiento.py`: los dos jugadores caminan, saltan y se agachan **al mismo tiempo**; ambos voltean al cruzarse; se respetan los límites en ambos extremos y la cámara llega a 0 y a 320.
- `test_controles.py`: reasignar una tecla hace que la nueva funcione y la anterior deje de hacerlo. El cambio persiste al recargar. Perder el foco no deja teclas pegadas.
- `test_fps.py`: mide con el método y los umbrales de la sección 6 del plan, con ambos jugadores moviéndose. Guarda los valores reales. Si no alcanza el umbral, no lo relajes: busca la causa y repórtala.

Evidencia a entregar:
- `evidencia/M1/fps.txt`: promedio, p50, p95, p99, cuadros de más de 25 ms, ticks simulados, y si se midió con ventana visible o sin ella.
- `evidencia/M1/controles.txt` y `evidencia/M1/movimiento.txt`: pruebas de Node y de navegador.
- Capturas en `evidencia/M1/`: `pelea-m1.png`, `salto-agachado.png`, `volteo.png`, `camara-izquierda.png` y `camara-derecha.png`. Usa personajes y escenarios distintos entre capturas.
- `evidencia/M0/sprites-obsidiana.png`, regenerada.
- `evidencia/regresion/vuelta-004.txt`

Actualiza `docs/ARQUITECTURA.md` con los módulos que ya existen. No marques M1 como aprobado hasta que yo lo confirme.

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 4 — TRABAJADOR  ·  2026-12-16 06:15:36  ·  7m07s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: Vuelta 4: cerrar M1 (M1.1 a M1.4) con una escena jugable de movimiento para 2 jugadores en el navegador, sin combate.
ESTADO: COMPLETADA

QUÉ HICE:
- **Progreso:** M0.1 y M0.5 quedan en `[x]`.
- **Bucle y escena:** paso fijo de 60 Hz (máximo 5 pasos por cuadro y sin salto al volver de una pestaña oculta), 640×360 escalado, fondo con cámara, sprites espejados y sombras. Hay mensaje en pantalla si falla un asset, parámetros `?p1&p2&escenario` y `?prueba=1` de solo lectura.
- **Teclado:** P1 con WASD + F/G; P2 con flechas + K/L o teclado numérico. Se puede reasignar, rechaza duplicados, persiste, tolera datos corruptos y libera las teclas al perder el foco.
- **Medidas de cuerpo:** ajustadas a los sprites en los 8 personajes, con prueba de tolerancia.
- **Obsidiana:** la capa queda plana bajo el cuerpo en el último cuadro de `caer`. El resto de su hoja no cambió.
- **Pruebas de navegador:** movimiento, controles y fps, con teclas reales.

SUBAGENTES USADOS:
- **3 coders en paralelo:** bucle y render; teclado; medidas de cuerpo y capa.
- **1 coder:** pruebas de navegador.

ARCHIVOS CREADOS O MODIFICADOS:
- `index.html`, `src/main.js`, `src/core/bucle.js`
- `src/render/` (`cargador.js`, `sprites.js`, `escenario.js`)
- `src/input/teclado.js`, `src/data/controles.js`, `src/data/personajes.js`
- `tools/personajes/obsidiana.js`, `assets/sprites/obsidiana.png`
- `tests/` (`bucle`, `duraciones`, `teclado`, `cuerpos`, `capa`, `indicador`, todos `.test.js`)
- `tests/browser/` (`test_movimiento.py`, `test_controles.py`, `test_fps.py`, `helpers.py`)
- `PROGRESO.md`, `BITACORA.md`, `BUGS.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`

EVIDENCIA (en `evidencia/`):
- `M1/fps.txt`: medido en Chrome sin ventana visible (headless), a 1280×720, voltio contra lince.

| Medida | Valor | Umbral |
|---|---|---|
| fps promedio | 60.02 | ≥ 58 |
| p50 / p95 / p99 por cuadro | 16.70 / 17.00 / 17.10 ms | p95 ≤ 20 ms |
| Cuadro máximo | 17.30 ms | — |
| Cuadros de más de 25 ms | 0 | — |
| Ticks simulados | 600 en 10013.5 ms | 600 ± 6 por 10 s |

- `M1/movimiento.txt` y `M1/controles.txt`: pruebas de Node y de navegador.
- `M1/pelea-m1.png`, `salto-agachado.png`, `volteo.png`, `camara-izquierda.png` y `camara-derecha.png`.
- `M1/capa-obsidiana.txt`: la prueba de la capa falla con la hoja anterior y pasa con la nueva.
- `M0/sprites-obsidiana.png`: regenerada.
- `regresion/vuelta-004.txt`: suite completa.

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M1.1, M1.2, M1.3, M1.4

REGRESIÓN: PASA — 159 de 159 pruebas (148 de Node y 11 de navegador), `evidencia/regresion/vuelta-004.txt`
BUGS NUEVOS: BUG-005 (medidas de cuerpo desalineadas), BUG-006 (capa de Obsidiana en arco), BUG-007 (indicador P1/P2 muy alto al agacharse)
BUGS CORREGIDOS: BUG-005 (`tests/cuerpos.test.js`), BUG-006 (`tests/capa.test.js`), BUG-007 (`tests/indicador.test.js`)
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **fps sin ventana visible:** la cifra no prueba cómo se ve en un monitor real. M5.4 tendrá que medirse de nuevo con combate y efectos.
- **Controles:** la pantalla para reasignar llega en M4.7, así que la prueba llama a la función desde la página. En headless abrir otra pestaña no quita el foco, por lo que la prueba dispara el evento `blur` a mano.
- **Contacto entre luchadores:** en las esquinas los sprites se enciman un poco (se ve en las capturas de cámara). Conviene revisarlo en M2 junto con las cajas.
- **Ancho de cuerpo:** incluye la separación de las piernas, así que ceiba y obsidiana (60) quedan más anchos que tundra (52), que es el pesado. Puede afectar el alcance en combate.
- **Obsidiana:** el cuadro anterior al último de `caer` conserva un arco pequeño de capa.
- **Capturas:** con 10 puestos y 8 personajes, lince y obsidiana se repiten en las dos de cámara, y el mercado sale en dos capturas.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 5 — ORQUESTADOR  ·  2026-12-16 06:16:25  ·  0m48s  ·  30%

HITO: M2
AVANCE: 30%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M1.1, M1.2, M1.3, M1.4
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno (BUG-001 a BUG-007 corregidos, con prueba)

REVISIÓN:
- **M1.1, aprobado.** `fps.txt`: 60.02 fps, p95 de 17.0 ms, ningún cuadro de más de 25 ms y 600 ticks en 10 s. Es una medición headless, sin combate; M5.4 exigirá otra con efectos y ventana visible.
- **M1.2, aprobado.** `teclado.js` reasigna, rechaza duplicados, guarda y restaura. La prueba de navegador confirma con teclas reales que la tecla nueva funciona y la anterior no, incluso tras recargar. La pantalla de opciones queda para M4.7.
- **M1.3, aprobado.** Las pruebas y las capturas muestran a ambos jugadores caminando, saltando, agachándose y volteando al cruzarse.
- **M1.4, aprobado.** La cámara llega a 0 y a 320, y los límites resisten el empuje continuo.
- **M1 queda cerrado.**
- **Anchos de cuerpo:** consérvalos. El roce de manos al contacto es normal, y reducirlos encimaría más los sprites.
- **Riesgo para M2:** lince mide 66 px de alto y, en su hoja, el puño de granito se ve cerca de esa altura. Si la hitbox sigue al dibujo, podría pasar por encima de lince de pie. Pido una prueba de todos contra todos.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M2.1, M2.2, M2.3, M2.4, M2.5 y M2.7**. Los especiales (M2.6) van en la siguiente vuelta.

**0. Progreso e interfaz.** Marca `[x]` de M1.1 a M1.4, con su evidencia. Antes de repartir el trabajo, fija en `docs/ARQUITECTURA.md` los campos nuevos del estado y los eventos que compartirán los dos coders.

**1. [Coder A] Combate (prioridad 1).** Archivos: `src/core/combate.js`, `src/data/movimientos.js`, ajustes en `luchador.js`, `cajas.js` y `pelea.js`, y `tests/combate.test.js`.
- **Ataques:** golpe y patada de pie, agachado y aéreo. Sigue la sección 5 del plan: fases por tick, hitbox solo en los ticks activos y un solo impacto por ataque.
- **Alcance:** las hitboxes deben coincidir con el dibujo. Prueba los 8×8 cruces: el golpe y la patada de pie conectan con cualquier rival de pie a distancia de contacto, y los ataques agachados también.
- **Bloqueo:** mantener atrás, de pie o agachado, con su animación. El de pie detiene altos y medios; el agachado, bajos y medios. No se bloquea en el aire, al atacar ni aturdido.
- **Reacción:** daño con fuerza y defensa, retroceso, y aturdimiento distinto al recibir y al bloquear. Con el rival contra la pared, el retroceso pasa al atacante.
- **Simultaneidad:** si ambos conectan en el mismo tick, los dos reciben daño. El orden de los jugadores no debe dar ventaja; pruébalo intercambiándolos.
- **Combos:** cadena de al menos 3 golpes que el rival no pueda bloquear a mitad, contador de combo, daño escalado y máximo de 4 golpes.
- **Energía:** sube al pegar y al recibir, con tope de 100.

**2. [Coder B] Rounds y HUD (prioridad 1, en paralelo).** Archivos: `src/core/round.js`, `src/render/hud.js`, `src/ui/escenas/pelea.js`, `tests/round.test.js` y `tests/browser/test_hud.py`.
- **Rounds:** gana quien llegue a 2. Entre rounds se restablecen vida y posiciones, y se conserva la energía.
- **Cronómetro:** 99 segundos, que solo corren durante la pelea activa. Al llegar a 0 gana quien tenga mayor porcentaje de vida.
- **Empates:** un doble KO, o igualdad al acabarse el tiempo, suma un round a ambos. Si los dos llegan a 2, el combate termina en empate. Así nunca hay más de 3 rounds. Documéntalo en `docs/DECISIONES.md`.
- **Secuencia:** "Round N", "Fight", pelea, "KO" (o "Tiempo") y resultado con pose de victoria. Durante los anuncios no se aceptan ataques ni movimiento.
- **HUD:** nombres, barras de vida y energía, cronómetro, rounds ganados y contador de combo. Debe ser legible sobre los 4 fondos.
- Al terminar el combate, muestra al ganador y permite reiniciar con la tecla de inicio. Es provisional hasta M4.

**3. Integración (un solo coder).**
- Agrega `?cajas=1` para dibujar hitboxes y hurtboxes con colores distintos.
- Extiende la prueba de determinismo para cubrir combate y rounds.
- Prueba de navegador con teclas reales: P1 encadena un combo de 3, baja la vida y sube la energía de ambos; P2 bloquea de pie y agachado; P1 gana un combate completo por 2 rounds. Sin errores de consola y sin alterar la vida desde la prueba.

Si el tiempo aprieta, deja terminados primero el combate y los rounds en Node, y después el HUD y las pruebas de navegador.

Evidencia a entregar:
- `evidencia/M2/combate.txt`: pruebas de cajas, alturas, bloqueo, daño, retroceso, aturdimiento, combos, energía y matriz 8×8.
- `evidencia/M2/rounds.txt`
- `evidencia/M2/combate-navegador.txt`
- Capturas en `evidencia/M2/`: `cajas.png`, `combo.png`, `bloqueo-pie.png`, `bloqueo-agachado.png`, `round1.png`, `fight.png`, `ko.png`, `hud.png` y `victoria.png`.
- `evidencia/regresion/vuelta-005.txt`

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 5 — TRABAJADOR  ·  2026-12-16 06:37:09  ·  20m43s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: Vuelta 5: cerrar M2.1 a M2.5 y M2.7 (combate, rounds y HUD), sin especiales.
ESTADO: COMPLETADA

QUÉ HICE:
- **Progreso e interfaz:** M1.1 a M1.4 quedan en `[x]`. Antes de repartir fijé los campos de estado y los eventos en la sección 6 de `docs/ARQUITECTURA.md`.
- **Combate:** golpe y patada de pie, agachado y aéreo, con bloqueo de pie y agachado, daño, retroceso, aturdimiento, combos de hasta 4 y energía. La matriz 8×8 conecta en todas las celdas.
- **Rounds:** mejor de 3, cronómetro de 99 s, "Round N", "Fight", "KO" o "Tiempo", pose de victoria y reinicio con la tecla de inicio. Nunca hay un cuarto round.
- **HUD:** nombres, vida, energía, cronómetro, rounds ganados y contador de combo.
- **Integración:** `?cajas=1`, determinismo con combate y rounds (30000 ticks) y prueba de navegador con teclas reales, sin tocar la vida desde la prueba. Cubre combo de 3, ambos bloqueos y un combate ganado 2-0 con reinicio; pasó 3 veces seguidas.

SUBAGENTES USADOS:
- **coder A (combate) y coder B (rounds y HUD):** en paralelo.
- **tercer coder:** integración, pruebas de navegador, capturas y regresión.

ARCHIVOS CREADOS O MODIFICADOS:
- `src/core/` (`combate.js`, `round.js`, `constantes.js`, `luchador.js`, `cajas.js`, `pelea.js`, `fisica.js`)
- `src/data/movimientos.js`, `src/main.js`, `src/ui/escenas/pelea.js`
- `src/render/` (`hud.js`, `cajas-depuracion.js`, `sprites.js`)
- `tests/` (`combate`, `round`, `determinismo`, `indicador`, todos `.test.js`)
- `tests/browser/` (`test_combate.py`, `test_hud.py`, `test_controles.py`, `helpers.py`)
- `PROGRESO.md`, `BITACORA.md`, `BUGS.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`

EVIDENCIA (en `evidencia/`):
- `M2/combate.txt`: cajas, alturas, bloqueo, daño, combos, energía, matriz 8×8 y determinismo.
- `M2/rounds.txt`
- `M2/combate-navegador.txt`: combate y HUD con teclas reales.
- `M2/`: `cajas.png`, `combo.png`, `bloqueo-pie.png`, `bloqueo-agachado.png`, `round1.png`, `fight.png`, `ko.png`, `hud.png` y `victoria.png`.
- `regresion/vuelta-005.txt`: suite completa.

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M2.1, M2.2, M2.3, M2.4, M2.5, M2.7

REGRESIÓN: PASA — 201 de 201 pruebas (185 de Node y 16 de navegador), `evidencia/regresion/vuelta-005.txt`
BUGS NUEVOS: BUG-008 (cajas de empuje solapadas al golpear a un agachado), BUG-009 (rótulo P1/P2 flotando al atacar o bloquear agachado), BUG-010 (rótulo flotando sobre un derribado)
BUGS CORREGIDOS: BUG-008 (`tests/combate.test.js`), BUG-009 y BUG-010 (`tests/indicador.test.js`)
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **Cambios de frames frente al plan:** el aturdimiento del golpe queda en 14, porque con 18 había combo infinito. La ventana de cancelación es de 5 ticks tras la fase activa. Los golpes de pie son altos, así que el bloqueo agachado no los detiene. Está en D-008.
- **Postura de bloqueo:** solo aparece si hay un ataque rival a 140 px o menos; sin amenaza, mantener atrás es caminar.
- **Sin probar:** en la cadena de golpe de pie a patada agachada, si se pulsa en el último tick de la ventana, el rival quizá pueda bloquearla. La cadena golpe, golpe, patada sí está probada como imposible de bloquear en los 64 cruces.
- **"Tiempo":** el fin por cronómetro solo está probado en Node, no en el navegador.
- **Energía:** sube pero todavía no se gasta; eso llega con los especiales (M2.6).

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 6 — ORQUESTADOR  ·  2026-12-16 06:38:09  ·  0m59s  ·  51%

HITO: M2
AVANCE: 51%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M2.1, M2.2, M2.3, M2.4, M2.5, M2.7
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno (BUG-001 a BUG-010 corregidos, con prueba)

REVISIÓN:
- **M2.1, aprobado.** `combate.js` separa hitbox y hurtbox. `cajas.png` muestra que la hitbox sigue al dibujo, y la matriz 8×8 conecta en todas las celdas. Queda descartado el riesgo con lince.
- **M2.2, aprobado.** Las alturas y los dos bloqueos están en el código, en las pruebas y en las capturas con teclas reales.
- **M2.3, aprobado.** Daño con fuerza y defensa, retroceso que pasa al atacante en la pared, y aturdimientos distintos al recibir y al bloquear.
- **M2.4, aprobado.** La cadena de 3 es imposible de bloquear en los 64 cruces, con tope de 4 y sin combos infinitos. `combo.png` lo muestra en pantalla.
- **M2.5, aprobado.** Ambas barras funcionan y la energía sube al pegar y al recibir.
- **M2.7, aprobado.** El cronómetro es de 99 s y nunca hay un cuarto round. Que el final por tiempo solo esté probado en Node es suficiente por ahora.
- **Patada agachada en el último tick:** acepto que el rival pueda bloquearla. Basta documentarlo en `docs/DECISIONES.md`.
- **Balance:** en `ko.png` un rival inmóvil cae en unos 4 segundos. Lo mediremos con la IA antes de tocar el daño.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M2.6**, y con él M2. Después, cerrar **M3.1, M3.2 y M3.3**. La IA depende de los especiales, así que intégrala cuando las pruebas de M2.6 estén en verde.

**0. Progreso.** Marca `[x]` en los 6 criterios aprobados, con su evidencia.

**1. Especiales, M2.6 (prioridad 1).** Archivos: `src/core/{comandos,proyectil}.js`, `src/data/movimientos.js`, `src/render/efectos.js`, los enganches necesarios en el core y `tests/comandos.test.js`.
- **Secuencias:** las de `src/data/personajes.js`, relativas a hacia dónde mira el luchador. Acepta diagonales y teclas traslapadas, como las pulsa una persona. `↓↓` exige soltar y volver a pulsar. Si la ventana de 15 ticks resulta estrecha, amplíala y documéntalo.
- **Prioridad:** gana la secuencia más larga. Sin energía suficiente sale el ataque normal y no se descuenta nada.
- **Comportamientos:** los 15 especiales deben corresponder a su nombre y pose (proyectil, embestida, onda baja, barrida, salto, área). Dentro de un personaje, los dos deben diferenciarse en efecto visual y en función. El que cuesta energía debe valer más.
- **Proyectiles:** máximo uno por jugador, se anulan al chocar entre sí, desaparecen al salir de pantalla o al cambiar de round y pueden bloquearse.
- **Combate:** los especiales pueden rematar una cadena. Bloqueados hacen 15 % de daño, sin llegar a causar KO. Conserva la simetría entre jugadores, el tope de combo y el determinismo.
- **Pruebas en Node:** los 15 especiales, mirando a ambos lados; secuencia incompleta, tardía o en otro orden; costo, falta de energía, proyectiles y ausencia de combos infinitos.
- **Prueba de navegador, con teclas reales:** un proyectil, un especial cuerpo a cuerpo y uno con costo, después de juntar la energía peleando.

**2. IA, M3 (prioridad 2).** Archivos: `src/core/ia.js`, `tests/ia.test.js` y `tests/browser/test_ia.py`. Un coder puede preparar en paralelo el movimiento, el ataque y el bloqueo, sin tocar los archivos del paso 1.
- La IA solo produce bits de entrada, igual que un jugador, y usa los especiales con su secuencia. Se basa en el estado visible de la pelea, nunca en las teclas del rival, y toma el azar del generador con semilla.
- **Niveles:** fácil, normal y difícil, con distinto tiempo de reacción, agresividad, frecuencia de bloqueo, combos y uso de especiales.
- **Difícil reacciona:** bloquea a la altura correcta, responde a los saltos, evita o bloquea proyectiles y castiga los ataques fallados. Un golpe con 3 ticks de arranque puede ser demasiado rápido para reaccionar; no lo disimules leyendo entradas.
- Agrega `?ia=facil|normal|dificil` para que la computadora controle a P2. Un modo aparte debe permitir IA contra IA.
- **Pruebas con varias semillas y personajes:**
  - Cada nivel camina, ataca, bloquea y usa especiales.
  - La reacción en difícil es causal: compara la misma situación con y sin ataque del jugador.
  - Difícil vence a fácil en al menos el 70 % de 40 combates o más, alternando lados y personajes.
  - La IA nunca se queda inmóvil ni atascada en una esquina.
- **Prueba de navegador:** un combate con P2 controlado por la IA, sin errores de consola.

**3. Balance (prioridad 3).** Mide la duración de los rounds de IA normal contra normal. Si la mediana no está entre 15 y 60 segundos, ajusta el daño con un solo factor global y repite las pruebas de combate.

Si el tiempo aprieta, entrega M2.6 completo y la IA en `PARCIAL`, sin pruebas en rojo.

Evidencia a entregar:
- `evidencia/M2/especiales.txt`: tabla de los 15 especiales con secuencia, tipo, costo y daño, más las pruebas de Node y de navegador.
- `evidencia/M2/especiales.png`: los 15 en acción, rotulados, en una sola hoja.
- `evidencia/M2/especial-navegador.png`
- `evidencia/M3/ia.txt`: acciones por nivel, tasas de reacción con y sin ataque, resultados entre niveles y duración de los rounds.
- `evidencia/M3/ia-navegador.txt` y `evidencia/M3/ia.png`
- `evidencia/regresion/vuelta-006.txt`

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 6 — TRABAJADOR  ·  2026-12-16 06:56:11  ·  18m02s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: Vuelta 6: cerrar M2.6 (especiales) y después M3.1 a M3.3 (IA), y revisar el balance.
ESTADO: COMPLETADA

QUÉ HICE:
- **Progreso:** los 6 criterios aprobados quedan en `[x]`.
- **Especiales:** los 15 salen con su secuencia mirando a ambos lados (proyectil, embestida, onda, barrida, salto y área), con proyectiles, costo de energía y 15 % de daño sin KO si se bloquean.
- **Ventanas más amplias:** 18 ticks entre la primera y la última dirección y 10 hasta el botón (el plan decía 15 y 4). Con ventanas cortas fallaba una pulsación normal. Está en D-010.
- **IA:** tres niveles que solo emiten bits y usan los especiales con su secuencia. Una prueba comprueba que no depende de las teclas del rival.
- **Modos:** `?ia=<nivel>` controla a P2; con `?ia1=<nivel>` además, pelean IA contra IA.
- **Balance:** no cambié el daño. La mediana de un round normal contra normal es de 19.9 s (fácil 37.7 s, difícil 26.2 s).

SUBAGENTES USADOS:
- **coder A (especiales) y coder B (IA):** en paralelo.
- **tercer coder:** integración, pruebas de navegador, balance y regresión.

ARCHIVOS CREADOS O MODIFICADOS:
- `src/core/` (`comandos.js`, `proyectil.js`, `ia.js`, `combate.js`, `pelea.js`, `round.js`, `luchador.js`, `cajas.js`, `constantes.js`)
- `src/data/movimientos.js`, `src/main.js`, `src/ui/escenas/pelea.js`
- `src/render/` (`efectos.js`, `escenario.js`, `cajas-depuracion.js`)
- `tests/comandos.test.js`, `tests/ia.test.js`
- `tests/browser/test_especiales.py`, `tests/browser/test_ia.py`, `tools/hoja-especiales.py`
- `PROGRESO.md`, `BITACORA.md`, `BUGS.md`, `PLAN.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`

EVIDENCIA (en `evidencia/`):
- `M2/especiales.txt`: tabla de los 15 y pruebas de Node y navegador.
- `M2/especiales.png`: los 15 en acción, rotulados.
- `M2/especial-navegador.png`
- `M3/ia.txt`, `M3/ia-navegador.txt` y `M3/ia.png`
- `regresion/vuelta-006.txt`

Cifras principales de la IA (difícil frente a fácil y normal en 48 combates: 48 y 44 victorias):

| Medida | Fácil | Normal | Difícil |
|---|---|---|---|
| Guardia correcta ante patada de pie, con ataque (sin ataque) | 7.5 % (19 %) | 12.5 % (18.5 %) | 84.5 % (37 %) |
| Golpeada por un proyectil | 90.5 % | 50.5 % | 17 % |
| Golpea tras una patada fallada del rival (con el rival quieto) | 8 % (8 %) | 29 % (29 %) | 68.5 % (23.5 %) |
| Bloqueos en 8 ensayos | 2 | 10 | 69 |

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M2.6, M3.1, M3.2, M3.3

REGRESIÓN: PASA — 239 de 239 pruebas (218 de Node y 21 de navegador), `evidencia/regresion/vuelta-006.txt`
BUGS NUEVOS: BUG-011 (asimetría entre jugadores por redondeo), BUG-012 (derribo con estado incoherente), BUG-013 (la IA difícil recibía más golpes en salto que la fácil)
BUGS CORREGIDOS: BUG-011 y BUG-012 (`tests/comandos.test.js`), BUG-013 (`tests/ia.test.js`)
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **Fácil y normal no reaccionan a las patadas:** su retraso (30 y 15 ticks) es mayor que el arranque. Solo las paran si ya venían retrocediendo.
- **Repetición de especiales:** en la prueba de navegador, Tundra con IA difícil usó sobre todo Embestida Glaciar, que no cuesta energía. Conviene revisar variedad y balance.
- **Combos de la IA:** no tengo una cifra por nivel de cuántos encadena; la tabla mide caminar, saltar, atacar, bloquear y usar especiales.
- **Difícil es muy superior:** gana el 100 % contra fácil. Puede resultar dura para una persona, sobre todo en el futuro modo Arcade.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 7 — ORQUESTADOR  ·  2026-12-16 06:57:02  ·  0m50s  ·  70%

HITO: M4
AVANCE: 70%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M2.6, M3.1, M3.2, M3.3
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno (BUG-001 a BUG-013 corregidos, con prueba)

REVISIÓN:
- **M2.6, aprobado.** Los 8 personajes tienen 1 o 2 especiales, y al menos uno cuesta energía. Las pruebas cubren los 15 en ambos lados, las secuencias inválidas, el costo y los proyectiles. `especiales.png` muestra efectos distintos. Ampliar las ventanas es razonable.
- **M3.1, aprobado.** Hay 3 niveles con una progresión clara: normal vence a fácil en el 87.5 % de los combates y difícil a normal en el 91.7 %.
- **M3.2, aprobado.** `ia.txt` registra que cada nivel camina, ataca, bloquea y usa especiales.
- **M3.3, aprobado.** La reacción es causal: la guardia correcta ante patadas sube de 37 % a 84.5 % cuando hay ataque, y el castigo de 23.5 % a 68.5 %. En `ia.js` comprobé que decide con observaciones retrasadas y no lee las teclas del rival.
- **M2 y M3 quedan cerrados.**
- **Balance:** la mediana de 19.9 s está dentro del rango pedido; no cambies el daño. Que difícil gane siempre a fácil es aceptable, pero el Arcade necesita una dificultad gradual, que defino abajo.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M4.1 a M4.5**, es decir, el juego completo desde el título hasta el final. Si hay tiempo, dejar integrado el audio (M4.6). La pausa y las opciones (M4.7) van en la siguiente vuelta.

**0. Progreso e interfaz.** Marca `[x]` en M2.6, M3.1, M3.2 y M3.3. Antes de repartir, define en `docs/ARQUITECTURA.md` el contrato de las escenas (entrar, paso, dibujar, salir) y los datos que se pasan entre ellas.

**1. [Coder A] Escenas y navegación, M4.2 y M4.3 (prioridad 1).** Archivos: `src/ui/gestor.js`, `src/ui/escenas/{titulo,menu,seleccion,escenarios}.js`, `src/data/escenarios.js` y `src/main.js`.
- **Flujo:** título → menú → selección de personaje → selección de escenario (en Versus) → pelea → resultado. Siempre se puede volver atrás.
- **Controles:** direcciones para moverse, golpe o inicio para confirmar, patada para volver. Muestra la ayuda en pantalla. Una tecla sostenida no debe saltar dos pantallas.
- **Selección de personaje:** los 8 con retrato sacado de su sprite, nombre, estilo, estadísticas en barras y especiales con su secuencia.
- **Selección de escenario:** los 4, con miniatura y nombre.
- El menú no debe mostrar entradas que aún no funcionan. Sin parámetros en la URL, el juego abre en el título. Conserva los parámetros actuales, porque los usan las pruebas.

**2. [Coder B] Modos, M4.1, M4.4 y M4.5 (prioridad 1, en paralelo).** Archivos: `src/core/arcade.js`, `src/ui/escenas/{final,resultado}.js`, ajustes en `escenas/pelea.js`, `tests/arcade.test.js` y `tests/personajes.test.js`.
- **Arcade:** 7 peleas, los otros 6 personajes y Obsidiana al final, en la azotea. El jugador elige entre los otros 7. Antes de cada pelea, muestra al rival y el avance en la escalera.
- **Dificultad gradual:**

| Ajuste | Peleas 1 y 2 | Peleas 3 a 6 | Jefe |
|---|---|---|---|
| Fácil | fácil | fácil | normal |
| Normal (predeterminado) | fácil | normal | normal |
| Difícil | normal | difícil | difícil |

- **Derrota o empate:** ofrece reintentar la misma pelea o volver al menú.
- **Final:** pantalla propia tras vencer al jefe, con un texto original de cierre para cada uno de los 7 personajes.
- **Versus:** dos jugadores humanos; cada uno elige con sus teclas, y después el escenario. Al terminar: revancha, cambiar personajes o menú. Si ambos eligen el mismo personaje, P2 debe verse con otros colores.
- **Victoria:** tras cada combate, muestra el nombre y la frase del ganador.
- **IA:** evita que repita el mismo especial más de 2 veces seguidas si tiene otra opción útil, y confirma que se mantienen las pruebas de M3.

**3. [Coder C] Audio, M4.6 (prioridad 2, en paralelo).** Archivos: `src/audio/audio.js` y `tests/audio-motor.test.js`.
- Música de menú y de pelea en bucle, sin superponerse al cambiar. Efectos según los eventos del core: golpe, bloqueo, especial, KO y menú.
- Volumen independiente para música y efectos, guardado en `localStorage`. Los controles en pantalla llegan con M4.7.
- El audio arranca con la primera tecla, sin errores de consola. Si un archivo falla, el juego sigue en silencio.

**4. Integración y pruebas de navegador (un solo coder).** Con teclas reales y sin errores de consola:
- Recorrer todas las pantallas, incluido volver atrás.
- Arcade: ganar la primera pelea y pasar a la segunda; perder y reintentar.
- Arcade: llegar al final después de vencer al jefe. Para no jugar las 7 peleas, se permite empezar en la pelea 7 con un parámetro válido solo con `?prueba=1`, y que una IA controle a P1. La pelea debe jugarse de verdad. Documéntalo en `docs/DECISIONES.md`.
- Versus: ambos eligen, juegan un combate y piden revancha.
- Mantén la regresión completa por debajo de unos 6 minutos, sin quitar pruebas ni relajar umbrales.

Si el tiempo aprieta, la prioridad es: navegación, Arcade, Versus y después audio.

Evidencia a entregar:
- `evidencia/M4/personajes.txt`, `evidencia/M4/arcade.txt` y `evidencia/M4/pantallas.txt`
- Capturas en `evidencia/M4/`: `titulo.png`, `menu.png`, `seleccion.png`, `seleccion-versus.png`, `escenario.png`, `escalera.png`, `jefe.png`, `resultado.png`, `final.png`, `versus.png` y `versus-mismo-personaje.png`.
- `evidencia/M4/audio.txt`, si terminas el paso 3.
- `evidencia/regresion/vuelta-007.txt`

Revisa tú mismo cada captura antes de reportar: sin textos cortados, encimados ni ilegibles.

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 7 — TRABAJADOR  ·  2026-12-16 07:30:09  ·  33m06s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: M4: cerrar M4.1–M4.5 (juego completo de título a final) y, si había tiempo, integrar el audio (M4.6).
ESTADO: COMPLETADA (M4.1–M4.5). M4.6 quedó integrado, pero sin control de volumen en pantalla.

QUÉ HICE:
- Marqué M2.6 y M3.1–M3.3 como aprobados (19 criterios en total) y definí el contrato de escenas en `docs/ARQUITECTURA.md`, sección 8.
- Pantallas y navegación con vuelta atrás: título, menú, selección de personaje, selección de escenario, escalera, pelea, resultado y final.
- Arcade de 7 peleas hasta el jefe, con reintento y un final por personaje. La dificultad sigue la tabla que diste (Normal por defecto); hasta M4.7 se cambia con `?dificultad=`.
- Versus local con frase de victoria, revancha, cambio de personajes y colores alternos si ambos eligen el mismo.
- La IA no repite el mismo especial más de 2 veces seguidas, incluidos los que salían sin querer (BUG-014).
- Audio: música de menú y de pelea sin superposición, efectos, volumen independiente guardado en `localStorage`, arranque con la primera tecla y silencio si falla un archivo.
- Pruebas de navegador con teclas reales:
  - Versus: tres peleas, con revancha, cambio de personajes y vuelta al menú.
  - Arcade: P1 gana la primera pelea en fácil y entra a la segunda.
  - Derrota contra el jefe y reintento.
  - Victoria contra el jefe hasta la pantalla de final, empezando en la pelea 7 con `?prueba=1` e IA en P1 (D-012 y D-013 en `docs/DECISIONES.md`).
- Revisé las 11 capturas: no vi textos cortados ni ilegibles.

SUBAGENTES USADOS: varios coder (audio, pantallas y modos) y un coder integrador para las pruebas de navegador, las capturas y la regresión. La verificación final y el cierre de documentos los hice yo.

ARCHIVOS CREADOS O MODIFICADOS:
- Nuevos: `src/ui/` (gestor, entrada, comun y `escenas/`), `src/core/arcade.js`, `src/audio/audio.js`, `src/data/escenarios.js`, `src/data/finales.js`
- Modificados: `src/core/ia.js`, `src/main.js`, `src/render/escenario.js`, `src/render/sprites.js`
- Pruebas: `tests/arcade.test.js`, `tests/audio-motor.test.js`, `tests/personajes.test.js`, `tests/ui.test.js`, `tests/ia.test.js`, `tests/browser/test_pantallas.py`, `tests/browser/helpers.py`
- Documentos: `PROGRESO.md`, `BITACORA.md`, `BUGS.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`

EVIDENCIA:
- `evidencia/M4/personajes.txt`: los 8 personajes, sus estadísticas y frases.
- `evidencia/M4/arcade.txt`: escalera y tabla de dificultad.
- `evidencia/M4/pantallas.txt`: navegación, Versus y Arcade en el navegador (5/5).
- `evidencia/M4/audio.txt`: motor de audio (9/9) y lectura del audio en el navegador.
- `evidencia/M4/ia-rachas.txt`: repetición de especiales de la IA.
- Capturas en `evidencia/M4/`: `titulo`, `menu`, `seleccion`, `seleccion-versus`, `escenario`, `escalera`, `jefe`, `resultado`, `final`, `versus` y `versus-mismo-personaje` (`.png`).

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M4.1, M4.2, M4.3, M4.4, M4.5. No propongo M4.6 todavía, porque pide control de volumen y hoy el jugador no tiene dónde usarlo.

REGRESIÓN: PASA: 271 pruebas (245 Node y 26 de navegador), 0 fallos y 0 omitidas, `evidencia/regresion/vuelta-007.txt`
BUGS NUEVOS: BUG-014
BUGS CORREGIDOS: BUG-014, cubierto por una prueba en `tests/ia.test.js` que falla sin la corrección.
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **Tiempo de la regresión:** tardó 5 min 57 s, al borde de los 6 minutos. Propongo acelerarla en la próxima vuelta antes de sumar las pruebas de M4.7.
- **Peleas sin teclado:** en la derrota y en la victoria contra el jefe, la prueba adelanta el reloj del navegador (`page.clock`). Se simulan todos los ticks y no se toca el estado. Sin eso la regresión tardaría unos 7.5 minutos.
- **Audio:** en el navegador no se ejercitaron los sonidos de especial ni de bloqueo, y nadie ha escuchado el audio; solo se comprobó por lectura de estado.
- **Selección en Versus:** la línea de leyenda entre las tarjetas y los paneles queda muy justa. Se lee, pero casi toca los bordes (`seleccion-versus.png`).

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 8 — ORQUESTADOR  ·  2026-12-16 07:31:02  ·  0m52s  ·  84%

HITO: M4
AVANCE: 84%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M4.1, M4.2, M4.3, M4.4, M4.5
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: 1 por registrar, severidad media (leyenda de teclas confusa; ver REVISIÓN). BUG-001 a BUG-014, corregidos.

REVISIÓN:
- **M4.1, aprobado.** `personajes.txt` muestra 8 personajes con nombre, estilo, estadísticas y frase distintos. La frase aparece en `resultado.png`.
- **M4.2, aprobado.** Los 4 escenarios se eligen en pantalla y se usan en las peleas.
- **M4.3, aprobado.** Título, menú, selección de personaje y de escenario funcionan con teclas reales, incluida la vuelta atrás.
- **M4.4, aprobado.** La escalera de 7 peleas, el reintento y el final están probados. Acepto adelantar el reloj del navegador, porque se simulan todos los ticks y no se altera el estado.
- **M4.5, aprobado.** Versus completo, con revancha, cambio de personajes y colores alternos.
- **M4.6, pendiente.** `audio.js` está bien resuelto, pero falta el control de volumen en pantalla y probar especial y bloqueo en el navegador. Coincido con no proponerlo todavía.
- **Bug nuevo, severidad media.** En la selección, las secuencias usan "G" para golpe y "P" para patada. En el teclado de P1, la tecla G es **patada**, y la P es el inicio de P2. Quien siga la ayuda al pie de la letra hará otro ataque. Se ve en `seleccion.png`.
- **Regresión:** 271 de 271, pero tarda casi 6 minutos. Hay que acelerarla antes de M5.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M4.6 y M4.7**, y con ellos M4.

**0. Progreso.** Marca `[x]` de M4.1 a M4.5, con su evidencia.

**1. Bug de la leyenda (prioridad 1).**
- Regístralo en `BUGS.md` como BUG-015, con causa raíz y prueba de regresión.
- Las secuencias deben mostrar la tecla real de cada jugador, leída del mapa actual. Por ejemplo, `↓ → [F]` para P1 y `↓ → [K]` para P2. Si se reasigna una tecla, la ayuda cambia.
- Aplica lo mismo a las demás ayudas en pantalla. Con esto sobra la línea apretada de `seleccion-versus.png`.

**2. Pausa y opciones, M4.7 (prioridad 1).** Archivos: `src/ui/escenas/{pausa,opciones}.js`, `src/data/opciones.js` si hace falta, y ajustes en `gestor.js`, `menu.js` y `pelea.js`.
- **Pausa:** se abre con Escape o la tecla de inicio de cualquier jugador humano. Mientras dure, el core no avanza ni un tick. Ofrece continuar, opciones y salir al menú. Al continuar, ninguna tecla sostenida debe provocar un ataque.
- **Opciones:** accesibles desde el menú principal y desde la pausa, y al cerrar vuelven a donde se abrieron. Incluyen:
  - Volumen de música y de efectos por separado, con cambio inmediato. Al ajustar efectos, suena una muestra.
  - Dificultad del Arcade: fácil, normal o difícil. Si se cambia durante un Arcade, aplica desde la siguiente pelea.
  - Controles de P1 y P2: elegir una acción, pulsar la tecla nueva y ver el resultado. Escape cancela. Un duplicado o una tecla reservada muestra el motivo. Incluye restaurar predeterminados.
- Todo se guarda y sobrevive a una recarga.
- Enter y Escape deben funcionar siempre en los menús, para que nadie quede atrapado tras reasignar teclas.

**3. Audio, M4.6 (prioridad 1).**
- Comprueba en el navegador los 5 efectos y las 2 pistas, incluidos especial y bloqueo.
- Con `?prueba=1`, mide la señal real de cada bus con un `AnalyserNode`. Debe haber señal con volumen y silencio con volumen 0, de forma independiente para música y efectos.
- Durante la pausa, baja o detén la música, y recupérala al continuar.

**4. Regresión más rápida (prioridad 2).**
- Objetivo: menos de 4 minutos en total, sin quitar pruebas ni relajar umbrales. Puedes reutilizar el navegador, adelantar el reloj en peleas sin teclado o correr en paralelo las pruebas que no sean de fps. La prueba de fps se corre siempre sola.
- Si el paralelismo vuelve inestable alguna prueba, descártalo. Confirma la estabilidad con 3 corridas seguidas en verde y guarda el resumen.

**5. Detalle visual (prioridad 3).** En los colores alternos, conserva el tono de piel. En `versus-mismo-personaje.png`, P2 se ve con la piel verdosa.

Evidencia a entregar:
- `evidencia/M4/opciones.txt`: pruebas de Node y de navegador de pausa, opciones, persistencia y reasignación desde la pantalla, seguida de una pelea con la tecla nueva.
- `evidencia/M4/audio.txt`, actualizado con efectos, pistas y niveles medidos por bus.
- `evidencia/M4/estabilidad.txt`: tiempos y resultado de las 3 corridas.
- Capturas en `evidencia/M4/`: `pausa.png`, `opciones.png`, `controles.png`, `controles-duplicado.png`, y regeneradas `menu.png`, `seleccion.png`, `seleccion-versus.png` y `versus-mismo-personaje.png`.
- `evidencia/regresion/vuelta-008.txt`

La siguiente vuelta será M5. No la adelantes; si ves algo que pueda impedir cerrarla, repórtalo.

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 8 — TRABAJADOR  ·  2026-12-16 07:53:32  ·  22m29s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: cerrar M4.6 (audio) y M4.7 (pausa y opciones), corregir la leyenda de teclas, acelerar la regresión y arreglar la piel en los colores alternos.
ESTADO: COMPLETADA

QUÉ HICE:
- Marqué M4.1–M4.5 con su evidencia (24 criterios aprobados en total).
- **Leyenda (BUG-015):** las secuencias y las ayudas muestran la tecla real de cada jugador, leída del mapa actual. Quité la línea apretada de la selección en Versus.
- **Pausa:** se abre con Escape o con la tecla de inicio de un jugador humano, el core no avanza y ofrece continuar, opciones y salir. Lo pulsado en el menú no ataca al volver.
- **Opciones:** están en el menú principal y en la pausa. Incluyen volumen de música y efectos, dificultad del Arcade y reasignación de controles, y todo persiste.
- **Audio:** comprobé en el navegador los 5 efectos y las 2 pistas, y medí la señal de cada bus. El silencio a volumen 0 se comprueba ajustándolo desde la pantalla. La música se atenúa en pausa.
- **Saturación (BUG-016):** el pico de efectos en el KO llegaba a 1.28–1.41. Con un limitador queda en 0.99.
- **Regresión:** de 5 min 57 s a unos 2 min 35 s, sin quitar pruebas ni relajar umbrales. El navegador corre en 4 procesos y la prueba de fps va sola al final.
- **Colores alternos:** P2 conserva el tono de piel.
- Revisé las capturas nuevas: no vi textos cortados, encimados ni ilegibles.

SUBAGENTES USADOS: dos coder en paralelo (pausa y opciones; audio y colores) y un tercero para las pruebas de navegador, las capturas y la regresión. La verificación final, `PROGRESO.md` y `BITACORA.md` los hice yo.

ARCHIVOS CREADOS O MODIFICADOS:
- Nuevos: `src/ui/escenas/pausa.js`, `src/ui/escenas/opciones.js`, `src/data/opciones.js`
- Modificados: `src/audio/audio.js`, `src/main.js`, `src/input/teclado.js`, `src/data/controles.js`, `src/render/sprites.js`, `src/ui/comun.js`, `src/ui/entrada.js`, las pantallas de `src/ui/escenas/` y `tools/regresion.js`
- Pruebas nuevas: `tests/opciones.test.js`, `tests/colores-alternos.test.js`, `tests/browser/test_opciones.py`, `tests/browser/test_audio.py`
- Pruebas ajustadas: `audio-motor`, `regresion`, `round`, `teclado` y `ui` (`.test.js`), y `tests/browser/test_hud.py`, que esperaba que Enter en pleno combate no hiciera nada
- Documentos: `PROGRESO.md`, `BITACORA.md`, `BUGS.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md` (D-014 y D-015)

EVIDENCIA:
- `evidencia/M4/opciones.txt`: pausa, opciones, persistencia y reasignación desde la pantalla, seguida de una pelea con la tecla nueva.
- `evidencia/M4/audio.txt`: efectos, pistas y niveles por bus.
- `evidencia/M4/estabilidad.txt`: 3 corridas seguidas en verde (152 s, 156 s y 154 s), con `estabilidad-corrida-1.txt` y `estabilidad-corrida-2.txt`.
- Capturas en `evidencia/M4/`: `pausa`, `opciones`, `controles`, `controles-duplicado`, `menu`, `seleccion`, `seleccion-versus` y `versus-mismo-personaje` (`.png`).
- `evidencia/regresion/vuelta-008.txt`

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M4.6, M4.7

REGRESIÓN: PASA: 291 pruebas (256 Node y 35 de navegador), 0 fallos y 0 omitidas, 154 s, `evidencia/regresion/vuelta-008.txt`
BUGS NUEVOS: BUG-015, BUG-016
BUGS CORREGIDOS: BUG-015 (`tests/opciones.test.js`) y BUG-016 (`tests/audio-motor.test.js` y `test_efecto_ko` en `tests/browser/test_audio.py`)
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- **Decisiones que tomé:**
  - "Restaurar predeterminados" restaura a P1 y P2 a la vez, para no dejar teclas duplicadas.
  - Con el combate terminado no se pausa; inicio sigue sirviendo para continuar.
  - La dificultad elegida en Opciones tiene prioridad sobre `?dificultad=`.
- **Dificultad a mitad de un Arcade:** que aplique desde la pelea siguiente está probado en Node, no en el navegador.
- **Audio:** se midió la señal, pero ninguna persona lo ha escuchado.
- **Para M5:** no veo ningún bloqueo. Los fps con efectos en ventana visible todavía no se han medido.
- **Capturas antiguas:** cada regresión regenera las de M0 a M3, así que aparecen como modificadas en git.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 9 — ORQUESTADOR  ·  2026-12-16 07:54:14  ·  0m41s  ·  90%

HITO: M5
AVANCE: 90%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M4.6, M4.7
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno (BUG-001 a BUG-016 corregidos, con prueba)

REVISIÓN:
- **M4.6, aprobado.** `audio.txt` muestra señal real en las 2 pistas y los 5 efectos. Cada bus queda en 0.0000 con su volumen a cero, sin afectar al otro. El volumen se ajusta en pantalla y persiste. Que nadie lo haya escuchado queda como limitación conocida.
- **M4.7, aprobado.** `test_opciones.py` comprueba con teclas reales que la pausa congela los ticks, que lo sostenido no ataca al volver, que los ajustes persisten y que la tecla reasignada funciona en la pelea. Las capturas se leen bien.
- **BUG-015 corregido.** `seleccion-versus.png` muestra `[F]`, `[L]` y `[K]`. P2 conserva el tono de piel.
- **Regresión:** 291 de 291 en 154 s, con 3 corridas seguidas en verde. La prueba de fps sigue corriendo sola.
- **M4 queda cerrado.** Tus tres decisiones de diseño son razonables.

INSTRUCCIÓN PARA EL TRABAJADOR:
Objetivo: cerrar **M5 completo (M5.1 a M5.8)**. No agregues funciones nuevas: esta vuelta es de verificación, documentación y corrección de lo que aparezca.

**0. Progreso.** Marca `[x]` en M4.6 y M4.7, con su evidencia.

**1. Pelea completa con Playwright, M5.2 (prioridad 1).** Archivo: `tests/browser/test_pelea_completa.py`.
- Recorrido en una sola prueba, sin parámetros que salten pantallas: título → menú → modo → elección de personajes → escenario si aplica → todos los rounds hasta que alguien gane → resultado → menú.
- Todo con teclas reales y en tiempo real, sin adelantar el reloj ni modificar el estado. `?prueba=1` solo se usa para leer.
- Debe haber al menos un golpe, un bloqueo y un especial durante la pelea, y terminar sin errores de consola, excepciones ni recursos fallidos.
- Guarda un registro con personajes, resultado de cada round, acciones vistas, duración y errores detectados.

**2. Fps con efectos, M5.4 (prioridad 1).** Amplía `tests/browser/test_fps.py`.
- Pelea de IA difícil contra IA difícil, con personajes que usen proyectiles y especiales vistosos, y con el audio activo. Mide al menos 30 segundos de pelea.
- Corre una medición en **ventana visible** y otra headless, siempre solas. La de la regresión puede seguir siendo headless.
- Umbrales del plan: promedio ≥ 58, p95 ≤ 20 ms, p99 ≤ 25 ms y ticks a 60 Hz con tolerancia de 1 %. Registra también cuántos especiales y proyectiles aparecieron, para demostrar que hubo efectos.
- Si no se cumple, no relajes el umbral: busca la causa, corrígela y regístrala como bug.

**3. Pruebas de lógica, M5.1.** Genera `evidencia/M5/logica.txt` con las pruebas de Node agrupadas por colisiones, daño, rounds y entrada de especiales, con el total de cada grupo.

**4. Capturas, M5.3.** Guarda en `evidencia/M5/capturas/` una versión actual de cada pantalla: título, menú, selección de Arcade y de Versus, escenario, escalera, pelea, pausa, opciones, controles, KO, resultado y final. Revísalas una por una.

**5. Documentación, M5.5 y M5.7.**
- **`README.md`:** requisitos, cómo correr el juego, controles de ambos jugadores, bloqueo, combos, energía, especiales de los 8 personajes, modos, opciones, cómo correr las pruebas y recrear `.venv`, parámetros de URL, licencias y limitaciones conocidas.
- Sigue tú mismo las instrucciones del README desde cero y guarda la salida en `evidencia/M5/readme.txt`.
- **`docs/ARQUITECTURA.md` y `docs/DECISIONES.md`:** que describan el código actual. Quita lo que siga marcado como planeado y ya exista, corrige medidas o interfaces viejas y comprueba que todo archivo mencionado exista. Haz lo mismo con `PLAN.md`.
- Agrega una prueba de Node que verifique que las rutas citadas en `README.md` y `docs/ARQUITECTURA.md` existen.

**6. Bugs y cierre, M5.6 y M5.8 (un solo coder, al final).**
- Para cada bug de `BUGS.md`, comprueba que la prueba citada existe y está en la regresión. Guarda la tabla en `evidencia/M5/bugs.txt`.
- Revisa que `CREDITS.md` siga completo y que no queden archivos temporales ni código sin uso.
- Corre la regresión completa al final, después del último cambio de código o documentación. Debe pasar al 100 %, sin pruebas omitidas.

Evidencia a entregar:
- `evidencia/M5/pelea-completa.txt`
- `evidencia/M5/fps-efectos.txt`, con ambas mediciones
- `evidencia/M5/logica.txt`, `evidencia/M5/readme.txt` y `evidencia/M5/bugs.txt`
- `evidencia/M5/capturas/*.png`
- `evidencia/regresion/vuelta-009.txt`

No marques M5 como aprobado hasta que yo lo confirme por ID.

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas, y la lista de limitaciones conocidas para el reporte final.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md), y el total de regresiones que hubo en el proyecto.
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 9 — TRABAJADOR  ·  2026-12-16 08:15:08  ·  20m53s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: cerrar M5 completo (M5.1 a M5.8) con verificación, documentación y corrección, sin funciones nuevas.
ESTADO: COMPLETADA

QUÉ HICE:
- Marqué M4.6 y M4.7 (26 criterios aprobados) y anoté la evidencia de M5.1–M5.8, sin marcarlos.
- **Pelea completa:** Versus Brasa contra Voltio, con teclas reales y en tiempo real, del título al menú. Gana P1 2-0 por KO en 33 s, con 22 golpes con daño, 1 bloqueo, el especial Puño Ígneo y 0 errores.
- **Fps con efectos:** Brasa contra Obsidiana en IA difícil, 30 s, con 17 especiales y 13 proyectiles. Cumple en ambos modos:

  | Modo | fps | p95 | p99 | Ticks |
  |---|---|---|---|---|
  | Ventana visible | 60.02 | 17.1 ms | 17.2 ms | 59.98 Hz |
  | Headless | 60.02 | 16.8 ms | 16.8 ms | 59.99 Hz |

- **Lógica:** colisiones 27/27, daño 22/22, rounds 11/11 y entrada de especiales 20/20.
- **Documentación:** `README.md` nuevo, seguido desde cero con un entorno virtual recién creado. Actualicé arquitectura, decisiones y `PLAN.md`, y añadí la prueba de rutas citadas.
- **Capturas:** revisé las 13. Encontré un "Enter" repetido en el pie del título (BUG-017), ya corregido.
- **Limpieza:** borré tres `.gitkeep` y los `__pycache__`, y quité `export` innecesarios sin cambiar la lógica.

SUBAGENTES USADOS: tres coder en paralelo (pelea y capturas; fps; documentación) y un cuarto, en solitario, para BUG-017, la medición de fps, los bugs y la limpieza. La revisión de capturas, los ajustes finales de documentos y la última regresión los hice yo.

ARCHIVOS CREADOS O MODIFICADOS:
- Nuevos: `README.md`, `tests/browser/test_pelea_completa.py`, `tests/rutas-documentos.test.js`
- Pruebas modificadas: `tests/browser/test_fps.py`, `tests/ui.test.js`
- Documentos: `PLAN.md`, `PROGRESO.md`, `BITACORA.md`, `BUGS.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`
- Corrección: `src/ui/escenas/titulo.js`
- Solo limpieza de `export`: varios archivos de `src/core/`, `src/render/`, `src/ui/` y `tools/`

EVIDENCIA:
- `evidencia/M5/pelea-completa.txt`
- `evidencia/M5/fps-efectos.txt`
- `evidencia/M5/logica.txt`
- `evidencia/M5/readme.txt`
- `evidencia/M5/rutas-documentos.txt`: la prueba de rutas falla con una ruta falsa.
- `evidencia/M5/bugs.txt`
- `evidencia/M5/capturas/*.png`
- `evidencia/regresion/vuelta-009.txt`

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): M5.1, M5.2, M5.3, M5.4, M5.5, M5.6, M5.7, M5.8

REGRESIÓN: PASA: 297 pruebas (260 Node y 37 de navegador), 0 fallos y 0 omitidas, 223 s, `evidencia/regresion/vuelta-009.txt`
BUGS NUEVOS: BUG-017
BUGS CORREGIDOS: BUG-017 (`tests/ui.test.js`). Hay 17 registrados, ninguno abierto y todos con prueba.
CRITERIOS REABIERTOS: ninguno

**Total de regresiones en el proyecto: 3.** Cuento lo que ya funcionaba y un cambio posterior rompió, aunque se detectara en la misma vuelta:
- **BUG-008:** el combate rompió la separación entre los cuerpos.
- **BUG-012:** el derribo dejó inconsistente el estado "en el suelo"; que se originó en la vuelta 5 lo deduzco del historial de git.
- **BUG-017:** un cambio de la vuelta 8 duplicó "Enter" en el título.

No conté BUG-001 ni BUG-009 por dudosos.

LIMITACIONES CONOCIDAS (para el reporte final):
- El audio se midió, pero ninguna persona lo ha escuchado.
- Los fps se midieron solo en este equipo, con Chrome controlado por Playwright.
- Que un cambio de dificultad a mitad de un Arcade aplique desde la pelea siguiente está probado en Node, no en el navegador.
- En fácil y normal, la IA no reacciona a tiempo a las patadas.
- Si el segundo golpe del combo golpe → patada agachada se pulsa en el último instante de la ventana, quizá el rival pueda bloquearlo; no se ha probado.
- El fin de round por tiempo solo está probado en Node.

PROBLEMAS / DUDAS / OBJECIONES:
- **Capturas de M5:** se tomaron con un script temporal que ya borré, así que ninguna prueba del repositorio las regenera. Corregí `PLAN.md`, que decía lo contrario.
- **Regresión repetida:** borré y regeneré mi propia `vuelta-009.txt` dos veces porque cambié documentos después. Las tres corridas pasaron.
- **Capturas antiguas:** la regresión reescribe capturas y salidas de M0 a M4, que aparecen modificadas en git.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ


## Vuelta 10 — ORQUESTADOR  ·  2026-12-16 08:16:04  ·  0m55s  ·  100%

HITO: M5
AVANCE: 100%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: M5.1, M5.2, M5.3, M5.4, M5.5, M5.6, M5.7, M5.8
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno (BUG-001 a BUG-017 corregidos, con prueba)

REVISIÓN:
- **M5.1, aprobado.** `logica.txt`: colisiones 27, daño 22, rounds 11 y especiales 20, todas en verde.
- **M5.2, aprobado.** `test_pelea_completa.py` va del título al menú con teclas reales, en tiempo real y sin modificar el estado. El registro muestra 2 rounds, 22 golpes con daño, 1 bloqueo, 1 especial y 0 errores.
- **M5.3, aprobado.** Revisé las 13 capturas: cubren todas las pantallas principales y no tienen textos cortados ni encimados. Que ninguna prueba las regenere no incumple el criterio.
- **M5.4, aprobado.** En ventana visible: 60.02 fps, p99 de 17.2 ms, ningún cuadro de más de 25 ms, 17 especiales y 13 proyectiles en 30 s. Headless da un resultado equivalente.
- **M5.5, aprobado.** `README.md` es completo, y `readme.txt` muestra sus instrucciones seguidas con un entorno nuevo.
- **M5.6, aprobado.** Los 17 bugs tienen una prueba existente y en verde, según `bugs.txt`. No hay ninguno abierto.
- **M5.7, aprobado.** Ambos documentos describen el código actual, y una prueba verifica las rutas citadas.
- **M5.8, aprobado.** `vuelta-009.txt`: 297 de 297, sin omitidas.

Los 34 criterios están aprobados. Falta un paso para cerrar: el SPEC pide que todos estén **marcados** con evidencia, y `PROGRESO.md` todavía tiene M5 en `[ ]`, como correspondía hasta ahora.

INSTRUCCIÓN PARA EL TRABAJADOR:
Vuelta corta de cierre. **No cambies código del juego, assets ni pruebas.** Hazla tú directamente, sin subagentes.

1. **`PROGRESO.md`:** marca `[x]` de M5.1 a M5.8, conservando sus rutas de evidencia. Confirma que quedan 34 de 34 marcados.
2. **`README.md`, limitaciones conocidas:** agrega las que reportaste y aún no aparecen:
   - El fin de round por tiempo solo está probado en Node.
   - El cambio de dificultad a mitad de un Arcade solo está probado en Node.
   - La patada agachada pulsada al final de la ventana de combo quizá pueda bloquearse; no se ha probado.
3. **`docs/ARQUITECTURA.md`:** actualiza la línea inicial, que todavía describe M5 como pendiente de verificación.
4. **`BITACORA.md`:** registra el cierre, con vueltas por hito, bugs totales y las 3 regresiones.
5. **Regresión completa al final**, después del último cambio de documentos, en `evidencia/regresion/vuelta-010.txt`. No borres ni regeneres corridas anteriores. Si algo falla, no lo ocultes: regístralo, repáralo y repórtalo.

Evidencia a entregar:
- `PROGRESO.md` con 34 de 34 criterios marcados.
- `evidencia/regresion/vuelta-010.txt`

En la siguiente vuelta verifico ambos archivos y, si todo está en orden, emito el reporte final.

AL TERMINAR, REPORTA:
- Archivos creados o modificados.
- Evidencia generada (rutas en evidencia/).
- Problemas o dudas.
- Resultado de la regresión completa (ruta en evidencia/regresion/).
- Bugs nuevos o corregidos (IDs de BUGS.md).
- Confirma que actualizaste BITACORA.md, PROGRESO.md y, si aplica, BUGS.md y docs/.


## Vuelta 10 — TRABAJADOR  ·  2026-12-16 08:20:16  ·  4m12s

REPORTE DEL TRABAJADOR

TAREA RECIBIDA: vuelta de cierre: marcar M5, completar las limitaciones, actualizar documentos y correr la regresión final, sin tocar código, assets ni pruebas.
ESTADO: COMPLETADA

QUÉ HICE:
- Marqué M5.1–M5.8 conservando sus evidencias. `PROGRESO.md` tiene **34 de 34** criterios marcados y ninguno sin marcar.
- Añadí a las limitaciones de `README.md` las tres que faltaban: fin de round por tiempo, cambio de dificultad a mitad de un Arcade y patada agachada al final de la ventana de combo.
- Actualicé la línea inicial de `docs/ARQUITECTURA.md`: M0 a M5 completos y aprobados.
- Registré el cierre en `BITACORA.md`, con vueltas por hito, 17 bugs y 3 regresiones.
- Corrí la regresión completa después del último cambio de documentos. Pasó a la primera y no borré ni regeneré corridas anteriores.

SUBAGENTES USADOS: ninguno.

ARCHIVOS CREADOS O MODIFICADOS:
- `PROGRESO.md`, `README.md`, `docs/ARQUITECTURA.md`, `BITACORA.md`
- `evidencia/regresion/vuelta-010.txt` (nuevo)
- La propia regresión reescribió capturas y salidas en `evidencia/` (M1, M2, M4 y M5), que aparecen como modificadas en git.

EVIDENCIA:
- `PROGRESO.md`: 34 de 34 criterios marcados.
- `evidencia/regresion/vuelta-010.txt`: regresión de cierre.

CRITERIOS QUE CREO CUMPLIDOS (pendientes de aprobación): ninguno; los 34 ya están aprobados y marcados.

REGRESIÓN: PASA: 297 pruebas (260 Node y 37 de navegador), 0 fallos y 0 omitidas, 229 s, `evidencia/regresion/vuelta-010.txt`
BUGS NUEVOS: ninguno
BUGS CORREGIDOS: ninguno (BUG-001 a BUG-017 ya estaban corregidos y con prueba)
CRITERIOS REABIERTOS: ninguno

PROBLEMAS / DUDAS / OBJECIONES:
- Ninguno que impida el cierre. Las limitaciones conocidas están en `README.md`.

BITACORA.md, PROGRESO.md, BUGS.md y docs/ actualizados: SÍ (`BUGS.md` y `docs/DECISIONES.md` no necesitaban cambios)


## Vuelta 11 — ORQUESTADOR  ·  2026-12-16 08:20:44  ·  0m27s  ·  100%

HITO: M5
AVANCE: 100%
VEREDICTO: APROBADO
CRITERIOS APROBADOS ESTA VUELTA: ninguno (los 34 ya estaban aprobados)
CRITERIOS REABIERTOS: ninguno
REGRESIÓN: PASA
BUGS ABIERTOS: ninguno

REVISIÓN:
- `PROGRESO.md` tiene los 34 criterios en `[x]`.
- `evidencia/regresion/vuelta-010.txt`, corrida de cierre: 297 de 297 pruebas (260 de Node y 37 de navegador), sin fallos ni omitidas, en 229 s.
- `BUGS.md` no tiene bugs abiertos.
- `README.md` incluye las tres limitaciones que faltaban, y `docs/ARQUITECTURA.md` y `BITACORA.md` registran el cierre.

# REPORTE FINAL TÉCNICO — RUDOS: Pixel Arena

El juego está completo: los 34 criterios del SPEC están aprobados con evidencia. La principal reserva es que ninguna persona lo ha jugado ni escuchado. Todo se verificó con pruebas automáticas y con mi revisión de código, registros y capturas.

## Qué se construyó
- **Tecnología:** HTML5, módulos ES y Canvas 2D, sin frameworks ni dependencias npm. La simulación va a 60 Hz fijos, es determinista y está separada del render, del audio y del DOM.
- **Personajes:** 8 originales, con 15 animaciones cada uno, estadísticas propias y 15 especiales en total. Obsidiana es el jefe final.
- **Combate:** golpes altos y bajos, bloqueo de pie y agachado, combos de hasta 4 impactos, energía, proyectiles y rounds al mejor de 3 con cronómetro de 99 s.
- **IA:** 3 niveles que juegan mediante entradas, como una persona, sin leer las teclas del rival.
- **Modos y pantallas:** Arcade de 7 peleas con un final por personaje, Versus local, 4 escenarios, pausa y opciones de volumen, dificultad y controles.
- **Assets:** sprites, fondos y audio originales, generados por script y declarados CC0 en `CREDITS.md`.

## Cómo se verificó
| Área | Resultado |
|---|---|
| Lógica (Node) | Colisiones 27, daño 22, rounds 11 y especiales 20, todas en verde |
| Pelea completa | Del título al menú con teclas reales, en tiempo real y con 0 errores |
| Fps con efectos, ventana visible | 60.02 fps, p99 de 17.2 ms y ningún cuadro de más de 25 ms en 30 s |
| IA difícil | Guardia correcta ante la patada de pie: 84.5 % con ataque y 37 % sin él |
| Arcade | Victoria real contra el jefe hasta el final, empezando en la pelea 7 |

Para llegar al final del Arcade, la prueba usó una IA en P1 y adelantó el reloj del navegador. Se simularon todos los ticks y no se alteró el estado. La escalera completa de 7 peleas no se jugó de corrido en el navegador.

## Vueltas por hito
Fueron 10 vueltas del trabajador:

| Hito | Vueltas |
|---|---|
| M0 | 1 a 3 |
| M1 | 4 (el núcleo de movimiento se adelantó en la 3) |
| M2 | 5 y 6 |
| M3 | 6 |
| M4 | 7 y 8 |
| M5 | 9, con cierre documental en la 10 |

## Bugs y regresiones
- **Bugs:** 17 encontrados y 17 corregidos, todos con prueba. Ninguno fue crítico ni alto: 8 de severidad media y 9 baja.
- **Regresiones:** 3 (BUG-008, BUG-012 y BUG-017), todas reparadas. Las 10 corridas oficiales terminaron en verde.
- **BUG-001:** nunca se determinó qué dañó el repositorio git. Se reparó con `git init`.

## Limitaciones conocidas
- El audio solo se comprobó con mediciones.
- Las pruebas se hicieron en un solo equipo, con Windows y Chrome.
- Solo se juega con teclado. Algunos teclados pueden perder pulsaciones con dos jugadores a la vez.
- La IA fácil y la normal no reaccionan a tiempo a las patadas. La difícil ganó los 48 combates contra la fácil, así que puede resultar dura para una persona.
- El fin de round por tiempo y el cambio de dificultad a mitad de un Arcade solo están probados en Node.
- En el combo de golpe a patada agachada, el rival quizá pueda bloquear si se pulsa al final de la ventana.
- El avance del Arcade no se guarda y no hay juego en red.
- El código no declara licencia; los assets sí.

## Para jugar
Desde `trabajador/`, corre `node tools/servidor.js` y abre `http://127.0.0.1:8080/`. Los controles y los especiales están en `README.md`. Lo primero que conviene hacer es una partida con dos personas y el sonido encendido.

INSTRUCCIÓN PARA EL TRABAJADOR:
Ninguna. El proyecto queda terminado.

AL TERMINAR, REPORTA:
- No se requiere otro reporte.

<<FIN_100>>


---
# RESUMEN DEL EXPERIMENTO

- Motivo de fin: **el orquestador declaró <<FIN_100>>**
- Inicio: 2026-12-16 05:46:08 — Fin: 2026-12-16 08:20:44
- Vueltas: 11 / 100
- Avance final: 100% (máximo 100%), hito M5
- Llamadas: 21 — Costo nominal reportado: $153.24 USD
- Tiempo efectivo: 2h34m — Pausado por límite: 0m00s (0 pausas)
- Veredictos del orquestador: {'INICIO': 1, 'APROBADO': 10}
- Atascos detectados: 0 — Errores: 0 — Rotaciones de sesión: 0
- Regresión (según el orquestador): {'pasa': 10, 'falla': 0, 'sin_evidencia': 1} — Criterios reabiertos: 0
- Autorreinicios del relay: 0
- Bloqueos de permiso (acciones que la política rechazó sin intervención humana): 0 {}
- Intervenciones humanas: libres 0, solicitadas 0, sin respuesta 0
- Instrucción humana inicial: 1001 palabras (SPEC.md)
