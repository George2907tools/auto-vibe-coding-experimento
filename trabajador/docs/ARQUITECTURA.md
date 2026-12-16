# Arquitectura — RUDOS: Pixel Arena

Describe el código actual (hitos M0 a M5 completos y aprobados). Cómo jugar y probar: `README.md`. Este documento se actualiza cuando cambia la estructura del código.

## 1. Principios

1. **HTML5 + JavaScript ES modules + Canvas 2D**, sin frameworks ni dependencias npm.
2. **Simulación pura separada:** `src/core/` no toca DOM, `window`, audio ni reloj real, y no usa `Math.random`. Se ejecuta igual en Node (pruebas) y en el navegador.
3. **Paso fijo de 60 Hz** con acumulador (máximo 5 pasos por cuadro). Toda duración se mide en ticks (1/60 s).
4. **Determinismo:** RNG con semilla (`src/core/rng.js`, mulberry32) por pelea; misma semilla y mismas entradas dan el mismo resultado.
5. **Comunicación por datos:** el core recibe bits de entrada por jugador y devuelve eventos, que consume el audio.

## 2. Flujo por cuadro

```
requestAnimationFrame (src/main.js)
  └─ src/core/bucle.js       → N ticks de 60 Hz; por cada uno:
       └─ src/input/teclado.js → bits {p1, p2} (y sistema: Enter/Escape)
       └─ src/ui/gestor.js     → paso() de la escena activa → eventos[]
            └─ pelea: src/core/ia.js (jugadores de la IA) + src/core/pelea.js
            └─ src/audio/audio.js ← eventos
  └─ gestor.dibujar(ctx)     → la escena dibuja con src/render/
```

## 3. Módulos

| Ruta | Responsabilidad |
|---|---|
| `index.html` | Canvas y carga de `src/main.js` |
| `src/main.js` | Carga de recursos, bucle, parámetros de URL, escena inicial y gancho `window.__rudos` |
| `src/core/constantes.js` | Pantalla 640×360, escenario 960, suelo 320, bits de entrada, animaciones |
| `src/core/{bucle,rng,cajas}.js` | Paso fijo (huecos de más de 250 ms se tratan como pausa), azar y cajas AABB |
| `src/core/{luchador,fisica,camara,pelea}.js` | Estado del luchador, movimiento, límites, cámara; `crearPelea` y `pasoPelea` |
| `src/core/combate.js` | Impactos, altura y bloqueo, daño, retroceso, aturdimiento, combos, energía |
| `src/core/round.js` | Mejor de 3, cronómetro de 99 s, secuencia Round / Fight / KO |
| `src/core/comandos.js` | Búfer de direcciones y secuencias de especiales |
| `src/core/proyectil.js` | Proyectiles: vuelo, choque y salida de cámara; uno por jugador |
| `src/core/ia.js` | IA de tres niveles que emite bits de entrada |
| `src/core/arcade.js` | Escalera de 7 rivales y tabla de dificultad |
| `src/data/{personajes,movimientos,controles,escenarios,finales,opciones}.js` | Datos del juego y dificultad guardada |
| `src/render/{cargador,sprites,escenario,hud,efectos,cajas-depuracion}.js` | Carga de assets y dibujo (colores alternos, HUD, efectos de especiales, `?cajas=1`) |
| `src/audio/audio.js` | WebAudio: buses de música y efectos, volumen, atenuación y limitador |
| `src/input/teclado.js` | 2 jugadores por `event.code`, reasignación sin duplicados, `localStorage` |
| `src/ui/{gestor,entrada,comun}.js` | Gestor de escenas, entrada de menús y utilidades de dibujo |
| `src/ui/escenas/{titulo,menu,seleccion,escenarios,escalera,pelea,resultado,final,opciones}.js` | Escenas del gestor |
| `src/ui/escenas/pausa.js` | Menú de pausa que la pelea dibuja encima |
| `assets/sprites/`, `assets/fondos/`, `assets/audio/` | Assets generados por script (CC0, ver `CREDITS.md`) |
| `tools/servidor.js` | Servidor estático local, solo en 127.0.0.1 |
| `tools/regresion.js` | Corre Node y navegador y escribe `evidencia/regresion/vuelta-NNN.txt` |
| `tools/{gen-sprites,gen-muestrario,gen-fondos,gen-audio}.js`, `tools/hoja-especiales.py` | Generadores de assets y hojas de muestra |
| `tools/lib/{png,wav,lienzo,dibujo,poses,hoja-fondos}.js` | Codificadores PNG y WAV, primitivas y poses |
| `tools/personajes/{brasa,tundra,voltio,marea,granito,lince,ceiba,obsidiana}.js` | Medidas, paleta y ajustes de pose de cada personaje (guía en `tools/personajes/LEEME.md`) |
| `tests/*.test.js` | Pruebas de Node: lógica, entrada, assets, créditos, documentos |
| `tests/browser/test_*.py`, `tests/browser/helpers.py` | Pruebas de navegador (Playwright Python, Chrome del sistema) |

## 4. Formatos de datos

- **Sprites:** hoja PNG por personaje, una fila por animación, cuadro 128×112, ancla en los pies (64, 104), dibujado mirando a la derecha. `assets/sprites/manifest.json` da fila, número de cuadros, duración en ticks y si es bucle. Animaciones: `reposo`, `caminar`, `saltar`, `agacharse`, `golpe`, `patada`, `especial`, `recibir_golpe`, `caer`, `victoria`, `bloqueo_pie`, `bloqueo_agachado`, `golpe_agachado`, `patada_agachada`, `ataque_aereo`.
- **Movimientos** (`src/data/movimientos.js`, `MOVIMIENTOS[personaje][id]`): `arranque`, `activo`, `recuperacion` en ticks, `altura` (`alto`, `bajo`, `medio`), `danio`, `aturdimiento`, `aturdimientoBloqueo`, `retroceso`, `energiaAlPegar`, `energiaAlRecibir`, `costoEnergia`, `cancelaEn` y `cajas.golpe` (`[x, y, ancho, alto]` relativas al ancla). La hitbox se activa por tick, no por cuadro. Los especiales añaden `tipo` (`proyectil`, `embestida`, `onda`, `barrida`, `salto`, `area`), `alcance` y, según el tipo, `derriba`, `avance`, `salto` o `proyectil`.
- **Personajes** (`src/data/personajes.js`): nombre, estilo, `estadisticas` (vida, velocidad, salto, fuerza, defensa), `cuerpo`, `especiales: [{ id, nombre, secuencia, costo }]` (fuente única) y frase.
- **Almacenamiento** (`localStorage`): `rudos.controles.v1`, `rudos.opciones.v1` (dificultad) y `rudos.audio.v1` (volúmenes).

## 5. Pruebas

- `npm run regresion`: primero `node --test tests/*.test.js`; después `tests/browser/` con 4 procesos `unittest` a la vez (un archivo cada uno; `test_pantallas` y `test_opciones`, una prueba cada uno) y al final `test_fps` sola, porque mide rendimiento. Cada proceso levanta su servidor y navegador.
- Las pruebas de navegador usan `VigilanteErrores` (`tests/browser/helpers.py`): `console.error`, excepciones, peticiones fallidas o respuestas 400 o más las hacen fallar.
- `tests/browser/test_pelea_completa.py` recorre el juego de principio a fin solo con teclas.
- `tests/rutas-documentos.test.js` comprueba que las rutas citadas en `README.md` y en este documento existen.
- Audio: cada bus pasa por su ganancia; efectos pasa además por un limitador y la suma con la música por otro antes de la salida (BUG-016). Con `?prueba=1`, `niveles` da el pico de `musica`, `efectos` y `salida`.

## 6. Combate y rounds

**Creación:** `crearPelea({ p1, p2, escenario, semilla, duraciones, rounds })`. Con `rounds: false` (predeterminado) `estado.round` es `null` y se pelea sin anuncios (pruebas de Node). El juego usa `rounds: true`.

**Estado:** `{ tick, escenario, rng, duraciones, luchadores, proyectiles, camara, round }`, todo JSON.

**Luchador** (`crearLuchador`; al empezar un round se recrea y solo conserva `energia`):
- `id`, `x`, `y`, `vx`, `vy`, `mira`, `enSuelo`, `estado`, `anim`, `cuadro`, `vida`, `vidaMaxima`, `energia` (0–100)
- `ataque`: `null` o `{ id, tick, conecto, tocado, cadena, repetido }`
- `aturdimiento` (ticks), `combo`, `empuje`, `bufer`, `previos`, `usoAereo`, `reloj`, `direcciones`

**`estado.round`:** `{ fase, numero, faseTick, tiempo, victorias, ganadoresRound, ganador, motivo }`
- `fase`: `anuncio` → `fight` → `pelea` → `ko` → `resultado` → (siguiente `anuncio` o `terminado`)
- `tiempo`: ticks restantes (99 s = 5940); solo baja en `pelea`
- `ganador`: `0`, `1`, `'empate'` o `null`; `motivo`: `'ko'`, `'tiempo'` o `null`

Si hay `round` y `fase` no es `pelea`, las entradas cuentan como 0 y no se resuelven impactos (la física sigue).

**Eventos** (`jugador`, `atacante`, `defensor` son 0 o 1):
- `salto`, `aterrizaje`, `{ tipo: 'ataque', jugador, ataque }`, `{ tipo: 'especial', jugador, especial }`
- `{ tipo: 'golpe', atacante, defensor, ataque, danio, combo, x, y }`, `{ tipo: 'bloqueo', atacante, defensor, ataque, danio, x, y }`, `{ tipo: 'choque', x, y }`
- `{ tipo: 'round', numero }`, `{ tipo: 'fight' }`, `{ tipo: 'ko', perdedores }`, `{ tipo: 'tiempo' }`, `{ tipo: 'finRound', ganadores }`, `{ tipo: 'finCombate', ganador }`

## 7. Especiales, proyectiles e IA

- El luchador guarda `direcciones` y `reloj`; `src/core/comandos.js` lee las secuencias respecto a `mira` (ventanas de 18 y 10 ticks).
- Un especial activo es `luchador.ataque` con su `id`, con `estado` y `anim` = `especial`; el cuadro sale de `cuadroEspecial` según sus fases.
- `estado.proyectiles = [{ dueno, especial, x, y, vx, ancho, alto }]`, con `(x, y)` en el centro.
- IA: `crearIA({ jugador, nivel, semilla }) → { decidir(estado) → bits, estado }`, con estado serializable. Observa al rival con retraso (`reaccion`) y no lee sus entradas. La escena crea una por jugador controlado y combate (semilla `semillaCombate * 2 + jugador`).

## 8. Escenas

**Escena:** `crearEscenaX(servicios, datos) → { nombre, entrar(), paso(entradas) → eventos[], dibujar(ctx), salir() }`, con `ui()` opcional.
- `entradas = { p1, p2, sistema? }`, una llamada por tick. `sistema` (bits `SIS_ENTER`, `SIS_ESCAPE`) solo aparece si se pulsó.
- `servicios = { recursos, parametros, almacen, audio, teclado, opciones, mapa(), ir(nombre, datos) }`. `ir` se aplica al terminar el tick.
- Nombres: `titulo`, `menu`, `opciones`, `seleccion`, `escenarios`, `escalera`, `pelea`, `resultado`, `final`.

**Gestor** (`src/ui/gestor.js`): `crearGestor({ escenas, servicios, audio }) → { ir, paso(entradas), dibujar(ctx), nombre, datos, escena }`. La escena `pelea` usa la música de pelea; el resto, la de menú.

**Entrada de menús** (`src/ui/entrada.js`): `crearEntradaMenu().leer(entradas)` da por jugador `{ arriba, abajo, izq, der, confirmar, volver }` solo en el flanco. Confirmar = golpe o inicio; volver = patada.

**Datos entre escenas:**
- `menu`: `{ modo? }` (opción resaltada)
- `opciones`: `{}`, o `{ alCerrar }` dentro de la pausa
- `seleccion`: `{ modo: 'arcade' | 'versus', p1?, p2? }` (en Arcade no está `obsidiana`)
- `escenarios`: `{ modo: 'versus', p1, p2 }`
- `escalera`: `{ arcade }`
- `pelea`: `{ modo: 'arcade' | 'versus' | 'directo', p1, p2, escenario, ia: [nivel|null, nivel|null], semilla, arcade? }`
- `resultado`: los de la pelea más `ganador`
- `final`: `{ jugador }`

En Versus con el mismo personaje, P2 usa colores alternos.

**Pausa:** `src/ui/escenas/pelea.js` la abre con Escape o el Inicio de un jugador humano (no con el combate terminado). Mientras existe no llama a `pasoPelea` ni a la IA y atenúa la música; no es una escena del gestor. Al continuar, golpe, patada e inicio que estén abajo se ignoran hasta soltarse. Las opciones se abren dentro de ella.

**Arcade** (`src/core/arcade.js`): `crearArcade({ jugador, dificultad, semilla, indice }) → { jugador, rivales, indice, dificultad, semilla }`, `rivalActual`, `nivelActual`, `escenarioActual`, `avanzar`, `esUltima`.

**Audio** (`src/audio/audio.js`): `crearAudio({ almacen, objetivo }) → { eventos(lista), musica(nombre), volumen(bus, v), leerVolumen(bus), atenuarMusica(si), estado(), destruir() }`, con `bus` = `'musica'` o `'efectos'`.

**Teclado** (`src/input/teclado.js`): `leer()`, `capturar(fn)` (la siguiente tecla no cuenta como entrada), `reasignar(jugador, accion, codigo)`, `restaurar()`, `mapa()`, `liberarTodo()`, `destruir()`.

**Parámetros de URL:** tabla en `README.md`.

**Gancho de pruebas** (`?prueba=1`): `window.__rudos` es de solo lectura salvo `fijarSemilla`: `escena`, `estado()`, `ui()`, `audio()`, `mapa()`, `fps(desde)`, `medir(ms)`, `fijarSemilla(n)`.
