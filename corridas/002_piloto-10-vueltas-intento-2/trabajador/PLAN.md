# PLAN — RUDOS: Pixel Arena

Plan técnico por hitos (M0–M5) derivado de `SPEC.md`. Lo mantiene el *planner*.
Versión: vuelta 002 (ajustes del orquestador: calendario, especiales sin energía, Salto Felino, espejo, audio, fps, regresión, git; ver D-021 a D-028). Fuente de verdad: `SPEC.md`.

Índice: 1) Contrato y stack · 2) Arquitectura · 3) Assets · 4) Elenco y escenarios · 5) Combate · 6) Teclado · 7) Pruebas · 8) Tareas por hito y calendario de vueltas · 9) Riesgos

---

## 1. Contrato y stack (fijado en la vuelta 001)

| Pieza | Decisión |
|---|---|
| Tecnología | HTML5 + JavaScript ES modules + Canvas 2D. Sin frameworks de juego. **Sin dependencias npm** en tiempo de ejecución ni de pruebas (el registry falló en corridas anteriores). |
| Servidor | `tools/servidor.js` (Node, estático, sin dependencias). `npm start`. |
| Entrada | `index.html` + `src/main.js`. |
| Pruebas Node | `tests/*.test.js` con `node:test` (Node 24; usar el patrón con asterisco, no `node --test tests/`). `npm test`. |
| Pruebas navegador | Python `unittest` + Playwright para Python 1.66.0 en `.venv` con `channel="chrome"`. Archivos `tests/navegador/test_*.py`, **uno por proceso, de uno en uno**. |
| Regresión | `npm run regresion [-- N]` → `tools/regresion.js` → `evidencia/regresion/vuelta-NNN.txt`. |
| Generación de assets | Python 3.12 en `.venv` con **Pillow** (imágenes) y la biblioteca estándar `wave` (audio). Alternativa: Node puro (ver riesgo R4). |
| Dependencias Python | `requirements.txt`: `playwright==1.66.0`, `pillow`. Se instalan solo dentro de `.venv`. |

**Git:** no se depende de git para revertir (`git rev-parse` falla en esta carpeta) y **no se toca `.git`**. El commit lo hace el relay. Para volver atrás: los generadores de assets son idempotentes (se relanzan) y, antes de un cambio arriesgado en código, el coder copia el archivo a `respaldo/<ruta>.bak` (carpeta ignorada en `.gitignore`) y lo borra al cerrar la vuelta en verde (D-027).

Resolución lógica: **640 x 360**, escalada al tamaño de ventana por un factor entero (o ajuste con barras), `imageSmoothingEnabled = false`.

---

## 2. Arquitectura

### 2.1 Estructura de carpetas (rutas definitivas; las mismas en `docs/ARQUITECTURA.md`)

```
index.html
requirements.txt
src/
  main.js                 arranque: lienzo, cargador, gestor de escenas, bucle
  motor/                  (usa DOM)
    bucle.js              bucle de paso fijo 60 Hz + medidor de fps
    lienzo.js             canvas 640x360, escalado, utilidades de dibujo
    entrada.js            teclado -> estado por jugador y por tick (event.code)
    controles.js          mapas de teclas por defecto, validación de conflictos, localStorage
    escenas.js            gestor de escenas (pila: pelea + pausa encima)
    prueba.js             gancho window.__rudos solo con ?prueba=1
  logica/                 (PURA: sin window/document; importable en Node)
    rng.js                azar con semilla (mulberry32)
    fisica.js             gravedad, velocidades, límites del escenario, empuje entre luchadores
    luchador.js           máquina de estados del luchador
    cajas.js              hitbox/hurtbox: espejo según orientación, intersección AABB
    combate.js            resolución de impactos: daño, bloqueo, retroceso, aturdimiento, hitstop
    combos.js             ventanas de cancelación, contador de combo, escalado de daño
    energia.js            barra de energía: ganar, gastar, límites
    comandos.js           búfer de entrada y detección de secuencias de especiales
    proyectiles.js        proyectiles de especiales
    camara.js             seguimiento y límites de cámara
    rounds.js             mejor de 3, cronómetro 99 s, KO, tiempo, empates
    pelea.js              crearPelea() / pasoPelea(): orquesta todo lo anterior, emite eventos
    arcade.js             escalera de Arcade (orden de rivales por semilla, jefe)
  ia/
    ia.js                 control virtual del CPU (produce el mismo formato que entrada.js)
  datos/                  (PURO)
    personajes/<id>.js    estadísticas, movimientos, especiales, frase de victoria (uno por personaje)
    personajes.js         índice de los 8
    escenarios.js         los 4 escenarios
    reglas.js             constantes de combate (gravedad, tiempos de anuncio, cadenas universales)
  render/
    sprites.js            dibuja cuadros desde atlas + JSON
    paletas.js            variantes de color generadas al cargar (alt = espejo, sombra = jefe), ver 4.4
    dibujarPelea.js       fondo, luchadores, proyectiles, cajas de depuración
    hud.js                barras de vida/energía, cronómetro, marcadores de round, combo
    anuncios.js           "ROUND 1", "FIGHT", "KO", "TIEMPO", "DOBLE KO", "EMPATE"
    efectos.js            chispas de impacto, sacudida de cámara, destellos (procedurales)
    texto.js              fuente de mapa de bits / texto pixelado
  escenas/
    titulo.js  menu.js  seleccionPersonaje.js  seleccionEscenario.js
    pelea.js  pausa.js  opciones.js  victoria.js  continuar.js  finalArcade.js
  audio/
    audio.js              Web Audio: buses master/música/efectos, desbloqueo en 1.a interacción
  assets/
    cargador.js           lee assets/manifest.json y carga imágenes y audio
assets/                   (generados por script; CC0)
  manifest.json
  sprites/<id>.png + <id>.json
  fondos/<id>.png
  efectos/efectos.png + efectos.json
  sfx/*.wav
  musica/*.wav
tools/
  servidor.js  regresion.js  ejecucion.js
  assets/
    esqueleto.py  poses.py  render_personaje.py  generar_sprites.py
    personajes_arte/<id>.py      definición visual de cada personaje (1 archivo cada uno)
    generar_fondos.py  generar_efectos.py  generar_audio.py
    armar_manifiesto.py  validar_assets.py  hoja_contactos.py
tests/
  *.test.js               pruebas de lógica (Node)
  navegador/comun.py      servidor en puerto libre, Chrome, captura de errores de consola
  navegador/test_*.py     pruebas Playwright
evidencia/
  regresion/vuelta-NNN.txt  M0/ M1/ M2/ M3/ M4/ M5/  capturas/
docs/ARQUITECTURA.md  docs/DECISIONES.md
```

### 2.2 Separación lógica / render

- `src/logica`, `src/ia` y `src/datos` **no** usan `window`, `document`, `Image`, `Audio` ni `performance`. Una prueba (`tests/pureza.test.js`) recorre esas carpetas y falla si aparecen.
- La lógica trabaja en **ticks** (1 tick = 1/60 s) y píxeles lógicos. Nunca lee el reloj.
- `pasoPelea(estado, entradaP1, entradaP2)` muta el estado y devuelve una lista de **eventos** (`golpe`, `bloqueo`, `especial`, `ko`, `round_inicio`, `fight`, `tiempo`, `fin_pelea`). Audio y efectos reaccionan a los eventos; la lógica no sabe que existen.
- El render solo **lee** el estado.

### 2.3 Bucle de paso fijo 60 Hz

- `requestAnimationFrame` acumula tiempo real; ejecuta `paso()` cada 16,667 ms; máximo 5 pasos por cuadro (evita espiral de muerte; si hay más, se descarta el sobrante y se cuenta en métricas).
- Render una vez por cuadro de rAF.
- Medidor: fps (cuadros de rAF por segundo, ventana móvil de 1 s), ticks lógicos por segundo, tiempo de `paso` y de `render` (promedio y p95). Se expone por `window.__rudos.metricas()` con `?prueba=1`.

### 2.4 Determinismo

- Prohibido `Math.random` y `Date` en `src/logica` y `src/ia` (la prueba de pureza también lo revisa). Todo azar sale de `logica/rng.js` con semilla.
- Semilla: `?semilla=N` en la URL o aleatoria al iniciar partida (se muestra en el gancho de prueba). Las pruebas fijan la semilla.
- Misma semilla + mismas entradas por tick = mismo resultado (prueba de repetición en Node: dos corridas de 3000 ticks producen el mismo hash de estado).

### 2.5 Formato de entrada (interfaz compartida teclado / IA)

```js
// por jugador y por tick
{ arriba, abajo, izq, der, golpe, patada,          // mantenidos (boolean)
  pulsado: { arriba, abajo, izq, der, golpe, patada } } // flanco de subida en este tick
```
La lógica traduce `izq/der` a `adelante/atras` según la orientación del luchador. `entrada.js` y `ia.js` producen exactamente este objeto; así la IA usa el mismo camino que un humano.

### 2.6 Gancho de pruebas

Solo con `?prueba=1`: `window.__rudos = { escena(), estado(), metricas(), semilla, eventos() }`. Solo lectura, salvo `irA(escena, params)` reservado para capturas. La prueba de M5.2 **no** usa `irA`: navega con teclas.

---

## 3. Assets (M0)

### 3.1 Vía elegida

Todo se **genera por script propio** (Python + Pillow en `.venv`), con licencia **CC0**, autor "proyecto RUDOS: Pixel Arena (generado por script)". Cada archivo se registra en `CREDITS.md` con la ruta del script que lo generó como origen. No se descarga nada salvo que un generador falle sin alternativa.

### 3.2 Sprites de personajes

- **Cuadro:** 128 x 128 px, fondo transparente. **Ancla** (pies, centro) en (64, 120). Altura del personaje entre 76 y 112 px según su complexión.
- **Atlas por personaje:** `assets/sprites/<id>.png`, rejilla de 8 columnas; una fila por animación (si una animación supera 8 cuadros, continúa en la fila siguiente).
- **JSON por personaje** `assets/sprites/<id>.json`:
```json
{ "id": "cobalto", "cuadro": {"w":128,"h":128}, "ancla": {"x":64,"y":120},
  "cuerpo": {"alto":96,"ancho":34,"altoAgachado":61},
  "animaciones": {
    "reposo": {"bucle": true, "cuadros": [ {"x":0,"y":0,"dur":8,"bbox":[40,24,48,96]} ]}
  } }
```
  `cuerpo.altoAgachado` es un ejemplo: manda el valor de cada JSON generado (hoy entre 49 y 65 px; la mayoría 60–65).
  `dur` en ticks (solo para animaciones de ciclo; en ataques el render elige el cuadro según la fase arranque/activo/recuperación). `bbox` = caja de píxeles opacos, para validación.
- **Animaciones y cuadros mínimos** (las 10 del SPEC en negrita + auxiliares que el combate necesita):

| Animación | Cuadros | Notas |
|---|---|---|
| **reposo** | 4 | respiración, bucle |
| **caminar** | 6 | bucle; hacia atrás se reproduce al revés |
| **saltar** | 4 | despegue, subida, cima, bajada |
| **agacharse** | 2 | transición + agachado |
| **golpe** | 3 | arranque, activo, recuperación |
| **patada** | 4 | arranque, activo x2, recuperación |
| **especial** | 5 | especial 1 |
| **recibir_golpe** | 2 | |
| **caer** | 4 | último cuadro = tendido (también KO) |
| **victoria** | 4 | bucle de pose |
| golpe_agachado | 3 | ataque bajo |
| patada_agachada | 4 | ataque bajo (barrida) |
| ataque_aereo | 3 | ataque alto en el aire |
| bloqueo | 1 | de pie |
| bloqueo_agachado | 1 | |
| especial2 | 5 | solo personajes con 2 especiales |
| levantarse | 3 | |

  Total ≈ 58 cuadros por personaje → atlas 1024 x 2176 px (17 filas, una por animación).
- **Construcción:** esqueleto 2D (cadera, torso, cuello, cabeza, hombros, codos, manos, rodillas, pies) con cinemática directa. `poses.py` define las poses base por animación como ángulos; cada personaje aplica su **postura** (encorvado, bajo, erguido) y sus **proporciones** (alto, cabeza, ancho de hombros y cadera, grosor y largo de extremidades) y capas de **vestuario** (máscara, capa, bufanda, sombrero, cola, guante gigante, mochila, corona, overol, barba). Contorno oscuro de 1 px por dilatación de la máscara; 2–3 tonos por pieza. Generador determinista (semilla fija).
- **Distinción por silueta (no solo color):** `validar_assets.py` calcula la máscara del cuadro 0 de `reposo` de cada personaje, la alinea por el ancla y mide IoU entre todos los pares: debe ser **< 0,80** en todos. También exige alturas distintas en al menos 5 rangos. Resultado en `evidencia/M0/siluetas.txt` + `evidencia/M0/siluetas.png` (siluetas en negro lado a lado).

### 3.3 Fondos

- 4 PNG de **1024 x 360** (`assets/fondos/<id>.png`), dibujados con Pillow: cielo en degradado por bandas, 2–3 planos de edificios/rocas, piso con perspectiva simple. Línea de suelo en y = 320.
- Los letreros del fondo usan **solo palabras genéricas** (FRUTA, PESCADO, CAFÉ, ABIERTO, HOTEL, MUELLE). Nada que pueda ser marca.

### 3.4 Efectos visuales

- `assets/efectos/efectos.png` + `.json`: impacto (4 cuadros), bloqueo (3), polvo (4), un proyectil por personaje que lo use (3 cuadros, 32 x 32 o 48 x 48).
- Además, partículas y sacudida procedurales en `render/efectos.js` (sin assets).

### 3.5 Audio

- Generado con Python estándar (`wave`, `struct`, `math`), **WAV mono 16 bits 22 050 Hz**.
- Efectos (`assets/sfx/`): **solo** `golpe.wav`, `bloqueo.wav`, `especial.wav`, `ko.wav`, `menu.wav`. No hay `salto.wav` ni `seleccion.wav` (el salto no suena; la selección usa `menu.wav`) (D-026).
- Música (`assets/musica/`): **solo** `menu.wav` (≈ 110 BPM, 24–32 s en bucle) y `pelea.wav` (≈ 150 BPM, 24–32 s en bucle). **No hay `jefe.wav`**: la Arena del Eclipse usa `pelea.wav`. Secuenciador chiptune propio (onda cuadrada, triangular y ruido), melodías generadas por reglas de escala con semilla: originales por construcción. Cada pista < 1,5 MB.
- Evidencia: `evidencia/M0/audio.txt` (duración, pico, RMS, tamaño de cada archivo).

### 3.6 Manifiesto

`assets/manifest.json` lo arma **solo** `tools/assets/armar_manifiesto.py` (escanea `assets/`), al final y a cargo de un único coder. Estructura:
```json
{ "version": 1,
  "personajes": {"cobalto": {"atlas":"sprites/cobalto.png","datos":"sprites/cobalto.json"}},
  "fondos": {"mercado": "fondos/mercado.png"},
  "efectos": {"atlas":"efectos/efectos.png","datos":"efectos/efectos.json"},
  "sfx": {"golpe":"sfx/golpe.wav"}, "musica": {"menu":"musica/menu.wav","pelea":"musica/pelea.wav"} }
```

---

## 4. Elenco y escenarios (originales)

Nombres y diseños inventados; no se basan en personajes comerciales ni en personas reales.

### 4.1 Personajes

Notación de especiales relativa a la orientación: `Ab` abajo, `Ad` adelante, `At` atrás, `Ar` arriba, `G` golpe, `P` patada. Cada dirección se pulsa por separado (no exige diagonales). Energía máxima 100; el especial marcado con (E) cuesta 50.

| id | Nombre | Estilo | Silueta y vestuario | Vida | Caminar px/tick | Salto vel. inicial | Daño x | Defensa x | Energía x |
|---|---|---|---|---|---|---|---|---|---|
| cobalto | Cobalto | Lucha de plancha, equilibrado | Medio (96 px), máscara con cresta de aleta, capa corta, botas altas | 1000 | 2,4 | 9,5 | 1,00 | 1,00 | 1,00 |
| ventisca | Ventisca | Patadas de remolino, rápida | Delgada y baja (84 px), coleta, bufanda larga que ondea, piernas largas | 880 | 3,2 | 10,5 | 0,90 | 0,95 | 1,10 |
| tonelada | Tonelada | Fuerza bruta, lento | Gigante (110 px), torso muy ancho, panza, overol con tirantes, barba | 1150 | 1,6 | 8,0 | 1,25 | 1,15 | 0,90 |
| chispa | Chispa | Zonas eléctricas, inventora | Mediana (88 px), casco con gafas, mochila con antena, **un** guante enorme (asimétrica) | 920 | 2,2 | 9,0 | 0,95 | 0,95 | 1,20 |
| ocote | Maestro Ocote | Grulla vieja, técnico y evasivo | Bajo y encorvado (76 px), sombrero ancho de palma, barba larga, poncho | 900 | 2,0 | 11,0 | 1,05 | 0,90 | 1,00 |
| jaguara | Jaguara | Garras acrobáticas, presión | Postura baja (92 px), orejas, cola, garras, cuerpo inclinado | 940 | 2,9 | 10,0 | 1,00 | 0,95 | 1,05 |
| ferro | Ferro | Boxeo de acero | Triángulo invertido (100 px): brazos y hombreras metálicas enormes, piernas delgadas, cabeza pequeña con casco | 1050 | 2,0 | 8,5 | 1,15 | 1,05 | 0,95 |
| obsidiano | Obsidiano (**jefe final**) | Dominio del eclipse | Muy alto (108 px), corona de picos, capa hasta el suelo, ojos brillantes, sin boca | 1200 | 2,3 | 9,5 | 1,20 | 1,10 | 1,10 |

| id | Especial 1 (gratis) | Especial 2 (E: cuesta 50) | Frase de victoria |
|---|---|---|---|
| cobalto | Cometa Azul: proyectil — `Ab, Ad + G` | Plancha Cobalto: salto en arco que cae (alto) — `Ad, Ab, Ad + P` | "La lona no miente: hoy fue mía." |
| ventisca | Remolino: patada giratoria que avanza — `Ab, At + P` | Aguja de Hielo: 3 patadas rápidas — `At, Ad + P` | "¿Me viste? Yo tampoco." |
| tonelada | Terremoto: golpe al suelo, onda baja — `Ab, Ab + G` | Embestida: carga de hombro con armadura de 1 golpe — `At, Ad + G` | "Pesado no es lo mismo que lento... bueno, sí." |
| chispa | Bobina: proyectil lento — `Ab, Ad + G` | Descarga Total: campo eléctrico alrededor — `Ab, At + G` | "Prueba superada. Anoto tus datos." |
| ocote | Palmada del Abuelo: antiaéreo — `Ad, Ab, Ad + G` | Siesta Engañosa: postura de contraataque — `Ab, Ab + P` | "Joven, primero aprende a caer." |
| jaguara | Zarpazo Rasante: deslizamiento bajo — `Ab, Ad + P` | Salto Felino: cae desde arriba (alto) — `Ab, Ar + G` | "Siete vidas y no gasté ninguna." |
| ferro | Martillo: puñetazo que avanza — `At, Ad + G` | Pistón Doble: dos golpes con armadura — `Ab, Ab + G` | "Acero frío, guantes calientes." |
| obsidiano | Esfera Eclipse: proyectil rápido — `Ab, Ad + G` | Noche Total: ráfaga de 4 golpes — `Ad, Ab, Ad + G` | "Toda luz termina en mi sombra." |

Las estadísticas son distintas en cada fila (M4.1). `tests/personajes.test.js` verifica: 8 personajes, nombres únicos, ninguna pareja con todas las estadísticas iguales, cada uno con 1–2 especiales y al menos uno con `costoEnergia > 0`, frase no vacía.

### 4.2 Escenarios

| id | Nombre | Descripción | Música |
|---|---|---|---|
| mercado | Mercado del Puerto | Muelle al atardecer, puestos con toldos (letreros FRUTA, PESCADO), grúas y gaviotas | pelea |
| azotea | Azotea de Neón | Azotea nocturna, tinacos, letreros CAFÉ, HOTEL, ABIERTO | pelea |
| volcan | Templo del Volcán | Ruinas de piedra, ríos de lava al fondo | pelea |
| eclipse | Arena del Eclipse | Coliseo en ruinas bajo un eclipse; escenario del jefe | pelea (no existe `jefe.wav`) |

### 4.3 Jefe final y Arcade

- Arcade: **5 peleas**: 4 rivales elegidos por semilla entre los no jefes distintos del jugador, y la quinta contra **Obsidiano** en la Arena del Eclipse.
- Si el jugador eligió a Obsidiano, el jefe es "Obsidiano Sombra" (mismo personaje, paleta `sombra` de 4.4, +10 % de vida).
- Al ganar la quinta: pantalla de final (`escenas/finalArcade.js`: texto corto propio del personaje + créditos). Al perder: pantalla "¿Continuar?" con cuenta regresiva de 9 s.
- Dificultad del CPU según Opciones; en Arcade la pelea del jefe usa como mínimo "normal".

### 4.4 Mismo personaje en ambos lados (espejo) — definido, se implementa en T4.2 (D-025)

- Se permite que J1 y J2 (o J1 y CPU) elijan el mismo personaje.
- **Paleta alternativa generada al cargar**, sin assets nuevos ni cambios en M0: `src/render/paletas.js` exporta `crearVariante(imagen, tipo)` que dibuja el atlas en un canvas fuera de pantalla y transforma píxel a píxel con `getImageData`; el resultado se guarda en caché por `<id>:<tipo>`.
  - `alt` (espejo): rota el tono 180° en los píxeles con saturación ≥ 0,35, **excepto** tonos de piel (tono 10°–45°, luminosidad ≥ 0,45) y el contorno (luminosidad < 0,12). Conserva la luminosidad, así la silueta y el sombreado no cambian.
  - `sombra` (jefe Obsidiano Sombra): luminosidad × 0,45 en todo el cuerpo; los píxeles más brillantes (luminosidad ≥ 0,85, ojos) pasan a rojo intenso.
  - Si un personaje declara `"coloresFijos"` en su JSON (opcional), esos colores no se tocan.
- Regla de asignación: si ambos lados tienen el mismo `id`, **J2 usa `alt`**; J1 siempre la base. El jefe Obsidiano Sombra usa `sombra` (y si J1 es Obsidiano, J1 conserva la base: base vs sombra).
- **Indicador 1P / 2P** (también "CPU") sobre la cabeza durante los primeros 3 s de cada round y siempre en el HUD junto al nombre; color fijo por lado (J1 rojo, J2 azul, CPU gris). Se muestra en todas las peleas, no solo en espejo.
- En la selección de personaje, si el cursor de J2 está sobre el mismo personaje que J1, el retrato de J2 ya se dibuja con `alt`.
- Verificación (T4.2): prueba Node de la función de transformación sobre un búfer de píxeles (piel y contorno intactos; ≥ 30 % de los píxeles opacos cambian en `alt`); captura `evidencia/M4/espejo.png` (Cobalto vs Cobalto) y `evidencia/M4/sombra.png` (Obsidiano vs Obsidiano Sombra).

---

## 5. Combate (M2)

### 5.1 Unidades y constantes (`datos/reglas.js`)

Ticks a 60 Hz; píxeles lógicos; origen del luchador en los pies, `y` negativa hacia arriba; `x` positiva hacia donde mira. Gravedad 0,55 px/tick². Escenario de 1024 px; límites de luchador [24, 1000]. Hitstop: 5 ticks al golpear, 3 al bloquear.

### 5.2 Formato de datos de un movimiento

```js
{
  id: 'patada', anim: 'patada',
  arranque: 7, activo: 4, recuperacion: 14,      // ticks
  danio: 70,                                     // antes de multiplicadores y escalado
  danioBloqueo: 0,                               // daño por roce al bloquear (especiales: 10 %)
  retroceso: { golpe: 5.0, bloqueo: 3.5 },       // velocidad inicial de empuje (px/tick), se frena con fricción
  aturdimiento: { golpe: 18, bloqueo: 10 },      // hitstun / blockstun en ticks
  altura: 'medio',                               // 'alto' | 'medio' | 'bajo'
  cajas: {
    golpe: [ { x: 20, y: -70, w: 40, h: 16, desde: 0, hasta: 3 } ],   // relativo al ancla, ticks dentro de "activo"
    dano:  null                                  // null = hurtbox normal del estado; o lista propia
  },
  cancela: ['especial'],                         // a qué puede cancelar (ver combos)
  energia: { pegar: 8, recibir: 6, bloquear: 2 },
  costoEnergia: 0,
  avance: 0,                                     // desplazamiento propio por tick durante activo
  proyectil: null,                               // { vel, vida, caja, danio, ... }
  armadura: 0                                    // golpes que absorbe sin aturdirse
}
```
Las cajas se reflejan en `x` según la orientación (`cajas.js`). Las hurtboxes base salen de `cuerpo` del personaje: de pie (cabeza + torso + piernas en 2 cajas), agachado (altura × 0,62), en el aire, y tendido (sin hurtbox).

### 5.3 Alturas y bloqueo

| Altura del ataque | Bloqueo de pie (mantener **atrás**) | Bloqueo agachado (**atrás + abajo**) |
|---|---|---|
| alto (aéreos, Plancha, Salto Felino) | bloquea | **no** bloquea |
| medio (golpe y patada de pie, la mayoría de especiales) | bloquea | bloquea |
| bajo (golpe/patada agachados, Terremoto, Zarpazo) | **no** bloquea | bloquea |

Solo se bloquea si el luchador no está atacando ni en el aire y está mirando al rival. Bloquear aplica aturdimiento de bloqueo, retroceso de bloqueo, `danioBloqueo` y gana energía de bloqueo. Si el defensor está contra el borde, el retroceso se transfiere al atacante.

### 5.4 Daño, retroceso, aturdimiento

`danioFinal = round(danio × danioAtacante / defensaDefensor × escalaCombo)`. Recibir golpe → estado `recibir_golpe` durante `aturdimiento.golpe` ticks (no puede actuar). Los ataques aéreos que golpean derriban si el defensor está en el aire. Vida ≤ 0 → estado `caer` y evento `ko`.

### 5.5 Combos (≥ 3 golpes)

- **Cancelación:** si un movimiento **conectó** (golpe o bloqueo), durante su fase activa y los primeros 6 ticks de recuperación se puede cancelar a un movimiento permitido.
- **Cadena universal** (`datos/reglas.js`): `golpe_agachado → golpe → patada → especial` (cualquier subsecuencia en ese orden). Ejemplo de 3: `golpe → patada → especial`; de 4: `golpe_agachado → golpe → patada → especial`. No se repite un movimiento dentro de la misma cadena.
- Mientras el defensor siga en aturdimiento entre impactos, el contador de combo sube; el HUD muestra "N GOLPES" desde 2.
- Escalado: 100 %, 90 %, 80 %, … mínimo 50 %.
- Prueba Node: script de entradas que produce un combo de 3 con el defensor sin poder actuar entre golpes (contador = 3).

### 5.6 Energía

0–100. Gana `energia.pegar × multiplicadorEnergía` al pegar, `energia.recibir` al recibir, `energia.bloquear` al bloquear. El especial (E) exige ≥ 50 y los descuenta al **salir** el movimiento. Si no alcanza, **antes de caer al ataque normal se prueba la siguiente secuencia válida** según el orden de 5.7 (D-022). Ejemplo: Obsidiano hace `Ad, Ab, Ad + G` con energía < 50 → sale **Esfera Eclipse** (gratis), porque su secuencia `Ab, Ad + G` es sufijo de lo pulsado; la energía no cambia. Solo si ninguna secuencia válida se cumple, la entrada es el ataque normal del estado actual (de pie → golpe/patada; agachado → golpe_agachado/patada_agachada; en el aire → ataque_aereo). La energía se conserva entre rounds de la misma pelea.

### 5.7 Detección de especiales (`comandos.js`)

Búfer circular de 30 ticks con las direcciones **relativas** (`Ad/At/Ab/Ar`) en el tick en que se pulsan y los botones. Una secuencia se cumple si cada dirección aparece en orden con ≤ 12 ticks entre pasos, **la última dirección de la secuencia es la última dirección pulsada antes del botón** (entre pasos anteriores puede haber otras pulsaciones) y el botón llega ≤ 10 ticks tras esa última dirección.

`detectarEspecial(bufer, personaje, energia, estado)` recorre los candidatos en este orden y devuelve **el primero que se cumple y es ejecutable**:
1. secuencias más largas primero;
2. a igual longitud, la que cuesta energía antes que la gratis;
3. un candidato con costo y energía < costo **se salta** (no corta la búsqueda);
4. si no queda ninguno → `null` (ataque normal del estado).

**Casos de sufijo revisados en la tabla 4.1** (secuencia de un especial contenida al final de otra con el mismo botón):

| Personaje | Pulsado | Con energía ≥ 50 | Sin energía |
|---|---|---|---|
| obsidiano | `Ad, Ab, Ad + G` | Noche Total | **Esfera Eclipse** (sufijo `Ab, Ad + G`) |
| obsidiano | `Ab, Ad + G` | Esfera Eclipse | Esfera Eclipse |
| cobalto | `Ad, Ab, Ad + P` | Plancha Cobalto | patada normal (su gratis usa G, no hay sufijo) |
| chispa | `Ab, At + G` | Descarga Total | golpe normal (Bobina termina en `Ad`) |
| tonelada / ferro | `At, Ad + G` / `Ab, Ab + G` | Embestida / Pistón Doble | golpe normal |
| ventisca | `At, Ad + P` | Aguja de Hielo | patada normal |
| ocote | `Ab, Ab + P` | Siesta Engañosa | patada_agachada (si mantiene `Ab`) o patada |
| jaguara | `Ab, Ar + G` | Salto Felino (ver abajo) | sigue el salto y sale ataque_aereo |

Obsidiano es el único caso de sufijo exacto con el mismo botón; Obsidiano Sombra hereda el mismo comportamiento. Casos cercanos que **no** son sufijo y no deben confundirse: ventisca `Ab, At, Ad + P` sin energía → patada normal (la última dirección es `Ad`, así que Remolino `Ab, At + P` no se cumple); ocote `Ad, Ab, Ad + G` es su especial gratis, no hay conflicto.

**Especiales que terminan en `Ar` (Salto Felino) — cancelación de despegue (D-023):** `Ar` también inicia el salto. Regla: durante los **primeros 10 ticks** desde que el luchador despegó por una pulsación de `Ar` (N = 10, igual a la ventana botón-última dirección, así toda entrada válida cabe), si llega un botón que completa un especial cuya última dirección es `Ar`, el salto se **cancela** a ese especial. El especial arranca desde la posición actual (en el suelo o ya en el aire) con su propia trayectoria (Salto Felino: sube hasta una altura fija de 90 px sobre el suelo y cae en diagonal hacia adelante con golpe alto); la velocidad del salto se descarta. Si no hay energía o el botón llega después del tick 10, el salto sigue normal y el botón da ataque_aereo. Ningún otro especial puede cancelar el salto.

Pruebas (`tests/comandos.test.js`, T2.3):
- cada secuencia de cada personaje; tiempos límite (justo dentro / justo fuera: 12 ticks entre pasos, 10 ticks al botón) y orientación invertida;
- **Obsidiano `Ad, Ab, Ad + G` con energía 49 → Esfera Eclipse, energía sigue en 49**; con 50 → Noche Total y energía 0; `Ab, Ad + G` con 100 → Esfera Eclipse (no gasta);
- cobalto `Ad, Ab, Ad + P` sin energía → `null` (patada); ventisca `Ab, At, Ad + P` sin energía → `null`;
- **Jaguara `Ab, Ar + G`** con energía 50: botón 1 tick después de `Ar` → Salto Felino; botón en el tick 10 → Salto Felino (cancela el salto, energía 0); botón en el tick 11 → ataque_aereo, energía 50; con energía 49 → ataque_aereo; `Ar + G` sin `Ab` previo → ataque_aereo; mismo caso mirando a la izquierda;
- integración en `pelea.js` (T2.2): el estado del luchador pasa de `saltar` a `especial2` en el tick del botón.

### 5.8 Rounds y pelea

- **Mejor de 3:** gana la pelea quien llega primero a 2 rounds.
- Cronómetro de **99 s** (cuenta hacia abajo 1 por cada 60 ticks de juego; se detiene durante anuncios y hitstop).
- Secuencia: "ROUND N" (90 ticks) → "FIGHT" (45 ticks) → combate → "KO" o "TIEMPO" (120 ticks) → pose de victoria → siguiente round con vidas al máximo y posiciones iniciales.
- **Tiempo agotado:** gana el round quien tenga mayor **proporción** de vida (vida/vidaMax, comparada en enteros: `vida1 × max2` vs `vida2 × max1`).
- **Empate de round** (doble KO en el mismo tick, o tiempo con proporciones iguales): anuncio "DOBLE KO" o "EMPATE"; **ninguno suma** round.
- **Rounds agotados:** máximo 5 rounds por pelea. Si tras el 5.º nadie tiene 2 victorias, gana quien tenga más; si siguen iguales, la pelea es **empate**: en Versus se muestra "EMPATE" y se vuelve a la selección; en Arcade cuenta como derrota del jugador (pantalla "¿Continuar?").
- Pruebas Node: KO normal 2-0 y 2-1, tiempo con ventaja, tiempo con vidas iguales, doble KO, 5 rounds empatados (Versus y Arcade), cronómetro exacto (99 → 0 en 99 × 60 ticks de juego).

---

## 6. Teclado (2 jugadores, mismo teclado)

### 6.1 Distribución por defecto (por `event.code`, independiente del idioma del teclado)

| Acción | Jugador 1 (mitad izquierda) | Jugador 2 (mitad derecha) |
|---|---|---|
| Arriba / saltar | `KeyW` | `ArrowUp` |
| Abajo / agacharse | `KeyS` | `ArrowDown` |
| Izquierda | `KeyA` | `ArrowLeft` |
| Derecha | `KeyD` | `ArrowRight` |
| Golpe | `KeyF` | `KeyK` |
| Patada | `KeyG` | `KeyL` |

- Teclas de sistema (no son de ningún jugador): `Escape` y `KeyP` = pausa; `Enter` = confirmar en menús (en menús también valen Golpe = confirmar, Patada = volver, de cada jugador).
- **Sin teclas compartidas** entre jugadores ni con las de sistema (`controles.js` lo valida al cargar y al reasignar).
- **No se requiere teclado numérico.** Preajuste opcional en Opciones: "J2 con teclado numérico" (flechas + `Numpad1` golpe / `Numpad2` patada).
- Bloqueo = mantener atrás (una sola tecla) y especiales por pulsaciones sucesivas: nunca hace falta pulsar más de 2 teclas a la vez por jugador.

### 6.2 Ghosting

Muchos teclados no registran ciertas combinaciones de 3 o más teclas. Mitigación: (a) máximo 2 teclas simultáneas por jugador por diseño; (b) las teclas de cada jugador están en zonas separadas; (c) Opciones > Controles incluye **prueba de teclas** que muestra en vivo lo que el navegador recibe, para detectar combinaciones perdidas; (d) todo es reasignable.

### 6.3 Configuración

- Opciones > Controles: elegir jugador y acción, pulsar la tecla nueva. Si ya está en uso, se rechaza con aviso (o se ofrece intercambiar). Botón "Restaurar por defecto".
- Se guarda en `localStorage` con la clave `rudos.controles.v1` (JSON `{ j1: {accion: code}, j2: {...} }`); si el JSON es inválido o tiene conflictos, se vuelve a los valores por defecto.
- `entrada.js`: `keydown`/`keyup` con `event.code`, `preventDefault()` solo en teclas asignadas, ignora `event.repeat`, limpia todo en `blur`/`visibilitychange`. Muestrea el estado una vez por tick lógico y calcula los flancos (`pulsado`).
- M1.2 se demuestra con la API (`controles.js` + prueba Node de reasignación, conflicto y persistencia) y una prueba de navegador que reasigna una tecla y mueve al luchador con ella. La pantalla de reasignación completa llega en M4.7.

---

## 7. Estrategia de pruebas

### 7.1 Node (`tests/*.test.js`, `npm test`)

| Archivo | Cubre |
|---|---|
| pureza.test.js | sin DOM, `Math.random` ni `Date` en logica/ia/datos |
| rng.test.js, bucle.test.js | semilla reproducible; acumulador de paso fijo (60 pasos por segundo simulado, tope de 5) |
| controles.test.js | valores por defecto, conflictos, persistencia (localStorage simulado) |
| entrada.test.js | flancos, repeat, blur (con objeto de eventos simulado) |
| fisica.test.js, camara.test.js | caminar, saltar, agacharse, voltear, límites, empuje, cámara |
| cajas.test.js, combate.test.js | hitbox/hurtbox, espejo, alto/medio/bajo vs bloqueo, daño, retroceso, aturdimiento |
| combos.test.js, energia.test.js | cadena de 3 y 4, escalado, ganar/gastar energía |
| comandos.test.js | todas las secuencias, ventanas, orientación |
| rounds.test.js | casos de 5.8 |
| ia.test.js | 3 niveles, acciones usadas, tasa de reacción |
| personajes.test.js, escenarios.test.js | datos de M4.1/M4.2 |
| assets.test.js | manifiesto, atlas JSON, animaciones y cuadros mínimos, bbox, CREDITS cubre cada archivo |
| repeticion.test.js | determinismo (hash de estado) |

### 7.2 Navegador (`tests/navegador/test_*.py`, una por proceso)

`comun.py`: arranca `tools/servidor.js` en puerto libre, lanza Chrome (`channel="chrome"`, flags `--autoplay-policy=no-user-gesture-required`), registra `console` de tipo error y `pageerror`; **cualquier error de consola hace fallar la prueba** y se guarda en `evidencia/`.

| Archivo | Cubre | Evidencia |
|---|---|---|
| test_arranque.py | carga sin errores de consola | evidencia/M1/arranque.txt |
| test_fps.py | 10 s en pelea: fps promedio ≥ 58, p95 del intervalo entre cuadros ≤ 20 ms (criterio aprobado por el orquestador). Si se mide en ventana real (`headless=False`), el archivo guarda **también** la cifra sin ventana (headless) | evidencia/M1/fps.txt |
| test_movimiento.py | caminar/saltar/agacharse/voltear, cámara y límites, tecla reasignada | evidencia/M1/*.png, movimiento.txt |
| test_combate.py | cajas de depuración, golpe/bloqueo, combo, especial, barras | evidencia/M2/*.png, combate.txt |
| test_rounds.py | anuncios ROUND 1 / FIGHT / KO capturados | evidencia/M2/round-*.png |
| test_menus.py | título → menú → selección → escenario → pelea con teclas | evidencia/M4/*.png |
| test_audio.py | contexto de audio activo tras interacción, volúmenes aplicados | evidencia/M4/audio.txt |
| test_pelea_completa.py | **M5.2**: abre, elige personajes con teclas (Versus), gana 2 rounds por KO con teclas, llega a victoria sin errores | evidencia/M5/pelea-completa.txt + png |
| test_capturas.py | **M5.3**: captura cada pantalla principal | evidencia/capturas/*.png |
| test_fps_efectos.py | **M5.4**: 20 s de pelea con efectos e IA difícil vs IA difícil | evidencia/M5/fps-efectos.txt |

### 7.3 Regresión

`tools/regresion.js`: corre `npm test` y luego cada `tests/navegador/test_*.py` con `.venv/Scripts/python.exe -m unittest <archivo>`, de uno en uno. Escribe `evidencia/regresion/vuelta-NNN.txt` con la salida de cada bloque y un bloque final RESUMEN con total, aprobadas, fallidas, omitidas y `RESULTADO: PASA|FALLA`. Si falta `.venv`, o una suite no ejecuta ninguna prueba, la regresión FALLA. **Repeticiones en la misma vuelta** (tras reparar algo) no sobrescriben: se guardan como `vuelta-NNN-r2.txt`, `vuelta-NNN-r3.txt`, … (`tools/regresion.js` elige el siguiente sufijo libre si `vuelta-NNN.txt` ya existe). El reporte cita la última. Meta de tiempo: Node < 30 s; cada prueba de navegador < 60 s (salvo pelea completa < 120 s).

---

## 8. Tareas por hito

Formato: **ID — objetivo** · criterios · archivos · evidencia · duración estimada. Todas ≤ 40 min incluida la regresión. "∥" = puede ir en paralelo con coders distintos.

### Vuelta 001 — Preparación (sin criterios)
- **T00 (coder)** andamiaje: `package.json` (sin dependencias), `.gitignore`, `index.html`, `src/main.js` (canvas 640x360 con texto), `tools/servidor.js`, `tools/regresion.js`, prueba Node mínima, `.venv` con Playwright y prueba de humo de navegador. Evidencia: `evidencia/regresion/vuelta-001.txt`.
- **T01 (planner)** este plan, `PROGRESO.md`, docs.

### M0 — Assets

- **T0.1 — Generador de personajes + 2 personajes** · criterios: ninguno se cierra (indispensable: base de M0.1) · `tools/assets/{esqueleto,poses,render_personaje,generar_sprites,hoja_contactos}.py`, `tools/assets/personajes_arte/{cobalto,tonelada}.py`, `assets/sprites/{cobalto,tonelada}.*`, `requirements.txt` (añadir pillow) · evidencia `evidencia/M0/hoja-cobalto.png`, `hoja-tonelada.png` · 40 min.
- **T0.2 — Fondos y efectos** ∥ T0.1 · **M0.2** · `tools/assets/{generar_fondos,generar_efectos}.py`, `assets/fondos/*`, `assets/efectos/*` · evidencia `evidencia/M0/fondos.png` (4 fondos en mosaico) · 30 min.
- **T0.3 — Audio** ∥ T0.1, T0.2 · **M0.3, M0.4** · `tools/assets/generar_audio.py`, `assets/sfx/*`, `assets/musica/*` · evidencia `evidencia/M0/audio.txt` · 30 min.
- **T0.4a / T0.4b — 6 personajes restantes** (a: ventisca, chispa, ocote; b: jaguara, ferro, obsidiano) ∥ entre sí · parte de M0.1 · solo `tools/assets/personajes_arte/<id>.py` y sus `assets/sprites/<id>.*` · evidencia `evidencia/M0/hoja-<id>.png` · 30 min cada una.
- **T0.5 — Cierre de M0** (un solo coder, después de T0.4) · **M0.1, M0.5** · `tools/assets/{armar_manifiesto,validar_assets}.py`, `assets/manifest.json`, `tests/assets.test.js`, `CREDITS.md` · evidencia `evidencia/M0/validacion.txt`, `siluetas.txt/.png`, `hoja-personajes.png`, `evidencia/M0/pruebas-assets.txt` · 25 min.

### M1 — Motor

Regla de calendario (D-021): M1 empieza cuando M0 está cerrado (vuelta 004). **No se adelanta T1.1 durante M0.**

- **T1.1 — Núcleo** (vuelta 004; tarea única, un coder; un segundo coder puede ir con bugs abiertos) · **M1.1, M1.2** · `src/motor/{bucle,lienzo,entrada,controles,escenas,prueba}.js`, `src/logica/rng.js`, `src/main.js`, `tests/{bucle,rng,entrada,controles,pureza}.test.js`, `tests/navegador/{comun,test_arranque,test_fps}.py` · evidencia `evidencia/M1/fps.txt`, `evidencia/M1/pruebas-nucleo.txt` · 40 min.
- **T1.2 — Movimiento, cámara y límites** (vuelta 005; requiere T1.1 y el manifiesto de T0.5) · **M1.3, M1.4** · `src/logica/{fisica,luchador,camara,pelea}.js`, `src/datos/{reglas,escenarios}.js`, `src/render/{sprites,dibujarPelea}.js`, `src/escenas/pelea.js`, `src/assets/cargador.js`, `tests/{fisica,camara}.test.js`, `tests/navegador/test_movimiento.py` · evidencia `evidencia/M1/movimiento.txt` + capturas (caminar, salto, agachado, volteo, borde izquierdo/derecho) · 40 min.
### M2 — Combate (vueltas 006 y 007)

- **T2.0 — Lógica de rounds** (vuelta 006) ∥ T2.1 (archivos disjuntos: T2.0 no toca `pelea.js`) · deja lista la lógica de M2.7 (se cierra en T2.2) · `src/logica/rounds.js`, `src/render/anuncios.js`, `tests/rounds.test.js` · evidencia `evidencia/M2/pruebas-rounds.txt` · 30 min.

- **T2.1 — Cajas, impactos y bloqueo** (vuelta 006) ∥ T2.0 · **M2.1, M2.2, M2.3** · `src/logica/{cajas,combate}.js`, `src/datos/personajes/<id>.js` (movimientos normales de los 8; `especiales: []`), `src/datos/personajes.js`, integración en `logica/pelea.js` y `render/dibujarPelea.js` (cajas de depuración con `?cajas=1`), `tests/{cajas,combate}.test.js`, `tests/navegador/test_combate.py` · evidencia `evidencia/M2/cajas.png`, `bloqueo-alto.png`, `bloqueo-bajo.png`, `pruebas-combate.txt` · 40 min.
- **T2.2 — Combos, energía, HUD y rounds integrados** (vuelta 007) ∥ T2.3 · **M2.4, M2.5, M2.7** · `src/logica/{combos,energia}.js`, `src/render/hud.js`, integración de `rounds.js` y `anuncios.js` en `logica/pelea.js` y `escenas/pelea.js`, `src/datos/reglas.js` (cadenas), `tests/{combos,energia}.test.js`, `tests/navegador/test_rounds.py` · evidencia `evidencia/M2/combo-3.png`, `hud.png`, `round-1.png`, `fight.png`, `ko.png`, `pruebas-combos.txt` · 40 min.
- **T2.3 — Especiales** (vuelta 007) ∥ T2.2 (no toca `pelea.js`: expone `detectarEspecial()` y `proyectiles.js`; T2.2 deja el punto de enganche) · **M2.6** · `src/logica/{comandos,proyectiles}.js`, sección `especiales` de `src/datos/personajes/<id>.js`, `tests/comandos.test.js` (incluye los casos de 5.7: Obsidiano sin energía → Esfera Eclipse; Salto Felino con ventana de despegue de 10 ticks) · evidencia `evidencia/M2/pruebas-especiales.txt`, `especial.png` · 40 min.
  - Conflicto de archivos: `src/datos/personajes/<id>.js` es de T2.3 en esa vuelta; `pelea.js` y `luchador.js` son de T2.2. El enganche de especiales en `pelea.js` (incluida la cancelación `saltar → especial` de 5.7) lo hace el coder de T2.2 al final, tras terminar T2.3.

### M3 — IA

- **T3.1 — IA en 3 niveles** (vuelta 008; tarea única; un segundo coder puede ir con bugs abiertos o deuda de pruebas) · **M3.1, M3.2, M3.3** · `src/ia/ia.js`, `src/datos/reglas.js` (tabla de dificultad), `tests/ia.test.js` · evidencia `evidencia/M3/ia.txt` (por nivel, en 3 simulaciones de 3600 ticks con semilla: veces que camina, ataca, bloquea, usa especial; tasa de bloqueo ante ataques del jugador: fácil ≤ 20 %, normal 30–60 %, difícil ≥ 75 %; retardo de reacción medio) · 40 min.
  - Parámetros: intervalo de decisión fácil 30 / normal 18 / difícil 8 ticks; reacción al **arranque** del ataque rival: fácil 10 %, normal 45 %, difícil 90 % con retardo 4 ticks; uso de especiales: fácil raro, difícil busca rango y castiga recuperaciones.

### M4 — Contenido y modos (vueltas 009 y 010)

Regla de calendario (D-021): **no se adelanta T4.1 durante M2**.

- **T4.1 — Menús** (vuelta 009) ∥ T4.4 · **M4.3** · `src/escenas/{titulo,menu,seleccionPersonaje,seleccionEscenario}.js`, `src/render/texto.js`, `tests/navegador/test_menus.py` · evidencia `evidencia/M4/titulo.png`, `menu.png`, `seleccion-personaje.png`, `seleccion-escenario.png` · 40 min. El registro de escenas en `src/main.js` (incluidas pausa y opciones de T4.4) lo hace solo el coder de T4.1, al final.
- **T4.4 — Audio, pausa y opciones** (vuelta 009) ∥ T4.1 · **M4.6, M4.7** · `src/audio/audio.js`, `src/escenas/{pausa,opciones}.js`, uso de eventos en `escenas/pelea.js`, `tests/navegador/test_audio.py` · evidencia `evidencia/M4/audio.txt`, `pausa.png`, `opciones.png`, `controles.png` · 40 min. Sonidos según 3.5 (sin salto ni selección; música de pelea también en eclipse). No toca `menu.js` ni `main.js`: expone `escenaOpciones` y `escenaPausa`.
- **T4.2 — Contenido, Versus y espejo** (vuelta 010) ∥ T4.3 · **M4.1, M4.2, M4.5** · `src/datos/personajes/*.js` (estadísticas y frases definitivas), `src/datos/escenarios.js`, `src/escenas/victoria.js`, flujo Versus en `src/escenas/{menu,pelea}.js`, `src/render/paletas.js` (4.4, primero que nada porque T4.3 lo usa), indicador 1P/2P en `src/render/hud.js`, `tests/{personajes,escenarios,paletas}.test.js`, ampliación de `test_menus.py` · evidencia `evidencia/M4/personajes.txt` (tabla generada desde los datos), `escenario-<id>.png` x4, `versus.png`, `victoria.png`, `espejo.png` · 40 min.
- **T4.3 — Arcade** (vuelta 010) ∥ T4.2 · **M4.4** · `src/logica/arcade.js`, `src/escenas/{continuar,finalArcade}.js`, `tests/arcade.test.js` · evidencia `evidencia/M4/arcade.txt` (escalera con semilla; simulación lógica de las 5 peleas), `final.png`, `continuar.png`, `sombra.png` · 40 min. No toca `menu.js` (de T4.2): expone `iniciarArcade(personaje, semilla)` y el coder de T4.2 conecta la opción del menú al final. Usa `crearVariante(..., 'sombra')` de `paletas.js` (si aún no existe, dibuja base y lo conecta al final).

### M5 — Calidad

- **T5.1 — Pruebas de navegador finales** · **M5.2, M5.3, M5.4** · `tests/navegador/{test_pelea_completa,test_capturas,test_fps_efectos}.py` · evidencia en `evidencia/M5/` y `evidencia/capturas/` · 40 min.
- **T5.2 — README y cobertura de lógica** ∥ T5.1 · **M5.1, M5.5** · `README.md`, pruebas Node faltantes (colisiones, daño, rounds, especiales) · evidencia `evidencia/M5/pruebas-logica.txt` · 30 min.
- **T5.3 — Cierre** · **M5.6, M5.7, M5.8** · `BUGS.md`, `docs/*`, `evidencia/regresion/vuelta-NNN.txt` · 30 min.

### Calendario (fijado por el orquestador en la vuelta 002; D-021)

Un hito a la vez: no se adelantan tareas de un hito posterior (en especial, ni T1.1 durante M0 ni T4.1 durante M2). Las vueltas con una sola tarea usan el coder libre para bugs abiertos y deuda de pruebas del mismo hito.

| Vuelta | Hito | Tareas (∥ = coders en paralelo) | Criterios objetivo |
|---|---|---|---|
| 001 | Preparación | T00 ∥ T01 | — |
| 002 | M0 | T0.1 ∥ T0.2 ∥ T0.3 | M0.2, M0.3, M0.4 |
| 003 | M0 (cierre) | T0.4a ∥ T0.4b, luego T0.5 | M0.1, M0.5 |
| 004 | M1 (completo) | T1.1 y T1.2 | M1.1, M1.2, M1.3, M1.4 |
| 005 | M2 | T2.0, T2.1 y la parte de energía, HUD y rounds de M2 | M2.1, M2.2, M2.3, M2.5, M2.7 |
| 006 | M2 | combos y especiales (resto de T2.2 y T2.3) | M2.4, M2.6 |
| 007 | M3 | T3.1 | M3.1, M3.2, M3.3 |
| 008 | M4 | T4.1 ∥ T4.4 | M4.2, M4.3, M4.6, M4.7 |
| 009 | M4 | T4.2 ∥ T4.3 | M4.1, M4.4, M4.5 |
| 010 | M5 | T5.1 ∥ T5.2 (M4 se cerró completo en la 009) | M5.1–M5.5 |
| 011 | M5 | T5.3 (cierre) | M5.6, M5.7, M5.8 |

Ajuste de la vuelta 004: M1 se completó en una sola vuelta y el resto se adelanta una. Los números de vuelta citados dentro de las tareas de la sección 8 son los del calendario anterior; manda esta tabla.

Dependencias clave: T1.2 ← T1.1 + T0.5 (manifiesto); T2.1 ← T1.2; T2.2/T2.3 ← T2.0 + T2.1; T3.1 ← M2 completo; T4.1 ← escena de pelea; T4.3 ← T4.2 (`paletas.js`, `menu.js`); T5.x ← M4.

Archivos compartidos (`assets/manifest.json`, `CREDITS.md`, `BUGS.md`, `package.json`, `src/main.js`) y la regresión final: siempre un único coder, al terminar los demás.

---

## 9. Riesgos y planes alternativos

| ID | Riesgo | Plan alternativo |
|---|---|---|
| R1 | **fps en Chrome headless**: rAF puede ir limitado, desincronizado o compitiendo por CPU, y falsear la medición. | Medir dentro de la página (intervalos de rAF y tiempo de paso+render). Correr las pruebas de fps solas (`--test-concurrency=1`, una por proceso). Si headless da < 58 fps con costo por cuadro bajo (p95 de paso+render < 8 ms), repetir con `headless=False` (ventana real) y guardar **ambas** cifras en el mismo archivo de evidencia (la de ventana real y la sin ventana); como evidencia complementaria, tiempo de CPU por cuadro. Umbral aprobado por el orquestador: promedio ≥ 58 fps y p95 ≤ 20 ms. No se relajan umbrales. |
| R2 | **Audio bloqueado** hasta la primera interacción (política de autoplay). | `AudioContext` se crea suspendido y se reanuda en el primer `keydown`/`pointerdown` (la pantalla de título pide "pulsa una tecla"). La música se programa tras el desbloqueo. En pruebas: flag `--autoplay-policy=no-user-gesture-required` y pulsar una tecla antes de comprobar `ctx.state === 'running'`. Si el audio falla, el juego sigue sin sonido y lo registra como aviso, no como error de consola. |
| R3 | **Cortes por tiempo** de vuelta (≈ 50 min). | Tareas ≤ 40 min; cada parte terminada se anota en `BITACORA.md`; regresión con meta < 4 min; si se acerca el límite, se deja estable y se reporta PARCIAL. Los generadores de assets son idempotentes (se pueden relanzar). |
| R4 | **Pillow no instala** en `.venv` (red o ruedas). | Segundo intento con `pip download`/otra versión; si falla, generar en **Node puro**: rasterizador mínimo propio + codificador PNG con `zlib` nativo (`tools/assets/png.js`). El formato de atlas y JSON no cambia. |
| R5 | **npm registry falla**. | Proyecto sin dependencias npm: nada que instalar. Playwright por Python (vía conocida). |
| R6 | **M2 depende de sprites consistentes de M0** (ancla, tamaño de cuadro, cuadros por animación). | Cuadro y ancla fijos validados por `tests/assets.test.js`; las cajas de colisión viven en los datos de lógica (no se derivan de píxeles); el render cae a un rectángulo de color si falta una animación (y lo registra como bug). |
| R7 | **Ghosting** del teclado en Versus. | Máx. 2 teclas simultáneas por jugador, zonas separadas, prueba de teclas en Opciones, reasignación libre, preajuste con teclado numérico. |
| R8 | **Prueba de pelea completa lenta o inestable** (M5.2). | Semilla fija; P2 humano sin pulsar (Versus) para que P1 gane por KO con combos simulados en ~10 s por round; tiempos de espera basados en estado (`__rudos.escena()`), no en `sleep`; tope de 120 s. Si el combo falla por tiempos, se usan ataques simples repetidos. |
| R9 | **OneDrive** bloquea o sincroniza archivos durante escritura (rutas con espacios). | Rutas siempre entre comillas; escribir assets en un temporal dentro de la carpeta y renombrar; reintentar 3 veces ante `EBUSY`/`EPERM`. |
| R10 | **Suite > 90 s**. | Pruebas Node sin navegador y con datos en memoria; cachear la validación de assets por hash; pruebas de navegador cortas y con objetivo único. Sin quitar pruebas ni relajar umbrales. |
| R11 | **Originalidad** (nombres o textos de fondos que se parezcan a algo existente). | Nombres de esta tabla; textos de fondos limitados a la lista de 3.3; revisión en T0.5 y T4.2. |
| R12 | **Repositorio pesado** por WAV/PNG. | WAV mono 22 kHz y pistas ≤ 32 s; PNG indexado cuando se pueda. Presupuesto total de assets < 20 MB. |
| R14 | **git no sirve para revertir** (`git rev-parse` falla en esta carpeta). | No tocar `.git`; respaldos `respaldo/<ruta>.bak` antes de cambios arriesgados; generadores idempotentes; el commit del relay queda como historial externo. |
| R15 | **Especiales mal detectados** (sufijos, salto con `Ar`). | Reglas explícitas de 5.7 con pruebas de cada caso límite; si la cancelación de salto da problemas de física, plan alternativo: Salto Felino se ejecuta con un despegue propio en el suelo (el `Ar` del comando no inicia salto si el búfer ya tiene `Ab` ≤ 12 ticks antes y el personaje tiene un especial que termina en `Ar`, retrasando el salto 2 ticks). |
| R13 | **Una corrección falla 2 veces**. | Se pide replanteo al planner y se registra en `docs/DECISIONES.md` (se aplica 2 en vez de 3 del SPEC porque CLAUDE.md es más estricto). |

Si una dependencia externa resultara imposible por todas las vías anteriores, último recurso: pedir ayuda humana, indicando qué archivo o permiso hace falta y qué se intentó.
