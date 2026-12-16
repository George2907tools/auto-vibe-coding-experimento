# BITÁCORA — RUDOS: Pixel Arena

Memoria entre vueltas. Al final de cada vuelta: número, qué se hizo, decisiones, problemas y siguiente paso.

---

## Vuelta 001 — Preparación

**Qué se hizo**
- Planner: se escribió `PLAN.md` (arquitectura, assets, elenco de 8 personajes y 4 escenarios, formato de datos de combate, rounds y empates, teclado de 2 jugadores, estrategia de pruebas, tareas M0–M5 con calendario de ≈ 11 vueltas y riesgos).
- Planner: se crearon `PROGRESO.md` (34 criterios con texto literal del SPEC, todos en `[ ]`), `CREDITS.md` (tabla vacía), `BUGS.md` (tabla vacía), `docs/ARQUITECTURA.md` y `docs/DECISIONES.md` (versión inicial).
- Coder (en paralelo, mismo turno): andamiaje acordado — `package.json`, `.gitignore`, `index.html`, `src/main.js`, `tools/servidor.js`, `tools/regresion.js`, pruebas iniciales en `tests/` y `.venv` con Playwright para Python. El resultado concreto (versiones, pruebas que pasan, ruta de la regresión) lo completa el trabajador al cerrar la vuelta.

**Decisiones** (detalle en `docs/DECISIONES.md`)
- Stack sin dependencias npm; Playwright por Python en `.venv` con Chrome del sistema.
- Assets generados por script propio (Python + Pillow; audio con `wave` estándar), CC0. Alternativa: Node puro.
- Lógica pura y determinista en `src/logica` (ticks a 60 Hz, azar con semilla), separada del render.
- Cuadro de sprite 128 x 128 con ancla (64, 120); resolución lógica 640 x 360.
- Replanteo con el planner tras **2** fallos de una corrección (CLAUDE.md, más estricto que los 3 del SPEC).

**Problemas**
- Ninguno en la planificación. El orquestador aún no aprueba ningún criterio.

**Siguiente paso (vuelta 002)**
- T0.1 generador de personajes + Cobalto y Tonelada ∥ T0.2 fondos y efectos ∥ T0.3 audio. Objetivo: M0.2, M0.3, M0.4. Instalar Pillow en `.venv` (si falla, riesgo R4 del plan).

### Cierre de la vuelta 001 (resultados comprobados)
- Regresión: PASA 13/13 (7 Node + 6 navegador), `evidencia/regresion/vuelta-001.txt`.
- Playwright: npm falló (ECONNRESET, un intento); quedó Python 1.66.0 en `.venv` con Chrome del sistema 159. Node 24.20.0, Python 3.12.10. Detalle: `evidencia/playwright-instalacion.txt`.
- Humo: `evidencia/humo-inicio.png`; detección de errores: `evidencia/humo-detecta-errores.txt` (5 de 5 páginas rotas fallan); fallo de regresión: `evidencia/regresion-detecta-fallo.txt`.
- `requirements.txt` quedó en la raíz (no en `tools/`); plan y arquitectura ajustados. Pillow se añade ahí en la vuelta 002.
- Bugs: ninguno.
- Problema abierto: `.git/` solo contiene `objects/`; `git rev-parse` responde "not a git repository". No se tocó.

---

## Vuelta 002 — M0 (primera parte)

**Qué se hizo**
- Coders en paralelo: generadores de fondos, efectos, audio y sprites (`tools/assets/`), 4 fondos, atlas de efectos, 5 efectos de sonido, 2 pistas, sprites de Cobalto y Tonelada (58 cuadros cada uno) y evidencia en `evidencia/M0/`.
- Integración: `tests/assets.test.js` (14 pruebas, decodificadores en `tests/ayudantes/`), `CREDITS.md` (17 filas), BUG-001 a BUG-004 registrados con prueba, regresión con sufijos `-r2`, `respaldo/` en `.gitignore`.
- Determinismo: regenerar todo no cambia ningún byte (23 archivos, `evidencia/M0/determinismo.txt`).

**Decisiones**
- Las repeticiones de regresión en la misma vuelta no sobrescriben; la numeración automática ignora los sufijos.
- `RUDOS_ASSETS` permite apuntar las pruebas de assets a otra carpeta (solo para demostrar fallos).

**Problemas y limitaciones**
- `git rev-parse` sigue respondiendo "not a git repository"; no se tocó `.git`.
- Pillow instalado en `.venv`: 13.0.0.
- El audio no se ha escuchado: solo se validó numéricamente.
- Los fondos son de una sola capa (sin parallax).
- Las pruebas de BUG-001 a BUG-004 se demostraron con reconstrucciones y datos mutados (no existe el código previo). BUG-002: con la reconstrucción, Cobalto queda en 19 px frente a un mínimo de 20 (margen estrecho), y Tonelada no es sensible a ella.

**Siguiente paso (vuelta 003)**
- Cierre de M0: 6 personajes restantes, `assets/manifest.json`, validación de siluetas y hoja de personajes (M0.1, M0.5).

**Cierre:** regresión PASA 27/27 (21 Node + 6 navegador), `evidencia/regresion/vuelta-002.txt`. Ningún criterio aprobado todavía.

---

## Vuelta 003 — M0 (cierre)

**Qué se hizo**
- BUG-005 (pie en el aire en las poses agachadas) corregido con dos pruebas de regresión.
- 6 personajes restantes (ventisca, chispa, ocote, jaguara, ferro, obsidiano); ya están los 8.
- Cierre: `armar_manifiesto.py` y `assets/manifest.json`, `validar_assets.py` (IoU máximo 0,670, Cobalto / Chispa), pruebas de assets sobre los 8 (30 pruebas), `CREDITS.md` completo, hojas de contactos e imagen de los 8 sobre los 4 fondos. Determinismo comprobado (`evidencia/M0/determinismo.txt`). No hubo que retocar sprites en el cierre.

**Problemas y limitaciones**
- Riesgo abierto: `git rev-parse` falla en esta carpeta; no se toca `.git`.
- El audio nunca se ha escuchado: solo se validó con cifras.
- Dos coders escribieron scripts temporales en `/tmp`, fuera de la carpeta, y los borraron.
- `evidencia/regresion/vuelta-003.txt` se escribió tras BUG-005 y antes de los 6 personajes; la final de la vuelta es `vuelta-003-r2.txt`.

**Siguiente paso**
- Revisión de M0.1 y M0.5 por el orquestador; después, M1 (vuelta 004).

---

## Vuelta 004 — M1 (completo)

**Qué se hizo**
- Motor (`src/motor/*`), lógica de movimiento y cámara, datos, y la integración: `src/assets/cargador.js`, `src/render/{sprites,dibujarPelea}.js`, `src/escenas/pelea.js`, `src/main.js`.
- Pruebas: `tests/sprites.test.js`, `tests/navegador/test_movimiento.py` (teclas reales) y `test_fps.py`. Evidencia en `evidencia/M1/`.
- fps en headless: 60,02; p95 17,0 ms; 59,92 ticks/s; 0 pasos descartados en la medición.

**Problemas y limitaciones**
- BUG-006: la prueba de humo fallaba de forma intermitente porque Chrome headless atasca los cuadros al arrancar; corregida la espera (la primera regresión, `vuelta-004.txt`, quedó en FALLA; la buena es `-r2`).
- Sin bugs nuevos del juego. Otra falla fue del arnés (la prueba de ids inválidos anidaba dos instancias de Playwright); se corrigió en la prueba.
- Tonelada y ferro no cruzan por encima de rivales altos; las pruebas de volteo usan ventisca contra jaguara.
- En los bordes el cuadro puede recortar capa o cola (D-035). Al empujarse, los brazos de los dos sprites se superponen.
- Hubo 14 pasos descartados desde el arranque, antes de la ventana de medición de fps.

**Siguiente paso (vuelta 005)**
- Revisión de M1 por el orquestador; después, M2: T2.0 en paralelo con T2.1.

---

## Vuelta 005 — M2 (parcial: M2.1, M2.2, M2.3, M2.5, M2.7)

**Qué se hizo**
- Cajas, combate, bloqueo, daño, energía, HUD, rounds, anuncios y datos de los 8 personajes.
- Cierre: `tests/navegador/{arena,test_combate,test_rounds}.py` con teclas reales, `tests/dibujar.test.js`, capturas en `evidencia/M2/`.
- BUG-007 (orden de dibujo) corregido.

**Limitaciones**
- M2.4 (combos) y M2.6 (especiales) sin empezar.
- Luchador tendido recortado en el borde (D-035); golpe de pie pasa sobre algunos agachados (D-041).
- `test_combate.py` tarda unos 90 s (recarga la página en cada caso).

**Siguiente paso (vuelta 006)**
- M2.4 y M2.6.

---

## Vuelta 006 — M2.4 y M2.6

**Qué se hizo**
- Combos (`combos.js`, HUD "N GOLPES"), 16 especiales integrados, proyectiles y detección de secuencias.
- `tests/navegador/test_especiales.py` con teclas reales: los 16 (5 también con J2), energía ganada peleando y combo de 3.
- BUG-008 (energía NaN) y BUG-009 (impactos perdidos en multigolpes) corregidos.

**Limitaciones**
- Las cajas de daño son genéricas y no siguen poses muy inclinadas (Plancha Cobalto, Salto Felino, Terremoto).
- Tendidos recortados hasta 13 px con el margen de 48 px.

**Siguiente paso (vuelta 007)**
- M3 (IA del rival).

---

## Vuelta 007 — M3 (IA del rival)

**Qué se hizo**
- Margen 64 y búfer 41; `ia.js`, `datos/ia.js`, `tests/ia.test.js`.
- `?cpu=` en la escena, rótulo "CPU", `tests/navegador/test_ia.py`, informativo de difícil con retardo 6.
- Calendario: M3 en 007; 008-009 M4; 010-011 M5.

**Limitaciones**
- Fácil (retardo 16) no alcanza a reaccionar a ataques normales.
- Difícil ve con 2 ticks de retardo (D-052): pendiente de la valoración del orquestador.

**Siguiente paso (vuelta 008)**
- M4: menús (pasan `cpu` a la escena), audio, pausa y opciones.

**Cierre**
- Regresión 224/224 PASA (`evidencia/regresion/vuelta-007.txt`), unos 5,5 minutos. Sin bugs nuevos.

## Vuelta 008

**Qué se hizo**
- M4.2, M4.3, M4.6 y M4.7: título, menú, selección de personaje y de escenario, fin de pelea, pausa, opciones, audio y ajustes integrados.
- Pruebas con teclas reales: `test_menus.py`, `test_audio.py`, `test_opciones.py` (base `base_m4.py`); salidas y capturas en `evidencia/M4/`.
- Capturas revisadas: sin textos cortados ni superpuestos. Los letreros cortados en el borde de la pelea son el recorte normal de la cámara.

**Decisiones**
- D-056 a D-059. Calendario: 009 = M4.1, M4.4, M4.5; 010-011 = M5.

**Limitaciones**
- Nadie ha escuchado el audio: solo se midieron la señal, los contadores y las fuentes activas.
- Arcade es una sola pelea; faltan escalera, jefe, final y frases de victoria.

**Siguiente paso (vuelta 009)**
- M4.1, M4.4 y M4.5.

## Vuelta 009

**Qué se hizo**
- M4.1, M4.4 y M4.5: estadísticas y frases de los 8, paletas alt y sombra, Versus con frase y revancha, Arcade (escalera, continuar, jefe, final).
- `test_versus.py` y `test_arcade.py` con teclas reales; la escalera se completa sin forzar resultados (solo la captura `sombra.png` usa `reiniciar`).
- Bugs BUG-010 a BUG-012 (textos que no cabían o se tocaban) y BUG-013 (carrera en la base de pruebas).
- Regresión 009: 278 de 281, FALLA por BUG-013; corregido después y repetidas solo las suites que usan base_m4. Falta `npm run regresion -- 9` (saldrá como -r2).

**Limitaciones**
- La escalera de la prueba es contra CPU fácil (jefe normal), con Cobalto y una sola semilla; no se probó que una persona la encuentre equilibrada.
- En la prueba no hizo falta continuar; la cuenta se comprueba aparte hasta agotarse, y pulsar "continuar" solo en pruebas Node.

**Siguiente paso (vuelta 010)**
- M5 (PLAN, calendario 010-011).

- Cierre de la vuelta 009: la primera corrida completa (`vuelta-009.txt`) falló en `test_opciones.py` (BUG-013); la repetición `vuelta-009-r2.txt` PASA 281/281 en 525 s.

## Vuelta 010 — M5

**Qué se hizo**
- BUG-014: `src/render/efectos.js` (eventos a efectos, sacudida, `estado().efectos`) y `tests/efectos.test.js`; `pelea.js` ya avanza sin audio.
- Aceleración: pruebas Node en paralelo, `ia-niveles.test.js` y `tests/ayudantes/ia.js`, `RELOJ_VELOZ`. Los enfrentamientos de niveles van a `evidencia/M3/ia-niveles.txt`.
- BUG-013: prueba determinista `test_4_recarga_con_imagenes_lentas`.
- M5: `README.md`, `tests/readme.test.js`, `tests/cobertura_danio.test.js`, `test_pelea_completa.py`, `test_capturas.py`, `test_fps_efectos.py`, caso "continuar" en `test_arcade.py`.
- Parámetros `cpu1` y `vida`, solo con `?prueba=1`.
- Documentos al día (arquitectura, decisiones D-064 a D-067, progreso, bugs).

**Decisiones**
- D-064 a D-067. Límite de la regresión: 7 minutos (420 s).

**Problemas**
- El coder de BUG-014 usó `git show`, que falla en esta carpeta, y vació momentáneamente `pelea.js` y `dibujarPelea.js`; se restauraron.
- `tests/evidencia/M3/ia.txt` (solo el encabezado del informe) es de origen sin confirmar: ninguna prueba actual escribe ahí. No se borró.

**Siguiente paso**
- Regresión completa de la vuelta 010 (`npm run regresion -- 10`), comprobar que no pasa de 7 minutos, y revisión de M5 por el orquestador.

**Resultado de la regresión (vuelta 010)**
- `evidencia/regresion/vuelta-010.txt`: PASA 295/295 (249 Node + 46 navegador), sin cambios de código posteriores.
- Duración total: 485 s. No se cumple la meta de 420 s. Opciones pendientes de decisión: correr en paralelo los archivos que no miden tiempo (contradice la regla de navegador de una en una) o cargar el juego una sola vez en `abrir()`.
