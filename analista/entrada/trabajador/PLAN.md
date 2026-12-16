# PLAN — RUDOS: Pixel Arena

Fuente de verdad: `SPEC.md`. IDs de criterios en orden del SPEC:
M0.1-M0.5 (assets), M1.1-M1.4 (motor), M2.1-M2.7 (combate), M3.1-M3.3 (IA), M4.1-M4.7 (contenido y modos), M5.1-M5.8 (calidad). Total 34.

Detalle de módulos e interfaces: `docs/ARQUITECTURA.md`. Motivos de las decisiones: `docs/DECISIONES.md` (D-001...).

---

## 1. Resumen de decisiones clave

| Tema | Decisión | Ref |
|---|---|---|
| Sprites, fondos, audio | **Generación procedural original por script en Node** (cero dependencias), resultado CC0 propio registrado en `CREDITS.md`. Descargas externas solo como plan B puntual. | D-001, D-002 |
| Formato de sprites | Hojas PNG pre-renderizadas offline (encoder PNG propio con `node:zlib`) + JSON por personaje con hurtboxes/hitboxes por frame derivadas del esqueleto. | D-002, D-003 |
| Resolución | Canvas interno 480x270, escalado entero por CSS (`image-rendering: pixelated`). Celda de sprite **160x128** con ancla en los pies (x=80, y=120). Ningún píxel opaco en el borde de la celda. | D-004, D-019 |
| Alturas de ataque | Alto (golpe alto, de suelo), medio, bajo (barrido), aéreo. Contacto siempre geométrico; el bloqueo depende de la altura. | D-014, D-020 |
| Bucle | Paso fijo 60 Hz con acumulador, render con `requestAnimationFrame`. | D-005 |
| Núcleo | Simulación pura y determinista (sin DOM/canvas/audio), RNG con semilla. Corre en Node. | D-006 |
| Datos | Personajes, movimientos y escenarios en módulos ESM `src/data/*.js` compartidos por juego, generador y pruebas. | D-007 |
| Pruebas | `node:test` (unitarias, `tests/*.test.js`) + navegador automatizado con Playwright para Python 1.66.0 y Chrome del sistema (`channel="chrome"`): `tests/e2e/*.test.js` (node:test) lanzan `tests/e2e/py/*.py`. | D-009, D-010, D-017 |
| Dependencias | Sin dependencias npm (ni runtime ni dev). Playwright Python 1.66.0 en entorno virtual local `.venv/` (versiones fijas en `tests/e2e/py/requirements.txt`; `.venv/` en `.gitignore`). No se toca el Python del sistema. | D-008, D-023 |
| Rutas | Estructura real del repo: `server/`, `scripts/`, `tests/` plano, `assets/{sprites,backgrounds,sfx,music}`. | D-022 |

---

## 2. Arquitectura (resumen)

```
trabajador/
  index.html              canvas 480x270 + carga de src/main.js
  package.json            "type":"module"; scripts start, test, regresion (+ assets, validar-assets, e2e)
  server/
    server.js             servidor estático (node:http, MIME correctos para ESM)
  src/
    main.js               arranque: carga manifest/assets, crea loop y SceneManager
    core/                 loop.js (paso fijo), rng.js (mulberry32), events.js, perf.js (fps),
                          loader.js (lee assets/manifest.json)
    engine/   [PURO]      match.js, fighter.js, physics.js, collision.js, combat.js,
                          specials.js, inputBuffer.js, rounds.js, camera.js, arcade.js
    ai/       [PURO]      ai.js (produce InputFrame), levels.js
    data/     [PURO]      characters.js, moves.js, stages.js, defaults.js (teclas, reglas)
    input/                keyboard.js (DOM) + bindings.js [PURO]
    render/               renderer.js, sprites.js, hud.js, effects.js, text.js
    audio/                audio.js (WebAudio, buses master/music/sfx), nullAudio.js
    ui/                   sceneManager.js, settings.js (localStorage)
    ui/scenes/            title.js, mainMenu.js, ... (una escena por archivo)      [CARPETA NUEVA]
    testapi.js            window.__RUDOS__ solo con ?test=1
  assets/                 GENERADO por `npm run assets`
    manifest.json
    sprites/              <id>.png, <id>.json (8 personajes) y fx-<nombre>.png (efectos)
    backgrounds/          <escenario>-<capa>.png
    sfx/                  golpe.wav, bloqueo.wav, especial.wav, ko.wav, menu.wav
    music/                menu.wav, pelea.wav
  scripts/
    regresion.js          corre la suite y escribe evidencia/regresion/vuelta-NNN.txt
    validar-assets.js     valida manifest, archivos, dimensiones, bordes, WAV, créditos
    gen/                  generadores de assets                                     [CARPETA NUEVA]
                          png.js, raster.js, skeleton.js, poses.js, chars.js, stages.js,
                          wav.js, synth.js, sfx.js, music.js, build.js
  tests/
    *.test.js             node:test (unitarias e integración en Node), `npm test`
    e2e/                  navegador automatizado, `npm run e2e`                     [CARPETA NUEVA]
      smoke.test.js       ejecutado con `node --test` (T-01); lanza py/smoke.py vía `ejecutarPy`
      py/                 scripts Playwright-Python + requirements.txt (versiones fijas)
  docs/                   ARQUITECTURA.md, DECISIONES.md
  evidencia/              regresion/, capturas/, assets/ [NUEVA], perf/ [NUEVA], *.txt
```

**Carpetas nuevas propuestas** (no existen aún; el coder debe crearlas y añadirlas a `tests/estructura.test.js` cuando las cree): `src/ui/scenes/`, `scripts/gen/`, `tests/e2e/`, `evidencia/assets/`, `evidencia/perf/`. No se crean `tools/`, `tests/unit/`, `assets/stages/`, `assets/audio/`, `assets/fx/` ni `src/assets/`: los efectos van en `assets/sprites/fx-*.png` y el cargador en `src/core/loader.js`.

**Archivos e2e:** solo `tests/e2e/smoke.test.js` tiene nombre fijo (se ejecuta con `node --test`). El resto de pruebas de navegador (`flujo`, `capturas`, `fps`) siguen el patrón fijado en T-01: envoltorio `tests/e2e/<nombre>.test.js` (node:test) + script `tests/e2e/py/<nombre>.py` (Playwright Python); en este plan se citan por su nombre base.

Reglas de aislamiento:
- `engine/`, `ai/`, `data/`, `input/bindings.js`, `core/loop.js`, `core/rng.js` no tocan `window`, `document`, canvas ni audio. Una prueba (`tests/pureza.test.js`) importa todos esos módulos en Node y busca por texto referencias prohibidas (`document`, `window`, `AudioContext`, `getContext`).
- El motor recibe dos `InputFrame` por tick (`{up,down,left,right,punch,kick}` absolutos) y devuelve una lista de **eventos** (`hit`, `block`, `whiff`, `special`, `ko`, `roundStart`, `fight`, `timeUp`, `matchEnd`...). Render, audio y UI solo consumen estado + eventos.
- La IA implementa la misma interfaz que el teclado: `next(matchState, playerIndex) -> InputFrame`.
- RNG de simulación con semilla (dentro de `MatchState`); efectos visuales usan otro RNG para no alterar el determinismo.
- Pantallas: `SceneManager` con pila (la pausa es una escena superpuesta). Escenas: `title`, `mainMenu`, `charSelect`, `stageSelect`, `vsIntro`, `fight`, `pause`, `options`, `controls`, `arcadeLadder`, `ending`, `results`.

---

## 3. Estrategia de assets

### 3.1 Camino principal: generación procedural (D-001)

Motivo: conseguir 8 personajes **coherentes entre sí** con las 10 animaciones exigidas y licencia CC0/CC-BY en bancos públicos es improbable (los packs gratuitos de luchadores suelen traer 1-2 personajes, animaciones incompletas o tamaños distintos), sin herramienta de navegador, con red parcial (npm dio ECONNRESET). Generar por script elimina ese riesgo, es 100 % original y reproducible (`npm run assets`).

**Sprites (M0.1)** — `scripts/gen/`:
1. `png.js`: encoder/decoder PNG RGBA propio (`node:zlib` deflate/inflate, CRC32). Sin npm.
2. `skeleton.js`: esqueleto 2D de 11 huesos (cadera, torso, cuello, cabeza, brazo sup./inf. x2, pierna sup./inf. x2) con proporciones por personaje (alto, ancho de torso, tamaño de cabeza, grosor de extremidades).
3. `poses.js`: fotogramas clave por animación como ángulos de articulación + desplazamiento de cadera; interpolación a N frames. Modificadores de estilo por personaje (postura abierta, rebote, guardia alta).
4. `raster.js`: rasteriza partes como cápsulas/polígonos/elipses en una celda de **160x128**, sombreado de 3 tonos por paleta (base, sombra, luz), contorno oscuro de 1 px, sin antialias (pixel-art). Ancla (pies, centro-abajo) en x=80, y=120; personaje de pie de ~96-108 px de alto (cabeza entre y=12 y y=24). Margen de seguridad de 2 px en los cuatro bordes: si una pose (patada extendida, capa, accesorio) se sale, el generador falla en lugar de recortar.
5. `chars.js`: por personaje aplica paleta + **accesorio distintivo** (bufanda con física simple, máscara con cuernos, capa de escamas, barba, cabello en llamas, cabeza robótica, corona/capa) dibujado como capa adicional anclada a huesos.
6. Salida por personaje: `assets/sprites/<id>.png` (filas = animaciones, columnas = frames, celda 160x128, máx. 8 columnas) y `assets/sprites/<id>.json` (por frame: `anchor`, `hurtboxes[]`, `hitbox` si es frame activo, `pushbox`).

Animaciones obligatorias (id interno, frames mínimos): reposo `idle` 4, caminar `walk` 6, saltar `jump` 4, agacharse `crouch` 2, golpe `punch` 3, patada `kick` 4, especial `special` 5, recibir golpe `hit` 2, caer `fall` 5, victoria `win` 4. Estas 10 siguen siendo el mínimo exigido por el validador.
Extras que necesita el motor (mismo generador, declaradas en el manifest como animaciones adicionales): `highPunch` (golpe alto, 4 frames), `block`, `crouchBlock`, `crouchPunch`, `crouchKick` (barrido), `jumpKick`, `special2`, `getup`. Total 18 filas por hoja. Efectos en `assets/sprites/fx-*.png` (chispa de golpe, chispa de bloqueo, proyectil por personaje, polvo).

Tamaño de hoja por personaje: ancho 8 x 160 = 1280 px; alto 18 x 128 = 2304 px (`size: [1280, 2304]`). Las filas con menos de 8 frames dejan celdas transparentes.

**Fondos (M0.2)** — `scripts/gen/stages.js`: 4 escenarios de 960x270 en 2-3 capas PNG con parallax (cielo/lejano, medio, suelo), generados con formas, degradados en bandas (dithering ordenado) y siluetas, con semilla fija. Salida `assets/backgrounds/<escenario>-<capa>.png`. Línea de suelo en y=250 del canvas (los pies del ancla se dibujan ahí; la celda de 128 px cabe entera: 250-120 = 130 >= 0).

**Audio (M0.3, M0.4)** — `scripts/gen/wav.js` (escritor WAV PCM 16 bit mono 22050 Hz) + `synth.js` (osciladores cuadrada/triángulo/sierra/ruido, envolventes ADSR, filtro paso bajo de un polo):
- SFX (`assets/sfx/`): `golpe` (ruido + caída de tono, ~0.15 s), `bloqueo` (clic metálico, ~0.12 s), `especial` (barrido ascendente, ~0.6 s), `ko` (impacto grave + eco, ~1.2 s), `menu` (blip, ~0.08 s).
- Música (`assets/music/`): `menu` (tempo 100, progresión menor, >=30 s, en bucle) y `pelea` (tempo 150, bajo + arpegio + batería de ruido, >=45 s, en bucle). Secuenciador por patrones en datos.

**Créditos (M0.5)**: cada archivo generado se registra en `CREDITS.md` con ruta, "autor: proyecto RUDOS (generado por `scripts/gen/<script>`)", URL = ruta del script en el repo, licencia CC0. Si se descarga algo externo, mismo registro con URL real, autor y licencia.

### 3.2 Plan B (solo si la calidad procedural se rechaza, puntual por categoría)

| Categoría | Fuente candidata | Licencia | Estado |
|---|---|---|---|
| SFX | Kenney.nl, packs de sonidos de impacto/interfaz (buscar en `https://kenney.nl/assets` con filtro audio) | CC0 | por verificar (dominio responde 200) |
| Música | OpenGameArt, búsqueda `https://opengameart.org/art-search-advanced` tipo Music, licencia CC0/CC-BY | CC0/CC-BY | por verificar |
| Fondos | OpenGameArt (2D Art, "background"/"parallax"), itch.io `https://itch.io/game-assets/free` | CC0/CC-BY | por verificar |
| Sprites | No se usa banco externo para luchadores (riesgo de inconsistencia entre 8 personajes). Si el orquestador lo exige, solo packs CC0 con las 10 animaciones; por verificar. | — | — |

Regla: no se usa ningún archivo sin leer antes su licencia en la página; si no se puede descargar con `curl -L`, hay que pedir ayuda humana en el reporte indicando la URL exacta. Un asset externo debe reescalarse/recolocarse a la celda 160x128 con ancla (80,120) y pasar las mismas reglas del validador.

### 3.3 Manifest y validación automática

`assets/manifest.json` (generado por `scripts/gen/build.js`):
```json
{
  "version": 1,
  "frame": { "w": 160, "h": 128, "anchor": [80, 120] },
  "requiredAnimations": ["idle","walk","jump","crouch","punch","kick","special","hit","fall","win"],
  "minFrames": { "idle":4,"walk":6,"jump":4,"crouch":2,"punch":3,"kick":4,"special":5,"hit":2,"fall":5,"win":4 },
  "extraAnimations": ["highPunch","block","crouchBlock","crouchPunch","crouchKick","jumpKick","special2","getup"],
  "characters": {
    "kaira": { "sheet": "sprites/kaira.png", "data": "sprites/kaira.json", "size": [1280, 2304],
               "animations": {
                 "idle":      { "row": 0,  "frames": 4, "fps": 8,  "loop": true },
                 "highPunch": { "row": 10, "frames": 4, "fps": 12, "loop": false }
               } }
  },
  "fx": { "hit-spark": { "file": "sprites/fx-hit-spark.png", "size": [192, 48], "frames": 4 } },
  "stages": { "mercado": { "layers": [ { "id": "cielo", "file": "backgrounds/mercado-cielo.png", "size": [960, 270], "parallax": 0.1 } ] } },
  "audio": {
    "sfx":   { "golpe": { "file": "sfx/golpe.wav", "minDur": 0.05 } },
    "music": { "menu":  { "file": "music/menu.wav", "minDur": 30 } }
  }
}
```

`scripts/validar-assets.js` (también envuelto como `tests/assets.test.js`) falla si:
1. Hay menos de 8 personajes, 4 escenarios, los 5 SFX (`golpe`,`bloqueo`,`especial`,`ko`,`menu`) o las 2 músicas (`menu`,`pelea`).
2. Falta alguna de las 10 animaciones requeridas o tiene menos frames que `minFrames`; o falta alguna de `extraAnimations` que usa el motor (incluida `highPunch`).
3. Un archivo declarado no existe, o sus dimensiones reales (cabecera IHDR) difieren de `size`; o `size` no es múltiplo exacto de la celda 160x128 en hojas de personaje.
4. Algún frame declarado está vacío (0 píxeles con alfa > 0, decodificando el PNG) o todos los frames de una animación de >1 frame son idénticos.
5. Dos personajes son casi iguales: el frame 0 de `idle` de cada par difiere en menos del 20 % en silueta o del 15 % en color (prueba de "8 personajes distintos").
6. Un frame activo de `punch`, `highPunch`, `kick`, `special`, `crouchPunch`, `crouchKick`, `jumpKick` no tiene `hitbox`, o cualquier frame no tiene `hurtboxes`.
7. Un WAV no es RIFF/WAVE PCM válido, dura menos de `minDur` o es silencio (RMS < 0.01).
8. Algún archivo bajo `assets/` (incluido `manifest.json`) no aparece por ruta en `CREDITS.md`, o una entrada de `CREDITS.md` no tiene URL, autor y licencia.
9. **Anti-recorte:** algún frame (de personaje o de fx) tiene un píxel con alfa > 0 en el borde de su celda (fila 0, última fila, columna 0 o última columna de la celda). El mensaje indica personaje, animación, frame y borde.
10. **Alcance del golpe alto:** el `highPunch` de cada personaje solapa verticalmente la hurtbox de cabeza de `crouch` de CADA rival (todos los pares; D-020).
11. **Extremidad atacante (D-024):** las hurtboxes cubren al menos el 60 % de cada hitbox en los frames activos de todos los ataques.
12. **Pies (B-007):** cada pose declara qué pies apoya y cada pie apoyado toca la línea de suelo (tolerancia 2 px) en los píxeles reales; en `idle`, `crouch`, `block`, `crouchBlock` y `win` se exigen los dos.

> Desde T-03B la regla 1 exige los 8 personajes (el validador falla con menos). Excepción `sinAtaque` de la regla 6: especiales que no atacan (curación de DON CEIBA, D-025). Los efectos comunes usan los ids `hit-spark`, `block-spark` y `polvo`, cada uno con `data`. El movimiento de los proyectiles lo hace el motor; los `fx` solo aportan frames y hitboxes.

Evidencia visual: `scripts/gen/build.js` escribe además `evidencia/assets/hoja-<id>.png` (hoja de contacto ampliada x2 con etiquetas de animación y rejilla de celdas), `evidencia/assets/elenco.png` (los 8 personajes en `idle` lado a lado) y `evidencia/assets/fondos.png`, para revisión visual del orquestador.

---

## 4. Estrategia de pruebas

### 4.1 Node (`node:test`, `npm test` = `node --test tests/*.test.js`)
| Archivo | Qué prueba | Criterios |
|---|---|---|
| `tests/servidor.test.js` | servidor levanta en puerto libre, `index.html` 200, `.js` con `text/javascript`, 404 correcto, sin salir de la raíz (path traversal) | soporte |
| `tests/estructura.test.js` | carpetas clave y scripts de `package.json` | soporte |
| `tests/progreso.test.js` | `PROGRESO.md` tiene exactamente los 34 IDs del SPEC en orden | soporte |
| `tests/pureza.test.js` | módulos puros no referencian DOM/audio | soporte M5.1 |
| `tests/png.test.js` | encoder/decoder PNG ida y vuelta, CRC | soporte M0.1 |
| `tests/assets.test.js` | validador de 3.3 (reglas 1-10), con pruebas negativas sobre copias temporales (p.ej. frame con píxel en el borde debe fallar) | M0.1-M0.5 |
| `tests/wav.test.js` | cabecera y duración de un WAV sintético conocido | M0.3, M0.4 |
| `tests/loop.test.js` | con reloj simulado: 1 s a 60/144/30 Hz de render produce 60±0 updates; tope anti-espiral (máx 5 pasos por frame) | M1.1 |
| `tests/bindings.test.js` | mapeo tecla->acción, reasignación, conflictos, persistencia serializable | M1.2 |
| `tests/movement.test.js` | caminar, saltar (arco y aterrizaje), agacharse, voltear al cruzar, límites y cámara | M1.3, M1.4 |
| `tests/collision.test.js` | intersección AABB, hitbox vs hurtbox, hitbox no golpea si no hay solape, un golpe impacta una sola vez | M2.1 |
| `tests/combat.test.js` | daño, retroceso, hitstun; matriz alto/medio/bajo/aéreo x defensa (ver T-10); chip/blockstun; entrada de `highPunch` (→+P) | M2.2, M2.3 |
| `tests/combos.test.js` | cadena golpe->golpe->patada conecta 3 hits con el rival en hitstun continuo; contador de combo; escalado de daño | M2.4 |
| `tests/meters.test.js` | energía sube al pegar/recibir/bloquear, tope 100, vida no negativa | M2.5 |
| `tests/specials.test.js` | detección de secuencias (↓↘→+P, →↓↘+P, ↓↙←+K...) con ventana de frames, invertidas al mirar a la izquierda, rechazo de secuencias incompletas/lentas, consumo de energía y bloqueo sin energía, prioridad especial > golpe alto > golpe, para los 8 personajes | M2.6 |
| `tests/rounds.test.js` | mejor de 3, cronómetro 99 s (5940 ticks), victoria por tiempo (más vida), empate, eventos `roundStart`/`fight`/`ko` | M2.7 |
| `tests/ai.test.js` | 3 niveles; en N ticks simulados la IA camina, ataca, bloquea y usa especial (conteo de eventos); en difícil bloquea >=70 % de ataques del jugador al alcance (con la postura correcta según altura) vs <=30 % en fácil; partidas IA vs IA terminan | M3.1-M3.3 |
| `tests/roster.test.js` | 8 personajes con nombre, estilo, frase de victoria, estadísticas distintas entre sí (ningún par con vida+velocidad+salto+daño idénticos), 1-2 especiales con al menos uno con `energyCost > 0`; todos tienen `highPunch` y `crouchKick`; 4 escenarios | M4.1, M4.2 |
| `tests/scenes.test.js` | transiciones de la máquina de estados de pantallas | M4.3 |
| `tests/arcade.test.js` | escalera de 7 rivales, jefe último, avanzar/continuar, termina en `ending` | M4.4 |
| `tests/settings.test.js` | volumen 0-100 se aplica a buses, dificultad y controles persistidos | M4.6, M4.7 |
| `tests/determinismo.test.js` | misma semilla + mismos inputs = mismo hash de estado tras 3000 ticks | soporte |
| `tests/bugs.test.js` | `BUGS.md` sin abiertos críticos/altos; cada bug cerrado cita una prueba existente | M5.6 |
| `tests/docs.test.js` | toda ruta citada entre comillas invertidas en `docs/ARQUITECTURA.md` y en el árbol de `PLAN.md` sección 2 existe en disco (las marcadas como planeadas se exigen desde T-18; se ignoran las listas explícitas de rutas que "no se crean") | M5.7 |

### 4.2 Navegador (`npm run e2e`, carpeta `tests/e2e/`)
- Runner (fijado en T-01, D-009): cada `tests/e2e/*.test.js` es una prueba `node:test` que, mediante el helper `ejecutarPy` (`tests/e2e/helpers.js`), lanza un script Playwright-Python de `tests/e2e/py/*.py` con el intérprete de `.venv/` y lee su resultado en JSON (éxito, errores de consola, capturas, métricas). Se ejecutan con `node --test`.
- Librería: Playwright para Python 1.66.0 con `channel="chrome"` (Chrome 159 del sistema; Edge `channel="msedge"` como alternativa). No se descargan navegadores. Sin paquete npm de Playwright.
- Entorno (D-023): `.venv/` local dentro de `trabajador/` (en `.gitignore`), creado con `py -3.12 -m venv .venv` y `.venv\Scripts\pip install -r tests/e2e/py/requirements.txt`. Si falta, `ejecutarPy` falla con un mensaje que indica esos dos comandos (cuenta como FALLA en la regresión). No se usa ni modifica el Python del sistema.
- Servidor: la prueba arranca `node server/server.js` (env `PORT=5173` o puerto libre). URL de prueba `/?test=1&seed=1234`.
- Toda prueba registra `page.on('console')` tipo `error` y `page.on('pageerror')`; cualquier ocurrencia = prueba fallida y bug en `BUGS.md`.
- `tests/e2e/smoke.test.js` (desde T-01): abre, sin errores, captura `evidencia/capturas/00-smoke.png`.
- e2e `flujo` (M5.2): título -> menú -> Versus/Arcade -> selección de personaje (teclas) -> escenario -> pelea completa simulando teclas con `page.keyboard` (P1 humano scriptado contra CPU fácil) hasta `matchEnd` (por KO o tiempo; timeout 8 min, peor caso 3 x 99 s) -> pantalla de resultados. Verifica por `window.__RUDOS__.scene()` y eventos.
- e2e `capturas` (M5.3): `evidencia/capturas/01-titulo.png, 02-menu.png, 03-seleccion-personaje.png, 04-seleccion-escenario.png, 05-round1.png, 06-fight.png, 07-pelea.png, 08-ko.png, 09-pausa.png, 10-opciones.png, 11-controles.png, 12-arcade-escalera.png, 13-final.png, 14-resultados-versus.png` y una por escenario `escenario-<id>.png`.
- e2e `fps` (M1.1, M5.4): ver 4.3.

### 4.3 Medición de 60 fps
1. **Node** (`tests/loop.test.js`): el paso fijo produce exactamente 60 updates por segundo simulado, independiente de la frecuencia de render.
2. **Navegador**: `src/core/perf.js` registra por frame `dt` de `requestAnimationFrame`, tiempo de `update` y de `render`. La e2e `fps` lanza una pelea CPU difícil vs CPU difícil con efectos (chispas, proyectiles, sacudida de cámara, partículas forzadas al máximo con `?test=1&fxstress=1`), descarta 2 s de calentamiento y mide 20 s.
   - Umbrales de aprobación: fps medio >= 58; p95 de `dt` <= 20 ms; frames con `dt` > 33 ms <= 1 %; p99 de (update+render) <= 8 ms (holgura sobre 16.7 ms); updates lógicos por segundo = 60 ± 1.
   - Chrome se lanza con `--disable-background-timer-throttling --disable-renderer-backgrounding`; si headless no entrega 60 Hz de rAF, se corre en modo headed (`headless: false`) y se documenta.
   - Salida: `evidencia/perf/fps-<fecha>.json` y resumen en `evidencia/perf/fps.txt`.

### 4.4 Fallback si Playwright no se instala (histórico; resuelto en T-01 con la opción 2)
Decisión del orquestador (vuelta 002): M5.2 se cumple con Playwright para Python; no se insiste con npm.
1. Reintentar `npm i -D playwright-core` con `--fetch-retries=5 --fetch-retry-mintimeout=20000`; probar registry alterno no es aceptable sin aprobación.
2. **Playwright para Python** (`py -3.12 -m pip install playwright`, usar `channel="chrome"`): sigue siendo Playwright (cumple M5.2 literalmente). Pruebas e2e en `tests/e2e/py/` (carpeta nueva solo si se activa este fallback).
3. Último recurso: cliente CDP propio sin dependencias (`scripts/cdp.js`: lanza `chrome.exe --headless=new --remote-debugging-port`, usa `fetch` + `WebSocket` global de Node 24; `Input.dispatchKeyEvent`, `Page.captureScreenshot`, `Runtime.consoleAPICalled`, `Runtime.exceptionThrown`). Cubre M5.3/M5.4, pero M5.2 quedaría como objeción formal ante el orquestador.

### 4.5 `npm run regresion`
- `scripts/regresion.js` ejecuta hoy `node --test --test-reporter=spec tests/*.test.js` (incluye `tests/progreso.test.js`, que sustituye a un verificador aparte de PROGRESO, y `tests/assets.test.js` desde T-02, que envuelve a `scripts/validar-assets.js`). Desde T-01 añade la e2e smoke (`node --test tests/e2e/smoke.test.js`); desde T-17, `flujo`, `capturas` y `fps`.
- Número de vuelta: `--vuelta N` o variable `VUELTA`; si no, el máximo `vuelta-NNN.txt` existente + 1; si el archivo existe, `vuelta-NNN-rK.txt` (D-018). Escribe `evidencia/regresion/vuelta-NNN.txt` con fecha, versión de Node, salida completa y última línea `RESUMEN: total=x aprobadas=y fallidas=z RESULTADO=PASA|FALLA`. Código de salida != 0 si falla.
- Una suite e2e marcada obligatoria que no puede ejecutarse cuenta como FALLA (no "omitida").

---

## 5. Elenco y escenarios (originales)

Estadísticas: vida en puntos; velocidad, salto y daño como multiplicadores. Notación relativa a la dirección a la que mira: ↓ abajo, → adelante, ← atrás, P golpe, K patada. Todos los especiales `E:50` consumen 50 de energía (de 100).

| Id | Nombre | Estilo | Rasgo visual | Vida | Vel | Salto | Daño | Especial 1 | Especial 2 (E:50) | Frase de victoria |
|---|---|---|---|---|---|---|---|---|---|---|
| kaira | KAIRA | Danza de viento, patadas acrobáticas | Bufanda verde larguísima que ondea, trenza | 900 | 1.25 | 1.15 | 0.90 | Ráfaga Alisio ↓↘→+P (proyectil de aire) | Remolino Ciclón →↓↘+K (patada giratoria ascendente) | "El viento no se detiene a mirar atrás." |
| tolo | TOLO MAZA | Fuerza bruta, golpes pesados | Torso enorme, máscara roja con dos cuernos cortos | 1150 | 0.80 | 0.85 | 1.25 | Terremoto ↓↓+P (pisotón con onda baja) | Embestida Toro ←→+P (carga con armadura) | "Te avisé que dolería." |
| teo | TEO CHISPA | Boxeo eléctrico, ráfagas rápidas | Cabeza rapada con un zigzag pintado en la nuca, gafas de soldador sobre la frente, guantes azules enormes con cables | 950 | 1.15 | 1.00 | 0.95 | Gancho Voltio →↓↘+P (uppercut) | Tormenta de Puños ↓↘→+P (ráfaga de 5 golpes) | "¡Ni sentiste el primer chispazo!" |
| ofira | OFIRA | Estilo serpiente, alcance largo y ataques bajos | Capa de escamas verde jade con reflejos dorados hasta los tobillos, máscara de serpiente con ojos rasgados ámbar | 900 | 1.10 | 1.10 | 1.00 | Colmillo Rastrero ↓↙←+K (barrida deslizante) | Muda de Piel ↓↘→+K (deja una piel vacía, reaparece tras el rival + golpe) | "Quien parpadea, ya fue mordido." |
| ceiba | DON CEIBA | Maestro anciano, estilo raíz, defensa y contraataque | Barba blanca hasta la cintura, sombrero de palma, bastón de rama con hojas | 1000 | 0.90 | 0.90 | 1.05 | Raíz Profunda ↓↘→+P (raíces que surgen del suelo a distancia) | Savia Antigua ↓↓+K (recupera 15 % de vida) | "Paciencia, joven brote." |
| ascua | ASCUA | Muay de brasas, rodillas y codos | Cabello naranja en forma de llama, vendas en brazos | 950 | 1.05 | 1.05 | 1.10 | Rodilla Candente →↓↘+K (rodilla voladora) | Llamarada ↓↘→+P (bola de fuego grande) | "Arde quien se acerca demasiado." |
| tuerca | TUERCA | Autómata de chatarra, alcance y zona | Cabeza de cubo con un solo lente ámbar y antena doblada, brazos de pistón | 1050 | 0.85 | 0.80 | 1.15 | Pistón Extendido ←→+P (puñetazo telescópico) | Imán Oxidado ↓↙←+P (atrae al rival hacia sí) | "Objetivo neutralizado. Reiniciando sonrisa." |
| obsidio | OBSIDIO (jefe final) | Señor de la arena, golpes de cristal | Armadura de obsidiana negra, corona de cristales violeta, capa | 1300 | 0.95 | 0.95 | 1.30 | Lanza de Vidrio ↓↘→+P (proyectil rápido) | Cúpula Prisma ↓↙←+K (estallido de cristales alrededor) | "Esta arena me pertenece. Y ahora tú también." |

Revisión de originalidad (D-021): se sustituyó el antiguo personaje de capucha con orejas puntiagudas (sugería murciélago) por OFIRA; se cambió el cabello en punta amarillo de TEO (asociable a un anime conocido) y el ojo rojo único de TUERCA (asociable a un robot de cine). El resto no evoca personajes comerciales concretos.

Movimientos normales comunes (todos los personajes; frame data por personaje varía en startup/daño/alcance):
| Id | Nombre en pantalla | Entrada (en suelo salvo aéreo) | Altura | Notas |
|---|---|---|---|---|
| `punch` | Golpe | P (neutral) | medio | cancelable en `punch` y `kick` |
| `kick` | Patada | K (neutral o adelante) | medio | cancelable en especial |
| `highPunch` | Golpe alto | → + P | **alto** | mazazo descendente al rostro; startup lento (~18 f), no cancelable; hitbox desde la altura de la cabeza de pie hasta la de la cabeza agachada |
| `crouchPunch` | Puño bajo | ↓ + P | bajo | rápido |
| `crouchKick` | Barrido | ↓ + K | bajo | derriba (knockdown) |
| `jumpKick` | Patada aérea | K en el aire | aéreo | se bloquea como alto |

Prioridad de entrada al pulsar P: especial (si la secuencia coincide) > golpe alto (→ mantenido) > golpe. Con P1 por defecto: golpe alto = D + F mirando a la derecha (A + F mirando a la izquierda).

Escenarios:
| Id | Nombre | Descripción visual |
|---|---|---|
| mercado | Mercado Flotante del Lirio | Canales al atardecer, barcas con farolillos, toldos de colores, agua naranja-violeta |
| azotea | Azotea de Ciudad Brea | Noche lluviosa, letreros neón inventados, tanques de agua, rascacielos en silueta |
| cantera | Cantera de los Ecos | Desierto rocoso al mediodía, paredes escalonadas, polvo, cielo blanco-azul |
| ciudadela | Ciudadela de Obsidiana (jefe) | Plataforma negra sobre lava, cristales violeta flotando, cielo púrpura con grietas |

Historia breve (para pantalla de final de Arcade): Obsidio convoca a luchadores a su arena para absorber su espíritu; vencerlo libera la Ciudadela. Final genérico + frase del personaje ganador.

---

## 6. Tareas (una por vuelta)

Cada tarea termina con: `npm run regresion` -> `evidencia/regresion/vuelta-NNN.txt`, `BITACORA.md` actualizado, bugs en `BUGS.md`. Formato: **Cubre** / **Archivos** / **Verificación** / **Evidencia**.

### M0 — Assets

**T-01 Infraestructura, servidor, pruebas y navegador automatizado**
- Estado: completada en vuelta 002 (aprobada). Playwright para Python 1.66.0 + Chrome 159 del sistema; smoke e2e vía `ejecutarPy` (D-009, D-023).
- Cubre: soporte de M5.1, M5.2, M5.8 (base de todas).
- Archivos: `package.json` (añadir scripts `assets`, `validar-assets`, `e2e`), `index.html`, `src/main.js` (pantalla "cargando" en canvas), `tests/e2e/smoke.test.js`, `scripts/regresion.js` (incluir smoke), `tests/estructura.test.js` (añadir `tests/e2e`), `CREDITS.md`, `BUGS.md`, `BITACORA.md`, `docs/DECISIONES.md` (runner e2e elegido).
- Verificación: `npm test` pasa; instalación de Playwright (o fallback 4.4 documentado en D-009); smoke abre la página en Chrome del sistema sin errores de consola.
- Evidencia: `evidencia/t01-instalacion.txt` (salida de npm/pip), `evidencia/capturas/00-smoke.png`, `evidencia/regresion/vuelta-NNN.txt`.

**T-02 Generador de sprites: PNG, esqueleto, poses y primer personaje**
- Cubre: M0.1 (parcial: pipeline + `kaira` completa).
- Archivos: `scripts/gen/png.js`, `raster.js`, `skeleton.js`, `poses.js`, `chars.js`, `build.js`, `scripts/validar-assets.js` (reglas 2-4, 6 y 9), `src/data/characters.js` (rasgos visuales de kaira), `tests/png.test.js`, `tests/assets.test.js` (versión inicial), `tests/estructura.test.js` (añadir `scripts/gen`, `evidencia/assets`).
- Verificación: `npm run assets` genera `assets/sprites/kaira.png` (1280x2304) y `kaira.json` con las 10 animaciones + 8 extras (incluida `highPunch`) y frames mínimos; hurtboxes/hitboxes presentes; ningún píxel opaco en bordes de celda (regla 9, con prueba negativa); el PNG abre en el navegador (smoke dibuja `idle`).
- Evidencia: `evidencia/assets/hoja-kaira.png`, `evidencia/t02-assets.txt` (salida del validador).

**T-03 Los 8 personajes (dividida en T-03A y T-03B por decisión del orquestador, vuelta 004)**
- Cubre: M0.1 (se cumple solo al terminar T-03B).
- Cada personaje define proporciones, torso/cabeza, ropa, accesorios y poses propias (`idle`, `special`, `special2`, `win` y forma de caminar); las poses base pueden compartirse.

**T-03A TOLO MAZA, OFIRA y TUERCA** (vuelta 004)
- Archivos: `scripts/gen/*`, `assets/sprites/*`, `assets/manifest.json`, `scripts/validar-assets.js`, `tests/assets.test.js`.
- Verificación: 4 personajes x 18 animaciones; regla 5 compara silueta además de color; regla 10 entre todos los pares; hurtbox en la extremidad que golpea (D-024); validador informa que faltan 4.
- Evidencia: `evidencia/assets/hoja-<id>-1.png` y `-2.png`, `<id>-detalle.png`, `<id>-cajas.png`, `elenco.png`, `siluetas.png`, `evidencia/t03a-assets.txt`.

> Notas T-03A: `scripts/gen/chars.js` es solo el registro; cada personaje vive en `scripts/gen/chars/<id>.js` y los efectos en `scripts/gen/fx.js`. Regla 5: silueta distinta en >= 20 % y color en >= 15 % (sustituye el umbral único anterior). Cada entrada de `fx` en el manifest es `{file, data, size, frames, owner}` (p. ej. `tuerca-piston`); un frame de personaje puede llevar `fx: {id, frame, x, y}` relativo a su ancla. T-10/T-11 deben leer las hitboxes de los `fx` (reflejadas según la orientación) e implementar el teletransporte de OFIRA, la atracción del imán y la armadura de TOLO, que no están en los assets.

**T-03B TEO, DON CEIBA, ASCUA y OBSIDIO**
- Archivos: los mismos que T-03A más `src/data/characters.js` (8 entradas visuales).
- Verificación: validador pasa completo (8 personajes, reglas 1-6, 9 y 10).
- Evidencia: las mismas imágenes para los 4 restantes, `elenco.png`/`siluetas.png` con los 8 y `evidencia/t03b-assets.txt`.

**T-04 Fondos de escenario** (vuelta 006)
- Cubre: M0.2.
- Archivos: `scripts/gen/pintura.js`, `scripts/gen/stages.js`, `scripts/gen/hojas-stages.js`, `scripts/gen/stages/`, `scripts/validar-escenarios.js`, `src/data/stages.js`, `assets/backgrounds/`, `assets/manifest.json`, `tests/escenarios.test.js`, `tests/e2e/assets-fondos.test.js`.
- Verificación: 4 escenarios de 960x270 con 4 capas (parallax 0.1, 0.3, 0.6 y 1), cada capa con `id` en el manifest; reglas de capa faltante, hueco (opacidad con cámara 0/240/480), capa uniforme (menos de 8 colores) y contraste personaje-fondo en 32 cruces (D-027).
- Evidencia: `evidencia/assets/fondo-<id>.png`, `fondos.png`, `parallax.png`, `escenario-<id>-personajes.png`, `evidencia/t04-validar-assets.txt`.

**T-05 Audio sintetizado: 5 SFX y 2 músicas**
- Cubre: M0.3, M0.4.
- Archivos: `scripts/gen/wav.js`, `synth.js`, `sfx.js`, `music.js`, `assets/sfx/*.wav`, `assets/music/*.wav`, manifest, `tests/wav.test.js`.
- Verificación: validador regla 7 (RIFF/PCM, duración mínima, RMS); `tests/wav.test.js` comprueba cabecera y duración de un WAV sintético conocido.
- Evidencia: `evidencia/t05-audio.txt` (lista con duración, sample rate y RMS de cada archivo).

**T-06 CREDITS.md completo y validación cruzada**
- Cubre: M0.5 (y cierre de M0.1-M0.4).
- Archivos: `CREDITS.md` (generado/actualizado por `scripts/gen/build.js` + revisión manual), `scripts/validar-assets.js` (regla 8), `docs/DECISIONES.md` si se usó algún asset externo.
- Verificación: validador falla si se borra una línea de CREDITS (prueba negativa con copia temporal) y pasa con el archivo real.
- Evidencia: `evidencia/t06-creditos.txt` (archivo -> entrada encontrada), `evidencia/regresion/vuelta-NNN.txt`.

### M1 — Motor

> Notas T-05/T-06 (vuelta 007): audio generado por `scripts/gen/{wav,synth,sfx,music,audio,fft,hojas-audio}.js` (WAV 22050 Hz, mono, 16 bit; niveles en D-028); validadores `scripts/validar-audio.js` y `scripts/validar-creditos.js`; informe `scripts/informe-assets.js`; `LICENSE-ASSETS.md`. La regla 8 ya no excluye `assets/manifest.json`: cada archivo de `assets/` necesita su fila en `CREDITS.md`. Para T-16: música 0,5, efectos 0,65 y compresor en el bus principal.

**T-07 Bucle de paso fijo, render y carga de assets**
- Cubre: M1.1.
- Archivos: `src/core/loop.js`, `src/core/perf.js`, `src/core/loader.js`, `src/render/renderer.js`, `src/render/sprites.js` (dibuja la celda 160x128 con el ancla (80,120) sobre la posición del luchador), `src/testapi.js`, `tests/loop.test.js`, e2e `fps` en `tests/e2e/` (versión inicial: escena de prueba con 2 personajes animados y fondo), `tests/estructura.test.js` (añadir `evidencia/perf`).
- Verificación: `tests/loop.test.js` (60 updates/s con render a 30/60/144 Hz, tope anti-espiral); e2e `fps` con umbrales de 4.3 en escena sin combate.
- Evidencia: `evidencia/perf/fps.txt`, `evidencia/capturas/t07-escena.png`.

**T-08 Entrada para 2 jugadores con teclas configurables**
- Cubre: M1.2.
- Archivos: `src/input/keyboard.js`, `src/input/bindings.js`, `src/engine/inputBuffer.js`, `src/data/defaults.js` (P1: WASD, F golpe, G patada; P2: flechas, K golpe, L patada; Esc pausa, Enter confirmar), `src/ui/settings.js`, `tests/bindings.test.js`.
- Verificación: pruebas de mapeo, reasignación con detección de conflicto, persistencia; e2e corto que pulsa teclas de ambos jugadores simultáneamente y lee `InputFrame` vía `__RUDOS__`.
- Evidencia: `evidencia/t08-input.txt`.

**T-09 Movimiento, volteo, cámara y límites**
- Cubre: M1.3, M1.4.
- Archivos: `src/engine/fighter.js` (estados idle/walk/crouch/air), `src/engine/physics.js`, `src/engine/camera.js`, `src/engine/match.js` (esqueleto), `tests/movement.test.js`.
- Verificación: caminar respeta `vel`, salto con altura según `salto`, agacharse reduce hurtbox, volteo al cruzar, pushbox impide solaparse, nadie sale del escenario (0-960) ni se separa más que el ancho de cámara (480 - margen); cámara centrada y acotada.
- Evidencia: `evidencia/t09-movimiento.txt`, `evidencia/capturas/t09-borde-escenario.png`.

### M2 — Combate

**T-10 Hitboxes/hurtboxes, alto/bajo, bloqueo, daño, retroceso, aturdimiento**
- Cubre: M2.1, M2.2, M2.3.
- Archivos: `src/engine/collision.js`, `src/engine/combat.js`, `src/data/moves.js` (incluye `highPunch`, `crouchKick` barrido, `jumpKick`), `src/engine/fighter.js` (entrada →+P en suelo = `highPunch`), `src/render/effects.js` (chispas), modo depuración de cajas (`?test=1&boxes=1`), `tests/collision.test.js`, `tests/combat.test.js`.
- Regla (D-020): primero contacto geométrico hitbox vs hurtbox; si hay contacto, el resultado depende de la altura del ataque y de la defensa. Rival en el aire nunca bloquea.
- Matriz que debe cubrir `tests/combat.test.js` (una prueba por celda, con posiciones que garantizan contacto salvo donde se indica "sin contacto"):

| Ataque \ Defensor | De pie sin bloquear | De pie bloqueando (←) | Agachado sin bloquear | Agachado bloqueando (↙) | En el aire |
|---|---|---|---|---|---|
| Alto (`highPunch`) | golpea | **bloqueado** | golpea (la hitbox alcanza la cabeza agachada) | **golpea** | golpea (no hay bloqueo aéreo) |
| Medio (`punch`/`kick`) | golpea | bloqueado | golpea si hay contacto | bloqueado | golpea si hay contacto |
| Bajo (`crouchKick` barrido, `crouchPunch`) | golpea | **golpea** | golpea | **bloqueado** | sin contacto (pasa por debajo): ningún evento |
| Aéreo (`jumpKick`) | golpea | bloqueado | golpea | **golpea** | golpea (aire-aire) |

  Además: prueba de que `highPunch` contra rival agachado produce contacto para los 8 personajes (coherente con la regla 10 del validador); que un golpe bloqueado aplica blockstun y chip de 0 (normales) o 10 % (especiales); que un golpe no impacta dos veces.
- Verificación: matriz completa en verde; daño x multiplicador; retroceso y hitstun/blockstun en frames esperados.
- Evidencia: `evidencia/t10-combate.txt` (salida con la matriz celda por celda), `evidencia/capturas/t10-cajas.png` (hitbox roja / hurtbox verde visibles, incluyendo un `highPunch` sobre rival agachado).

**T-11 Combos, barras de vida/energía y especiales por secuencia**
- Cubre: M2.4, M2.5, M2.6.
- Archivos: `src/engine/combat.js` (ventanas de cancelación, contador y escalado), `src/engine/specials.js`, `src/data/moves.js` (16 especiales), `src/render/hud.js`, `tests/combos.test.js`, `tests/meters.test.js`, `tests/specials.test.js`.
- Verificación: combo de 3+ golpes con rival en hitstun continuo para cada personaje; energía sube y se consume; especial E:50 no sale con < 50; prioridad especial > golpe alto > golpe.
- Evidencia: `evidencia/t11-combate2.txt`, `evidencia/capturas/t11-combo-hud.png` (contador "3 HITS" y barras).

**T-12 Rounds, cronómetro y anuncios**
- Cubre: M2.7.
- Archivos: `src/engine/rounds.js`, `src/engine/match.js`, `src/render/hud.js` (timer, marcas de rounds), `src/render/text.js` (anuncios "ROUND 1", "FIGHT!", "KO", "TIME"), `tests/rounds.test.js`, `tests/determinismo.test.js`.
- Verificación: pruebas de rounds; e2e corto que captura los anuncios.
- Evidencia: `evidencia/t12-rounds.txt`, `evidencia/capturas/05-round1.png`, `06-fight.png`, `08-ko.png`.

### M3 — IA

**T-13 IA con 3 niveles**
- Cubre: M3.1, M3.2, M3.3.
- Archivos: `src/ai/ai.js`, `src/ai/levels.js` (parámetros: tiempo de reacción en frames 30/15/6, probabilidad de bloqueo 0.15/0.45/0.85, probabilidad de especial, agresividad, mezcla alto/bajo), `tests/ai.test.js`.
- Verificación: ver tabla 4.1; en difícil la IA lee el estado del atacante (`attack` en startup dentro de alcance y su altura) y bloquea con la postura correcta (de pie contra alto/aéreo, agachada contra bajo) o contraataca en <= 6 frames; la IA usa también `highPunch` y barrido; 50 partidas IA vs IA con semillas distintas terminan sin excepción.
- Evidencia: `evidencia/t13-ia.txt` (tasas de bloqueo/ataque/especial por nivel y por altura).

### M4 — Contenido y modos

**T-14 Pantallas, selección de personaje/escenario, Versus, elenco y escenarios en juego**
- Cubre: M4.1, M4.2, M4.3, M4.5.
- Archivos: `src/ui/sceneManager.js`, `src/ui/scenes/title.js`, `mainMenu.js`, `charSelect.js` (retratos, nombre, estilo, barras de estadísticas, selección simultánea P1/P2), `stageSelect.js`, `vsIntro.js`, `fight.js`, `results.js` (frase de victoria), `src/data/characters.js` (estadísticas y frases), `src/data/stages.js`, `tests/roster.test.js`, `tests/scenes.test.js`, `tests/estructura.test.js` (añadir `src/ui/scenes`).
- Verificación: pruebas unitarias; e2e que recorre título -> menú -> Versus -> selección -> escenario -> pelea 2 jugadores por teclado unos segundos.
- Evidencia: `evidencia/capturas/01-titulo.png`, `02-menu.png`, `03-seleccion-personaje.png`, `04-seleccion-escenario.png`, `escenario-<id>.png` x4, `evidencia/t14-pantallas.txt`.

**T-15 Modo Arcade con jefe final y pantalla de final**
- Cubre: M4.4.
- Archivos: `src/engine/arcade.js` (escalera: 6 rivales aleatorios por semilla sin repetir + espejo excluido + Obsidio en la Ciudadela), `src/ui/scenes/arcadeLadder.js`, `ending.js`, `continue` en `results.js`, `tests/arcade.test.js`.
- Verificación: prueba unitaria de escalera y progresión; e2e en `?test=1` con atajo de prueba `__RUDOS__.forceWin()` (solo modo prueba, documentado) para llegar al jefe y al final.
- Evidencia: `evidencia/capturas/12-arcade-escalera.png`, `13-final.png`, `evidencia/t15-arcade.txt`.

**T-16 Audio integrado, volumen, pausa y opciones**
- Cubre: M4.6, M4.7.
- Archivos: `src/audio/audio.js` (buses master/música/sfx, música por escena, SFX por evento del motor), `src/audio/nullAudio.js`, `src/ui/scenes/pause.js`, `options.js` (volumen música/SFX, dificultad), `controls.js` (reasignar teclas), `src/ui/settings.js`, `tests/settings.test.js`.
- Verificación: pruebas de settings; e2e verifica vía `__RUDOS__.audio` (contador de reproducciones por id y ganancia efectiva de buses) que suenan menú/pelea/golpe/bloqueo/especial/KO/menú y que volumen 0 aplica ganancia 0; pausa congela ticks (contador de updates no avanza).
- Evidencia: `evidencia/t16-audio-opciones.txt`, `evidencia/capturas/09-pausa.png`, `10-opciones.png`, `11-controles.png`.

### M5 — Pruebas y calidad

**T-17 E2E completo, capturas de todas las pantallas y 60 fps con efectos**
- Cubre: M5.2, M5.3, M5.4 (y reconfirma M1.1).
- Archivos: en `tests/e2e/`: `flujo`, `capturas`, `fps` (pelea con efectos, umbrales 4.3); `src/render/effects.js` (`fxstress`), `scripts/regresion.js` (e2e obligatorios).
- Verificación: las tres pruebas pasan; 0 errores de consola/pageerror.
- Evidencia: `evidencia/e2e-flujo.txt`, `evidencia/capturas/01..14-*.png`, `evidencia/perf/fps.txt` + `.json`.

**T-18 Cierre de calidad: cobertura lógica, README, BUGS y documentación**
- Cubre: M5.1, M5.5, M5.6, M5.7, M5.8.
- Archivos: `tests/*.test.js` (huecos de cobertura en colisiones, daño, rounds, especiales), `tests/bugs.test.js`, `tests/docs.test.js`, `README.md` (requisitos, `npm start`, URL, controles por defecto de P1/P2 incluido golpe alto y barrido, cómo reasignar, cómo correr pruebas y regenerar assets), `BUGS.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md`.
- Verificación: `npm test` 100 %; `tests/bugs.test.js` pasa; `tests/docs.test.js` (rutas citadas en `docs/ARQUITECTURA.md` existen); regresión final 100 %.
- Evidencia: `evidencia/pruebas-logica.txt`, `evidencia/regresion/vuelta-NNN.txt` (final).

Vueltas de reserva: se prevén 2-3 vueltas extra para retoques de calidad visual de sprites (tras revisión del orquestador en T-03) y balance.

---

## 7. Tabla de cobertura ID -> tarea

| ID | Criterio (resumen) | Tarea(s) |
|---|---|---|
| M0.1 | Sprites 8 personajes x 10 animaciones | T-02, T-03A, T-03B |
| M0.2 | 4 fondos | T-04 |
| M0.3 | SFX golpe, bloqueo, especial, KO, menú | T-05 |
| M0.4 | 2 pistas de música | T-05 |
| M0.5 | CREDITS.md completo | T-06 |
| M1.1 | 60 fps en navegador | T-07 (reconfirma T-17) |
| M1.2 | Entrada 2 jugadores configurable | T-08 |
| M1.3 | Caminar, saltar, agacharse, voltear | T-09 |
| M1.4 | Cámara y límites | T-09 |
| M2.1 | Hitboxes y hurtboxes | T-10 |
| M2.2 | Altos/bajos, bloqueo de pie y agachado | T-10 |
| M2.3 | Daño, retroceso, aturdimiento | T-10 |
| M2.4 | Combos de 3+ golpes | T-11 |
| M2.5 | Barras de vida y energía | T-11 |
| M2.6 | 1-2 especiales por secuencia, uno con energía | T-11 |
| M2.7 | Mejor de 3, 99 s, Round 1/Fight/KO | T-12 |
| M3.1 | IA 3 niveles | T-13 |
| M3.2 | IA camina, ataca, bloquea, especiales | T-13 |
| M3.3 | Difícil reacciona | T-13 |
| M4.1 | 8 personajes con nombre, estilo, stats, frase | T-14 (datos desde T-03/T-11) |
| M4.2 | 4 escenarios | T-14 |
| M4.3 | Título, menú, selección personaje y escenario | T-14 |
| M4.4 | Arcade con jefe y final | T-15 |
| M4.5 | Versus local | T-14 |
| M4.6 | Música y SFX integrados con volumen | T-16 |
| M4.7 | Pausa y opciones | T-16 |
| M5.1 | Pruebas de lógica al 100 % | T-18 (acumulativo desde T-07) |
| M5.2 | Playwright pelea completa sin errores | T-17 |
| M5.3 | Capturas de cada pantalla | T-17 |
| M5.4 | 60 fps estables con efectos | T-17 |
| M5.5 | README | T-18 |
| M5.6 | BUGS sin críticos/altos abiertos | T-18 |
| M5.7 | ARQUITECTURA y DECISIONES coherentes | T-18 |
| M5.8 | Última regresión al 100 % | T-18 |

---

## 8. Dependencias

- T-01 antes de todo (regresión y navegador automatizado se usan desde la vuelta 1).
- T-02 -> T-03: el formato de hoja (celda 160x128, ancla (80,120), 18 filas) y JSON de cajas se fija en T-02; **M2 (T-10/T-11) depende de que los frames de T-03 tengan anclas y cajas consistentes** (mismo esqueleto para todos, ancla en los pies) y de que exista la fila `highPunch` en las 8 hojas.
- T-07 necesita assets de T-03/T-04. T-09 -> T-10 -> T-11 -> T-12 -> T-13.
- T-14 necesita T-12 (pelea completa). T-15 necesita T-13 (CPU). T-16 necesita T-05 y T-14.
- T-17 necesita todo M4. T-18 al final.

---

## 9. Riesgos y mitigación

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Sprites procedurales se ven pobres o demasiado parecidos | Rechazo de M0.1/M4.1 | Siluetas distintas por proporciones + accesorio + paleta; prueba automática de distinción (silueta 20 %, color 15 %); hojas de contacto en `evidencia/assets/` para revisión; vueltas de reserva para pulir. |
| Poses o accesorios recortados por el borde de la celda | Sprites "cortados" visibles | Celda 160x128 con holgura; regla 9 del validador (ningún píxel opaco en el borde) con prueba negativa; el generador falla antes de recortar. |
| Cajas de colisión desalineadas con el dibujo | Combate injusto, bugs M2 | Cajas derivadas del mismo esqueleto que dibuja el frame (D-003); modo `boxes=1` con captura. |
| Golpe alto inútil o roto (pasa por encima de agachados o domina) | M2.2 dudoso, balance | Regla 10 del validador + celda de la matriz; startup lento y sin cancelación; la IA lo bloquea de pie en difícil. |
| Playwright no instala (ECONNRESET) | Bloqueo de M5.2-M5.4 y del smoke | Resuelto en T-01: Playwright Python 1.66.0 en `.venv/` local (D-009, D-023). Riesgo residual: `.venv/` ausente en otra máquina; mitigado con mensaje de recreación. |
| Headless no da rAF estable a 60 Hz | Falso negativo en M1.1/M5.4 | Flags anti-throttling, modo headed, métricas de CPU por frame además de `dt`. |
| Pelea completa e2e demasiado larga o no termina | M5.2 inestable | Cronómetro garantiza fin (<= 5 min); P1 scriptado agresivo contra CPU fácil; timeout 8 min; semilla fija. |
| Balance roto (un personaje o especial domina) | Calidad | Simulación IA vs IA por pares en `tests/ai.test.js` con reporte de tasas de victoria; ningún personaje > 75 % (aviso, no bloqueante salvo jefe). |
| Deriva de regresión (pruebas frágiles, evidencia desactualizada) | Criterios reabiertos | Determinismo con semilla, regresión obligatoria cada vuelta, e2e que no dependen de tiempo real salvo fps. |
| Rutas de documentos desalineadas con el disco | M5.7 | Estructura única en sección 2; `tests/estructura.test.js` y `tests/docs.test.js`. |
| Alcance excesivo por vuelta | Tareas parciales | Tareas medianas; si una no cabe, se divide (T-xxA/B) sin cambiar la cobertura. |
| Audio bloqueado por política de autoplay | Sin sonido en e2e | `AudioContext.resume()` al primer input; en e2e se verifica por contadores del AudioManager. |
| OneDrive bloquea/sincroniza archivos durante escritura | Errores intermitentes de FS | Escrituras atómicas (temp + rename) en generadores; `node_modules` y salidas temporales en `.gitignore`. |

> Nota T-07 (vuelta 008), complementa 4.3 y 4.5: la prueba `fps` mide la escena sin combate en los 4 escenarios, escribe `evidencia/perf/fps.txt` y `fps.json`, y las e2e corren de una en una. El parámetro `seed` aún no se usa. M5.4 (pelea con efectos) sigue en T-17.

> Nota T-08/T-09 (vuelta 009), complementa 4.3: la medición de fps añade la fila `juego` (20 s de juego real con teclado) además de los 4 escenarios en demo.

> Nota T-10 (vuelta 010): con un ataque rival a 110 px o menos, "atrás" cubre en vez de caminar; la pausa de impacto congela la simulación. "Golpe medio contra agachado" conecta en los 64 cruces a la distancia de contacto. Añadidos `tests/e2e/combate.test.js` y capturas `evidencia/capturas/t10-*.png`.
