# RUDOS: Pixel Arena

Juego de peleas 2D de uno contra uno para el navegador, hecho con HTML5, JavaScript (ES modules) y Canvas 2D. Nombres, personajes, escenarios, historia, gráficos y sonido son originales.

## Requisitos

Para jugar:

- Node.js (probado con la 24.20.0), solo para el servidor local. No hay dependencias npm: no hace falta `npm install`.
- Un navegador de escritorio con teclado. Las pruebas automáticas usan Google Chrome; otros navegadores no se han probado.

Para las pruebas de navegador, además: Python 3.12 (lanzador `py` de Windows), Google Chrome instalado y conexión para instalar Playwright.

## Cómo correr el juego

Desde la carpeta del proyecto:

```
node tools/servidor.js
```

(o `npm run servidor`). El servidor imprime su dirección, por defecto `http://127.0.0.1:8080/`. Ábrela en el navegador. Para otro puerto: `node tools/servidor.js --port 9000`. Se detiene con Ctrl+C.

Abrir `index.html` como archivo no funciona: los módulos y los recursos necesitan el servidor. El sonido empieza con la primera tecla o clic.

## Controles

Teclas predeterminadas (se pueden cambiar en Opciones):

| Acción | Jugador 1 | Jugador 2 |
|---|---|---|
| Saltar | W | Flecha arriba o Num 8 |
| Agacharse | S | Flecha abajo o Num 5 |
| Izquierda | A | Flecha izquierda o Num 4 |
| Derecha | D | Flecha derecha o Num 6 |
| Golpe | F | K o Num 1 |
| Patada | G | L o Num 2 |
| Inicio / pausa | Enter | P o Enter del teclado numérico |

En los menús: moverse con las direcciones, confirmar con golpe, inicio o Enter, y volver con patada o Escape. En pelea, Escape o el Inicio de un jugador humano abren la pausa (Continuar, Opciones, Salir al menú).

### Ataques

- Golpe y patada de pie son ataques altos.
- Con agacharse pulsado, golpe y patada salen agachados y son ataques bajos.
- Golpe o patada en el aire: ataque aéreo (alto), uno por salto.

### Bloqueo

No hay tecla de bloqueo: se bloquea manteniendo la dirección contraria al rival.

| Ataque recibido | Cómo se bloquea |
|---|---|
| Alto | Atrás, de pie |
| Bajo | Abajo + atrás |
| Medio | Cualquiera de las dos |

No se puede bloquear en el aire ni mientras atacas. La postura de guardia solo aparece cuando hay un ataque o proyectil cerca; si no, "atrás" camina. Un golpe o patada normal bloqueado no hace daño; un especial bloqueado hace el 15 % de su daño, sin poder dejarte sin vida.

### Combos

Solo se encadena cuando el ataque anterior conecta (no si lo bloquean o falla), pulsando el siguiente mientras el ataque está activo o justo después:

- Un golpe (de pie o agachado) encadena en golpe, patada o especial.
- Una patada (de pie o agachada) solo encadena en especial.
- El mismo golpe se puede repetir una sola vez seguida; la cadena tiene como máximo 4 impactos.
- Ejemplo: golpe, golpe, patada.
- El daño del tercer impacto es el 80 % y el del cuarto el 70 %.

### Energía

La barra va de 0 a 100 y se conserva entre rounds. Se llena al pegar y al recibir golpes (también un poco al bloquear o ser bloqueado). Los especiales con costo la gastan y no cargan energía al pegar. Si no alcanza, sale el ataque normal.

## Especiales

Las flechas se leen respecto a hacia dónde mira tu luchador: → es adelante (hacia el rival) y ← es atrás. Pulsa las direcciones en orden y después el botón (G = golpe, P = patada). Se aceptan diagonales. Para `↓ ↓` hay que soltar abajo y volver a pulsarlo. Con un proyectil propio en vuelo no sale otro.

| Personaje | Especial | Secuencia | Energía |
|---|---|---|---|
| Brasa | Puño Ígneo | ↓ → G | 0 |
| Brasa | Remolino Ardiente | ↓ ← P | 50 |
| Tundra | Embestida Glaciar | ← → G | 0 |
| Tundra | Avalancha | ↓ ↓ G | 50 |
| Voltio | Patada Relámpago | ↓ → P | 0 |
| Voltio | Descarga Total | ↓ ← G | 50 |
| Marea | Ola Giratoria | ↓ → P | 0 |
| Marea | Resaca | ← ↓ → G | 40 |
| Granito | Puño Sísmico | ↓ ↓ G | 30 |
| Lince | Zarpazo | → ↓ → G | 0 |
| Lince | Salto Felino | ↓ → P | 40 |
| Ceiba | Raíz Barredora | ↓ ← P | 0 |
| Ceiba | Semilla Estallante | ↓ → G | 50 |
| Obsidiana (jefe) | Esquirla Negra | ↓ → G | 0 |
| Obsidiana (jefe) | Eclipse | ↓ ← G | 60 |

## Modos

- **Arcade** (1 jugador, con las teclas del jugador 1): eliges entre 7 personajes y subes una escalera de 7 peleas, los otros 6 y al final Obsidiana. Si pierdes o empatas puedes reintentar o volver al menú. Al vencer al jefe se muestra el final de tu personaje.
- **Versus** (2 jugadores en el mismo teclado): cada uno elige entre los 8 (Obsidiana incluida) y después se elige escenario: Mercado, Puerto, Templo o Azotea. Si ambos eligen el mismo, el jugador 2 usa colores alternos. Al terminar: revancha, cambiar personajes o menú.

Cada combate es al mejor de 3 rounds de 99 segundos. Si se acaba el tiempo gana quien conserve mayor porcentaje de vida; el doble KO o la igualdad dan el round a ambos, y un 2-2 es empate.

## Opciones

Desde el menú principal o desde la pausa:

- Volumen de música y de efectos, de 0 a 100 % en pasos de 10.
- Dificultad del Arcade: Fácil, Normal o Difícil (predeterminada: Normal). Se aplica desde la siguiente pelea.
- Controles de cada jugador: elige una acción y pulsa la nueva tecla (Escape cancela). No se admiten teclas repetidas, Escape, F1 a F12, Control, Alt ni Meta. La tecla nueva sustituye a todas las de esa acción.
- Restaurar predeterminados (ambos jugadores).

Volumen, dificultad y controles se guardan en el navegador (`localStorage`).

## Parámetros de URL

Se añaden a la dirección, por ejemplo `http://127.0.0.1:8080/?p1=voltio&p2=lince&ia=dificil`. Con cualquiera de `p1`, `p2`, `escenario`, `ia`, `ia1`, `cajas` o `pelea=1` se entra directo a una pelea, sin menús.

| Parámetro | Valores | Efecto |
|---|---|---|
| `pelea` | `1` | Pelea directa |
| `p1`, `p2` | `brasa`, `tundra`, `voltio`, `marea`, `granito`, `lince`, `ceiba`, `obsidiana` | Personajes (predeterminados: `brasa` y `tundra`) |
| `escenario` | `mercado`, `puerto`, `templo`, `azotea` | Escenario (predeterminado: `mercado`) |
| `ia` | `facil`, `normal`, `dificil` | La computadora controla al jugador 2 |
| `ia1` | `facil`, `normal`, `dificil` | La computadora controla al jugador 1; con `ia` pelean IA contra IA |
| `semilla` | entero distinto de 0 | Fija el azar |
| `dificultad` | `facil`, `normal`, `dificil` | Dificultad del Arcade mientras no se haya elegido otra en Opciones |
| `cajas` | `1` | Dibuja las cajas de golpe, de daño y de empuje |
| `prueba` | `1` | Modo de prueba: expone `window.__rudos` y mide niveles de audio y tiempos por cuadro |
| `arcade` | `1` a `7` | Solo con `prueba=1`: abre el Arcade en esa pelea, con el personaje de `p1` |

En una pelea directa, Inicio reinicia al terminar.

## Pruebas

Pruebas de lógica (solo Node):

```
node --test tests/*.test.js
```

Para las pruebas de navegador, crea el entorno dentro de la carpeta (no se instala nada en el Python del sistema ni se descargan navegadores). Si `.venv/` está dañado, bórralo y repite:

```
py -3.12 -m venv .venv
.venv/Scripts/python.exe -m pip install playwright==1.66.0
```

Cada prueba arranca su propio servidor. Todas las de navegador, o un solo archivo (por ejemplo `tests/browser/test_smoke.py`):

```
.venv/Scripts/python.exe -m unittest discover -s tests/browser -v
.venv/Scripts/python.exe -m unittest discover -s tests/browser -p "test_smoke.py" -v
```

Regresión completa (Node y navegador), que guarda la salida en `evidencia/regresion/vuelta-NNN.txt` sin sobrescribir las anteriores:

```
npm run regresion
```

Las pruebas de navegador regeneran capturas dentro de `evidencia/`.

## Documentación

- `docs/ARQUITECTURA.md`: cómo está construido.
- `docs/DECISIONES.md`: decisiones técnicas y sus motivos.
- `SPEC.md`, `PLAN.md`, `PROGRESO.md`, `BUGS.md`, `BITACORA.md`: especificación, plan y seguimiento.

## Licencias

Todos los gráficos, fondos, música y efectos se generan con los scripts de `tools/` y son CC0 1.0; el detalle por archivo está en `CREDITS.md`. El proyecto no declara una licencia para el código. Playwright se usa solo en las pruebas y no se distribuye con el juego.

## Limitaciones conocidas

- El audio se ha comprobado con mediciones (formato, niveles, qué suena y cuándo), pero ninguna persona lo ha escuchado.
- Solo teclado: no hay soporte para mando ni pantalla táctil, y por tanto no se puede jugar en un teléfono.
- Muchos teclados no registran bien varias teclas a la vez; con dos jugadores puede perderse alguna pulsación. No se ha probado con teclados físicos distintos.
- No hay juego en red.
- El avance del Arcade no se guarda: al salir al menú o recargar se empieza de nuevo.
- La IA en fácil y normal reacciona tarde a las patadas; solo en difícil su guardia responde de forma fiable.
- La medición automática de fps corre en Chrome controlado por Playwright; en otro equipo o navegador puede variar.
- Las pruebas y las instrucciones se han verificado solo en Windows.
- El fin de round por tiempo solo está probado en Node, no en el navegador.
- El cambio de dificultad a mitad de un Arcade (aplica desde la pelea siguiente) solo está probado en Node.
- En el combo golpe → patada agachada, si la patada se pulsa al final de la ventana quizá el rival pueda bloquearla; no se ha probado.
