# ARQUITECTURA — RUDOS: Pixel Arena

Estado: **planeada** (vuelta de planificación; existen `index.html`, `src/main.js`, `server/server.js`, `scripts/regresion.js` y `tests/*.test.js` de infraestructura). Se actualiza cuando cambie el código; en T-18 `tests/docs.test.js` verifica que las rutas citadas aquí existen.

## 0. Estructura de carpetas

| Ruta | Contenido | Estado |
|---|---|---|
| `index.html`, `package.json` | página con canvas 480x270; scripts npm | existe |
| `server/server.js` | servidor estático | existe |
| `src/` (`core/`, `engine/`, `ai/`, `data/`, `input/`, `render/`, `audio/`, `ui/`) | código del juego | carpetas existen |
| `src/ui/scenes/` | una escena por archivo | **nueva** (T-14) |
| `assets/sprites/` | hojas `<id>.png` + `<id>.json` de los 8 personajes y efectos `fx-*.png` | carpeta existe |
| `assets/backgrounds/` | capas de fondo `<escenario>-<capa>.png` | carpeta existe |
| `assets/sfx/`, `assets/music/` | WAV de efectos y música | carpetas existen |
| `assets/manifest.json` | índice de assets | generado (T-02) |
| `scripts/regresion.js` | suite de regresión | existe |
| `scripts/validar-assets.js` | validador de assets | planeado (T-02) |
| `scripts/gen/` | generadores de assets | **nueva** (T-02) |
| `tests/*.test.js` | pruebas `node:test` | existe |
| `tests/e2e/` | pruebas de navegador (`smoke.test.js` con `node --test`) | **nueva** (T-01) |
| `evidencia/regresion/`, `evidencia/capturas/` | evidencia | existe |
| `evidencia/assets/`, `evidencia/perf/` | hojas de contacto, métricas fps | **nuevas** (T-02, T-07) |

Cada carpeta nueva se añade a `tests/estructura.test.js` en la tarea que la crea.

## 1. Visión general

```
 teclado (DOM) ──> input/keyboard.js ──┐
                                        ├─> InputFrame P1, P2 ──> engine/match.js (PURO, 60 Hz)
 IA (ai/ai.js, PURO) ──────────────────┘                              │
                                                                       ├─> MatchState (leído por render/UI)
                                                                       └─> eventos[] ──> audio/, render/effects.js, ui/
 core/loop.js: acumulador de paso fijo llama update() 60 veces/s y render(alpha) por rAF
 ui/sceneManager.js: pila de escenas; cada escena implementa enter/exit/update/render
```

Capas:
| Capa | Carpeta | Puede usar DOM/canvas/audio | Probado en |
|---|---|---|---|
| Núcleo de simulación | `src/engine/`, `src/ai/`, `src/data/`, `src/core/loop.js`, `src/core/rng.js`, `src/input/bindings.js` | No | Node (`node:test`) |
| Presentación | `src/render/`, `src/audio/`, `src/ui/`, `src/input/keyboard.js`, `src/core/loader.js` | Sí | navegador (`tests/e2e/`) |
| Herramientas | `server/`, `scripts/` | Node | Node |

## 2. Módulos

### core/
- `loop.js` — `createLoop({ update, render, now, requestFrame, step = 1/60, maxSteps = 5 })`. Acumulador: `acc += min(dt, 0.25)`; mientras `acc >= step` llama `update()`; luego `render(acc/step)`. `now` y `requestFrame` inyectables para probar en Node con reloj falso.
- `rng.js` — `createRng(seed)` mulberry32; estado serializable (`rng.state`).
- `events.js` — constantes de tipos de evento.
- `perf.js` — anillo de 1200 muestras: `dt`, `updateMs`, `renderMs`; `stats()` devuelve media fps, p95/p99, % > 33 ms, updates por segundo.
- `loader.js` — lee `assets/manifest.json`, carga imágenes y audio con progreso, entrega `{ sprites, frames (JSON), fx, stages, audio }`.

### engine/ (puro)
- `match.js` — `createMatch({ p1, p2, stageId, seed, rules })`, `stepMatch(state, in1, in2) -> eventos[]` (muta `state`; determinista). Orquesta fases: `intro` -> `roundAnnounce` -> `fight` -> `roundEnd` -> `matchEnd`.
- `fighter.js` — máquina de estados del luchador: `idle, walk, crouch, jumpSquat, air, attack, hitstun, blockstun, knockdown, getup, ko, win`. Convierte direcciones absolutas a relativas según `facing`. Selección de normal al pulsar P en suelo: especial (si `specials.js` reconoce secuencia) > `highPunch` (adelante mantenido) > `punch`; con ↓: `crouchPunch`/`crouchKick`; en el aire K = `jumpKick`.
- `physics.js` — gravedad, velocidades por estadística (`vel`, `salto`), suelo, pushbox, límites del escenario (0..960), separación máxima = ancho de cámara (480) - margen.
- `collision.js` — AABB en coordenadas de mundo a partir de cajas del frame (relativas al ancla, espejadas según `facing`); `hitboxVsHurtboxes`.
- `combat.js` — resolución de impactos en dos pasos (D-020): (1) contacto geométrico hitbox vs hurtboxes; sin contacto no hay evento; (2) con contacto, según altura: `high` (golpe alto) y `air` (aéreo) se bloquean solo de pie; `low` (barrido, puño bajo) solo agachado; `mid` de ambas formas; un rival en el aire no puede bloquear. Bloqueo = mantener atrás (de pie) o abajo-atrás (agachado). Daño x multiplicador del atacante x escalado de combo; retroceso; hitstun/blockstun; energía (+8 al pegar, +5 al recibir, +3 al bloquear, tope 100); ventanas de cancelación para combos; contador de combo.
- `specials.js` — `matchMotion(buffer, motion, facing, windowFrames)`; movimientos definidos como lista de direcciones relativas + botón.
- `inputBuffer.js` — historial circular de 30 InputFrame por jugador, con detección de flancos (pulsado este tick).
- `rounds.js` — mejor de 3, cronómetro 99 s = 5940 ticks, victoria por KO o por tiempo (mayor % de vida), empate da round a ambos, round extra si 2-2 (máx. 5; luego empate declarado).
- `camera.js` — centro en el punto medio de los luchadores, acotado a [240, 720] para vista 480 de ancho en escenario 960; sacudida como valor de render, no de simulación.
- `arcade.js` — escalera por semilla: 6 rivales sin repetir (excluido el elegido y el jefe) + Obsidio en `ciudadela`; estado `{ stage, wins, continues }`.

### ai/ (puro)
- `ai.js` — `createAi(level, seed)` -> `{ next(state, idx) -> InputFrame }`. Decide por distancias y estado del rival: acercarse/alejarse, normal (incluye golpe alto y barrido para mezclar alturas), especial (emite la secuencia de direcciones a lo largo de varios ticks, igual que un humano), bloquear con la postura que corresponde a la altura del ataque.
- `levels.js` — parámetros por nivel (reacción 30/15/6 frames, bloqueo 0.15/0.45/0.85, especial, agresividad). En difícil reacciona al `startup` de ataques del jugador dentro de alcance y lee su altura.

### data/ (puro)
- `characters.js` — por personaje: `id, name, style, quote, stats { vida, vel, salto, dano }, visual { paleta, proporciones, accesorio, postura }, moves` (referencias a `moves.js`). Ids: `kaira, tolo, teo, ofira, ceiba, ascua, tuerca, obsidio`.
- `moves.js` — por movimiento: `anim, input, startup, active, recovery, damage, height ('high'|'mid'|'low'|'air'), hitstun, blockstun, pushback, knockdown?, cancelInto[], motion?, energyCost, projectile?`. Normales comunes: `punch` (mid), `kick` (mid), `highPunch` (high, entrada →+P), `crouchPunch` (low), `crouchKick` (low, barrido), `jumpKick` (air). Las cajas por frame vienen del JSON del sprite.
- `stages.js` — por escenario: id, nombre, capas, parallax, línea de suelo y límites (ver sección 7).
- `defaults.js` — teclas por defecto, reglas, volúmenes.

### input/
- `bindings.js` (puro) — `{ p1: { up:'KeyW', ... }, p2: {...}, global: { pause:'Escape', confirm:'Enter' } }`; `resolve(keysDown, bindings) -> { p1: InputFrame, p2: InputFrame }`; reasignación con detección de conflictos.
- `keyboard.js` — escucha `keydown/keyup` (`event.code`), mantiene conjunto de teclas pulsadas, `preventDefault` en teclas de juego.

### render/
- `renderer.js` — canvas 480x270, `imageSmoothingEnabled=false`, escalado entero por CSS; dibuja fondo con parallax según cámara, luchadores (pies en la línea de suelo y=250), efectos, HUD.
- `sprites.js` — recorta celdas de 160x128 de la hoja según animación/frame; dibuja con el ancla (80,120) sobre la posición del luchador; espejo horizontal con `scale(-1,1)` alrededor del ancla.
- `hud.js` — barras de vida y energía, cronómetro, marcadores de rounds, contador de combo.
- `effects.js` — partículas y chispas (RNG visual propio), `fxstress` para la prueba de fps.
- `text.js` — fuente bitmap generada (o texto canvas monoespaciado) para anuncios "ROUND 1", "FIGHT!", "KO", "TIME".

### audio/
- `audio.js` — WebAudio: `AudioContext` + buses `master -> music / sfx` (GainNode); `load(manifest)`, `play(id)`, `playMusic(id)` en bucle, `setVolume(bus, 0..1)`; se suscribe a eventos del motor. Expone contadores para pruebas.
- `nullAudio.js` — misma interfaz sin sonido (fallback si falla WebAudio).

### ui/
- `sceneManager.js` — pila; `push/pop/replace`; la escena superior recibe input; `pause` se apila sobre `fight` y detiene sus `update`.
- `settings.js` — lee/escribe `localStorage['rudos.settings']` (volúmenes, dificultad, teclas); valida y repara valores corruptos.
- `scenes/` — `title, mainMenu, charSelect, stageSelect, vsIntro, fight, pause, options, controls, arcadeLadder, ending, results`.

Máquina de estados de pantallas:
```
title -> mainMenu -> { arcade: charSelect(1P) -> arcadeLadder -> vsIntro -> fight -> results -> (siguiente rival | continue | ending -> title)
                       versus: charSelect(2P) -> stageSelect -> vsIntro -> fight -> results -> (revancha | charSelect | mainMenu)
                       options -> controls
                       }
fight <-> pause -> { continuar | options | salir a mainMenu }
```

### testapi.js (solo con `?test=1`)
`window.__RUDOS__ = { scene(), state() (copia del MatchState), events() (log), perf(), audio (contadores), setSeed(n), forceWin(idx) }`. `forceWin` existe solo en modo prueba para acelerar Arcade en e2e; no se usa para demostrar M5.2 (pelea completa real).

## 3. Datos de assets

- Hojas: `assets/sprites/<id>.png`, celda **160x128**, filas = animaciones (10 requeridas + 8 extras: `highPunch, block, crouchBlock, crouchPunch, crouchKick, jumpKick, special2, getup`), columnas = frames (máx. 8). Hoja de 1280x2304. Ancla en los pies, centro-abajo: (x=80, y=120). Ningún píxel con alfa > 0 en el borde de la celda (D-019).
- `assets/sprites/<id>.json`: `{ "anims": { "<anim>": [ { "hurtboxes": [[x,y,w,h],...], "hitbox": [x,y,w,h] | null, "pushbox": [x,y,w,h] } ] } }` en coordenadas locales relativas al ancla, mirando a la derecha.
- Efectos: `assets/sprites/fx-<nombre>.png` (tira horizontal de frames).
- Fondos: `assets/backgrounds/<escenario>-<capa>.png`, 960x270.
- Audio: `assets/sfx/<id>.wav`, `assets/music/<id>.wav`.
- `assets/manifest.json`: ver `PLAN.md` sección 3.3.
- Todo `assets/` se regenera con `npm run assets` (determinista, semilla fija).

## 4. Herramientas

- `server/server.js` — `node:http` estático, MIME (`.js/.mjs` text/javascript, `.json`, `.png`, `.wav`), bloquea path traversal, puerto por argumento o `PORT`.
- `scripts/gen/*.js` — generadores de assets (ver PLAN 3.1).
- `scripts/validar-assets.js` — validación (PLAN 3.3, reglas 1-10).
- `scripts/regresion.js` — suite completa -> `evidencia/regresion/vuelta-NNN.txt`.
- La verificación de `PROGRESO.md` (34 IDs del SPEC) la hace `tests/progreso.test.js`.

## 5. Pruebas

- Unitarias e integración en Node: `tests/*.test.js` con `node:test` (`npm test` = `node --test tests/*.test.js`).
- Navegador: `tests/e2e/` con Playwright y Chrome del sistema (`npm run e2e`); `tests/e2e/smoke.test.js` se ejecuta con `node --test`; el runner (fijado en T-01) son envoltorios `node:test` en `tests/e2e/*.test.js` que ejecutan scripts Playwright-Python en `tests/e2e/py/` (ver D-009); helpers en `tests/e2e/helpers.js` (`ejecutarPy`, resultado en JSON) y `tests/e2e/py/helpers.py`. Playwright para Python 1.66.0 vive en el entorno virtual local `.venv/` (no versionado; `py -3.12 -m venv .venv` y `.venv\Scripts\pip install -r tests/e2e/py/requirements.txt`; ver D-023). El proyecto no tiene dependencias npm.
- Detalle, matriz de alturas y umbrales: `PLAN.md` secciones 4 y 6 (T-10).

## 6. Formato de los assets de sprites (T-02)
- `assets/sprites/<id>.png`: hoja de celdas 160x128 (pies en (80,120)); margen mínimo de 2 px sin píxeles opacos respecto al borde de la celda (el generador falla, no recorta).
- `assets/sprites/<id>.json`: `frame` (tamaño de celda), `animations{nombre:{row,frames,fps,loop,ground}}` y `anims{nombre:[{active,hurtboxes,hitbox|null,pushbox}]}`. Hitbox solo en frames `active`; cajas derivadas del esqueleto.
- `scripts/gen/build.js` genera todo de forma determinista (`npm run assets`); `scripts/validar-assets.js` valida (`npm run validar-assets`). `RUDOS_PREVIEW=1` es solo para previsualización y no se usa en los assets entregados.

### 6.1 Personajes y efectos (T-03A)
- `scripts/gen/chars.js` es el registro; cada personaje vive en `scripts/gen/chars/<id>.js` (proporciones, ropa, accesorios y poses propias; `comun.js` comparte base). Efectos en `scripts/gen/fx.js` → `assets/sprites/fx-<owner>-<nombre>.{png,json}`.
- Manifest `fx`: `{file, data, size, frames, owner}`. Un frame puede referenciar `fx: {id, frame, x, y}` relativo al ancla; el motor deberá reflejar sus hitboxes según la orientación.

### 6.2 Elenco completo (T-03B)
- Módulos de personaje en `scripts/gen/chars/`: además de los de 6.1, `teo.js`, `ceiba.js`, `ascua.js` y `obsidio.js`.
- JSON de personaje: `pies` (pies apoyados declarados por pose) y `sinAtaque` (animación sin hitbox a propósito). El generador ajusta las piernas para que los pies apoyados toquen el suelo (`apoyar` devuelve `{oy,aj}`; `renderizarFrame` recibe `suelo`).
- Evidencia adicional del generador: `evidencia/assets/efectos.png`.

## 7. Escenarios (T-04)
- `src/data/stages.js` es la fuente única de ids, capas, parallax, línea de suelo (y=250), límites (24 a 936) y rango de cámara (0 a 480).
- Cada capa se dibuja en `x = -round(camara * parallax)`, de atrás hacia delante.
- Generación: `scripts/gen/pintura.js`, `scripts/gen/stages.js`, `scripts/gen/hojas-stages.js` y un módulo por escenario en `scripts/gen/stages/`; validación en `scripts/validar-escenarios.js`.

## 8. Audio y créditos (T-05/T-06)
- Síntesis: `scripts/gen/{wav,synth,sfx,music,audio,fft,hojas-audio}.js` → `assets/sfx/*.wav` y `assets/music/*.wav`. `manifest.audio` describe cada archivo y las secciones de cada pista.
- Validación: `scripts/validar-audio.js` y `scripts/validar-creditos.js` (integrados en `npm run validar-assets`); `scripts/informe-assets.js` genera los informes de evidencia. Atribución en `CREDITS.md` y licencia en `LICENSE-ASSETS.md`.

## 9. Motor (T-07)
- `src/core/loop.js`: paso fijo de 60 Hz; el acumulador arranca a medio paso; máx. 5 pasos por frame; un hueco mayor a 0,25 s cuenta como un solo paso; `reiniciar()` se usa en `visibilitychange`.
- `src/core/perf.js`: anillo de 8000 muestras. `src/core/loader.js`: entrega `{ manifest, personajes, fx, capas }` (el audio se integra en T-16).
- `src/render/{renderer,sprites}.js`; `src/ui/escenaPrueba.js` (provisional hasta M4), parámetros `?escenario=&p1=&p2=&anim=` (o `anim1`/`anim2`).
- `src/testapi.js` (solo `?test=1`): `scene, steps, state, perf, perfReset, error`; `events`, `audio`, `setSeed` y `forceWin` quedan pendientes.
- Pruebas de navegador con `--test-concurrency=1` (`npm run e2e` y regresión) para que la medición de fps corra sola.

## 10. Entrada y movimiento (T-08/T-09)
- Entrada: `src/input/{keyboard,bindings}.js`, `src/data/defaults.js`, `src/ui/settings.js` (reasignación persistida en `localStorage`).
- Motor puro: `src/engine/{fighter,physics,match,camera,inputBuffer}.js` y `src/data/characters.js`. Interfaz real: `crearMatch({p1,p2,datos,stageId})` y `pasoMatch(state,in1,in2)` (sustituye a `createMatch`/`stepMatch` citados arriba); aún sin semilla ni `rng.js`.
- Estados actuales: `idle`, `walk`, `crouch`, `air` (sin `jumpSquat`). Constantes en D-029 y D-030.
- Escena de juego: `src/ui/escenaJuego.js`; la demo automática se activa con `?auto=1` o `?anim=`.
- API de prueba: además, `controles`, `reasignar`, `restaurarControles`, `modo` y `entrada`.

## 11. Combate (T-10)
- `src/data/moves.js` (datos de golpes), `src/engine/collision.js`, `src/engine/combat.js`, `src/render/effects.js`, `scripts/informe-combate.js`.
- Estados de luchador: además de los de la sección 10, `attack`, `hit`, `block`, `launch`, `down`, `getup`, `ko`.
- Orden del paso: pausa de impacto, amenaza, movimiento, retroceso y empuje, animación, golpes. Eventos: `hit`, `block`, `whiff`, `derribo`, `ko`.
- Cajas visibles con `?test=1&boxes=1`. Guardia, pausa y demás decisiones: `docs/DECISIONES.md` D-031 a D-034.
