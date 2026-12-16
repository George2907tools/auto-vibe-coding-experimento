# Bitácora del trabajador

## Vuelta 1 (preparación y plan)

**Hecho**
- `PLAN.md`, `PROGRESO.md` (34 criterios en `[ ]`), `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`, `CREDITS.md`, `BUGS.md`.
- Esqueleto: `index.html`, `src/main.js`, `tools/servidor.js`, `tools/regresion.js`, pruebas Node y de navegador.
- Playwright Python 1.66.0 en `.venv/` con `channel="chrome"` (el intento con npm dio `ECONNRESET`).
- Fallo provocado detectado: `evidencia/M0/playwright-detecta-error.txt`.
- Regresión final: `evidencia/regresion/vuelta-001.txt`. Una corrida intermedia de esta misma vuelta quedó en `evidencia/M0/regresion-intermedia.txt`.

**Decisiones**
- Bloqueo manteniendo atrás (abajo + atrás agachado); sin tecla de bloqueo.
- Obsidiana (jefe): elegible en Versus, no en Arcade.

**Problemas**
- `git status` responde `not a git repository`: `.git/` solo contiene `objects`. No se tocó.

**Siguiente paso**
- Esperar la revisión de `PLAN.md`. Vuelta 2 del plan: T0.1 sprites (coder A), T0.2 audio y fondos (coder B), T0.3 créditos (un solo coder); cierra M0.1 a M0.5.

## Vuelta 2 (git, audio, fondos, primeros sprites)

**Hecho**
- Git reparado con `git init` (BUG-001); `evidencia/M0/git.txt`, `tests/git.test.js`.
- `PLAN.md` corregido: cuadro 128×112, ancla (64,104), fases por tick, cadena de combo limitada, sprites en dos vueltas.
- Sprites de brasa, tundra y granito (15 animaciones), 7 WAV, 4 fondos, `CREDITS.md` (15 archivos).
- Regresión `evidencia/regresion/vuelta-002.txt`: 58/58.

**Decisiones**
- Poses compartidas entre personajes, con `ajustes` por personaje en `tools/personajes/<id>.js`.

**Pendiente / avisos**
- El audio solo se validó con mediciones; nadie lo ha oído.
- `tests/creditos.test.js` exige que el origen exista en disco: ajustarlo si algún día se descarga un asset.
- El `especial` usa la misma pose con orbe en los tres; los efectos propios van en el render (M2.6).

**Siguiente paso**
- Vuelta 3: voltio, marea, lince, ceiba y obsidiana (un archivo cada uno en `tools/personajes/`), `CREDITS.md` y muestrario; cierra M0.1 y M0.5.

## Vuelta 3

- Aprobados M0.2, M0.3, M0.4 y marcados en PROGRESO.md.
- Limitación conocida: nadie ha escuchado el audio; solo se validó con mediciones.

**Hecho en la vuelta 3**
- 8 personajes generados (guardia, especial y accesorios propios; guía en `tools/personajes/LEEME.md`), muestrario y `CREDITS.md` (20 archivos).
- Núcleo de movimiento T1.1: `src/core/`, `src/data/personajes.js`, 18 pruebas (`evidencia/M1/movimiento.txt`).
- BUG-003 (patadas de lince) y BUG-004 (bajo del pantalón de ceiba) corregidos.
- Regresión `evidencia/regresion/vuelta-003.txt`: 110/110.

**Avisos**
- La prueba de pies fijos compara solo las filas 102 y 103 (suela): en 100 y 101 el pantalón se mueve al respirar.
- Los tamaños de `cuerpo` en `personajes.js` son estimados; contrastarlos con los sprites con `?cajas=1` en M2.
- `crearPelea` acepta un solo juego de `duraciones` para ambos luchadores; las del manifest son iguales en los ataques.

**Siguiente paso**
- Vuelta 4: T1.2 (bucle, teclado, render, `test_fps.py`, `test_controles.py`) y verificar M1.1 a M1.4 en el navegador.

## Vuelta 4 (M1 en el navegador)

**Hecho**
- M0.1 y M0.5 aprobados y marcados (M0 cerrado).
- Escena jugable de movimiento (bucle, render, teclado configurable), pruebas `test_movimiento`, `test_controles`, `test_fps`.
- Medidas de cuerpo ajustadas a los sprites (BUG-005), capa de Obsidiana (BUG-006), indicador al agacharse (BUG-007).
- Regresión: `evidencia/regresion/vuelta-004.txt`.

**Avisos**
- fps medidos en headless; en headless abrir otra pestaña no emite `blur`, la prueba lo despacha a mano.
- El cuadro 3 (índice 2) de `caer` de Obsidiana conserva un arco pequeño de capa.

**Siguiente paso**
- Vuelta 5: combate (T2.1) y rounds/HUD/energía (T2.2).

## Vuelta 5 (combate, rounds y HUD)

**Hecho**
- M1.1 a M1.4 aprobados y marcados (M1 cerrado).
- Combate (`core/combate.js`, `data/movimientos.js`), rounds (`core/round.js`), HUD, escena de pelea y `?cajas=1`.
- BUG-008 (empuje solapado), BUG-009 y BUG-010 (rótulo P1/P2) corregidos.
- Regresión `evidencia/regresion/vuelta-005.txt`: 201/201.

**Decisiones:** D-007 (empates y tiempo) y D-008 (frames de combate).

**Avisos**
- Sin probar: si golpe → patada agachada se pulsa en el último tick de la ventana, el rival quizá pueda bloquearla agachado.
- "Tiempo" (fin por cronómetro) solo está probado en Node.

**Siguiente paso**
- Vuelta 6: especiales (M2.6) e IA (M3.1 a M3.3).

## Vuelta 6 (especiales e IA)

**Hecho**
- M2.1 a M2.5 y M2.7 aprobados y marcados.
- 15 especiales (`core/comandos.js`, `core/proyectil.js`, `render/efectos.js`) e IA de 3 niveles (`core/ia.js`, `?ia=`, `?ia1=`, `?semilla=`).
- BUG-011, BUG-012 y BUG-013 corregidos.
- Regresión `evidencia/regresion/vuelta-006.txt`: 239/239.

**Decisiones:** D-009 a D-011. Sin cambio de daño (mediana normal vs normal 19.9 s).

**Avisos**
- Fácil y normal no reaccionan a tiempo a las patadas.
- En el navegador, Tundra con IA difícil repite mucho Embestida Glaciar (sin costo): revisar variedad y balance.

**Siguiente paso**
- Vuelta 7: pantallas y modos (M4.1 a M4.5).

## Vuelta 7 (pantallas, modos y audio)

**Hecho**
- M2.6 y M3.1 a M3.3 aprobados y marcados (19 criterios).
- Pantallas y gestor (`src/ui/`), Arcade (`core/arcade.js`), Versus con colores alternos, audio (`src/audio/audio.js`).
- BUG-014 (especiales accidentales de la IA) corregido.
- Regresión `evidencia/regresion/vuelta-007.txt`: 271/271 (245 Node + 26 navegador), 5 min 57 s.
- Capturas de `evidencia/M4/` revisadas una por una.

**Decisiones:** D-012 y D-013.

**Avisos**
- La regresión está al borde de los 6 min: acelerarla antes de sumar pruebas de navegador.
- Sonidos de especial y bloqueo sin ejercitar en el navegador; nadie ha escuchado el audio.
- M4.6: falta el control de volumen en pantalla (llega con M4.7).

**Siguiente paso**
- Vuelta 8: pausa y opciones (M4.7).

## Vuelta 8 (pausa, opciones, audio y regresión rápida)

**Hecho**
- M4.1 a M4.5 aprobados y marcados (24 criterios).
- Pausa y opciones (M4.7), `atenuarMusica` y niveles por bus (M4.6).
- BUG-015 (ayuda con teclas equivocadas) y BUG-016 (saturación en KO) corregidos.
- Colores alternos conservan la piel.
- Regresión `evidencia/regresion/vuelta-008.txt`: 291/291 en 154 s; 3 corridas en verde (`evidencia/M4/estabilidad.txt`).

**Decisiones:** D-014 y D-015 (navegador en 4 procesos, fps sola al final).

**Avisos**
- Nadie ha escuchado el audio; solo se midió.
- La regresión regenera capturas de M0 a M3.
- M5: los fps con efectos en ventana visible siguen sin medirse.

**Siguiente paso**
- Vuelta 9: M5.

## Vuelta 9 (M5: verificación y documentación)

**Hecho**
- M4.6 y M4.7 aprobados y marcados (26 criterios).
- `test_pelea_completa.py`, fps con efectos (headless y ventana visible), capturas, `README.md`, documentos al día, `evidencia/M5/`.
- BUG-017 (Enter repetido en el pie del título) corregido.
- Regresión final en `evidencia/regresion/vuelta-009.txt` (se repitió tras el último cambio de documentos).

**Avisos**
- El audio se midió pero ninguna persona lo ha escuchado.
- Fps medidos solo en este equipo.

**Siguiente paso**
- Esperar la aprobación de M5.1 a M5.8 por el orquestador.

## Vuelta 10 (cierre)

**Hecho**
- M5.1 a M5.8 aprobados y marcados: 34 de 34 criterios.
- Limitaciones añadidas a `README.md`; línea inicial de `docs/ARQUITECTURA.md` al día.
- Sin cambios de código, assets ni pruebas.
- Regresión de cierre: `evidencia/regresion/vuelta-010.txt`.

**Vueltas por hito**
- M0: vueltas 1 a 3.
- M1: vuelta 4.
- M2: vueltas 5 y 6.
- M3: vuelta 6.
- M4: vueltas 7 y 8.
- M5: vuelta 9 (cierre documental en la 10).

**Bugs**
- 17 registrados (BUG-001 a BUG-017), todos corregidos y con prueba.
- 3 regresiones: BUG-008, BUG-012 y BUG-017.
