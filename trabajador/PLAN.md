# PLAN — RUDOS: Pixel Arena

Fuente de verdad: `SPEC.md`. IDs de criterios: ver `PROGRESO.md` (M0.1 … M5.8).
Las secciones 1 a 7 describen el código actual (detalle en `docs/ARQUITECTURA.md`); la 8 conserva el plan por vueltas como registro.
Cada vuelta cabe en ~40 min incluida la regresión (`npm run regresion` → `evidencia/regresion/vuelta-NNN.txt`).

## 1. Arquitectura (resumen; detalle en `docs/ARQUITECTURA.md`)

- **ES modules**, Canvas 2D, sin frameworks. `index.html` carga `src/main.js`. Servidor estático `tools/servidor.js`.
- **Separación estricta:** `src/core/` es simulación pura (sin DOM, sin `window`, sin audio, sin `Date.now`/`Math.random`). Se importa igual en Node (pruebas) y en el navegador. `render/`, `audio/`, `input/`, `ui/` solo *leen* el estado del core o le pasan entradas.
- **Paso fijo 60 Hz:** `src/core/bucle.js` con acumulador (`DT = 1/60`, máximo 5 pasos por cuadro para evitar espiral). El render dibuja el último estado (sin interpolación). Toda duración de juego se mide en **ticks** (1 tick = 1/60 s); el cronómetro de 99 s = 5940 ticks.
- **RNG con semilla:** `src/core/rng.js` (mulberry32). Una instancia por pelea, pasada a la IA. Prohibido `Math.random` en `core/`.
- **Entrada como datos:** cada tick el core recibe `{p1: bits, p2: bits}` (bits: ARRIBA, ABAJO, IZQ, DER, GOLPE, PATADA, INICIO). El core no sabe de teclas. Con la misma semilla y la misma secuencia de entradas, el resultado es idéntico (pruebas deterministas y repeticiones).
- **Eventos:** el core emite una lista de eventos por tick (`golpe`, `bloqueo`, `especial`, `ko`, `round`, …). `audio/` y `render/efectos.js` los consumen. Así el combate no depende de audio ni render.
- **Gancho de prueba:** con `?prueba=1`, `main.js` expone `window.__rudos` (escena actual, estado resumido, estadísticas de fps, semilla). Solo lectura más `fijarSemilla()`; las pruebas de navegador usan teclas reales.

### Estructura de carpetas
```
index.html  package.json  README.md
src/main.js  src/core/  src/data/  src/render/  src/audio/  src/input/  src/ui/ (escenas en src/ui/escenas/)
assets/sprites/<id>.png + manifest.json   assets/fondos/*.png   assets/audio/*.wav
tools/      servidor.js regresion.js gen-sprites.js gen-fondos.js gen-audio.js gen-muestrario.js lib/ personajes/
tests/*.test.js (node:test)   tests/browser/test_*.py (unittest + Playwright Python, Chrome del sistema)
evidencia/regresion/  evidencia/M0..M5/
```
La tabla de módulos está en `docs/ARQUITECTURA.md`. Datos en `src/data/*.js` (módulos que exportan objetos), no JSON; excepción: `assets/sprites/manifest.json`.

## 2. Sprites y manifest

- **Resolución lógica** del juego: 640×360, escalada al tamaño de ventana con `imageSmoothingEnabled=false`.
- **Cuadro:** 128×112 px, **ancla** en los pies `(64, 104)` (64 px de alcance hacia delante y hacia atrás). Todos los cuadros del personaje comparten tamaño y ancla (requisito para que M2 alinee cajas).
- **Hoja:** `assets/sprites/<id>.png`, una **fila por animación** (en el orden del manifest), columnas = cuadros. Personaje dibujado mirando a la **derecha**; el render espeja con `scale(-1,1)` para mirar a la izquierda.
- **Animaciones (identificadores exactos):**
  - Obligatorias (M0.1): `reposo`, `caminar`, `saltar`, `agacharse`, `golpe`, `patada`, `especial`, `recibir_golpe`, `caer`, `victoria`.
  - Extra para M2: `bloqueo_pie`, `bloqueo_agachado`, `golpe_agachado`, `patada_agachada`, `ataque_aereo`.
- **Esquema `assets/sprites/manifest.json`:**
```json
{ "version": 1, "cuadro": { "ancho": 128, "alto": 112 }, "ancla": { "x": 64, "y": 104 },
  "personajes": {
    "brasa": { "hoja": "brasa.png", "animaciones": {
        "reposo":   { "fila": 0, "cuadros": 4, "duracion": [8,8,8,8], "bucle": true },
        "golpe":    { "fila": 4, "cuadros": 3, "duracion": [3,3,8], "bucle": false } } } } }
```
  `duracion` en ticks por cuadro (longitud = `cuadros`). Cuadros mínimos: reposo 4, caminar 6, saltar 3, agacharse 2, golpe 3, patada 3, especial 4, recibir_golpe 2, caer 4, victoria 4, extras 2–3.
- **Generación:** `tools/gen-sprites.js` (Node puro, encoder PNG propio en `tools/lib/png.js` con `zlib`). Cuerpo paramétrico por personaje (complexión, altura, cabeza, peinado/accesorio, paleta de 4–5 colores) + poses por cuadro (ángulos de extremidades). Licencia CC0, autor "proyecto RUDOS".

## 3. Personajes (M4.1, M2.6)

Notación de secuencias relativa a hacia dónde mira: `↓` abajo, `→` adelante, `←` atrás, `G` golpe, `P` patada. Energía máxima 100. Estadísticas: vida, velocidad de caminar (px/tick), salto (impulso), fuerza (multiplicador de daño), defensa (divisor).

| id | Nombre | Estilo | Silueta / paleta | Vida | Vel | Salto | Fuerza | Def | Especial 1 (sin costo salvo indicación) | Especial 2 (costo de energía) | Frase de victoria |
|---|---|---|---|---|---|---|---|---|---|---|---|
| brasa | Brasa | Boxeo callejero, equilibrada | Media, chamarra corta, coleta; rojo/naranja | 1000 | 2.2 | 9.0 | 1.00 | 1.00 | Puño Ígneo: ↓→G (proyectil) | Remolino Ardiente: ↓←P (50) | "¡Todavía me quedaba fuego para otra!" |
| tundra | Tundra | Lucha de agarre, pesado | Ancho y bajo, barba; azul hielo/blanco | 1200 | 1.5 | 7.5 | 1.25 | 1.20 | Embestida Glaciar: ←→G | Avalancha: ↓↓G (50) | "El frío no perdona a nadie." |
| voltio | Voltio | Kickboxing veloz | Delgado y alto, cresta; amarillo/negro | 850 | 3.0 | 10.0 | 0.90 | 0.85 | Patada Relámpago: ↓→P | Descarga Total: ↓←G (50) | "Ni me viste llegar." |
| marea | Marea | Acrobacia aérea | Ligera, cinta larga; turquesa/arena | 900 | 2.6 | 11.0 | 0.95 | 0.90 | Ola Giratoria: ↓→P | Resaca: ←↓→G (40) | "Fluye o te arrastro." |
| granito | Granito | Golpeador lento de poder | Muy alto, hombreras; gris piedra/ocre | 1150 | 1.4 | 7.0 | 1.35 | 1.15 | Puño Sísmico: ↓↓G (onda baja, cuesta 30) | — (tiene solo uno) | "Las montañas no retroceden." |
| lince | Lince | Artes marciales de garra | Encorvado, orejeras; morado/plata | 950 | 2.8 | 10.5 | 1.05 | 0.90 | Zarpazo: →↓→G | Salto Felino: ↓→P (40) | "Siete vidas y no gasté ninguna." |
| ceiba | Ceiba | Capoeira rítmica | Media, pantalón ancho; verde selva/café | 1000 | 2.4 | 9.5 | 1.00 | 1.00 | Raíz Barredora: ↓←P (golpe bajo) | Semilla Estallante: ↓→G (50, proyectil) | "Mis raíces aguantan cualquier tormenta." |
| obsidiana | Obsidiana (**jefe final**) | Estilo propio oscuro | Alto con capa y máscara; negro/magenta | 1300 | 2.2 | 9.0 | 1.20 | 1.10 | Esquirla Negra: ↓→G (proyectil) | Eclipse: ↓←G (60) | "La arena es mía desde antes de que nacieras." |

Granito tiene 1 especial (permitido: "de 1 a 2") y ese consume energía. Todos los demás: 2 especiales, el segundo consume energía. Obsidiana se puede elegir en Versus desde el inicio, pero no en Arcade (ahí es el jefe). Sin nombres de juegos comerciales ni personas reales.

## 4. Escenarios, efectos y música (M0.2–M0.4, M4.2)

Todo generado por script, CC0, autor "proyecto RUDOS". Letreros solo con palabras genéricas ("MERCADO", "PUERTO", "TALLER").

| Tipo | Archivo | Descripción |
|---|---|---|
| Fondo | `assets/fondos/mercado.png` | Mercado nocturno con faroles y puestos |
| Fondo | `assets/fondos/puerto.png` | Muelle al atardecer, grúas y agua |
| Fondo | `assets/fondos/templo.png` | Patio de templo en ruinas en la selva |
| Fondo | `assets/fondos/azotea.png` | Azotea urbana bajo tormenta (escenario del jefe) |
| SFX | `assets/audio/golpe.wav`, `bloqueo.wav`, `especial.wav`, `ko.wav`, `menu.wav` | Síntesis (ruido filtrado + envolventes) |
| Música | `assets/audio/musica_menu.wav`, `musica_pelea.wav` | Bucles de 15–30 s, 22 050 Hz mono, síntesis por canales |

Fondos: 960×360 (más ancho que la pantalla para que la cámara se desplace), con línea de suelo en y=320. Generadores: `tools/gen-fondos.js` (usa `tools/lib/png.js`), `tools/gen-audio.js` (usa `tools/lib/wav.js`).

## 5. Datos de combate (M2)

`src/data/movimientos.js` exporta `MOVIMIENTOS[personaje][id]`: los 5 ataques comunes (`golpe`, `patada`, `golpe_agachado`, `patada_agachada`, `ataque_aereo`) y los especiales. Ejemplo (golpe):
```js
golpe: { anim: 'golpe', arranque: 3, activo: 3, recuperacion: 8, altura: 'alto',
  danio: 40, aturdimiento: 14, aturdimientoBloqueo: 8, retroceso: 1.6,
  energiaAlPegar: 6, energiaAlRecibir: 4, costoEnergia: 0,
  cancelaEn: ['golpe', 'patada', 'golpe_agachado', 'patada_agachada', 'especial'],
  cajas: { golpe: [[x, y, ancho, alto]] } }   // por personaje, relativa al ancla
```
- **Fases:** en los ataques comunes, `arranque + activo + recuperacion` es la suma de `duracion` de su animación; la hitbox está activa en los ticks `[arranque, arranque+activo)`. Los especiales reparten la animación `especial` según sus fases (`cuadroEspecial`).
- **Cadena:** máximo 4 impactos, solo tras conectar y hasta 5 ticks después de la fase activa; el mismo golpe se repite una sola vez; las patadas solo cancelan en especial; los especiales no cancelan.
- **Altura y bloqueo:** bloquear es mantener atrás (abajo + atrás agachado). Ataques de pie y aéreo `alto`, agachados `bajo`, `medio` se bloquea de cualquier forma. El bloqueo anula el daño normal; los especiales hacen el 15 % sin causar KO.
- **Daño** = `round(danio × fuerza × escala / defensa)`, con escala 100/100/80/70 % según el golpe del combo.
- **Especiales:** `src/core/comandos.js` guarda los últimos 20 cambios de dirección. Ventanas de 18 ticks (direcciones) y 10 (botón), ver D-010. Si falta energía o ya hay un proyectil propio en vuelo, sale el ataque normal.

## 6. Medición de fps (M1.1, M5.4)

- **Método:** `tests/browser/test_fps.py` con el Chrome del sistema, ventana 1280×720, flags `--disable-background-timer-throttling --disable-renderer-backgrounding`; en la regresión corre sola y headless. Con `FPS_VISIBLE=1` usa una ventana visible.
- **M1.1:** ambos jugadores se mueven; calentamiento 2 s y medición de 10 s. Salida en `evidencia/M1/fps.txt`. Umbrales: fps promedio >= 58, p95 <= 20 ms, 600 ± 6 ticks por 10 s.
- **M5.4:** IA difícil contra IA difícil con especiales, proyectiles y audio, al menos 30 s de combate. Escribe en `evidencia/M5/` (archivo `fps-efectos.txt`). Umbrales: los anteriores y p99 <= 25 ms.

## 7. Estrategia de pruebas

- **Node** (`node --test tests/*.test.js`): colisiones, movimiento, cámara, combate, especiales, rounds, IA, determinismo, audio, assets, créditos y documentos.
- **Navegador** (`tests/browser/test_*.py`, `.venv` con Playwright 1.66.0, `channel="chrome"`): carga sin errores, controles, movimiento, HUD, combate, especiales, IA, pantallas, opciones, audio, fps y pelea completa. Cualquier error de consola las hace fallar.
- `tools/regresion.js` corre ambas suites (navegador en 4 procesos, fps sola al final) y escribe `evidencia/regresion/vuelta-NNN.txt`.

## 8. Hitos y tareas (registro del plan original)

Se conserva como se planificó. Donde un nombre de archivo, medida o evidencia difiera de las secciones 1 a 7, vale lo de esas secciones; lo que se hizo en cada vuelta está en `BITACORA.md`.

Formato: **Tarea** — criterios · archivos · dependencias · verificación → evidencia · estimación. `[A]`/`[B]` = coders en paralelo con archivos disjuntos; `(único)` = lo hace un solo coder al final.

### Vuelta 1 — M0 preparación (en curso)
- T0.0 Esqueleto (servidor, index.html, package.json, regresión, Playwright, docs base) — sin criterio · esqueleto · — · `npm run regresion` → `evidencia/regresion/vuelta-001.txt` · 35 min.
- T0.P Plan, PROGRESO, ARQUITECTURA (planner) — sin criterio.

### Vuelta 2 — Git, audio, fondos y primeros sprites (cierra M0.2–M0.4)
- **T0.G git** — reparar el repositorio · `tests/git.test.js`, `BUGS.md` → `evidencia/M0/git.txt`.
- **T0.1a [A] Sprites, primera parte** — M0.1 (parcial: brasa, tundra, granito) · `tools/lib/png.js` (primero), `tools/gen-sprites.js`, `tools/personajes/<id>.js`, `assets/sprites/*`, `tests/sprites.test.js` · prueba: 3 × 15 animaciones, hoja = cuadros×128 por filas×112, duraciones, cuadros no vacíos y distintos, pies en la línea del ancla, nada cortado → `evidencia/M0/sprites.txt`, `sprites-<id>.png`.
- **T0.2 [B] Audio y fondos** — M0.2, M0.3, M0.4 · `tools/lib/wav.js`, `tools/gen-audio.js`, `tools/gen-fondos.js`, `assets/audio/*`, `assets/fondos/*`, `tests/audio.test.js`, `tests/fondos.test.js` · prueba: WAV válido, sin silencio ni saturación, bucle continuo; fondos 960×360 distintos → `evidencia/M0/audio.txt`, `fondos.txt`, `fondos.png`.
- **T0.3 (único) Créditos de lo generado** · `CREDITS.md`, `tests/creditos.test.js` → `evidencia/M0/creditos.txt`. Luego regresión (`vuelta-002.txt`).

### Vuelta 3 — Resto de sprites y créditos (cierra M0.1 y M0.5)
- **T0.1b** voltio, marea, lince, ceiba, obsidiana (un archivo de definición por personaje; se pueden repartir en paralelo) · `tools/personajes/`, `assets/sprites/` · `tests/sprites.test.js` con 8 → `evidencia/M0/muestrario.png`.
- **T0.3b** `CREDITS.md` completo → `evidencia/M0/creditos.txt`.

### Vuelta 4 — M1 motor (cierra M1.1–M1.4)
Interfaz acordada antes de repartir: `crearPelea({p1, p2, escenario, semilla}) → estado`; `pasoPelea(estado, entradas) → eventos[]`; `estado.luchadores[i] = {x, y, vx, vy, mira, estado, anim, cuadro, vida, energia}`; `estado.camara = {x}`; constantes en `src/core/constantes.js` (ANCHO_ESCENARIO 960, PANTALLA 640, SUELO 320, GRAVEDAD).
- **T1.1 [A] Core de movimiento** — M1.3, M1.4 · `src/core/{constantes,rng,cajas,luchador,fisica,camara,pelea}.js`, `src/data/personajes.js`, `tests/movimiento.test.js`, `tests/camara.test.js` · — · prueba: caminar cambia x según velocidad del personaje, salto vuelve al suelo, agacharse reduce hurtbox, volteo al cruzar, nadie sale de [0,960], separación entre luchadores, cámara centrada y acotada, distancia máxima entre luchadores ≤ pantalla → `evidencia/M1/movimiento.txt` · 35 min.
- **T1.2 [B] Bucle, entrada y render** — M1.1, M1.2 · `src/main.js`, `src/core/bucle.js`, `src/input/teclado.js`, `src/data/controles.js`, `src/render/{cargador,sprites,escenario}.js`, `tests/bucle.test.js`, `tests/teclado.test.js`, `tests/browser/test_fps.py`, `tests/browser/test_controles.py` · usa interfaz de A (stub mientras tanto) · prueba: acumulador hace 60 pasos/s con deltas irregulares; mapeo por defecto P1 (WASD + F/G) y P2 (flechas + K/L o numpad), reasignación persistente en localStorage, sin teclas duplicadas; Playwright mide fps y comprueba que P1 y P2 se mueven con teclas reasignadas → `evidencia/M1/fps.txt`, `evidencia/M1/controles.txt`, `evidencia/M1/pelea-m1.png` · 35 min.
- Integración + regresión (único, B) · 5 min.

### Vuelta 5 — M2 combate núcleo (cierra M2.1–M2.5, M2.7)
`src/core/pelea.js` es de A; B entrega `round.js` con `actualizarRound(estadoRound, luchadores, eventos)` y A lo llama desde `pasoPelea` al final.
- **T2.1 [A] Combate** — M2.1, M2.2, M2.3, M2.4 · `src/core/combate.js`, `src/data/movimientos.js`, ajustes en `src/core/luchador.js`, `tests/combate.test.js` · M1 · prueba: hitbox vs hurtbox (con y sin solape, espejo), alto bloqueado de pie y no agachado, bajo al revés, daño con fuerza/defensa, retroceso y aturdimiento en ticks, cadena golpe→golpe→patada con `contadorCombo ≥ 3` → `evidencia/M2/combate.txt`, `evidencia/M2/cajas.png` (render de depuración con cajas, `?cajas=1`) · 35 min.
- **T2.2 [B] Rounds, HUD y energía** — M2.5, M2.7 · `src/core/round.js`, `src/render/hud.js`, `src/ui/escenas/pelea.js`, `tests/round.test.js`, `tests/browser/test_hud.py` · M1; consume eventos de A por nombre · prueba: energía sube al pegar y al recibir (tope 100), mejor de 3 (2 victorias), cronómetro 99 s → gana quien tenga más vida, empate y KO doble, secuencia "Round 1"→"Fight"→"KO" con duración en ticks; capturas → `evidencia/M2/rounds.txt`, `evidencia/M2/round1.png`, `fight.png`, `ko.png`, `hud.png` · 35 min.

### Vuelta 6 — Especiales e IA (cierra M2.6, M3.1–M3.3)
- **T2.3 [A] Especiales** — M2.6 · `src/core/comandos.js`, `src/core/proyectil.js`, `src/data/movimientos.js` (especiales), `src/render/efectos.js`, `tests/comandos.test.js` · T2.1 · prueba: cada uno de los 8 personajes ejecuta cada especial con su secuencia (mirando a ambos lados), falla fuera de ventana, el que cuesta energía no sale sin ella y la descuenta → `evidencia/M2/especiales.txt`, `evidencia/M2/especiales.png`, `especial-navegador.png` · 30 min.
- **T3.1 [B] IA** — M3.1, M3.2, M3.3 · `src/core/ia.js`, `tests/ia.test.js` · T2.1 (usa acciones por bits, especiales por secuencia de entradas) · la IA produce bits de entrada igual que un jugador. Parámetros por nivel: tiempo de reacción (fácil 30 ticks, normal 15, difícil 4), probabilidad de bloqueo (0.1/0.4/0.85), uso de especiales. Prueba con semilla: en 3000 ticks la IA camina, ataca, bloquea y usa especial (contadores > 0); en difícil, ante un ataque del jugador iniciado a distancia de alcance, bloquea o contraataca en ≤ 6 ticks en ≥ 80 % de 50 casos; fácil < normal < difícil en tasa de bloqueo → `evidencia/M3/ia.txt` · 35 min.

### Vuelta 7 — Pantallas y modos (cierra M4.1–M4.5)
- **T4.1 [A] Escenas y flujo** — M4.3, M4.4, M4.5, M4.2 · `src/ui/escenas/{titulo,menu,seleccion,escenarios,final}.js`, `src/ui/gestor.js`, `src/data/escenarios.js`, `src/core/arcade.js`, `tests/arcade.test.js`, `tests/browser/test_pantallas.py` · M2, M3 · prueba: escalera arcade = 7 rivales (los otros 6 + Obsidiana al final), pantalla de final tras vencer al jefe; Versus con 2 jugadores humanos; 4 escenarios seleccionables; Playwright navega todas y captura → `evidencia/M4/{titulo,menu,seleccion,escenario,final,versus}.png`, `evidencia/M4/pantallas.txt` · 35 min.
- **T4.2 [B] Ficha de personajes** — M4.1 · `src/data/personajes.js` (frases, estilos), `tests/personajes.test.js` · — · prueba: 8 personajes, nombres únicos, estilo y frase no vacíos, tuplas de estadísticas todas distintas; frase visible en pantalla de victoria → `evidencia/M4/personajes.txt` · 10 min. Después B ayuda con la regresión.

### Vuelta 8 — Audio, pausa, opciones (cierra M4.6, M4.7)
- **T4.3 [A] Audio** — M4.6 · `src/audio/audio.js`, enganches en `src/main.js` · M0 audio · prueba: unidad con AudioContext simulado (evento→sonido, volumen 0 silencia, buses música/efectos); Playwright confirma que la música cambia de menú a pelea → `evidencia/M4/audio.txt` · 25 min.
- **T4.4 [B] Pausa y opciones** — M4.7 · `src/ui/escenas/{pausa,opciones}.js`, `src/input/teclado.js` (pantalla de reasignación) · — · prueba: Escape/Enter pausa (el core no avanza ticks), opciones cambian volumen, dificultad y teclas y persisten → `evidencia/M4/{pausa,opciones}.png`, `evidencia/M4/opciones.txt` · 30 min.

### Vuelta 9 — Calidad (cierra M5.1–M5.8)
- **T5.1 [A] Playwright pelea completa + capturas** — M5.2, M5.3 · hecho · `tests/browser/test_pelea_completa.py`: Versus con teclas reales en tiempo real (título, menú, selección, escenario, todos los rounds, resultado, menú), con golpe, bloqueo y especial y sin errores → `evidencia/M5/pelea-completa.txt`. Las capturas de `evidencia/M5/capturas/*.png` se tomaron con un script temporal; ninguna prueba del repositorio las regenera.
- **T5.2 [B] fps con efectos + documentación** — M5.4, M5.5, M5.7 · `tests/browser/test_fps.py` (modo efectos), `README.md`, `docs/ARQUITECTURA.md`, `docs/DECISIONES.md` · — · → `evidencia/M5/fps-efectos.txt` · 25 min.
- **T5.3 (único) Cierre** — M5.1, M5.6, M5.8 · `BUGS.md`, `tools/regresion.js` (el resumen por categoría quedó en `evidencia/M5/logica.txt`, generado aparte) · todo · regresión completa al 100 % → `evidencia/regresion/`, `evidencia/M5/logica.txt` · 10 min.

Vueltas 10+: reserva para bugs, criterios reabiertos y observaciones del orquestador.

## 9. Riesgos y planes alternativos

| Riesgo | Impacto | Plan alternativo |
|---|---|---|
| Sprites procedurales con cuadros inconsistentes (tamaño/ancla) rompen M2 | Alto | Tamaño y ancla fijos en el generador + prueba que verifica que los pies tocan la línea y=104 en cada cuadro de suelo. Si falla, las cajas de combate se definen por estado (no por cuadro) en `movimientos.js`. |
| Generador de sprites demasiado largo para una vuelta | Medio | Un solo esqueleto paramétrico compartido; los 8 personajes son variaciones de parámetros. Si no alcanza, cerrar M0.1 con 4 personajes y completar los otros 4 en la vuelta siguiente (reporte PARCIAL). |
| npm registry falla (ECONNRESET) | Medio | Sin dependencias npm: PNG/WAV propios, Playwright Python en `.venv`. |
| fps medidos bajos por CPU compartida, headless o OneDrive sincronizando | Alto (M1.1, M5.4) | Correr fps aislado y en ventana visible (`headless=False`) si headless limita rAF; 3 intentos y se reporta la mediana. Si el render es el cuello: precomputar hojas espejadas, limitar partículas a 64, fondo dibujado una vez a un canvas intermedio. |
| Timing de teclas en Playwright no reproduce combos/especiales | Medio (M5.2) | Lógica de entrada probada en Node; en navegador se usa `keyboard.down/up` con esperas de 2 ticks. La pelea completa no depende de especiales: basta golpear hasta el KO. |
| Pelea completa en Playwright demasiado lenta (2 rounds × hasta 99 s) | Medio | Rival en IA fácil y P1 atacando sin parar (sin trucos de vida). Si aun así excede el tiempo, `?rapido=1` ejecuta varios ticks por cuadro solo en modo prueba (misma lógica), documentado en DECISIONES. |
| AudioContext bloqueado sin gesto del usuario → errores en consola | Medio | Crear/reanudar el contexto en la primera tecla; capturar el rechazo de `play()` sin `console.error`. |
| Suite de Node > 90 s | Bajo | Caché de lectura de PNG/WAV en pruebas de assets; simulaciones largas con menos ticks pero mismas aserciones. |
| Nombres o letreros parecidos a marcas reales | Bajo | Revisión en T4.2; letreros solo con palabras genéricas. |
| Una corrección falla 3 veces | Variable | Replanteo con el planner, decisión en `docs/DECISIONES.md`. Si el bloqueo es externo e insalvable, pedir ayuda humana como último recurso. |
