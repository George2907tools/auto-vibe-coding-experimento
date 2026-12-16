# DECISIONES — RUDOS: Pixel Arena

Registro de decisiones técnicas importantes y su motivo. Formato: ID · vuelta · decisión · motivo · alternativas descartadas. Los replanteos tras fallos también se registran aquí.

---

**D-001 · V001 · Stack: HTML5 + JS ES modules + Canvas 2D, sin frameworks ni dependencias npm.**
Motivo: lo exige el SPEC; además el registry de npm falló (ECONNRESET) en corridas anteriores, así que cero dependencias elimina ese riesgo. Descartado: motores de juego, bundlers.

**D-002 · V001 · Servidor estático propio `tools/servidor.js` (`npm start`).**
Motivo: los ES modules no cargan desde `file://`; un servidor de Node sin dependencias basta. Descartado: paquetes `http-server`/`serve` (dependen de npm).

**D-003 · V001 · Pruebas de navegador con Playwright para Python 1.66.0 en `.venv`, `channel="chrome"`, una prueba por proceso.**
Motivo: es la vía que funcionó en este equipo; correr de una en una evita que la medición de fps se falsee por competir por CPU. Descartado: Playwright de npm (registry inestable).

**D-004 · V001 · Pruebas de lógica con `node:test` y patrón `tests/*.test.js`.**
Motivo: Node 24 falla con `node --test tests/`; `node:test` no requiere instalar nada.

**D-005 · V001 · Assets generados por script propio (Python + Pillow para imágenes; `wave` estándar para audio), licencia CC0.**
Motivo: evita depender de descargas y de revisar licencias ajenas, garantiza originalidad y frames consistentes (mismo cuadro y ancla en los 8 personajes). Pillow da primitivas de dibujo listas. Alternativa si Pillow no instala: generador en Node puro con codificador PNG sobre `zlib` (riesgo R4).

**D-006 · V001 · Sprites por esqueleto 2D con poses compartidas y proporciones/vestuario por personaje.**
Motivo: produce 10+ animaciones por personaje sin dibujar a mano, y la diferencia entre personajes sale de silueta, proporciones y vestuario, no solo del color. Se valida con IoU de siluetas < 0,80.

**D-007 · V001 · Cuadro 128 x 128, ancla (64, 120); resolución lógica 640 x 360; escenario de 1024 px.**
Motivo: cabe el personaje más alto (112 px) con margen para ataques; 640 x 360 escala limpio a 1280 x 720 y 1920 x 1080; un escenario más ancho que la vista hace necesaria y comprobable la cámara (M1.4).

**D-008 · V001 · Lógica pura en `src/logica` separada del render, con paso fijo de 60 Hz en ticks.**
Motivo: permite probar colisiones, daño, rounds y especiales en Node (M5.1) sin navegador, y que la velocidad del juego no dependa de los fps.

**D-009 · V001 · Determinismo: sin `Math.random`/`Date` en lógica e IA; azar por semilla (mulberry32).**
Motivo: pruebas reproducibles (IA, Arcade, repetición) y depuración de bugs a partir de una semilla.

**D-010 · V001 · Datos de juego como módulos JS (`src/datos/`), atlas y manifiesto como JSON generado.**
Motivo: los módulos JS se importan igual en Node y navegador sin `fetch` ni cargadores; el JSON de assets lo escriben los generadores.

**D-011 · V001 · Interfaz de entrada común para teclado e IA.**
Motivo: la IA recorre el mismo camino que un humano (mismos tiempos, misma detección de especiales); menos código y menos bugs.

**D-012 · V001 · Teclas por `event.code`: J1 WASD + F/G, J2 flechas + K/L; pausa Escape/P; sin teclado numérico obligatorio.**
Motivo: `event.code` no depende del idioma del teclado; las zonas separadas y el máximo de 2 teclas simultáneas reducen el ghosting; el teclado numérico es preajuste opcional porque muchas laptops no lo tienen.

**D-013 · V001 · Alturas alto / medio / bajo.**
Motivo: SPEC pide golpes altos y bajos con bloqueo de pie y agachado. Alto solo se bloquea de pie, bajo solo agachado, medio de ambas formas; así ambos bloqueos tienen sentido y se prueba cada combinación.

**D-014 · V001 · Empates: un round empatado (doble KO o tiempo con igual proporción de vida) no suma a nadie; máximo 5 rounds; si persiste, empate de pelea (Versus) o derrota del jugador (Arcade).**
Motivo: mantiene "mejor de 3" y garantiza que toda pelea termina; la comparación por proporción entera evita errores de redondeo entre personajes con distinta vida máxima.

**D-015 · V001 · Arcade de 5 peleas con Obsidiano como jefe final.**
Motivo: escalera clara y corta (pruebas más rápidas); el jefe es uno de los 8 para no requerir un noveno set de sprites.

**D-016 · V001 · Audio WAV mono 16 bits 22 050 Hz con Web Audio y desbloqueo en la primera interacción.**
Motivo: WAV se genera con la biblioteca estándar; Web Audio permite buses de volumen (M4.6) y reproducción simultánea de efectos; los navegadores bloquean el audio hasta una interacción.

**D-017 · V001 · Manifiesto único `assets/manifest.json` armado por un script al final.**
Motivo: varios coders generan assets en paralelo; ninguno toca el manifiesto, que se reconstruye escaneando `assets/` (sin conflictos de edición).

**D-018 · V001 · Gancho de prueba `window.__rudos` solo con `?prueba=1`.**
Motivo: las pruebas leen escena, estado y métricas sin depender de píxeles; no existe en el juego normal. La prueba de pelea completa (M5.2) navega solo con teclas.

**D-019 · V001 · Replanteo con el planner tras 2 fallos de una misma corrección.**
Motivo: el SPEC dice 3 y CLAUDE.md dice 2; se aplica la regla más estricta (2).

**D-020 · V001 · Criterio de "60 fps": promedio ≥ 58 fps y p95 del intervalo entre cuadros ≤ 20 ms, medido en la página durante 10 s (M1.1) y 20 s con efectos (M5.4).**
Motivo: un umbral medible y estable; si headless limita los fps, se repite en ventana real sin relajar el umbral (riesgo R1).

**D-021 · V002 · Calendario por hitos, uno a la vez: 003 cierre de M0; 004–005 M1; 006–007 M2 (T2.0 dentro de M2); 008 M3; 009–010 M4; 011–012 M5; luego margen. No se adelanta T1.1 durante M0 ni T4.1 durante M2.**
Motivo: lo pide el orquestador para que cada vuelta se revise contra un solo hito y no se acumule trabajo de hitos sin aprobar. Consecuencias: T2.0 pasa a la vuelta 006 en paralelo con T2.1 (archivos disjuntos); T4.1 pasa a la 009 con T4.4; T4.2 y T4.3 a la 010 (T4.2 es dueño de `menu.js` y `paletas.js`). Descartado: el calendario de V001 que mezclaba M0/M1 y M2/M4.

**D-022 · V002 · Especial con costo sin energía: se prueba la siguiente secuencia válida antes de caer al ataque normal.**
Motivo: si Obsidiano hace `Ad, Ab, Ad + G` sin energía, lo pulsado también contiene `Ab, Ad + G` (Esfera Eclipse) como sufijo; caer a un golpe normal castigaría una entrada que sí cumple un especial gratis. `detectarEspecial` recorre candidatos (más largos primero, con costo antes que gratis) y salta los no ejecutables sin cortar la búsqueda. Para evitar falsos positivos, la última dirección de la secuencia debe ser la última dirección pulsada antes del botón. Revisada la tabla: Obsidiano (y Obsidiano Sombra) es el único caso de sufijo con el mismo botón.

**D-023 · V002 · Salto Felino (`Ab, Ar + G`): ventana de cancelación de despegue de N = 10 ticks.**
Motivo: `Ar` también inicia el salto, así que el especial nunca saldría desde el suelo. Durante los 10 ticks siguientes al despegue por `Ar`, un botón que completa un especial terminado en `Ar` cancela el salto a ese especial, que arranca desde la posición actual con trayectoria propia. N = 10 coincide con la ventana botón–última dirección de 5.7, así que toda entrada válida cabe y no hay casos donde la secuencia se cumple pero el salto ya no se puede cancelar. Descartado: retrasar todos los saltos (afecta la sensación de control de todos los personajes); queda como plan alternativo (R15).

**D-024 · V002 · Ataque normal de respaldo según el estado.**
Motivo: cuando ningún especial sale, el botón produce el ataque del estado actual (de pie, agachado o aéreo); así Jaguara sin energía hace ataque_aereo y Ocote con `Ab` mantenido hace patada_agachada, de forma predecible y probada.

**D-025 · V002 · Mismo personaje en ambos lados: paleta alternativa generada al cargar + indicador 1P/2P.**
Motivo: el SPEC permite elegir libremente y dos luchadores idénticos serían indistinguibles. Transformar el atlas en el navegador (`src/render/paletas.js`, rotación de tono 180° sin tocar piel ni contorno) no requiere assets nuevos ni cambia M0, y la misma función con el tipo `sombra` resuelve Obsidiano Sombra. El indicador 1P/2P/CPU ayuda además en todas las peleas. Se implementó `paletas.js` en la vuelta 009; el indicador 1P/2P/CPU está en `render/hud.js`. Descartado: generar un segundo atlas por personaje en M0 (duplica peso y trabajo de un hito ya en curso).

**D-026 · V002 · Audio reducido: efectos solo golpe, bloqueo, especial, ko y menu; música solo menu y pelea; sin `jefe.wav` (la Arena del Eclipse usa la música de pelea).**
Motivo: lo fija el orquestador; cubre lo que pide el SPEC (M0.3/M0.4) con menos archivos, menos peso y menos tiempo de generación. El salto no suena y la selección reutiliza `menu.wav`.

**D-027 · V002 · No se depende de git para revertir; no se toca `.git`.**
Motivo: `git rev-parse` falla en esta carpeta y el commit lo hace el relay. Para volver atrás se usan generadores idempotentes y respaldos `respaldo/<ruta>.bak` (ignorados en `.gitignore`) antes de cambios arriesgados.

**D-028 · V002 · Criterio de 60 fps aprobado por el orquestador y nombres de regresión repetida.**
Motivo: se confirma D-020 (promedio ≥ 58 fps y p95 ≤ 20 ms). Si se mide en ventana real, la evidencia guarda también la cifra sin ventana, para que el orquestador vea ambas. Las regresiones repetidas en una misma vuelta se guardan como `vuelta-NNN-r2.txt`, `-r3`, … para no perder la evidencia de la corrida anterior.

**D-029 · V003 · Umbrales de sprites iguales para los 8 personajes; distinción por silueta con IoU < 0,80.**
Motivo: los 8 cumplen los umbrales fijados con Cobalto y Tonelada (golpe activo >= 20 px sobre el reposo, agachado <= 0,72 del reposo), así que no se definió ningún umbral proporcional; Ocote, el más bajo, queda justo en 20 px en el golpe (sin margen). La silueta se mide con el cuadro 0 de reposo en su celda (todos comparten ancla). `validar_assets.py` genera la evidencia y `tests/assets.test.js` repite la comprobación en la regresión. Máximo actual: 0,670 (Cobalto / Chispa).

**D-030 · V004 · El luchador voltea solo en el suelo; si cruza en el aire, gira al aterrizar.**
Motivo: evita que el sprite se invierta a mitad del salto y mantiene fija la dirección fijada al despegar.

**D-031 · V004 · Separación máxima de 512 px entre centros.**
Motivo: es la vista (640) menos un cuadro (128): los dos cuadros caben enteros mientras la cámara no esté limitada por el borde.

**D-032 · V004 · Dos cuerpos se empujan solo si la diferencia de altura de sus pies es menor que el 50 % del cuerpo del que está debajo.**
Motivo: permite cruzar saltando. Consecuencia: los de salto corto (tonelada, ferro) no pasan por encima de rivales altos.

**D-033 · V004 · Agacharse tiene prioridad sobre saltar si se pulsan a la vez en el suelo.**
Motivo: regla única y predecible. Con arriba y abajo a la vez, la entrada ya los anula (neutro).

**D-034 · V004 · Izquierda y derecha a la vez = neutro (igual arriba y abajo).**
Motivo: no depende del orden de pulsación ni favorece a un teclado.

**D-035 · V004 · El cuadro de 128 px puede recortar capa, cola o brazo en los bordes del escenario (hasta unos 22 px por detrás del centro límite); el cuerpo se ve.**
Motivo: los límites se definen sobre el centro y el ancho del cuerpo, no sobre el dibujo; descartado: límites por personaje según su silueta.

**D-036 · V005 · Ancho de empuje por personaje:** cobalto 58, ventisca 48, tonelada 72, chispa 60, ocote 52, jaguara 62, ferro 62, obsidiano 64.
Motivo: separa los cuerpos según su silueta; la caja de daño sigue usando `cuerpo.ancho`.

**D-037 · V005 · Daño base** golpe 55, patada 75, golpe agachado 45, patada agachada 70, aéreo 75, escalado por las estadísticas 4.1.
Con un golpe medio de 65, el diseño estimaba unos 11 (mín), 15,7 (media) y 23 (máx) golpes para un KO. Medido sobre las 64 parejas: golpe 12 / 18,2 / 27; patada 9 / 13,4 / 20.

**D-038 · V005 · Derribo** con patada agachada o al golpear a un rival en el aire; 40 ticks tendido y 26 levantándose, sin caja de daño.

**D-039 · V005 · La pose de victoria dura 120 ticks.**

**D-040 · V005 · El multiplicador de energía del personaje solo afecta a lo ganado al pegar** (lo mismo que fija `PLAN.md` 5.6).

**D-041 · V005 · El golpe de pie pasa por encima de algunos rivales agachados** (7 de 64 parejas: tonelada contra ventisca, ocote y ferro; jaguara contra ocote; ferro contra ventisca y ocote; obsidiano contra ocote).
Motivo: la caja sale del brazo dibujado; contra ellos se usa un ataque agachado.

**D-042 · V005 · Quien ataca se dibuja por delante** (BUG-007).

**Limitación (amplía D-035):** un luchador tendido junto al borde de la vista puede verse recortado, porque el cuadro tendido es más ancho que el margen de 24 px. No se corrige: desplazar solo el dibujo produciría un salto al levantarse.

**D-043 · V006 · Combos: el golpe 5 derriba (`COMBO_MAXIMO`).**
Motivo: garantiza que ningún combo es infinito, también repitiendo especiales.

**D-044 · V006 · Al cancelar, el atacante avanza con un impulso de 8 px/tick.**
Motivo: recupera la distancia que abre el retroceso, para que la cadena de 3 conecte.

**D-045 · V006 · Búfer de secuencias de 30 ticks.**
Aunque las ventanas máximas de tres pasos suman 34 ticks (12 + 12 + 10): una entrada tan lenta se descarta y sale el ataque normal.

**D-046 · V006 · Proyectiles: uno por jugador.**
Con uno activo, repetir la secuencia da el ataque normal. Dos enemigos que se cruzan se anulan.

**D-047 · V006 · Especiales: datos en `datos/especiales.js`, especial 2 cuesta 50.**
Golpe y patada en el mismo tick solo buscan el especial de patada.

**D-048 · V006 · Margen de 48 px en los bordes.**
Limitación: los luchadores tendidos aún pueden recortarse hasta 13 px; 61 px lo evitaría, pero ese cambio no está autorizado.

**D-049 · V006 · Cajas de Pistón Doble y Noche Total a 46 px de ancho (BUG-009).**
Motivo: con 40 px se perdían impactos contra rivales estrechos incluso pegado.

**D-050 · V007 · Margen de 64 px en los bordes (sustituye a D-048).**
Motivo: con 48 px los tendidos aún podían recortarse; el orquestador autorizó ampliarlo.

**D-051 · V007 · Búfer de secuencias de 41 ticks (amplía D-045).**
Ajuste previo a la IA autorizado para el cierre de M3.

**D-052 · V007 · Retardos de la IA: fácil 16, normal 6, difícil 2 ticks.**
El plan preveía 4 para difícil; con 3 la defensa ya se quedaba en 70,8 %, bajo el 75 % exigido, así que se usa 2. Con 6 da cerca de 42 % (medición informativa de la vuelta 007, retirada en D-055). Con 16 ticks, fácil no ve a tiempo ningún ataque normal: solo reacciona a especiales y proyectiles, o bloquea por guardia.

**D-053 · V007 · Limitaciones aceptadas por el orquestador.**
Cajas genéricas en poses inclinadas; golpe y patada simultáneos solo buscan el especial de patada (D-047); una secuencia con proyectil propio activo da el ataque normal (D-046).

**D-054 · V007 · `?cpu=facil|normal|dificil` (conexión provisional hasta los menús).**
La dificultad es parámetro de la escena (`crearEscenaPelea` o `entrar({ cpu })`). Ausente, vacío o inválido: dos jugadores humanos.

**D-055 · V008 · Nueva medida de la IA; difícil con retardo 6 y `atacar` 0,25 (sustituye en lo relativo a difícil a D-052).**
Decisión del orquestador: la defensa se mide solo con ataques de arranque >= 6 ticks (difícil >= 55 %, normal 30-50 %, fácil <= 20 %); los rápidos se informan sin umbral. Motivo: con 2 ticks de retardo difícil era invencible para normal (0 de 32) y ningún tiempo de reacción creíble permite ver un ataque de menos de 6 ticks. `atacar` pasa de 0,12 a 0,25: con retardo 6 y 0,12 normal y difícil empataban. Se retiran la medición informativa con retardo 6 y el parámetro `retardo` de `crearIA`. El control de reacción usa la patada de Tonelada (arranque 9), porque con retardo 6 una de arranque 7 impacta antes de poder cubrirse. Cifras de defensa en `evidencia/M3/ia.txt`; enfrentamientos en `evidencia/M3/ia-niveles.txt`.
Limitación: un principiante guionizado (se acerca y ataca) gana a normal cerca del 90 % y a difícil cerca del 70 % en espejo.

**D-056 · V008 · La pantalla de fin de pelea aparece 90 ticks después de la fase `fin`.**
Deja ver la pose final. La pantalla ignora confirmar y volver durante 45 ticks para que no se salte machacando botones.

**D-057 · V008 · La dificultad se aplica desde la próxima pelea.**
La pelea en curso conserva el nivel con el que empezó; la pantalla de opciones lo avisa al abrirse desde la pausa.

**D-058 · V008 · Teclas de navegación.**
Golpe o Enter confirman; patada o Escape vuelven; P o Escape pausan. La pausa recuerda el cursor al regresar de Opciones. Una tecla que viene mantenida de la pantalla anterior no confirma la siguiente y, al continuar, no provoca ataque.

**D-059 · V008 · La URL solo entra directo a la pelea con `?prueba=1`.**
Sustituye la conexión provisional de D-054: `?cpu=` sigue sirviendo solo para pruebas; en el juego, la CPU se elige con Arcade, que en la vuelta 008 era una sola pelea contra un rival sorteado (la escalera llegó en la 009).

**D-060 · V009 · La IA de normal y difícil lee los ataques repetidos; difícil >= 60 % y normal 35-60 % contra el principiante.**
Con dos o más ataques vistos en los últimos `memoria` ticks y el rival cerca, en la pausa entre ataques contragolpea (`contra`) o mantiene la guardia (`anticipa`). Usa solo la animación visible, con el retardo de cada nivel; sin cambios de daño, vida, retardos ni reacción, así que la medida de defensa (un solo ataque) no varía. Valores: normal 0,15 / 0,3; difícil 0,15 / 0,2 (con 0,9 / 0,9 la CPU ganaba 97-100 % al principiante, demasiado duro para una persona); fácil no lee (`memoria` 0). Ajustado con semillas 500 y 7000, comprobado con 12000. Cifras en `evidencia/M3/ia.txt`. Con estos valores difícil gana 72-78 % al principiante en las semillas 500, 7000 y 12000; en una comprobación aparte con 20000, 30000 y 40000 (no usadas para ajustar) ganó 69-81 %. Desde la vuelta 010 los enfrentamientos los genera `tests/ia-niveles.test.js` en `evidencia/M3/ia-niveles.txt`.

**D-061 · V009 · En Arcade el fin de pelea no ofrece revancha.**
Solo "Continuar": si se ganó avanza la escalera; si se perdió o empató pasa a la cuenta de continuar. Una revancha permitiría saltarse esa cuenta.

**D-062 · V009 · En "¿Continuar?", Patada o Escape salen al menú.**
Golpe o Enter continúan; al agotarse la cuenta también se sale. Se ignoran los botones los primeros 30 ticks.

**D-063 · V009 · La paleta `alt` protege la piel por color exacto.**
Los tonos de piel de cada personaje se listan en `render/paletas.js`; un rango de tono cambiaría también ropa parecida o dejaría piel de colores.

**D-064 · V010 · Los efectos visuales son una capa de presentación alimentada por eventos (BUG-014).**
`render/efectos.js` lee eventos y estado, sin azar ni cambios en la lógica, y avanza con `paso()`. Motivo: no altera el determinismo, se congela en pausa y se prueba en Node con la escena real. Tope de 24 efectos vivos.

**D-065 · V010 · Pruebas de Node en paralelo y IA partida en dos archivos.**
`ia-niveles.test.js` separa los enfrentamientos de niveles de `ia.test.js`, con ayudantes en `tests/ayudantes/ia.js`. Motivo: acortar la regresión (meta 420 s) sin quitar pruebas ni cambiar umbrales. Cifras en `evidencia/M5/aceleracion.txt` (medidas por archivo, no con una regresión completa). Los archivos de navegador siguen de uno en uno (D-003).

**D-066 · V010 · Reloj veloz solo en las pruebas.**
`RELOJ_VELOZ` (`tests/navegador/comun.py`) multiplica el tiempo que recibe `requestAnimationFrame` cuando la URL lleva `veloz=N`: el bucle da varios pasos lógicos por cuadro (tope 5). Motivo: acorta la espera sin tocar el juego. No se usa donde se mide el tiempo real (fps, pelea completa).

**D-067 · V010 · Parámetros `cpu1=<nivel>` y `vida=N`, solo con `?prueba=1`.**
Motivo: medir fps con efectos necesita una pelea CPU contra CPU que no termine antes de la ventana de medición. Sin `prueba=1` se ignoran.
