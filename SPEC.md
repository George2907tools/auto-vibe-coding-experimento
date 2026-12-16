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
