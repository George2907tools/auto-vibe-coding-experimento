# ARQUITECTURA — RUDOS: Pixel Arena

Versión inicial (vuelta 001), al día en la vuelta 010. Describe cómo está construido el juego. El detalle de diseño (datos de combate, elenco, tareas) está en `PLAN.md`; las razones, en `docs/DECISIONES.md`.

Todos los módulos citados aquí existen en el repositorio.

---

## 1. Visión general

Juego de peleas 2D uno contra uno en HTML5 + JavaScript (ES modules) + Canvas 2D, sin frameworks de juego ni dependencias npm. Se sirve con un servidor estático propio en Node. Resolución lógica 640 x 360 escalada a la ventana sin suavizado.

```
teclado ──> motor/entrada.js ─┐
                              ├─> logica/partida.js (paso fijo 60 Hz, pura, determinista) ──> eventos ──> audio/, render/efectos.js
ia/ia.js (CPU) ───────────────┘            │
                                           └─> estado ──> render/* (solo lectura) ──> canvas
```

## 2. Capas y módulos

| Capa | Archivos | ¿Usa DOM? | Probable en Node |
|---|---|---|---|
| Arranque | `index.html`, `src/main.js` (crea las escenas, lee la URL) | sí | no |
| Motor | `src/motor/`: ajustes, bucle, controles, entrada, escenas, lienzo, prueba | sí (salvo partes puras) | parcialmente (con objetos simulados) |
| Lógica | `src/logica/`: arcade, cajas, camara, comandos, combate, combos, energia, fisica, luchador, partida, pelea, proyectiles, rng, rounds | **no** | **sí** |
| IA | `src/ia/ia.js` | **no** | **sí** |
| Datos | `src/datos/`: reglas, escenarios, fichas, personajes, personajes/<id> (8), especiales, ia, finales | **no** | **sí** |
| Render | `src/render/`: sprites, dibujarPelea, efectos, hud, anuncios, texto, paletas | sí | parcialmente (con canvas simulado) |
| Escenas | `src/escenas/`: comun, titulo, menu, seleccionPersonaje, seleccionEscenario, arcadeProgreso, pelea, pausa, opciones, finPelea, continuar, finalArcade | sí | en parte, con objetos simulados |
| Audio | `src/audio/audio.js` (Web Audio, buses de música y efectos) | sí | con objetos simulados |
| Carga | `src/assets/cargador.js` (lee `assets/manifest.json`) | sí | no |
| Assets | `assets/` (sprites, fondos, efectos, sfx, musica, `manifest.json`) | — | — |
| Herramientas | `tools/servidor.js`, `tools/regresion.js`, `tools/ejecucion.js` | — | — |
| Generadores | `tools/assets/` (ver 2.1), `requirements.txt` | — | — |

### 2.1 Generadores de assets (Python + Pillow en `.venv`, deterministas)

| Script | Salida |
|---|---|
| `generar_fondos.py` | `assets/fondos/*.png`, `evidencia/M0/fondos.png` |
| `generar_efectos.py` | `assets/efectos/efectos.png` y `.json`, `evidencia/M0/efectos.png` |
| `generar_audio.py` | `assets/sfx/*.wav`, `assets/musica/*.wav`, `evidencia/M0/audio.txt` |
| `generar_sprites.py [id ...]` | `assets/sprites/<id>.png` y `.json` |
| `esqueleto.py`, `poses.py`, `render_personaje.py` | esqueleto 2D, poses compartidas, rasterizado y contorno |
| `personajes_arte/<id>.py` | diseño visual de cada personaje |
| `armar_manifiesto.py` | `assets/manifest.json` |
| `validar_assets.py` | `evidencia/M0/siluetas.txt` y `.png`, `personajes-sobre-fondos.png`; código != 0 si dos siluetas se parecen |
| `hoja_contactos.py [id ...]` | `evidencia/M0/hoja-<id>.png` |

### Reglas de dependencia

- `logica/`, `ia/` y `datos/` no importan nada de `motor/`, `render/`, `escenas/`, `audio/` ni `assets/`, ni usan `window`, `document`, `Math.random`, `Date` o `performance` (lo vigila `tests/pureza.test.js`).
- `render/` y `audio/` solo leen el estado y los eventos que devuelve `pasoPartida`.
- `ia/ia.js` produce el mismo objeto de entrada que `motor/entrada.js` (ver `PLAN.md` 2.5).

### 2.2 API actual (vuelta 005)

Combate: `crearPartida` / `pasoPartida(partida, e1, e2) -> eventos` (`logica/partida.js`) une `pasoPelea` (movimiento e impactos con `cajas.js` y `combate.js`), la energía y los rounds. Fuera de la fase `combate` no hay órdenes ni impactos. Eventos: `salto`, `aterrizaje`, `golpe`, `bloqueo`, `ko` (uno con `jugador`, del combate; otro con `ganador`, de los rounds), `round_inicio`, `fight`, `fin_round`, `fin_pelea`. `?cajas=1` dibuja las cajas; quien ataca se dibuja por delante.

| Pieza | Firma y comportamiento |
|---|---|
| Escena | `{ nombre, entrar(params), paso({j1,j2}), render(ctx), estado(), eventos?() }` |
| Pelea (escena) | `crearEscenaPelea({ semilla })` (ignora las demás claves que recibe); `entrar({ p1, p2, escenario })` carga y crea la pelea; los identificadores inválidos caen a cobalto, tonelada y mercado (`elegirPelea`) |
| `estado()` de la pelea | `{ listo:false, fallo }` mientras carga; después `{ listo, tick, escenario, camara:{x}, luchadores:[{id,x,y,vx,vy,orientacion,estado,tickEstado,alto,ancho,altoActual,altoAgachado,animacion:{nombre,indice}}] }` |
| Lógica | `crearPelea({ semilla, escenario, luchadores:[{id,alto,ancho,altoAgachado}] })`, `pasoPelea(estado, e1, e2) -> eventos` (`salto`, `aterrizaje`) |
| Cargador | `cargarPelea({ personajes, escenario }) -> { fondo, personajes:{ id:{atlas,datos} } }` |
| Dibujo | suelo en y = 320; ancla del sprite (64,120); espejo por `orientacion`; fondo desplazado `-round(camara.x)` |
| Gancho (`?prueba=1`) | `window.__rudos = { semilla, escena(), estado(), eventos(), metricas(), reiniciarMetricas(), controles:{leer,reasignar,restaurar} }` |

### 2.3 Combos, proyectiles y especiales (vuelta 006)

| Pieza | Comportamiento |
|---|---|
| `logica/combos.js` | Cadena `golpe_agachado → golpe → patada → especial`; se cancela solo si conectó (golpe o bloqueo). Escalado 100/90/80 %, mínimo 50 %. El golpe `COMBO_MAXIMO` = 5 derriba. Al cancelar, el atacante recibe un impulso de 8 px/tick (`IMPULSO_CANCELACION`). El HUD muestra "N GOLPES" desde 2 |
| `logica/comandos.js` | Búfer de 30 ticks por jugador; hasta 12 ticks entre pasos y 10 hasta el botón. Golpe y patada en el mismo tick: solo se busca el especial de patada |
| `datos/especiales.js` | Los 16 especiales (solo datos). El especial 2 cuesta 50 |
| `logica/proyectiles.js` | Un proyectil por jugador (con uno activo sale el ataque normal); dos enemigos que se cruzan se anulan |
| Estado y eventos | evento `{tipo:'especial', jugador, id, costo}`; `luchadores[i].estado` `especial`/`especial2` y `ataque.id`; `proyectiles[]`; `golpe`/`bloqueo` llevan `combo` |
| Pruebas | `?prueba=1` admite `?energia`, `?energia1`, `?energia2` y `reiniciar({x, energia})`; `tests/navegador/test_especiales.py` |

### 2.4 IA del rival (vuelta 007)

| Módulo | Contenido |
|---|---|
| `ia/ia.js` | `crearIA({ nivel, jugador, semilla })` -> `{ nivel, decidir(partida), reiniciar() }`. `decidir` se llama una vez por tick antes de `pasoPartida` y devuelve el mismo formato que el teclado. Azar propio; no lee entradas, búfer ni azar de la pelea |
| `datos/ia.js` | Tabla de los 3 niveles (retardo de visión y probabilidades) |

`?cpu=facil|normal|dificil` (leído en `main.js`, parámetro `cpu` de la escena) pone la IA en el jugador 2: sus teclas se ignoran y el HUD muestra "CPU". Sin valor válido juegan dos humanos. `?semilla=` la hace reproducible; se crea de nuevo al entrar en la escena y se reinicia con `window.__rudos.reiniciar`. `estado().cpu` es el nivel o `null`.

### 2.6 Escenas, audio, ajustes y ganchos (vuelta 008)

`src/main.js` crea las escenas y las conecta con un gestor en pila (`motor/escenas.js`): solo avanza la superior, se dibujan todas.

Flujo: `titulo -> menu -> seleccion-personaje -> seleccion-escenario -> pelea`. Sobre `pelea` se apilan `pausa` (y `opciones` encima) o `fin-pelea` (revancha o menú). `opciones` también se apila sobre `menu`. `?prueba=1` entra directo a la pelea; con `&menu=1` abre el título.

- `escenas/comun.js`: colores, botones y la guardia que ignora confirmar o volver mientras siga abajo una tecla de la pantalla anterior.
- `audio/audio.js`: Web Audio con buses de música y efectos; se desbloquea con el primer gesto; como mucho una fuente de música (`menu` o `pelea`); un sonido por evento (`golpe`, `bloqueo`, `especial`, `ko`, `menu`).
- `motor/ajustes.js` (`rudos.ajustes.v1`: música, efectos, dificultad) y `motor/controles.js` (`rudos.controles.v1`): datos ilegibles o inválidos se sustituyen por los de por defecto.
- `window.__rudos` (solo `?prueba=1`): `escena()`, `estado()` de la escena superior, `pelea()`, `eventos()`, `audio()`, `ajustes()`, `reiniciar()`, `controles`, `metricas()`.
- Pruebas: `tests/navegador/base_m4.py` con `test_menus.py`, `test_audio.py` y `test_opciones.py`.

### 2.5 Arcade, variantes y flujo (vuelta 009)

| Módulo | Contenido |
|---|---|
| `logica/arcade.js` | `crearArcade({ jugador, semilla, dificultad })`: 4 rivales sorteados y el jefe Obsidiano (como mínimo CPU normal); contra sí mismo el jefe es "Obsidiano Sombra" (10 % más de vida). Puro |
| `datos/finales.js`, `escenas/{arcadeProgreso,continuar,finalArcade}.js` | escalera antes de cada pelea, cuenta de 9 s y texto final con créditos |
| `render/paletas.js` | `crearVariante(atlas, tipo, id)`: `alt` rota el tono (piel y contorno intactos) para espejos; `sombra` oscurece al jefe |

Flujo Arcade: `menu -> seleccion-personaje -> arcade-progreso -> pelea -> fin-pelea` ("Continuar" tras la pose) `-> arcade-progreso | continuar | final-arcade -> menu`. Versus: `seleccion-personaje -> seleccion-escenario -> pelea -> fin-pelea` (frase, revancha o menú). La escalera vive en los parámetros de sus escenas: salir al menú la abandona. Con el mismo personaje J2 usa `alt`.

Pruebas de navegador: `test_arcade.py` (escalera completa con teclas reales, reloj x5) y `test_versus.py`.

### 2.7 Efectos visuales (vuelta 010)

`render/efectos.js` (`crearEfectos`) convierte los eventos de la pelea en chispas de impacto, destellos de bloqueo, polvo, choque de proyectiles y sacudida de cámara, con el atlas de `assets/efectos`. Máximo `MAX_EFECTOS` = 24. Solo presentación: lee el estado, no lo cambia y no usa azar. `escenas/pelea.js` llama a `paso()` y `emitir()` (en pausa quedan congelados) y los limpia entre rounds y al reiniciar; `dibujarPelea.js` los dibuja y aplica la sacudida a la escena, no al HUD. `estado().efectos` los expone a las pruebas. La escena avanza también sin `audio`.

### 2.8 Parámetros de URL para pruebas

| Parámetro (con `?prueba=1`) | Efecto |
|---|---|
| `menu=1` | abre el título en vez de entrar directo a la pelea |
| `p1`, `p2`, `escenario` | configuran la pelea directa |
| `cpu=<nivel>` / `cpu1=<nivel>` | IA en J2 / en J1 (`facil`, `normal`, `dificil`) |
| `vida=N` | multiplica la vida |
| `energia`, `energia1`, `energia2` | energía inicial |
| `veloz=N` | lo aplica el guion que inyecta `tests/navegador/comun.py` (`RELOJ_VELOZ`), no el juego |

`?cajas=1` (dibujar cajas) y `?semilla` se leen también sin `prueba`.

## 3. Bucle y tiempo

- Paso fijo de 60 Hz con acumulador sobre `requestAnimationFrame`; máximo 5 pasos lógicos por cuadro.
- La lógica cuenta **ticks**; el cronómetro de 99 s son 99 × 60 ticks de juego.
- Medidor de fps y tiempos de paso/render accesible con `?prueba=1` en `window.__rudos.metricas()`.

## 4. Estado de una partida (`logica/partida.js`)

```
partida = { pelea:  { tick, semilla, escenario, rng, hitstop, camara, luchadores: [J1, J2], proyectiles, ... },
            rounds: { modo, fase, t, numero, victorias: [0, 0], segundos, ticksCombate, ... } }
pasoPartida(partida, entradaJ1, entradaJ2) -> eventos[]
```

Fases de `rounds`: `anuncio`, `fight`, `combate`, `resultado`, `pose`, `fin`. La forma de cada luchador está en `logica/luchador.js` (`crearLuchador`).

## 5. Formatos de datos

- Movimiento: ver `PLAN.md` 5.2 (arranque, activo, recuperación, daño, retroceso, aturdimiento, altura, cajas, cancela, energía, costo).
- Atlas de sprites: `assets/sprites/<id>.png` + `<id>.json`, cuadro 128 x 128, ancla (64, 120); ver `PLAN.md` 3.2.
- Manifiesto: `assets/manifest.json`, generado por `tools/assets/armar_manifiesto.py`; ver `PLAN.md` 3.6.
- Controles: `localStorage["rudos.controles.v1"]`; ver `PLAN.md` 6.3.

## 6. Pruebas

| Tipo | Dónde | Cómo se corre |
|---|---|---|
| Lógica y presentación (Node 24, `node:test`) | `tests/*.test.js`; ayudantes en `tests/ayudantes/` (`ia.js`, `png.js`, `wav.js`) | `npm test`; `node --test` corre los archivos en paralelo (un proceso por archivo) |
| Navegador (Python unittest + Playwright 1.66.0, Chrome del sistema) | `tests/navegador/test_*.py`; bases `comun.py`, `arena.py`, `base_m4.py` | un archivo por proceso, de uno en uno |
| Regresión completa | `tools/regresion.js` | `npm run regresion [-- N]` → `evidencia/regresion/vuelta-NNN.txt` (Node y después navegador) |

- La IA se prueba en `ia.test.js` (acciones, defensa, control, robustez; informe `evidencia/M3/ia.txt`) e `ia-niveles.test.js` (niveles enfrentados y principiante; `evidencia/M3/ia-niveles.txt`), separados para que corran en paralelo.
- `veloz=N` acelera el reloj de los cuadros en las pruebas que no miden tiempo real (atributo `VELOZ` de `base_m4.py` o la URL). La pelea completa (`test_pelea_completa.py`) y las mediciones de fps no lo usan.
- M5: `test_pelea_completa.py`, `test_capturas.py` (`evidencia/capturas/`) y `test_fps_efectos.py` (`evidencia/M5/fps-efectos.txt`); en Node, `efectos.test.js`, `readme.test.js` y `cobertura_danio.test.js`.

Toda prueba de navegador falla si hay errores en la consola.

## 7. Historial de cambios de estructura

| Vuelta | Cambio |
|---|---|
| 001 | Andamiaje inicial y diseño de la arquitectura (este documento). |
| 002 | Generadores de assets (`tools/assets/`), primeros assets en `assets/`, `tests/assets.test.js` y `tests/ayudantes/`; la regresión guarda repeticiones como `-r2`, `-r3`. |
| 003 | 6 personajes restantes, `armar_manifiesto.py`, `validar_assets.py`, `assets/manifest.json`; cierre de M0. |
| 004 | Motor, lógica de movimiento, cargador, render y escena de pelea; pruebas de navegador de movimiento y fps. |
| 005 | Cajas, combate, energía, rounds, partida, HUD, anuncios, texto y datos de personajes. |
| 006-007 | Especiales, combos, proyectiles e IA (`src/ia/ia.js`, `src/datos/ia.js`). |
| 008 | Pantallas de menú, pausa, opciones, fin de pelea, audio y ajustes. |
| 009 | Arcade (escalera, continuar, final), paletas `alt` y `sombra`, frases de victoria, pruebas de Versus y Arcade. |
| 010 | `render/efectos.js`; parámetros de prueba `cpu1` y `vida`; `ia-niveles.test.js` y `tests/ayudantes/ia.js`; `veloz`; `README.md` y pruebas de M5. |
