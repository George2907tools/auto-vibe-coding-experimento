# DECISIONES — RUDOS: Pixel Arena

Formato: ID, fecha/vuelta, decisión, motivo, alternativas descartadas, estado.

---

### D-001 — Assets generados por script como camino principal
- Vuelta: planificación (0).
- Decisión: sprites, fondos, SFX y música se generan con scripts propios en Node (`scripts/gen/`). Resultado original, licencia CC0 propia, registrado en `CREDITS.md` igual que un asset externo.
- Motivo: se necesitan 8 luchadores coherentes con 10 animaciones cada uno; en bancos libres casi no hay conjuntos así con licencia CC0/CC-BY y estilo/tamaño uniforme. No hay herramienta de navegador y la red es parcial (npm con ECONNRESET). La generación es reproducible, verificable automáticamente y elimina el riesgo legal y de originalidad.
- Descartado: mezclar packs de distintos autores (inconsistencia visual, tamaños y animaciones faltantes); dibujar a mano (imposible para un agente).
- Plan B: descarga puntual por categoría (Kenney CC0 para SFX, OpenGameArt para música/fondos), siempre con licencia verificada antes de usar; si la descarga es imposible, pedir ayuda humana con la URL exacta.
- Estado: vigente.

### D-002 — Hojas PNG pre-renderizadas offline, sin dependencias npm
- Decisión: el generador produce PNG con un encoder propio (`node:zlib` + CRC32), no dibujo vectorial en tiempo real.
- Motivo: el SPEC pide "sprites" como entregable de M0 verificable antes del motor; los PNG son archivos inspeccionables por el orquestador (hojas de contacto) y validables (dimensiones, frames no vacíos, bordes). Sin dependencias por el registry inestable. Render en juego más barato (blit de imágenes) y favorable a 60 fps.
- Descartado: `node-canvas`/`sharp` (dependencias nativas y descarga); generar en Chrome vía canvas (acopla M0 a la automatización del navegador).
- Estado: vigente.

### D-003 — Cajas de colisión derivadas del esqueleto en la generación
- Decisión: el generador exporta por frame `hurtboxes`, `hitbox` y `pushbox` calculadas a partir de las posiciones de huesos (puño/pie para hitbox; torso, cabeza y piernas para hurtboxes), relativas al ancla de los pies.
- Motivo: garantiza que el combate (M2) coincida con lo dibujado y que los 8 personajes compartan anclas consistentes; evita ajustar cajas a mano.
- Estado: vigente.

### D-004 — Resolución lógica 480x270
- Decisión: canvas interno 480x270 (16:9), escalado entero por CSS con `image-rendering: pixelated`; escenario de 960 px de ancho; línea de suelo en y=250. Tamaño de celda de sprite: ver D-019 (sustituye a la celda 96x96 original).
- Motivo: estética pixel-art nítida, bajo costo de dibujo, escala exacta a 960x540, 1440x810 y 1920x1080.
- Estado: vigente (celda modificada por D-019).

### D-005 — Bucle de paso fijo a 60 Hz con acumulador
- Decisión: `update` a 1/60 s fijo; `render` con `requestAnimationFrame`; tope de 5 pasos por frame y `dt` máx. 0.25 s.
- Motivo: física y frame data deterministas e independientes de la frecuencia del monitor; permite probar "60 updates/s" en Node con reloj simulado.
- Estado: vigente.

### D-006 — Núcleo puro y determinista con RNG con semilla
- Decisión: `engine/`, `ai/`, `data/` sin DOM/canvas/audio; el estado incluye su RNG (mulberry32). Efectos visuales usan otro RNG.
- Motivo: probar colisiones, daño, rounds, especiales e IA en Node (M5.1); reproducir bugs con semilla + inputs; e2e estables.
- Estado: vigente.

### D-007 — Datos de juego en módulos ESM compartidos
- Decisión: `src/data/*.js` (no JSON suelto) importables desde navegador, generadores y pruebas.
- Motivo: una sola fuente para rasgos visuales (generador) y estadísticas (motor); evita import attributes de JSON y duplicación.
- Estado: vigente.

### D-008 — Cero dependencias de runtime
- Decisión: el proyecto no tiene dependencias npm (ni de runtime ni de desarrollo). La única herramienta externa es Playwright para Python 1.66.0, instalada en el entorno virtual local `.venv/` (D-023), con versiones fijas en `tests/e2e/py/requirements.txt`.
- Motivo: restricción del SPEC (sin frameworks pesados) y red inestable (registry npm inalcanzable en vuelta 002).
- Estado: vigente (actualizada en vuelta 002 por decisión del orquestador: no insistir con npm).

### D-009 — Playwright para Python con Chrome del sistema
- Decisión: navegador automatizado con Playwright para Python 1.66.0 y Chrome 159 del sistema (`channel="chrome"`; `msedge` como alternativa), sin descargar navegadores. Runner: cada `tests/e2e/*.test.js` (node:test) lanza, con el helper `ejecutarPy` (`tests/e2e/helpers.js`), un script `tests/e2e/py/*.py` usando el intérprete de `.venv/` (D-023) y lee su resultado en JSON. No se usa el paquete npm de Playwright.
- Motivo: M5.2 exige Playwright; en T-01 (vuelta 002) npm falló 4 veces (ECONNRESET, registry inalcanzable). El orquestador decidió que **M5.2 se cumple con Playwright para Python** y que no se insista con npm. El plan escalonado original (npm -> Python -> CDP propio) queda como histórico; el CDP propio ya no se contempla.
- Evidencia: `evidencia/t01-instalacion.txt`, `evidencia/capturas/00-smoke.png`.
- Estado: vigente (T-01 completada y aprobada en vuelta 002).

### D-010 — `node:test` para pruebas unitarias
- Decisión: runner integrado de Node 24.
- Motivo: sin dependencias, suficiente para aserciones y salida guardable en `evidencia/`.
- Estado: vigente.

### D-011 — Audio WAV sintetizado y reproducción con WebAudio
- Decisión: WAV PCM 16 bit mono 22050 Hz generado en Node (`assets/sfx/`, `assets/music/`); en el navegador `decodeAudioData` y buses de ganancia master/música/SFX.
- Motivo: formato universal y validable (cabecera, duración, RMS); control de volumen preciso; `AudioContext.resume()` al primer input por política de autoplay.
- Estado: vigente.

### D-012 — Regresión con numeración automática
- Decisión: `npm run regresion` -> `scripts/regresion.js` escribe `evidencia/regresion/vuelta-NNN.txt` (NNN de `--vuelta`, `VUELTA` o máximo existente + 1; ver D-018), con línea final `RESUMEN: total=x aprobadas=y fallidas=z RESULTADO=PASA|FALLA`. Suites e2e obligatorias no ejecutables cuentan como FALLA.
- Motivo: el orquestador solo lee archivos; necesita un resumen inequívoco por vuelta.
- Estado: vigente.

### D-013 — API de prueba solo con `?test=1`
- Decisión: `window.__RUDOS__` expone escena, estado, eventos, métricas de fps, contadores de audio, semilla y `forceWin` solo en modo prueba.
- Motivo: e2e robustos sin leer píxeles; `forceWin` acelera Arcade en pruebas pero no se usa para la pelea completa de M5.2.
- Estado: vigente.

### D-014 — Semántica de alturas y bloqueo clásico
- Decisión: bloquear = mantener atrás (de pie) o abajo-atrás (agachado). Alturas: `high` (golpe alto desde el suelo) y `air` (ataques aéreos) se bloquean solo de pie; `low` (barrido, puño bajo) solo agachado; `mid` (golpe y patada neutros) de ambas formas. Un rival en el aire no puede bloquear. El detalle del golpe alto y la regla de contacto están en D-020.
- Motivo: interpretación estándar de "golpes altos y bajos, bloqueo de pie y agachado" (M2.2) con matriz probable en Node; no requiere botón extra. La versión original solo tenía altos aéreos; el orquestador pidió un alto disponible desde el suelo (D-020).
- Estado: vigente (revisada en vuelta 002).

### D-015 — La IA produce InputFrame, no manipula el estado
- Decisión: la IA usa la misma interfaz que el teclado, incluidas las secuencias de especiales tick a tick.
- Motivo: misma lógica de reglas para humano y CPU (sin trampas), probable en Node, y verifica de paso el detector de secuencias.
- Estado: vigente.

### D-016 — Servidor estático propio
- Decisión: `server/server.js` con `node:http`.
- Motivo: los ES modules requieren servir por HTTP con MIME correcto; sin dependencias npm.
- Estado: vigente.

### D-017 — Patrón `tests/*.test.js` en vez de `tests/`
- Decisión: `npm test` y `scripts/regresion.js` usan `node --test tests/*.test.js`. Las pruebas de navegador viven aparte en `tests/e2e/` y no entran en ese patrón.
- Motivo: en Node v24 `node --test tests/` trata el directorio como módulo y falla con `Cannot find module`. (Vuelta 001; no fue bug del producto.)
- Estado: vigente.

### D-018 — Numeración de `evidencia/regresion/vuelta-NNN.txt`
- Decisión: NNN = `--vuelta N` o env `VUELTA`; si no, máximo NNN existente + 1. Si el archivo ya existe se escribe `vuelta-NNN-rK.txt` (K=2,3…). Nunca se sobrescribe.
- Motivo: conservar el historial de corridas y permitir reintentos dentro de la misma vuelta.
- Estado: vigente.

### D-019 — Celda de sprite 160x128 con ancla en los pies y regla anti-recorte
- Vuelta: 002 (petición del orquestador).
- Decisión: la celda de sprite pasa de 96x96 a **160x128**; ancla centro-abajo en (x=80, y=120); personaje de pie de ~96-108 px de alto; hoja de 8 columnas x 18 filas = 1280x2304 px. El validador (`scripts/validar-assets.js`, regla 9) falla si cualquier frame de personaje o de efecto tiene un píxel con alfa > 0 en el borde de su celda; el generador deja 2 px de margen y aborta antes de recortar.
- Motivo: con 96x96 las patadas extendidas, capas, bufandas y poses de victoria no caben y se cortan; en un canvas de 480x270 un personaje de ~100 px ocupa ~37 % del alto, lectura clara en pixel-art. La regla anti-recorte convierte un defecto visual en un fallo automático verificable por el orquestador sin mirar imágenes.
- Descartado: celdas variables por animación (complica render, ancla y cajas); 128x128 (insuficiente en horizontal para patadas y proyectiles de salida).
- Estado: vigente.

### D-020 — Golpe alto desde el suelo y regla de contacto geométrico
- Vuelta: 002 (petición del orquestador).
- Decisión: todos los personajes tienen `highPunch` ("Golpe alto", mazazo descendente al rostro), entrada → + P en suelo, animación extra `highPunch` (4 frames) declarada en el manifest sin tocar las 10 obligatorias. Altura `high`: se bloquea **de pie** y **golpea a quien bloquea agachado**. Se conservan los bajos (`crouchKick` "Barrido", `crouchPunch`): se bloquean agachado y golpean a quien bloquea de pie. Regla simple y única: (1) primero se comprueba contacto geométrico hitbox vs hurtbox (sin contacto no hay evento); (2) si hay contacto, la altura decide si el bloqueo vale; rival en el aire no bloquea. Para que el golpe alto no "pase por encima" de un agachado, se fija como regla de diseño que su hitbox baja hasta la altura de la cabeza agachada del personaje más bajo (regla 10 del validador + prueba en `tests/combat.test.js` para los 8 personajes). Prioridad al pulsar P: especial > golpe alto > golpe. Compensación: startup lento (~18 frames) y sin cancelación, para que sea una mezcla y no el ataque dominante.
- Motivo: M2.2 pide golpes altos y bajos con bloqueo de pie y agachado; un alto solo aéreo deja la mezcla incompleta en suelo. La alternativa de que el alto falle por encima de agachados contradice "golpea a quien bloquea agachado" y haría que agacharse anule al alto; la regla geométrica + altura es consistente para humano, IA y pruebas. La matriz completa (alto/medio/bajo/aéreo x de pie/agachado, con y sin bloqueo, y rival en el aire) está en PLAN T-10.
- Descartado: botón dedicado (más teclas que configurar); excepción geométrica "el alto ignora agachados" (inconsistente y difícil de explicar en pantalla).
- Estado: vigente.

### D-021 — Revisión de originalidad del elenco: NOCTILA pasa a OFIRA
- Vuelta: 002 (petición del orquestador).
- Decisión: el personaje serpiente cambia de rasgo, nombre y paleta: id `ofira`, nombre OFIRA, capa de escamas verde jade con reflejos dorados y máscara de serpiente con ojos ámbar; especial 2 "Muda de Piel" (antes "Eclipse"); frase "Quien parpadea, ya fue mordido.". Revisión del resto: TEO pierde el cabello en punta amarillo (asociable a un anime muy conocido) y pasa a cabeza rapada con zigzag pintado y gafas de soldador; TUERCA cambia el ojo rojo único por un lente ámbar en cabeza de cubo con antena (evita asociación con un robot de cine); DON CEIBA gana un bastón de rama para alejarse del arquetipo de maestro anciano de anime. KAIRA, TOLO MAZA, ASCUA, OBSIDIO y los 4 escenarios no evocan personajes o lugares comerciales concretos y no cambian.
- Motivo: la capucha morada con orejas puntiagudas, el nombre nocturno y "Eclipse/La noche siempre gana" sugerían un murciélago, arquetipo cercano a personajes comerciales; la regla de originalidad del proyecto exige evitar parecidos.
- Estado: vigente.

### D-022 — Rutas unificadas con la estructura real del repo
- Vuelta: 002.
- Decisión: generadores en `scripts/gen/*.js`, validador `scripts/validar-assets.js`, cargador `src/core/loader.js`, efectos en `assets/sprites/fx-*.png`, fondos en `assets/backgrounds/`, audio en `assets/sfx/` y `assets/music/`, pruebas planas `tests/*.test.js` y de navegador en `tests/e2e/`. No existen `tools/`, `tests/unit/`, `assets/stages/`, `assets/audio/`, `assets/fx/` ni `src/assets/`. Carpetas nuevas: `scripts/gen/`, `src/ui/scenes/`, `tests/e2e/`, `evidencia/assets/`, `evidencia/perf/` (se añaden a `tests/estructura.test.js` al crearlas). La verificación de `PROGRESO.md` la cubre `tests/progreso.test.js`.
- Motivo: el scaffold de la vuelta 001 fijó otra estructura que la del plan original; M5.7 exige documentación coherente con el código.
- Estado: vigente.

### D-023 — Entorno virtual local para Playwright Python
- Vuelta: 002.
- Decisión: Playwright para Python se instala en un entorno virtual `.venv/` dentro de `trabajador/`, nunca en el Python del sistema. Creación: `py -3.12 -m venv .venv` y `.venv\Scripts\pip install -r tests/e2e/py/requirements.txt` (versiones fijas, incluida `playwright==1.66.0`). `.venv/` va en `.gitignore`. `ejecutarPy` usa `.venv\Scripts\python.exe`; si no existe, la prueba e2e falla con un mensaje que indica esos dos comandos, y la regresión la cuenta como FALLA (no como omitida).
- Motivo: la regla del proyecto prohíbe modificar nada fuera de `trabajador/`; el entorno es reproducible por las versiones fijas y desechable.
- Estado: vigente.

### D-024 — La extremidad que golpea es golpeable en todos los frames activos
- Vuelta: 004 (petición del orquestador).
- Decisión: en cada frame activo de cualquier ataque, además de las tres hurtboxes del cuerpo (cabeza, torso, piernas de apoyo), se añade la caja de la extremidad que golpea (brazo completo con la mano, o pierna completa con el pie). En los ataques que golpean con el cuerpo (embestida) bastan las cajas de cabeza y torso. Las hitboxes de efectos `fx-*` que son prolongación física del cuerpo (pistón de TUERCA) declaran su propia hurtbox; ondas y campos (pisotón, imán) no, porque no son parte del cuerpo. Regla 11 del validador: las hurtboxes cubren al menos el 60 % del área de cada hitbox.
- Motivo: un ataque extendido debe poder castigarse (contraataque contra la extremidad); antes solo `crouchKick` lo permitía, por accidente de la regla de piernas apoyadas, y `punch`, `kick`, etc. no.
- Descartado: hurtbox de extremidad solo en patadas (inconsistente); añadirla también en anticipación y recuperación (se puede revisar al equilibrar en T-10).
- Estado: vigente.

### D-025 — `special2` puede declararse sin ataque (cura de DON CEIBA)
- Vuelta: 005.
- Decisión: un personaje puede listar `sinAtaque: ['special2']`; el generador escribe `sinAtaque: true` en su JSON y el validador no le exige frames activos. Solo vale para `special2`.
- Motivo: "Savia Antigua" recupera vida y no golpea; ponerle una hitbox falsa haría que curarse dañara.
- Estado: vigente.

### D-026 — Pies apoyados declarados por pose y plantado por cinemática inversa
- Vuelta: 005 (B-007, petición del orquestador).
- Decisión: campo `apoyo` por clave de pose (`'AB'` por defecto, `'A'`, `'B'` o `''`; en el aire ninguno). `apoyar` ajusta el tobillo de cada pie apoyado conservando su x y el sentido de la rodilla. El validador exige los dos pies en `idle`, `crouch`, `block`, `crouchBlock` y `win`, sin excepciones hoy (`EXCEPCIONES_APOYO` vacío), y mide el pie en los píxeles.
- Motivo: corregir a mano decenas de ángulos en 8 personajes es frágil; el plantado garantiza el contacto y la regla lo comprueba de forma independiente. `sinPlantar` existe solo para demostrar que la regla falla sin la corrección.
- Descartado: relajar la regla declarando pies "levantados" en poses de guardia.
- Estado: vigente.

### D-027 — Métrica y umbral de contraste personaje/escenario
- Vuelta: 006 (T-04).
- Decisión: por cada píxel del borde de la silueta (`idle` frame 0) se toma el mayor dE CIELAB (CIE76) entre el fondo adyacente por fuera y (a) el contorno o (b) el relleno 2 px hacia dentro. El valor de una colocación es el percentil 25 de esos dE (al menos el 75 % del borde alcanza ese valor). El valor de un cruce es el peor de 15 colocaciones (cámara 0, 240, 480 y x en pantalla 70, 150, 240, 330, 410, mirando a la izquierda a la derecha del centro). Umbral: 25 en los 32 cruces (`scripts/validar-escenarios.js`).
- Motivo: se mira contorno y relleno porque basta con que uno separe la figura del fondo. Calibración con fondos planos: sobre negro TEO da 4, TOLO 13 y TUERCA 14; sobre el tono de la obsidiana, 15-18 en cuatro personajes; sobre gris oscuro (70) 25-28; sobre gris medio 45. 25 rechaza los fondos ilegibles y exige al menos la separación que da un gris oscuro. Con los fondos actuales el peor cruce es 31,4 (KAIRA en la Azotea).
- Límites: solo mide `idle` frame 0 y diferencia de color del borde; no mide el detalle o "ruido" del fondo, que se revisa a ojo. OBSIDIO puntúa alto sobre negro por su contorno violeta.
- Descartado: media de dE (un tramo ilegible quedaría oculto) y solo luminancia (ignora separaciones por tono, como verde sobre naranja).
- Estado: vigente.

### D-028 — Audio: formato, niveles de mezcla y medidas de validación
- Vuelta: 007 (T-05/T-06).
- Formato: WAV PCM 16 bit, 22050 Hz, mono (concreta D-011). Pistas de 45,7 s (menú) y 51,2 s (pelea), unos 4,3 MB en total.
- Niveles de los archivos: música RMS -20 dBFS (las dos), pico <= -3 dBFS (hoy -5,4 y -5,8). SFX: pico -1 dBFS (menú, confirmar -3; campana -1,5; salto -8) y RMS de la mejor ventana de 50 ms al menos 5 dB por encima del RMS de la música.
- Ganancias recomendadas para el AudioManager (T-16): música 0,5 y SFX 0,65 (suma de picos 0,85). Varios efectos simultáneos pueden superar 1: poner un DynamicsCompressor en el bus master.
- Bucle: render circular (las colas de las últimas notas suenan al principio). Regla: salto última->primera muestra <= percentil 99,9 de los saltos internos, 100 ms de cada borde > -45 dBFS y ningún hueco > 0,4 s.
- Distinción de SFX: 0,6 espectro (20 bandas) + 0,25 envolvente (20 ms) + 0,15 duración; umbral 0,2. Una copia con otro volumen da menos de 0,01; los 10 pares actuales están entre 0,57 y 0,96.
- Secciones: distancia coseno media de cromagrama + 8 bandas; >= 0,12 entre letras distintas (hoy 0,25-0,33), >= 0,03 entre A y A' (0,14 y 0,21) y ningún desfase de 2 s a media pista por debajo de 0,08 (hoy 0,24 o más).
- Límites: son medidas de señal; no dicen si la música es agradable ni si cada efecto "suena a" lo que nombra. Los límites de sección salen del manifest; la regla del desfase no depende de él.
- Créditos: una fila por archivo con ruta exacta; `.gitkeep` de `assets/` eliminados. `manifest.json` también lleva fila (cambia la regla 8 de PLAN.md, que lo excluía).
- Estado: vigente.

## D-029 — Constantes de movimiento (T-09)
**Decisión:** caminar base 130 px/s, salto base 110 px de altura, gravedad 0,5 px/paso², velocidad horizontal de salto 190 px/s (escaladas por las estadísticas de cada personaje); la caja en el aire empieza a 35 px sobre los pies; separación máxima entre luchadores 400 px.
**Motivo:** recorrido y tiempo en el aire legibles en la vista de 480 px; ambos siempre en pantalla.

## D-030 — Límites y ancho del cuerpo
**Decisión:** los límites 24..936 se aplican al borde del cuerpo, no a su centro; el ancho del cuerpo es la pushbox del sprite más 5 px por lado.
**Motivo:** B-011 (TOLO cortado por el borde) y B-012 (cuerpos demasiado encimados).

## D-031 — Separación de cuerpos y cabezas por encima (B-013)
**Decisión:** el semiancho de empuje de pie es máx(pushbox/2 + 5, frente de la cabeza en idle + 1); agachado se conserva pushbox/2 + 5. Sin golpes en curso, el recorte de cada cabeza se redibuja sobre el rival.
**Motivo:** las cabezas no deben taparse en idle en ningún cruce, pero separar hasta que ni manos ni bastón las rocen exigía hasta 85 px, fuera del alcance de los golpes.
**Descartado:** solo separar (deja golpes sin alcance); solo cambiar el orden de dibujo (tapa a uno de los dos).

## D-032 — Guardia: «atrás» no camina con un ataque encima
**Decisión:** si el rival tiene un golpe en inicio o activo a 110 px o menos, mantener atrás pone al luchador en `block` (de pie o agachado) sin desplazarse. La amenaza de ambos se calcula antes de moverlos.
**Motivo:** caminando hacia atrás durante el inicio (hasta 20 pasos) el defensor salía del alcance y el bloqueo no existía en la práctica.

## D-033 — Pausa de impacto en la simulación; reacción dibujada después
**Decisión:** la pausa (`state.congelado`) congela la simulación entera y no registra entradas; la animación de golpe recibido empieza en el primer paso tras la pausa. La sacudida de cámara y las chispas son solo dibujo.
**Motivo:** es determinista, se ve el instante del contacto (p. ej. golpe alto sobre rival agachado) y una tecla mantenida cuenta al salir.

## D-034 — Poses de golpe ajustadas para el alcance
**Decisión:** el golpe normal pasa a ser descendente y con más avance (todos), con ajustes en KAIRA, CEIBA, ASCUA, TUERCA y OBSIDIO; patada de TOLO y OFIRA adelantada. Hojas regeneradas.
**Motivo:** con la separación nueva todos los golpes deben alcanzar a un rival en contacto y el golpe medio también a uno agachado, sin alterar las cajas en el motor.
