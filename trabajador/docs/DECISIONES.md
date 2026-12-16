# Decisiones técnicas

## D-001 (vuelta 1): Playwright para Python con el Chrome del sistema

- **Decisión:** las pruebas de navegador usan Playwright 1.66.0 para Python, instalado en `.venv/` (dentro de la carpeta), con `channel="chrome"`. No se descargan navegadores.
- **Comprobado en esta vuelta:** un intento de `npm view playwright version` (npm 11.19.0, Node 24.20.0) falló con `ECONNRESET`. `py -3.12 -m venv .venv` y `pip install playwright==1.66.0` funcionaron, y la prueba de humo pasó con el Chrome instalado.
- **Consecuencia:** `package.json` no tiene dependencias; las pruebas de lógica usan `node --test` y `npm run regresion` une ambas suites.
- **Recrear el entorno:** `py -3.12 -m venv .venv` y `.venv/Scripts/python.exe -m pip install playwright==1.66.0`.

## D-002 (vuelta 1): assets originales generados por script propio, licencia CC0

- **Decisión:** sprites, fondos y audio se generarán con scripts propios en `tools/` y se publicarán como CC0. Cada archivo se registrará en `CREDITS.md` con su script de origen.
- **Motivo:** garantiza originalidad y licencia clara, y no depende de descargas (la red de este equipo ha fallado; en una corrida anterior esta vía funcionó).

## D-003 (vuelta 1): servidor estático propio sin dependencias

- **Decisión:** `tools/servidor.js` usa solo módulos de Node, escucha en 127.0.0.1, admite puerto 0 y rechaza `..`, archivos ocultos y rutas con `:`.
- **Motivo:** no se puede contar con npm y las pruebas necesitan puertos libres.

## D-004 (vuelta 2): cuadro de sprite 128x112, ancla (64,104)

- **Motivo:** con 80x96 solo había 40 px de alcance hacia delante y las hitboxes quedaban fuera del dibujo.
- **Fases:** la suma arranque+activo+recuperación iguala la duración de la animación; la hitbox se activa por tick.

## D-005 (vuelta 4): entrada y gancho de prueba

- `window.__rudos` es de solo lectura (salvo `fijarSemilla`). Como la pantalla de reasignación llega en M4.7, `test_controles.py` reasigna importando `src/input/teclado.js` en la página y recarga.
- *Reemplazado en parte (vuelta 8):* la pantalla de reasignación ya existe (ver D-014). Los parámetros de URL actuales están en `README.md`.
- Los códigos de Control, Alt, Meta, Escape y F1–F12 no se pueden asignar.

## D-006 (vuelta 4): medidas de cuerpo

- `cuerpo.ancho` es la caja de cabeza, torso y piernas en `reposo`, sin brazos ni accesorios, así que incluye la separación de la guardia (ceiba y obsidiana 60, tundra 52).
- **Consecuencia:** revisar en M2 si la caja de empuje y el alcance se sienten bien con posturas abiertas.
- *Nota posterior:* las medidas vigentes están en `src/data/personajes.js`; la prueba `tests/cuerpos.test.js` las contrasta con los sprites.

## D-007 (vuelta 5): empates, doble KO y tiempo agotado

- Al agotarse el tiempo gana el round quien tenga mayor porcentaje de vida.
- El doble KO y la igualdad de porcentaje suman una victoria a cada jugador.
- Si ambos llegan a 2 a la vez (2-2), el combate es empate. Cada round reparte al menos una victoria, así que nunca hay más de 3 rounds.

## D-008 (vuelta 5): decisiones de combate que difieren del plan

- Aturdimientos: golpe 14, patada 18, patada agachada 19, ataque aéreo 20 ticks.
- La ventana de cancelación dura 5 ticks tras la fase activa; los combos tienen un tope de 4 golpes.
- Un luchador en `caer` es invulnerable.
- Los golpes de pie son de altura `alto`.
- La postura de bloqueo solo aparece con una amenaza a 140 px o menos; sin ella, "atrás" camina.
- *Ampliado en vuelta 6:* para un especial de alcance mayor, la distancia de amenaza es su `alcance`, y un proyectil que se acerca a 140 px o menos también cuenta.

## D-009 (vuelta 6): patada agachada en el último tick

- Si en una cadena la patada agachada se pulsa en el último tick de la ventana de cancelación, el rival puede llegar a bloquearla agachado. Aceptado por el orquestador; la cadena golpe, golpe, patada sigue siendo imposible de bloquear.

## D-010 (vuelta 6): reglas de los especiales

- Ventanas de 18 ticks (direcciones) y 10 ticks (botón) en vez de 15 y 4: con teclado y teclas traslapadas las originales fallaban pulsaciones normales.
- Un proyectil pedido con otro en vuelo, o un especial sin energía suficiente, sale como ataque normal.
- El proyectil desaparece al salir de la cámara.
- Solo los golpes y patadas que conectan cancelan en especial; los especiales no cancelan.
- Solo los especiales gratuitos cargan energía al pegar.

## D-011 (vuelta 6): IA

| Parámetro (`NIVELES` en `core/ia.js`) | fácil | normal | difícil |
|---|---|---|---|
| reaccion (ticks) | 30 | 15 | 4 |
| agresividad | 0.28 | 0.55 | 0.4 |
| bloqueo | 0.1 | 0.45 | 0.95 |
| combo | 0.1 | 0.5 | 0.95 |
| especial | 0.06 | 0.12 | 0.18 |
| antiaereo | 0.05 | 0.4 | 0.85 |
| castigo | 0.05 | 0.4 | 0.95 |
| cautela | 0.06 | 0.15 | 0.5 |
| pausa (ticks) | 14–34 | 8–20 | 4–10 |

- El antiaéreo se decide una vez por salto: se cubre y contesta al aterrizar (BUG-013).
- **Límites:** con su retraso, fácil y normal no alcanzan a reaccionar a las patadas (guardia correcta 7.5 % y 12.5 % frente a la patada de pie, 0 % frente a la agachada, menos que sin ataque); solo difícil reacciona de forma causal. Difícil mantiene la guardia hasta el fin de la fase activa aunque el golpe ya se haya gastado, y una patada bloqueada no le deja margen de castigo.
- Daño sin factor de ajuste: las medianas de round IA contra IA quedan entre 15 y 60 s (normal 19.9 s, fácil 37.7 s, difícil 26.2 s).

## D-012 (vuelta 7): llegar al final del Arcade en las pruebas

Jugar las 7 peleas en tiempo real no cabe en la regresión. Solo con `?prueba=1`, `arcade=<1..7>` y `p1` abren el Arcade en esa pelea, e `ia1=<nivel>` pone una IA en P1. La pelea contra el jefe se juega de verdad hasta la pantalla final (tundra, `semilla=4`, IA difícil: determinista por tick); la prueba no modifica el estado, solo adelanta el reloj del navegador. Ganar la primera pelea y pasar a la segunda, y todo el Versus, se prueban con teclas reales.

## D-013 (vuelta 7): especiales accidentales de la IA y flujo de pantallas

- Un especial que la IA completaría sin querer (caminar y golpear) cuenta para el límite de 2 iguales seguidos; si sería el tercero, no pulsa (BUG-014).
- Flujo: título, menú, selección, escenarios (Versus) o escalera (Arcade), pelea, resultado y, tras el jefe, final. Volver es patada.
- Para que aporrear botones no salte pantallas: escalera, resultado y final ignoran órdenes 30 ticks; la pelea terminada acepta continuar a los 90 ticks y continúa sola a los 300.

## D-014 (vuelta 8): pausa y opciones

- La pausa vive dentro de la escena de pelea y no en el gestor: así no hay que serializar ni reconstruir el combate, y la música no cambia de pista.
- Para que nada sostenido ataque al volver, la escena enmascara golpe, patada e inicio hasta que se suelten; el core no sabe de la pausa.
- Con el combate terminado, Inicio y Escape no pausan: Inicio conserva su uso (continuar o reiniciar).
- Enter y Escape llegan aparte (`entradas.sistema`) y mandan sobre la acción que tengan asignada, para que un mapa raro no deje los menús sin salida.
- Dificultad: la elegida en opciones tiene prioridad sobre `?dificultad=`; se aplica al entrar en la escalera y al reintentar, nunca a la pelea en curso.
- Restaurar predeterminados restaura a los dos jugadores, porque restaurar uno solo podría duplicar teclas del otro.

## D-015 (vuelta 8): regresión en paralelo y limitador de audio

- La regresión tardaba casi 6 minutos, casi todo en navegador y en serie. Se reparte en 4 procesos independientes; no se quitan pruebas ni se cambian umbrales. La prueba de fps corre sola al final. `test_pantallas` y `test_opciones` se reparten por prueba porque cada una crea su servidor y navegador. Una unidad sin resumen de `unittest` cuenta como fallo. Resultado: de 333 s de navegador a una regresión completa de unos 2,5 a 3 minutos (`evidencia/M4/estabilidad.txt`).
- No se usó `page.clock` en más peleas: con el reparto ya se cumple el objetivo de menos de 4 minutos.
- Saturación (BUG-016): se prefirió un WaveShaper a `DynamicsCompressor`, que tiene retardo de ataque (no garantiza el pico) y ganancia de compensación automática. Un efecto solo no se altera.
