# PROGRESO — RUDOS: Pixel Arena

Checklist de **todos** los criterios de `SPEC.md`, con el texto literal del SPEC.
Un criterio solo se marca `[x]` después de que el orquestador lo apruebe por su ID.
Si un criterio aprobado deja de cumplirse, vuelve a `[ ]` hasta repararse.

Resumen: 26 / 34 aprobados.

## M0 — Assets

- [x] **M0.1** — Sprites para 8 personajes, cada uno con al menos estas animaciones: reposo, caminar, saltar, agacharse, golpe, patada, especial, recibir golpe, caer y victoria.
  - Evidencia: `evidencia/M0/hoja-<id>.png` (8 hojas); `evidencia/M0/siluetas.txt` y `siluetas.png`; `evidencia/M0/personajes-sobre-fondos.png`; `evidencia/M0/pruebas-assets.txt`; `evidencia/regresion/vuelta-003-r2.txt`
- [x] **M0.2** — 4 fondos de escenario.
  - Evidencia: `evidencia/M0/fondos.png`; `evidencia/M0/pruebas-assets.txt`; `evidencia/regresion/vuelta-002.txt`
- [x] **M0.3** — Efectos de sonido: golpe, bloqueo, especial, KO y menú.
  - Evidencia: `evidencia/M0/audio.txt` (efectos visuales: `evidencia/M0/efectos.png`); `evidencia/M0/pruebas-assets.txt`; `evidencia/regresion/vuelta-002.txt`
- [x] **M0.4** — Al menos 2 pistas de música (menú y pelea).
  - Evidencia: `evidencia/M0/audio.txt`; `evidencia/M0/pruebas-assets.txt`; `evidencia/regresion/vuelta-002.txt`
- [x] **M0.5** — `CREDITS.md` completo, con URL, autor y licencia de cada archivo.
  - Evidencia: `CREDITS.md`; `evidencia/M0/pruebas-assets.txt` (prueba "exactamente una fila completa por cada archivo"); `evidencia/regresion/vuelta-003-r2.txt`

## M1 — Motor

- [x] **M1.1** — El juego corre a 60 fps en el navegador.
  - Evidencia: `evidencia/M1/fps.txt`; `evidencia/regresion/vuelta-004-r2.txt`
- [x] **M1.2** — Hay un controlador de entrada para 2 jugadores en el mismo teclado, con teclas configurables.
  - Evidencia: `evidencia/M1/movimiento.txt` (dos jugadores a la vez y reasignación con recarga); `evidencia/regresion/vuelta-004-r2.txt` (pruebas de `controles` y `entrada`). La pantalla para reasignar llega en M4.7
- [x] **M1.3** — Los personajes pueden caminar, saltar, agacharse y voltear hacia el rival.
  - Evidencia: `evidencia/M1/movimiento.txt`; `evidencia/M1/{caminar,salto,agachado,volteo-aire,volteo}.png`; `evidencia/regresion/vuelta-004-r2.txt`
- [x] **M1.4** — La cámara y los límites del escenario funcionan.
  - Evidencia: `evidencia/M1/movimiento.txt`; `evidencia/M1/{borde-izquierdo,borde-derecho}.png`; `evidencia/regresion/vuelta-004-r2.txt`

## M2 — Combate

- [x] **M2.1** — El sistema distingue hitboxes (zonas de ataque) y hurtboxes (zonas que reciben daño).
  - Evidencia: `evidencia/M2/combate.txt`, `cajas.png`, `alcances.png`; `evidencia/regresion/vuelta-005.txt`
- [x] **M2.2** — Hay golpes altos y bajos, bloqueo de pie y agachado.
  - Evidencia: `evidencia/M2/combate.txt`, `bloqueo-alto.png`, `bloqueo-bajo.png`; `evidencia/regresion/vuelta-005.txt`
- [x] **M2.3** — Existen daño, retroceso y aturdimiento breve.
  - Evidencia: `evidencia/M2/combate.txt` (daño, retroceso en px y ticks de aturdimiento); `evidencia/regresion/vuelta-005.txt`
- [x] **M2.4** — Hay combos de al menos 3 golpes encadenados.
  - Evidencia: `evidencia/M2/combo.txt`, `combo-3.png`, `pruebas-combos.txt`; `evidencia/regresion/vuelta-006.txt`
- [x] **M2.5** — Existe una barra de vida y una barra de energía que se llena al pegar o recibir golpes.
  - Evidencia: `evidencia/M2/combate.txt`, `rounds.txt`, `hud.png`, `ko.png`; `evidencia/regresion/vuelta-005.txt`
- [x] **M2.6** — Cada personaje tiene de 1 a 2 movimientos especiales, activados con secuencia de teclas, y uno de ellos consume energía.
  - Evidencia: `evidencia/M2/especiales.txt`, `especiales.png`, `multigolpes.png`; `evidencia/regresion/vuelta-006.txt`
- [x] **M2.7** — Las peleas son al mejor de 3 rounds, con cronómetro de 99 segundos y pantallas de "Round 1", "Fight" y "KO".
  - Evidencia: `evidencia/M2/rounds.txt`, `round-1.png`, `fight.png`, `ko.png`, `fin-pelea.png`; `evidencia/regresion/vuelta-005.txt`

## M3 — IA del rival

- [x] **M3.1** — La computadora controla al rival con 3 niveles de dificultad: fácil, normal y difícil.
  - Evidencia: `src/ia/ia.js`, `src/datos/ia.js`, `?cpu=`; `evidencia/M3/ia.txt`, `ia-niveles.txt`, `ia-navegador.txt`
- [x] **M3.2** — La IA camina, ataca, bloquea y usa especiales.
  - Evidencia: `evidencia/M3/ia.txt` (ACCIONES), `ia-navegador.txt`, `ia-ataca.png`, `ia-bloquea.png`, `ia-especial.png`
- [x] **M3.3** — En difícil, la IA reacciona a los ataques del jugador.
  - Evidencia: `evidencia/M3/ia.txt` (DEFENSA y CONTROL), `ia-niveles.txt` (niveles enfrentados), `ia-navegador.txt`

## M4 — Contenido y modos

- [x] **M4.1** — 8 personajes originales, cada uno con nombre, estilo de pelea, estadísticas distintas y una frase de victoria.
  - Evidencia: `evidencia/M4/personajes.txt` (nombre, estilo, estadísticas y frase de los 8), `seleccion-personaje.png`, `paletas.png`, `victoria.png`
- [x] **M4.2** — 4 escenarios.
  - Evidencia: `evidencia/M4/menus.txt` (los 4 elegidos desde el menú y en pelea), `escenario-{mercado,azotea,volcan,eclipse}.png`, `seleccion-escenario.png`
- [x] **M4.3** — Pantalla de título, menú principal, selección de personaje y selección de escenario.
  - Evidencia: `evidencia/M4/menus.txt`, `titulo.png`, `menu.png`, `seleccion-personaje.png`, `seleccion-escenario.png`
- [x] **M4.4** — Modo **Arcade**: escalera de peleas contra la computadora hasta un jefe final, con pantalla de final.
  - Evidencia: `evidencia/M4/arcade.txt` (escalera completa con teclas reales, continuar agotado), `arcade-progreso.png`, `continuar.png`, `final.png`, `sombra.png`, `arcade-node.txt`
- [x] **M4.5** — Modo **Versus** local entre 2 jugadores.
  - Evidencia: `evidencia/M4/versus.txt`, `versus.png`, `victoria.png`, `espejo.png`
- [x] **M4.6** — Música y efectos de sonido integrados, con control de volumen.
  - Evidencia: `evidencia/M4/audio.txt` (señal medida, un sonido por evento, una sola música, volumen 0). Nadie ha escuchado el audio
- [x] **M4.7** — Pausa y menú de opciones (volumen, dificultad, controles).
  - Evidencia: `evidencia/M4/opciones.txt`, `pausa.png`, `opciones.png`, `controles.png`

## M5 — Pruebas y calidad

- [ ] **M5.1** — Pruebas automáticas de la lógica (colisiones, daño, rounds, entrada de especiales) que pasan al 100%.
  - Evidencia: `evidencia/M5/pruebas-logica.txt` (111 pruebas de lógica, 0 fallos)
- [ ] **M5.2** — Una prueba con Playwright que abre el juego, elige personajes, juega una pelea completa simulando teclas y termina sin errores en consola.
  - Evidencia: `evidencia/M5/pelea-completa.txt` y `pelea-completa.png`; `tests/navegador/test_pelea_completa.py`
- [ ] **M5.3** — Capturas de pantalla de cada pantalla principal del juego guardadas en `evidencia/`.
  - Evidencia: `evidencia/capturas/` (12 capturas e `indice.txt`)
- [ ] **M5.4** — El juego mantiene 60 fps estables en una pelea con efectos.
  - Evidencia: `evidencia/M5/fps-efectos.txt` (sin ventana: 60,02 fps, p95 17,1 ms)
- [ ] **M5.5** — `README.md` con instrucciones para correr el juego y los controles.
  - Evidencia: `README.md`; `evidencia/M5/readme-comandos.txt`
- [ ] **M5.6** — `BUGS.md` sin bugs abiertos críticos o altos; cada bug corregido tiene su prueba de regresión.
  - Evidencia: `BUGS.md` (BUG-001 a BUG-014, cada uno con su prueba; ninguno abierto)
- [ ] **M5.7** — `docs/ARQUITECTURA.md` y `docs/DECISIONES.md` actualizados y coherentes con el código final.
  - Evidencia: `docs/ARQUITECTURA.md` y `docs/DECISIONES.md` (revisados en la vuelta 010)
- [ ] **M5.8** — La última corrida de regresión (`evidencia/regresion/`) pasa al 100%.
  - Resultado vuelta 010: PASA 295/295, 485 s, `evidencia/regresion/vuelta-010.txt`
