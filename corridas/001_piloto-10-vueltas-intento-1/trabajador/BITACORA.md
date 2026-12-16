# BITACORA

## Vuelta 001 — Preparación y planeación
**Qué se hizo**
- Lectura del SPEC (34 criterios: M0=5, M1=4, M2=7, M3=3, M4=7, M5=8).
- Andamiaje: carpetas con .gitkeep, package.json (type module; start/test/regresion), servidor estático seguro (`server/server.js`, solo módulos de Node), `index.html` mínimo con canvas.
- `PLAN.md` (planner, 18 tareas T-01..T-18 con tabla de cobertura de los 34 IDs), `docs/ARQUITECTURA.md`, `docs/DECISIONES.md` (D-001..D-018).
- `PROGRESO.md` con los 34 criterios (texto idéntico al SPEC, verificado por prueba).
- `scripts/regresion.js` + 14 pruebas (servidor/MIME/path traversal/symlinks, PROGRESO, estructura). Resultado: `evidencia/regresion/vuelta-001.txt` PASA 14/14.
- Humo manual del servidor: `evidencia/servidor-humo.txt`.

**Decisiones**
- Camino principal de assets: generación original por script (CC0 propio); Kenney/OpenGameArt como plan B por verificar (D-001/D-002).
- `node --test tests/` falla en Node 24 → patrón `tests/*.test.js` (D-017).
- Replantear tras 2 fallos (CLAUDE.md, más estricto que los 3 del SPEC).

**Problemas**
- npm registry dio ECONNRESET (Playwright aún no instalado); T-01 lo reintenta. Chrome y Edge del sistema están instalados (Playwright con channel 'chrome').
- Sin bugs de producto.

**Siguiente paso:** T-01 según PLAN.md (instalar Playwright y comenzar la generación de assets), tras aprobación del plan.

## Vuelta 002 — T-01 infraestructura de navegador + correcciones del plan
**Qué se hizo**
- PLAN/ARQUITECTURA/DECISIONES corregidos (planner): rutas unificadas con la estructura real, celda de sprite 160x128 con ancla en pies y regla anti-recorte, golpe alto desde el suelo (`highPunch`, D-020), Noctila→OFIRA (serpiente, sin murciélago), otros rasgos ajustados, marcador de ayuda humana sustituido. Decisiones D-019..D-022.
- Playwright: npm falló 4 veces (ECONNRESET); funcionó Playwright para Python 1.66.0 con Chrome 159 del sistema. Salida en `evidencia/t01-instalacion.txt`. Objeción registrada: M5.2 se cumple vía Playwright-Python, no npm.
- `src/main.js` pantalla CARGANDO; canvas 480x270 (CSS 960x540). Pruebas e2e: smoke + detector de errores (console.error, pageerror, 404, requestfailed). Captura `evidencia/capturas/00-smoke.png`.
- `scripts/regresion.js` con suites Node + navegador, subtotales, FALLA si navegador no corre o corre 0 (probado en `tests/regresion.test.js` con salida en tmpdir).
- Regresión vuelta-002: 21/21 PASA (Node 19, navegador 2).
**Bugs:** B-001 (favicon 404) corregido con prueba.
**Siguiente paso:** T-02 (generador de sprites y manifest) según PLAN.md.

## Vuelta 003 — T-02
**Que se hizo (coder, por encargo del trabajador)**
- Generador de sprites sin dependencias en `scripts/gen/`: `png.js` (encoder/decoder con CRC), `raster.js` (mascaras sin antialias, contorno de 1 px, sombreado de 3 tonos por gradiente de mascara desenfocada con luz arriba-izquierda), `skeleton.js` (cinematica directa por articulaciones; partes con volumen; cara por rejillas de pixeles segun expresion; bufanda y trenza con onda por frame + inercia del cuello; cajas derivadas del esqueleto), `poses.js` (18 animaciones por claves interpoladas), `chars.js` (solo datos de KAIRA), `build.js` (CLI `npm run assets`, `--out`, determinista, escritura atomica), `hojas.js` (evidencia visual con fuente bitmap 5x7 propia).
- KAIRA completa: `assets/sprites/kaira.png` (1280x2304), `kaira.json`, `assets/manifest.json`. Filas: idle 0 ... win 9, highPunch 10 ... getup 17. 71 frames.
- `scripts/validar-assets.js`: reglas 2, 3, 4, 6, 8 (para lo presente), 9, 10 (interpretacion de D-020) y regla extra de apoyo en el suelo; informa "faltan 7 de 8 personajes" y sale con resultado PARCIAL (exit 0) sin declarar M0.1.
- Pruebas: `tests/png.test.js` (8), `tests/assets.test.js` (26, con negativas en tmpdir), `tests/e2e/assets-kaira.test.js` (+ `py/assets_kaira.py`, fixture `tests/e2e/fixtures/kaira.html`).
**Pasadas de mejora visual (cada una tras abrir las hojas como imagen)**
1. Primera hoja: cabeza parecia un casco (pelo cubria casi todo), bufanda como tubos finos, torso/ropa ya legibles. Cambios: region de pelo reducida con flequillo en diagonal, oreja con arete, bufanda con radios 3.5->2.3 y anillo de cuello mayor, piernas de pantalon mas anchas (legR 5.5).
2. Bufanda como cinta larga (10 segmentos, onda de fase por frame, amplitud 20); en `win` el brazo tapaba la cara (se abrio el angulo); mano trasera movida para que no sea un bulto; en `special2` el cuerpo se desplomaba al suelo (se uso `lift` y angulos menos extremos).
3. Agacharse era demasiado superficial (cabeza solo 13 px mas baja): piernas mas flexionadas (cabeza -102 -> -75); `hit` con cabeza menos echada hacia atras para ver la cara; colas de bufanda/trenza fuera del suelo en poses tumbadas (B-002); golpe alto con un frame mas bajo para alcanzar la cabeza agachada (regla 10).
**Decisiones**
- Margen del generador de 2 px (PLAN); el validador comprueba solo el borde (regla 9). Variable `RUDOS_PREVIEW=1` solo para ver una hoja aunque alguna pose se salga (nunca se usa para los assets entregados).
- Regla 10 interpretada segun D-020: la union de hitboxes activas del golpe alto debe solapar verticalmente la cabeza agachada del personaje mas bajo (el texto del PLAN dice "no solapa", que contradice D-020; ver reporte).
- JSON por personaje: `frame`, `animations{row,frames,fps,loop,ground}` y `anims{<anim>:[{active,hurtboxes,hitbox|null,pushbox}]}` (cajas relativas al ancla, mirando a la derecha).
**Bugs:** B-002 y B-003 (corregidos con prueba).
**Siguiente paso:** T-03 (los otros 7 personajes: solo datos en `chars.js` + accesorios nuevos en `skeleton.js`) y revision visual del orquestador.

## Vuelta 004 — T-03A (TOLO MAZA, OFIRA, TUERCA)
**Qué se hizo (coder)**
- Generador por personaje: `scripts/gen/chars/<id>.js` (datos, piezas propias de piernas/torso/brazos/cabeza, accesorios y poses propias) + `chars.js` como registro; `skeleton.js` con piezas humanas por defecto sustituibles. Poses base compartidas en `poses.js` (`ajustar` para derivarlas).
- Efectos separados en `scripts/gen/fx.js` (`fx-tolo-onda`, `fx-ofira-muda`, `fx-tuerca-piston`, `fx-tuerca-iman`), en `manifest.fx`, con hitbox en su JSON; cada frame del personaje que los usa lleva `fx: {id, frame, x, y}`.
- Validador: regla 5 (silueta >= 20 % y color >= 15 %), regla 10 entre los 16 pares, regla 11 (extremidad golpeable), validación de fx. Sigue en PARCIAL (faltan 4 de 8).
- e2e nuevo: `tests/e2e/assets-personajes.test.js`.
**Pasadas de mejora visual**
- TOLO: la patada quedaba tapada por los brazos (pose propia con brazos atrás y rodilla alta); rodilla del pisotón más alta.
- OFIRA: la capa parecía una cola y dejaba píxeles sueltos (ensanchada y arrastrando hacia atrás); manos superpuestas en guardia (separadas); la piel mudada parecía un fantasma genérico (ahora es su propia silueta vaciada).
- TUERCA: mazazo fuera de celda (brazo más atrás); brazo de `win` oculto tras la cabeza; "sonrisa" de luces bajo el lente.
- KAIRA: `win` y `special2` (B-005, B-006).
**Debilidades conocidas**
- TOLO: piernas cortas, por eso patada y pisotón tienen poco recorrido; máscara pequeña frente al cuerpo.
- OFIRA: en la barrida la capa se amontona; los frames de desaparición son una trama que a tamaño real se ve grisácea.
- TUERCA: `idle` muy sutil; el brazo de `win` sigue cerca de la cabeza.
**Siguiente paso:** T-03B (TEO, DON CEIBA, ASCUA, OBSIDIO) tras revisión visual del orquestador.

## Vuelta 005 — T-03B (TEO CHISPA, DON CEIBA, ASCUA, OBSIDIO, efectos comunes y B-007)
**Qué se hizo (coder)**
- B-007: `apoyo` por pose, plantado por cinemática inversa en `skeleton.js`, caja de cada pie en el JSON y regla `pies` en el validador (tolerancia 2 px, medida en píxeles). Antes de corregir flotaban pies en KAIRA, TOLO, OFIRA y TUERCA (67 errores, `evidencia/t03b-b007-sin-correccion.txt`).
- Cuatro personajes nuevos (`scripts/gen/chars/{teo,ceiba,ascua,obsidio}.js`) y 11 efectos nuevos en `fx.js` (15 en total con los 4 de T-03A) (chispa de golpe, chispa de bloqueo, polvo, ráfaga de KAIRA y los de los nuevos).
- Elenco de 8 obligatorio (regla 1 falla con 7), resumen de 28 pares (regla 5) y 64 (regla 10).
**Pasadas de mejora visual (con las hojas abiertas como imagen)**
- OBSIDIO: el facetado parecía un ajedrezado (ahora planos grandes con pocas aristas); contorno violeta solo en la silueta exterior; más alto y ancho; gema y pico de hombrera oscurecidos porque parecían una lengua.
- TEO: los dos guantes se fundían (separados), se veían blancos (puño reducido, guante mayor), el zigzag invadía la cara y las gafas la tapaban; cable más visible; victoria con el guante en alto por delante.
- CEIBA: el bastón no llegaba al suelo; sombrero y barba tapaban los ojos; cara ampliada (B-005 lo detectó).
- ASCUA: la victoria quedaba oculta tras la cabellera (puño en alto por delante, mano en la cadera).
- Pies: revisados en `elenco.png` y `siluetas.png`; los ocho apoyan los dos en `idle`.
**Problemas encontrados**
- El primer plantado levantaba la cadera al agacharse (B-008), visto al revisar la hoja de TOLO; las pruebas de entonces no lo detectaban.
- `npm test` tarda ya unos 3 min: usar un límite amplio al correr la regresión.
- Un comando en segundo plano quedó colgado tras un error del generador y el sistema lo detuvo por tiempo; sus cambios sí se habían aplicado.
**Debilidades conocidas**
- DON CEIBA: cara muy pequeña bajo el sombrero; en `block` el bastón la cruza.
- TEO: en las patadas los cables forman una V detrás de la espalda.
- OBSIDIO: la cara (visor) se lee poco y los brazos oscuros se confunden con el torso.
- ASCUA y TEO comparten las patadas base con KAIRA; la diferencia la dan la silueta y la ropa.
**Siguiente paso:** revisión visual del orquestador; T-04 (escenarios).

## Vuelta 006 — T-04 (escenarios M0.2 y pruebas de assets mas rapidas)
**Qué se hizo (coder)**
- Aceleración antes de añadir nada: cache por contenido (sha1) de PNG, frames y regla 5, y `distincion` recorriendo solo pixeles opacos. Cada negativa sigue ejecutando el validador completo. Suite Node 168,7 s -> 61 s con las mismas 73 pruebas; 75 s con los escenarios (`evidencia/t04-tiempos.txt`).
- `scripts/gen/{pintura,stages,hojas-stages}.js` y `scripts/gen/stages/<id>.js`: 4 escenarios x 4 capas (parallax 0.1 / 0.3 / 0.6 / 1) de 960x270. Datos en `src/data/stages.js`.
- `scripts/validar-escenarios.js` (presencia, capas, tamaño, uniformidad, huecos en camara 0/240/480, contraste D-027), `tests/escenarios.test.js`, e2e `assets-fondos.test.js`.
- OBSIDIO aparece en Azotea y Ciudadela; para que salgan los 8, la vista de la Cantera lleva tres personajes.
**Pasadas de mejora visual (abriendo las imagenes)**
- Todos: bruma sin borde duro (`Tela.bruma`); en Ciudadela se veia un rectangulo.
- Mercado: las palmeras parecian molinillos (hojas curvas) y faltaban lirios en el agua.
- Azotea: se leia como una calle con letreros flotando (barandilla, caseta, aires, chimeneas, edificios bajo los letreros, lluvia detras de los letreros); NOCTA 7 tapaba una letra de BRUMA.
- Cantera: muro plano y rectangular (cresta mellada, estratos, grietas, caras en sombra, bocamina, bancales lejanos).
- Ciudadela: casi no se veia la lava (mar mas alto, plataforma mas oscura con almenas).
**Debilidades conocidas**
- Cantera: la pared central sigue siendo grande y uniforme; los bancales lejanos son rectangulares.
- Azotea: los letreros cerca de las cabezas compiten algo con los personajes; el suelo se parece a un pavimento.
- Ciudadela: la plataforma es gris violaceo, menos "negra" de lo pedido, para que se lea OBSIDIO.
- Los fondos son estaticos (sin animacion de lluvia, agua o lava).
**Siguiente paso:** revisión visual del orquestador; T-05 (audio).

## Vuelta 007 — T-05/T-06
**Qué se hizo (coder)**
- B-010: rótulos de la Azotea cambiados a FIDEOS, TALLER, HOTEL, FARMACIA, JUGOS y AZOTEA 7.
- Audio sintetizado (`scripts/gen/{wav,synth,sfx,music,audio,fft,hojas-audio}.js`): 9 SFX y 2 pistas A-B-A'-C originales; integrado en `npm run assets` y en `manifest.audio`. Niveles y métricas en D-028.
- `scripts/validar-audio.js` y `scripts/validar-creditos.js`; el validador ya da "PASA (completo)". `scripts/informe-assets.js` escribe `evidencia/t05-audio.txt` y `t06-creditos.txt`.
- CREDITS.md: 74 archivos, 74 filas; `LICENSE-ASSETS.md` (CC0-1.0); `.gitkeep` de `assets/` eliminados.
- Pruebas: `tests/{wav,audio,creditos}.test.js` y e2e `assets-audio.test.js`. 108/108 Node y 6/6 navegador.
**No comprobado**
- Nadie ha escuchado el audio: solo medidas, formas de onda y espectrogramas.
**Siguiente paso:** el orquestador escucha o revisa la evidencia; aprobar M0.3-M0.5; correr la regresión de la vuelta 007.

## Vuelta 008 — T-07 (bucle de paso fijo, render y carga)
**Qué se hizo (coder)**
- `src/core/{loop,perf,loader}.js`, `src/render/{renderer,sprites}.js`, `src/ui/escenaPrueba.js` (provisional hasta M4), `src/testapi.js` (solo `?test=1`), `src/main.js` reescrito, `index.html` con escalado entero por JS.
- Escena provisional: `/?escenario=<id>&p1=<id>&p2=<id>&anim=<nombre>` (o `anim1`/`anim2`).
- Regresión: la suite de navegador corre con `--test-concurrency=1` (también `npm run e2e`) para que la prueba de fps vaya sola.
- Pruebas: npm test 141/141 y navegador 8/8. FPS con ventana visible en los 4 escenarios: 60,02 fps, p95 16,8 ms (`evidencia/perf/fps.txt`).
**Decisiones**
- El acumulador arranca a medio paso (sin alternancia 0/2 pasos a 60 Hz); un hueco de más de 0,25 s cuenta como un solo paso.
- La escala es entera en píxeles físicos (tiene en cuenta el zoom de Windows).
**Problemas**
- Sin bugs del juego nuevos. `node --test tests/e2e/*.test.js` sin `--test-concurrency=1` ejecuta la medición de fps en paralelo con otros Chrome: usar `npm run e2e`.
- `tests/e2e/py/__pycache__/` está versionado en git; conviene sacarlo del índice.
**Siguiente paso:** regresión de la vuelta 008 y revisión del orquestador; T-08 (entrada de 2 jugadores).

## Vuelta 009 — T-08/T-09 (entrada de 2 jugadores, movimiento y camara)
**Qué se hizo (coder)**
- Entrada: `src/input/{keyboard,bindings}.js`, `src/data/defaults.js`, `src/ui/settings.js` (localStorage `rudos.settings`), `src/engine/inputBuffer.js`.
- Motor puro: `src/engine/{fighter,physics,match,camera}.js` y `src/data/characters.js` (8 personajes).
- El juego abre jugable (`src/ui/escenaJuego.js`); la demo automatica queda en `?auto=1` o `?anim=` (la usan fps y motor). La prueba fps anade una fila `juego` con teclado real.
- API de prueba: `controles`, `reasignar`, `restaurarControles`; `state()` incluye `modo` y `entrada`.
**Decisiones**
- Fisica: caminar 130 px/s x vel (atras x0.75); salto 110 px x salto, gravedad 0.5 px/paso2, horizontal 190 px/s x vel; en el aire la caja de empuje empieza 35 px sobre los pies (con esto los 64 emparejamientos pueden cruzarse).
- Cuerpo: ancho de la pushbox de `idle` + 5 px por lado, estable entre frames para no vibrar; los limites del escenario se aplican al borde del cuerpo.
- Separacion maxima 400 px (vista 480, margen 40). Sin jumpSquat todavia; mantener arriba vuelve a saltar al aterrizar.
**Bugs**
- B-011 (cortado en el borde) y B-012 (cuerpos encimados), ambos corregidos.
**Siguiente paso:** regresion de la vuelta 009 y revision del orquestador; T-10 (hitboxes, bloqueo y dano).

## Vuelta 010 — T-10 (hitboxes, altos/bajos, bloqueo, daño)
**Qué se hizo (coder)**
- `src/data/moves.js` (seis golpes y variaciones), `src/engine/{collision,combat}.js`, ataques y reacciones en `fighter.js`, pausa, retroceso y guardia en `match.js`/`physics.js`.
- `src/render/effects.js`: chispas, polvo, sacudida solo visual, sombras, cabezas por encima y cajas (`?test=1&boxes=1`). Barra de vida mínima (no declarada como M2.5).
- Poses de golpe ajustadas y sprites regenerados (D-034).
- Pruebas: `tests/combat.test.js`, `tests/collision.test.js`, `tests/e2e/combate.test.js`. Informe: `node scripts/informe-combate.js`.
**Decisiones:** D-031 a D-034.
**Bugs:** B-013, B-014, B-015 corregidos.
**Pendiente / límites:** en guardia y agachados en contacto las cabezas pueden acercarse más que en idle; no hay reacción de golpe agachado (se usa `hit` de pie); si se agacha estando a la distancia de contacto de pie, los golpes bajos pueden no llegar.
**Siguiente paso:** regresión de la vuelta 010 y revisión del orquestador; T-11.
