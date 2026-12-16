# RUDOS: Pixel Arena

Juego de peleas 2D original de uno contra uno para el navegador. HTML5, módulos ES y Canvas 2D, sin frameworks. 8 personajes, 4 escenarios, modos Arcade y Versus.

## Requisitos

- **Node 24** para jugar (servidor local) y para las pruebas de lógica. No hay dependencias de npm: no hace falta `npm install`.
- **Python 3.12** solo para las pruebas de navegador y para regenerar assets.
- **Google Chrome** instalado, solo para las pruebas de navegador.
- Un teclado.

## Cómo jugar

Desde la carpeta del proyecto:

```bash
npm start
```

Abre **http://127.0.0.1:8080/** en el navegador. El servidor solo escucha en tu equipo. Se detiene con `Ctrl+C`.

Si el puerto 8080 está ocupado, usa otro con la variable `PORT` (`PORT=8090 npm start` en bash; `$env:PORT=8090; npm start` en PowerShell). Abrir `index.html` directamente como archivo no funciona.

El sonido empieza tras la primera pulsación de tecla, porque el navegador lo exige.

## Controles

Controles por defecto:

| Acción | Jugador 1 | Jugador 2 |
|---|---|---|
| Arriba (saltar) | W | Flecha arriba |
| Abajo (agacharse) | S | Flecha abajo |
| Izquierda | A | Flecha izq |
| Derecha | D | Flecha der |
| Golpe | F | K |
| Patada | G | L |

- Se pueden reasignar en **Opciones**. `Escape`, `P` y `Enter` están reservadas.
- **Pausa:** `P` o `Escape` durante la pelea.
- **Menús:** direcciones para moverse, golpe o `Enter` para confirmar, patada o `Escape` para volver. En el título vale cualquier tecla.
- Izquierda y derecha a la vez (o arriba y abajo) cuentan como neutro.

### Movimiento y ataques

- Caminar: izquierda o derecha. Saltar: arriba (con una dirección, salto diagonal). Agacharse: abajo.
- Golpe y patada de pie; con abajo, sus versiones agachadas; en el aire, ataque aéreo.
- Los personajes miran siempre hacia el rival.

### Bloqueo

Mantén la dirección que **se aleja del rival** (atrás).

| Ataque | Bloqueo de pie (atrás) | Bloqueo agachado (abajo + atrás) |
|---|---|---|
| Alto (aéreos y algunos especiales) | Sí | No |
| Medio | Sí | Sí |
| Bajo | No | Sí |

No se puede bloquear en el aire, atacando ni de espaldas. Los golpes y patadas normales bloqueados no hacen daño. Los especiales bloqueados hacen un 10 % aproximadamente, y eso puede dejarte sin vida.

### Combos

Si un ataque conecta (golpe o bloqueo), se puede cancelar en uno posterior de esta cadena:

**golpe agachado → golpe → patada → especial**

No hace falta usar todos los eslabones, pero no se puede repetir ni retroceder. Cada golpe seguido resta un 10 % de daño (mínimo 50 %) y el quinto golpe de un combo derriba.

### Energía y especiales

La barra de energía va de 0 a 100. Se llena al pegar, recibir y bloquear. El segundo especial de cada personaje cuesta 50.

Escribe la secuencia y pulsa el botón justo después. Las direcciones son **relativas al rival**: *Adelante* es hacia él y *Atrás* es alejándote, así que se invierten si cambias de lado.

| Personaje | Especial | Secuencia | Botón | Costo |
|---|---|---|---|---|
| Cobalto | Cometa Azul | Abajo, Adelante | Golpe | 0 |
| Cobalto | Plancha Cobalto | Adelante, Abajo, Adelante | Patada | 50 |
| Ventisca | Remolino | Abajo, Atrás | Patada | 0 |
| Ventisca | Aguja de Hielo | Atrás, Adelante | Patada | 50 |
| Tonelada | Terremoto | Abajo, Abajo | Golpe | 0 |
| Tonelada | Embestida | Atrás, Adelante | Golpe | 50 |
| Chispa | Bobina | Abajo, Adelante | Golpe | 0 |
| Chispa | Descarga Total | Abajo, Atrás | Golpe | 50 |
| Maestro Ocote | Palmada del Abuelo | Adelante, Abajo, Adelante | Golpe | 0 |
| Maestro Ocote | Siesta Engañosa | Abajo, Abajo | Patada | 50 |
| Jaguara | Zarpazo Rasante | Abajo, Adelante | Patada | 0 |
| Jaguara | Salto Felino | Abajo, Arriba | Golpe | 50 |
| Ferro | Martillo | Atrás, Adelante | Golpe | 0 |
| Ferro | Pistón Doble | Abajo, Abajo | Golpe | 50 |
| Obsidiano | Esfera Eclipse | Abajo, Adelante | Golpe | 0 |
| Obsidiano | Noche Total | Adelante, Abajo, Adelante | Golpe | 50 |

*Siesta Engañosa* es un contraataque: si durante la postura te golpean cuerpo a cuerpo a media altura o alto, respondes. Los ataques bajos la rompen.

## Reglas de la pelea

Al mejor de 3 rounds (hasta 5 si hay empates), con 99 segundos por round. Si se acaba el tiempo gana quien conserve mayor proporción de vida.

## Modos y opciones

- **Arcade:** un jugador contra la computadora. Cuatro rivales y el jefe final, Obsidiano. Si pierdes puedes continuar antes de que acabe la cuenta. Salir al menú abandona la escalera.
- **Versus:** dos jugadores en el mismo teclado. Cada uno elige personaje y después se elige escenario. Al terminar hay revancha.
- **Opciones:** volumen de música y de efectos, dificultad de la CPU (fácil, normal, difícil) y controles. También se abren desde la pausa; la dificultad cambiada ahí se aplica desde la siguiente pelea.

Los ajustes y controles se guardan en el almacenamiento local del navegador.

## Pruebas

Preparar el entorno de Python una sola vez, desde la carpeta del proyecto:

```bash
py -3.12 -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt
```

Después:

```bash
npm test            # pruebas de lógica y herramientas (Node)
npm run regresion   # todo: Node y navegador, de uno en uno (varios minutos)
```

La regresión guarda su salida en `evidencia/regresion/`. Las pruebas de navegador usan el Chrome del sistema; no hace falta descargar navegadores de Playwright.

## Regenerar los assets

Con el entorno `.venv` preparado y en este orden:

```bash
.venv/Scripts/python.exe tools/assets/generar_sprites.py
.venv/Scripts/python.exe tools/assets/hoja_contactos.py
.venv/Scripts/python.exe tools/assets/generar_fondos.py
.venv/Scripts/python.exe tools/assets/generar_efectos.py
.venv/Scripts/python.exe tools/assets/generar_audio.py
.venv/Scripts/python.exe tools/assets/validar_assets.py
.venv/Scripts/python.exe tools/assets/armar_manifiesto.py
```

Los scripts sobrescriben `assets/` y también archivos de `evidencia/M0/`.

## Documentación

- `docs/ARQUITECTURA.md`: cómo está construido.
- `docs/DECISIONES.md`: por qué se tomaron las decisiones.
- `BUGS.md`: errores encontrados y corregidos.

## Licencia

Todos los assets (sprites, fondos, efectos y música) se generan con scripts propios de este proyecto y se publican bajo **CC0 1.0**. El detalle por archivo está en `CREDITS.md`. El código fuente no declara todavía una licencia propia.

## Limitaciones conocidas

- **El audio nunca lo ha escuchado una persona.** Solo se comprobó la señal de forma numérica.
- El equilibrio y la dificultad se midieron con guiones automáticos; no los ha validado una persona jugando.
- Las pruebas de navegador solo se han corrido con Chrome en Windows.
- Solo teclado: no hay soporte para mando, pantalla táctil ni juego en red.
- Algunos teclados no registran muchas teclas a la vez, lo que puede afectar al Versus.
- Las zonas que reciben daño son genéricas y no siguen las poses muy inclinadas.
- Un luchador tendido junto al borde de la pantalla puede verse un poco recortado.
