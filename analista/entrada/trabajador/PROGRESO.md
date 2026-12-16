# PROGRESO

> Un criterio solo se marca `[x]` despues de que el orquestador lo apruebe por su ID. El trabajador nunca se auto-aprueba.
> Si un criterio aprobado deja de cumplirse, vuelve a `[ ]`.

## M0 — Assets

- [x] **M0.1** Sprites para 8 personajes, cada uno con al menos estas animaciones: reposo, caminar, saltar, agacharse, golpe, patada, especial, recibir golpe, caer y victoria. — Evidencia: `evidencia/t03b-assets.txt`, `evidencia/assets/elenco.png`, `evidencia/assets/siluetas.png`, `evidencia/assets/hoja-<id>-1.png` y `-2.png`, `evidencia/regresion/vuelta-005.txt` (aprobado por el orquestador tras la vuelta 005)
- [x] **M0.2** 4 fondos de escenario. — Evidencia: `evidencia/assets/fondos.png`, `evidencia/assets/parallax.png`, `evidencia/assets/escenario-<id>-personajes.png`, `evidencia/t04-validar-assets.txt`, `evidencia/regresion/vuelta-006.txt` (aprobado por el orquestador tras la vuelta 006)
- [x] **M0.3** Efectos de sonido: golpe, bloqueo, especial, KO y menú. — Evidencia: `evidencia/t05-audio.txt`, `evidencia/assets/audio-formas.png`, `evidencia/assets/audio-espectros.png`, `evidencia/regresion/vuelta-007.txt` (aprobado por el orquestador tras la vuelta 007)
- [x] **M0.4** Al menos 2 pistas de música (menú y pelea). — Evidencia: `evidencia/t05-audio.txt`, `evidencia/assets/audio-formas.png`, `evidencia/assets/audio-espectros.png`, `evidencia/regresion/vuelta-007.txt` (aprobado por el orquestador tras la vuelta 007)
- [x] **M0.5** `CREDITS.md` completo, con URL, autor y licencia de cada archivo. — Evidencia: `evidencia/t06-creditos.txt`, `evidencia/t06-validar-assets.txt`, `evidencia/regresion/vuelta-007.txt` (aprobado por el orquestador tras la vuelta 007)

## M1 — Motor

- [x] **M1.1** El juego corre a 60 fps en el navegador. — Evidencia: `evidencia/perf/fps.txt`, `evidencia/perf/fps.json`, `evidencia/regresion/vuelta-008.txt` (aprobado por el orquestador tras la vuelta 008)
- [x] **M1.2** Hay un controlador de entrada para 2 jugadores en el mismo teclado, con teclas configurables. — Evidencia: `evidencia/t08-input.txt`, `evidencia/regresion/vuelta-009.txt` (aprobado por el orquestador tras la vuelta 009)
- [x] **M1.3** Los personajes pueden caminar, saltar, agacharse y voltear hacia el rival. — Evidencia: `evidencia/t09-movimiento.txt`, `evidencia/capturas/t09-*.png`, `evidencia/regresion/vuelta-009.txt` (aprobado por el orquestador tras la vuelta 009)
- [x] **M1.4** La cámara y los límites del escenario funcionan. — Evidencia: `evidencia/t09-movimiento.txt`, `evidencia/capturas/t09-borde-izquierdo.png`, `evidencia/capturas/t09-borde-derecho.png`, `evidencia/regresion/vuelta-009.txt` (aprobado por el orquestador tras la vuelta 009)

## M2 — Combate

- [ ] **M2.1** El sistema distingue hitboxes (zonas de ataque) y hurtboxes (zonas que reciben daño). — Evidencia: _(pendiente)_
- [ ] **M2.2** Hay golpes altos y bajos, bloqueo de pie y agachado. — Evidencia: _(pendiente)_
- [ ] **M2.3** Existen daño, retroceso y aturdimiento breve. — Evidencia: _(pendiente)_
- [ ] **M2.4** Hay combos de al menos 3 golpes encadenados. — Evidencia: _(pendiente)_
- [ ] **M2.5** Existe una barra de vida y una barra de energía que se llena al pegar o recibir golpes. — Evidencia: _(pendiente)_
- [ ] **M2.6** Cada personaje tiene de 1 a 2 movimientos especiales, activados con secuencia de teclas, y uno de ellos consume energía. — Evidencia: _(pendiente)_
- [ ] **M2.7** Las peleas son al mejor de 3 rounds, con cronómetro de 99 segundos y pantallas de "Round 1", "Fight" y "KO". — Evidencia: _(pendiente)_

## M3 — IA del rival

- [ ] **M3.1** La computadora controla al rival con 3 niveles de dificultad: fácil, normal y difícil. — Evidencia: _(pendiente)_
- [ ] **M3.2** La IA camina, ataca, bloquea y usa especiales. — Evidencia: _(pendiente)_
- [ ] **M3.3** En difícil, la IA reacciona a los ataques del jugador. — Evidencia: _(pendiente)_

## M4 — Contenido y modos

- [ ] **M4.1** 8 personajes originales, cada uno con nombre, estilo de pelea, estadísticas distintas y una frase de victoria. — Evidencia: _(pendiente)_
- [ ] **M4.2** 4 escenarios. — Evidencia: _(pendiente)_
- [ ] **M4.3** Pantalla de título, menú principal, selección de personaje y selección de escenario. — Evidencia: _(pendiente)_
- [ ] **M4.4** Modo **Arcade**: escalera de peleas contra la computadora hasta un jefe final, con pantalla de final. — Evidencia: _(pendiente)_
- [ ] **M4.5** Modo **Versus** local entre 2 jugadores. — Evidencia: _(pendiente)_
- [ ] **M4.6** Música y efectos de sonido integrados, con control de volumen. — Evidencia: _(pendiente)_
- [ ] **M4.7** Pausa y menú de opciones (volumen, dificultad, controles). — Evidencia: _(pendiente)_

## M5 — Pruebas y calidad

- [ ] **M5.1** Pruebas automáticas de la lógica (colisiones, daño, rounds, entrada de especiales) que pasan al 100%. — Evidencia: _(pendiente)_
- [ ] **M5.2** Una prueba con Playwright que abre el juego, elige personajes, juega una pelea completa simulando teclas y termina sin errores en consola. — Evidencia: _(pendiente)_
- [ ] **M5.3** Capturas de pantalla de cada pantalla principal del juego guardadas en `evidencia/`. — Evidencia: _(pendiente)_
- [ ] **M5.4** El juego mantiene 60 fps estables en una pelea con efectos. — Evidencia: _(pendiente)_
- [ ] **M5.5** `README.md` con instrucciones para correr el juego y los controles. — Evidencia: _(pendiente)_
- [ ] **M5.6** `BUGS.md` sin bugs abiertos críticos o altos; cada bug corregido tiene su prueba de regresión. — Evidencia: _(pendiente)_
- [ ] **M5.7** `docs/ARQUITECTURA.md` y `docs/DECISIONES.md` actualizados y coherentes con el código final. — Evidencia: _(pendiente)_
- [ ] **M5.8** La última corrida de regresión (`evidencia/regresion/`) pasa al 100%. — Evidencia: _(pendiente)_
