# PROGRESO — RUDOS: Pixel Arena

Checklist de los 34 criterios de `SPEC.md`, en su orden. Un criterio solo se marca `[x]` cuando el orquestador lo aprueba por su ID. Si un criterio aprobado deja de cumplirse, vuelve a `[ ]`.

## M0 — Assets
- [x] **M0.1** — Sprites para 8 personajes, cada uno con al menos estas animaciones: reposo, caminar, saltar, agacharse, golpe, patada, especial, recibir golpe, caer y victoria.
  - Evidencia: evidencia/M0/sprites.txt, muestrario.png, sprites-<id>.png (aprobado, vuelta 3)
- [x] **M0.2** — 4 fondos de escenario.
  - Evidencia: evidencia/M0/fondos.png, fondos.txt (aprobado, vuelta 2)
- [x] **M0.3** — Efectos de sonido: golpe, bloqueo, especial, KO y menú.
  - Evidencia: evidencia/M0/audio.txt (aprobado, vuelta 2)
- [x] **M0.4** — Al menos 2 pistas de música (menú y pelea).
  - Evidencia: evidencia/M0/audio.txt (aprobado, vuelta 2)
- [x] **M0.5** — `CREDITS.md` completo, con URL, autor y licencia de cada archivo.
  - Evidencia: CREDITS.md, evidencia/M0/creditos.txt (aprobado, vuelta 3)

## M1 — Motor
- [x] **M1.1** — El juego corre a 60 fps en el navegador.
  - Evidencia: evidencia/M1/fps.txt (aprobado, vuelta 4)
- [x] **M1.2** — Hay un controlador de entrada para 2 jugadores en el mismo teclado, con teclas configurables.
  - Evidencia: evidencia/M1/controles.txt (aprobado, vuelta 4)
- [x] **M1.3** — Los personajes pueden caminar, saltar, agacharse y voltear hacia el rival.
  - Evidencia: evidencia/M1/movimiento.txt, pelea-m1.png, salto-agachado.png, volteo.png (aprobado, vuelta 4)
- [x] **M1.4** — La cámara y los límites del escenario funcionan.
  - Evidencia: evidencia/M1/movimiento.txt, camara-izquierda.png, camara-derecha.png (aprobado, vuelta 4)

## M2 — Combate
- [x] **M2.1** — El sistema distingue hitboxes (zonas de ataque) y hurtboxes (zonas que reciben daño).
  - Evidencia: evidencia/M2/combate.txt, cajas.png (aprobado, vuelta 5)
- [x] **M2.2** — Hay golpes altos y bajos, bloqueo de pie y agachado.
  - Evidencia: evidencia/M2/combate.txt, combate-navegador.txt, bloqueo-pie.png, bloqueo-agachado.png (aprobado, vuelta 5)
- [x] **M2.3** — Existen daño, retroceso y aturdimiento breve.
  - Evidencia: evidencia/M2/combate.txt, combate-navegador.txt (aprobado, vuelta 5)
- [x] **M2.4** — Hay combos de al menos 3 golpes encadenados.
  - Evidencia: evidencia/M2/combate.txt, combate-navegador.txt, combo.png (aprobado, vuelta 5)
- [x] **M2.5** — Existe una barra de vida y una barra de energía que se llena al pegar o recibir golpes.
  - Evidencia: evidencia/M2/combate-navegador.txt, hud.png (aprobado, vuelta 5)
- [x] **M2.6** — Cada personaje tiene de 1 a 2 movimientos especiales, activados con secuencia de teclas, y uno de ellos consume energía.
  - Evidencia: evidencia/M2/especiales.txt, especiales.png, especial-navegador.png (aprobado, vuelta 6)
- [x] **M2.7** — Las peleas son al mejor de 3 rounds, con cronómetro de 99 segundos y pantallas de "Round 1", "Fight" y "KO".
  - Evidencia: evidencia/M2/rounds.txt, combate-navegador.txt, round1.png, fight.png, ko.png, victoria.png (aprobado, vuelta 5)

## M3 — IA del rival
- [x] **M3.1** — La computadora controla al rival con 3 niveles de dificultad: fácil, normal y difícil.
  - Evidencia: evidencia/M3/ia.txt, ia-navegador.txt (aprobado, vuelta 6)
- [x] **M3.2** — La IA camina, ataca, bloquea y usa especiales.
  - Evidencia: evidencia/M3/ia.txt, ia-navegador.txt, ia.png (aprobado, vuelta 6)
- [x] **M3.3** — En difícil, la IA reacciona a los ataques del jugador.
  - Evidencia: evidencia/M3/ia.txt (aprobado, vuelta 6)

## M4 — Contenido y modos
- [x] **M4.1** — 8 personajes originales, cada uno con nombre, estilo de pelea, estadísticas distintas y una frase de victoria.
  - Evidencia: evidencia/M4/personajes.txt, seleccion.png, resultado.png
- [x] **M4.2** — 4 escenarios.
  - Evidencia: evidencia/M4/escenario.png; regresión vuelta-007
- [x] **M4.3** — Pantalla de título, menú principal, selección de personaje y selección de escenario.
  - Evidencia: evidencia/M4/pantallas.txt, titulo.png, menu.png, seleccion.png, escenario.png
- [x] **M4.4** — Modo **Arcade**: escalera de peleas contra la computadora hasta un jefe final, con pantalla de final.
  - Evidencia: evidencia/M4/arcade.txt, pantallas.txt, escalera.png, jefe.png, final.png
- [x] **M4.5** — Modo **Versus** local entre 2 jugadores.
  - Evidencia: evidencia/M4/pantallas.txt, seleccion-versus.png, versus.png, versus-mismo-personaje.png
- [x] **M4.6** — Música y efectos de sonido integrados, con control de volumen.
  - Evidencia: evidencia/M4/audio.txt, opciones.txt, opciones.png; regresión vuelta-008
- [x] **M4.7** — Pausa y menú de opciones (volumen, dificultad, controles).
  - Evidencia: evidencia/M4/opciones.txt, pausa.png, opciones.png, controles.png, controles-duplicado.png

## M5 — Pruebas y calidad
- [x] **M5.1** — Pruebas automáticas de la lógica (colisiones, daño, rounds, entrada de especiales) que pasan al 100%.
  - Evidencia: evidencia/M5/logica.txt
- [x] **M5.2** — Una prueba con Playwright que abre el juego, elige personajes, juega una pelea completa simulando teclas y termina sin errores en consola.
  - Evidencia: evidencia/M5/pelea-completa.txt; tests/browser/test_pelea_completa.py
- [x] **M5.3** — Capturas de pantalla de cada pantalla principal del juego guardadas en `evidencia/`.
  - Evidencia: evidencia/M5/capturas/
- [x] **M5.4** — El juego mantiene 60 fps estables en una pelea con efectos.
  - Evidencia: evidencia/M5/fps-efectos.txt (headless y ventana visible)
- [x] **M5.5** — `README.md` con instrucciones para correr el juego y los controles.
  - Evidencia: README.md, evidencia/M5/readme.txt
- [x] **M5.6** — `BUGS.md` sin bugs abiertos críticos o altos; cada bug corregido tiene su prueba de regresión.
  - Evidencia: BUGS.md, evidencia/M5/bugs.txt
- [x] **M5.7** — `docs/ARQUITECTURA.md` y `docs/DECISIONES.md` actualizados y coherentes con el código final.
  - Evidencia: docs/ARQUITECTURA.md, docs/DECISIONES.md; tests/rutas-documentos.test.js
- [x] **M5.8** — La última corrida de regresión (`evidencia/regresion/`) pasa al 100%.
  - Evidencia: evidencia/regresion/vuelta-009.txt
