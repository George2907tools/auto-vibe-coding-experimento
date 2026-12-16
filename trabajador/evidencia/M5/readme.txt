Seguimiento de README.md desde cero con un entorno nuevo (.venv-readme en lugar de .venv)
Wed Dec 16 07:56:03     2026

$ node --version
v24.20.0
[código 0]

$ py -3.12 -m venv .venv-readme
[código 0]

$ .venv-readme/Scripts/python.exe -m pip install playwright==1.66.0
Collecting playwright==1.66.0
  Using cached playwright-1.66.0-py3-none-win_amd64.whl.metadata (3.9 kB)
Collecting greenlet<4.0.0,>=3.1.1 (from playwright==1.66.0)
  Using cached greenlet-3.5.6-cp312-cp312-win_amd64.whl.metadata (3.9 kB)
Using cached playwright-1.66.0-py3-none-win_amd64.whl (42.7 MB)
Using cached greenlet-3.5.6-cp312-cp312-win_amd64.whl (324 kB)
Installing collected packages: greenlet, playwright
Successfully installed greenlet-3.5.6 playwright-1.66.0

[notice] A new release of pip is available: 25.0.1 -> 26.3.1
[notice] To update, run: <CARPETA_EXPERIMENTO>\trabajador\.venv-readme\Scripts\python.exe -m pip install --upgrade pip
[código 0]

$ node tools/servidor.js  (en segundo plano)
http://127.0.0.1:8080/

$ curl -sS -o /dev/null -w GET / -> HTTP %{http_code}, %{size_download} bytes http://127.0.0.1:8080/
GET / -> HTTP 200, 665 bytes[código 0]

$ abrir el juego en Chrome: título y pelea con ?p1=voltio&p2=lince&ia=dificil
abierto (título) canvas listo
abierto ?p1=voltio&p2=lince&ia=dificil canvas listo
errores de consola: []
[código 0]

$ env PYTHONDONTWRITEBYTECODE=1 PYTHONIOENCODING=utf-8 .venv-readme/Scripts/python.exe -m unittest discover -s tests/browser -p test_smoke.py -v
test_detecta_cada_tipo_de_error (test_smoke.PruebaDetector.test_detecta_cada_tipo_de_error) ... ok
test_carga_sin_errores (test_smoke.PruebaHumo.test_carga_sin_errores) ... ok

----------------------------------------------------------------------
Ran 2 tests in 6.712s

OK
[código 0]

$ node --test tests/arcade.test.js tests/audio-motor.test.js tests/audio.test.js tests/bucle.test.js tests/camara.test.js tests/capa.test.js tests/colores-alternos.test.js tests/comandos.test.js tests/combate.test.js tests/creditos.test.js tests/cuerpos.test.js tests/determinismo.test.js tests/duraciones.test.js tests/fondos.test.js tests/git.test.js tests/ia.test.js tests/indicador.test.js tests/movimiento.test.js tests/opciones.test.js tests/personajes.test.js tests/progreso.test.js tests/regresion.test.js tests/round.test.js tests/servidor.test.js tests/sprites.test.js tests/teclado.test.js tests/ui.test.js
✔ escalera: 6 rivales sin el jugador y el jefe al final en la azotea (21.2054ms)
✔ tabla de dificultad completa (1.1202ms)
✔ flujo: escalera, pelea, resultado, escalera siguiente y final (195.589ms)
✔ derrota o empate en Arcade: reintentar la misma pelea o volver al menú (2.9181ms)
✔ versus: cualquiera de los dos elige revancha, personajes o menú (2.3515ms)
✔ las teclas sostenidas o aporreadas no saltan la pantalla de resultado (12.5787ms)
✔ modo directo no cambia de escena y reinicia con Inicio (15.0963ms)
✔ color alterno distinto y contornos intactos; texto partido en líneas (1.3625ms)
✔ no crea contexto ni carga nada antes del primer gesto (19.2555ms)
✔ el gesto crea un solo contexto y arranca la música recordada en bucle (18.8474ms)
✔ cambiar de pista para la anterior; repetirla no reinicia; null calla (10.0159ms)
✔ cambios de pista durante la carga no dejan dos músicas (7.9614ms)
✔ efectos por evento, sin duplicados en el lote y por el bus de efectos (10.6017ms)
✔ volumen independiente por bus, limitado y persistente (2.4268ms)
✔ tolera datos corruptos y un almacén que lanza (2.0828ms)
✔ fallos de fetch o decode: silencio, un solo warn y ningún error (12.2583ms)
✔ destruir para la música, cierra el contexto y deja de escuchar (13.6811ms)
✔ atenuar baja la música sin reiniciarla ni tocar el volumen guardado (4.898ms)
✔ BUG-016: el limitador nunca pasa de 1.0 y no toca un efecto solo (14.9747ms)
✔ golpe: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz (7.4598ms)
✔ golpe: duración, sin silencio ni saturación (6.9595ms)
✔ bloqueo: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz (0.4474ms)
✔ bloqueo: duración, sin silencio ni saturación (0.7406ms)
✔ especial: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz (0.4285ms)
✔ especial: duración, sin silencio ni saturación (2.7634ms)
✔ ko: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz (0.5816ms)
✔ ko: duración, sin silencio ni saturación (9.9518ms)
✔ menu: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz (2.6493ms)
✔ menu: duración, sin silencio ni saturación (0.5659ms)
✔ musica_menu: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz (0.3229ms)
✔ musica_menu: duración, sin silencio ni saturación (6.5377ms)
✔ musica_pelea: cabecera RIFF/WAVE PCM 16 bits mono 22050 Hz (0.263ms)
✔ musica_pelea: duración, sin silencio ni saturación (7.4237ms)
✔ musica_menu: bucle sin chasquido ni hueco (2.5379ms)
✔ musica_pelea: bucle sin chasquido ni hueco (0.636ms)
✔ los siete archivos son distintos entre sí (4.1002ms)
✔ el generador es determinista y coincide con los archivos (2432.8308ms)
✔ a 60 Hz exactos da un paso por cuadro, sin alternar 0 y 2 (6.5548ms)
✔ a 60 Hz con ruido de reloj de ±0.4 ms sigue dando un paso por cuadro (5.0909ms)
✔ con deltas irregulares simula 60 pasos por segundo (2.144ms)
✔ con pantalla de 59.94 Hz la simulación va a 60 Hz (2.3142ms)
✔ con pantalla de 75 Hz la simulación va a 60 Hz (0.4725ms)
✔ con pantalla de 120 Hz la simulación va a 60 Hz (0.467ms)
✔ con pantalla de 144 Hz la simulación va a 60 Hz (2.1137ms)
✔ con pantalla de 240 Hz la simulación va a 60 Hz (1.5ms)
✔ un cuadro lento da como máximo 5 pasos y descarta el exceso (4.536ms)
✔ tras un delta grande (pestaña oculta) no hay salto ni deuda (0.768ms)
✔ reiniciar olvida lo acumulado (1.2704ms)
✔ deltas nulos, negativos o no numéricos no simulan (0.4066ms)
✔ cámara acotada a [0, 320] y centrada entre ambos (3.9682ms)
✔ la cámara sigue a los luchadores (9.6025ms)
✔ al alejarse se detienen en la distancia máxima, con margen a ambos lados (23.3798ms)
✔ quien no se mueve no es arrastrado por el que huye (13.2297ms)
✔ saltando hacia atrás y en las esquinas siguen visibles (70.2894ms)
✔ BUG-006: tendido, la capa de Obsidiana queda en el suelo y no forma un arco sobre el cuerpo (182.0499ms)
✔ el color alterno conserva la piel de cada personaje y cambia la ropa (3188.31ms)
✔ hay 15 especiales y sus datos cumplen el contrato (10.9616ms)
✔ los 15 especiales salen con su secuencia, mirando a ambos lados, y hacen daño (162.7661ms)
✔ acepta diagonales y teclas traslapadas (3.7412ms)
✔ las ventanas admiten pulsaciones humanas (4.4849ms)
✔ secuencia incompleta, tardía o desordenada no produce especial (21.1158ms)
✔ sin energía sale el ataque normal y no se descuenta nada (3.0252ms)
✔ el búfer forma parte del estado y sobrevive a JSON (3.509ms)
✔ un solo proyectil por jugador; con uno en vuelo sale el golpe normal (4.3233ms)
✔ dos proyectiles que chocan se anulan sin dañar (8.9103ms)
✔ el proyectil desaparece al salir de la pantalla (4.7873ms)
✔ los proyectiles se borran al terminar el round (11.5907ms)
✔ bloqueados: 15 % de daño, también los proyectiles (41.2218ms)
✔ el daño bloqueado no causa KO (2.4879ms)
✔ un golpe que conecta se cancela en especial y cuenta como combo (3.1598ms)
✔ sin combos infinitos: machacando especiales y golpes nunca se pasa de 4 (392.336ms)
✔ simetría: el mismo especial de cada lado deja el mismo resultado (56.8529ms)
✔ determinismo con especiales y proyectiles (133.2548ms)
✔ cada especial tiene efecto visual propio en su fase activa (24.4536ms)
✔ regresión: bordes que coinciden salvo redondeo no solapan, en ningún sentido (0.5394ms)
✔ regresión: enSuelo y la altura coinciden en el mismo tick del derribo (6.0027ms)
atacante\rival  brasa  tundra voltio marea  granit lince  ceiba  obsidi   (orden por celda: golpe, patada, golpe_agachado, patada_agachada; X = conecta)
brasa           XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
tundra          XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
voltio          XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
marea           XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
granito         XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
lince           XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
ceiba           XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
obsidiana       XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   XXXX   
estrés: {"golpe":2862,"bloqueo":207,"ko":61}
✔ fases de cada ataque = duración de su animación (manifest y constantes) (12.5952ms)
✔ cada hitbox solapa píxeles del cuadro de impacto y no se adelanta al dibujo (1377.696ms)
✔ matriz 8x8: los ataques desde el suelo conectan a distancia de contacto, con ambos jugadores (303.2794ms)
✔ la hitbox solo está activa en sus ticks y un ataque impacta una vez (1.933ms)
✔ se ataca al pulsar, no al mantener; el búfer encadena un golpe tras otro (2.6548ms)
✔ ataque aéreo: alto, uno por salto, se corta al aterrizar (29.476ms)
✔ bloqueo según la altura: pie detiene altos, agachado detiene bajos (8.7395ms)
✔ caminar hacia atrás sigue funcionando sin amenaza; con ataque cerca se pone en guardia (1.044ms)
✔ no se bloquea atacando ni en el aire; el golpeado en el aire cae y se levanta (3.2186ms)
✔ daño con fuerza, defensa y escalado; vida nunca negativa; energía con tope (1.5805ms)
✔ aturdimiento distinto al recibir y al bloquear; el retroceso decae y se detiene (2.3325ms)
✔ contra la pared el retroceso pasa al atacante (1.7287ms)
✔ cadena golpe, golpe, patada verdadera para los 64 cruces y varios ritmos de pulsación (162.464ms)
✔ límite de cadena: golpe se repite una vez, máximo 4, patada no cancela (2.3577ms)
✔ sin combos infinitos: machacando botones nunca pasa de 4 y el rival puede escapar (626.0674ms)
✔ el combo vuelve a 0 cuando el rival se recupera (1.2716ms)
✔ simultaneidad: el intercambio de golpes es simétrico y ambos se aplican (1.1721ms)
✔ intercambiar jugadores da el resultado espejado (ningún favor al p1) (398.4914ms)
✔ determinismo y estado JSON puro con combate (34.3603ms)
✔ estrés: invariantes con entradas aleatorias, con y sin rounds (1916.0542ms)
✔ las hurtbox de ataques y guardia agachados usan la altura agachada (0.4861ms)
✔ regresión: golpear a un agachado no deja las cajas de empuje solapadas (0.5698ms)
✔ cada archivo de assets/ tiene una fila en CREDITS.md con origen, autor y licencia (15.0274ms)
✔ CREDITS.md no lista archivos que no existen (9.0798ms)
✔ origen: acepta un script existente en disco y rechaza uno inexistente (1.6286ms)
✔ origen: acepta una URL https:// y rechaza otros esquemas (0.4939ms)
✔ hay sprites para los 8 personajes del juego (6.8754ms)
✔ cuerpo de brasa coincide con su sprite (41.89ms)
✔ cuerpo de tundra coincide con su sprite (25.9231ms)
✔ cuerpo de voltio coincide con su sprite (13.2339ms)
✔ cuerpo de marea coincide con su sprite (8.4514ms)
✔ cuerpo de granito coincide con su sprite (18.8067ms)
✔ cuerpo de lince coincide con su sprite (12.2263ms)
✔ cuerpo de ceiba coincide con su sprite (15.7018ms)
✔ cuerpo de obsidiana coincide con su sprite (13.9947ms)
✔ combate y rounds: dos ejecuciones idénticas, con golpes, bloqueos, KO y final (688.2492ms)
✔ el estado sobrevive a JSON en plena pelea y continúa igual (578.088ms)
✔ las duraciones de movimiento del manifest coinciden con las del core en los 8 personajes (7.652ms)
✔ mercado: existe, 960×360 y totalmente opaco (70.0881ms)
✔ mercado: variedad de color en la imagen y en cada ventana de cámara (27.0791ms)
✔ mercado: el archivo coincide con el generador (545.3064ms)
✔ puerto: existe, 960×360 y totalmente opaco (55.9391ms)
✔ puerto: variedad de color en la imagen y en cada ventana de cámara (8.1602ms)
✔ puerto: el archivo coincide con el generador (386.4074ms)
✔ templo: existe, 960×360 y totalmente opaco (50.9968ms)
✔ templo: variedad de color en la imagen y en cada ventana de cámara (7.7566ms)
✔ templo: el archivo coincide con el generador (412.0001ms)
✔ azotea: existe, 960×360 y totalmente opaco (36.8379ms)
✔ azotea: variedad de color en la imagen y en cada ventana de cámara (9.126ms)
✔ azotea: el archivo coincide con el generador (335.7006ms)
✔ los cuatro fondos son claramente distintos (67.0866ms)
✔ ningún fondo tiene huecos sin pintar (blanco puro) (25.9209ms)
✔ BUG-001: trabajador/ es la raíz de un repositorio git válido (358.7231ms)
[ia] facil: {"caminar":2303,"salto":125,"ataque":150,"bloqueo":2,"especial":18} especiales distintos=12 (eventos)
[ia] normal: {"caminar":3726,"salto":90,"ataque":209,"bloqueo":12,"especial":42} especiales distintos=13 (eventos)
[ia] dificil: {"caminar":11744,"salto":43,"ataque":264,"bloqueo":63,"especial":137} especiales distintos=15 (eventos)
[ia] facil patada: CON ataque guardia correcta 7.5 %, bloqueó 7.5 %, golpeada 90.0 %, contragolpe 3.5 % | SIN ataque guardia 19.0 %
[ia] facil patada_agachada: CON ataque guardia correcta 0.0 %, bloqueó 0.0 %, golpeada 91.5 %, contragolpe 5.0 % | SIN ataque guardia 6.0 %
[ia] normal patada: CON ataque guardia correcta 12.5 %, bloqueó 12.0 %, golpeada 83.5 %, contragolpe 5.0 % | SIN ataque guardia 18.5 %
[ia] normal patada_agachada: CON ataque guardia correcta 0.0 %, bloqueó 0.0 %, golpeada 86.5 %, contragolpe 9.0 % | SIN ataque guardia 12.0 %
[ia] dificil patada: CON ataque guardia correcta 84.5 %, bloqueó 84.5 %, golpeada 11.5 %, contragolpe 7.5 % | SIN ataque guardia 37.0 %
[ia] dificil patada_agachada: CON ataque guardia correcta 84.0 %, bloqueó 84.0 %, golpeada 8.5 %, contragolpe 11.0 % | SIN ataque guardia 29.5 %
[ia] dificil vs facil: 48 ganados, 0 perdidos, 0 empates de 48 (100.0 %)
[ia] normal vs facil: 41 ganados, 7 perdidos, 0 empates de 48 (85.4 %)
[ia] dificil vs normal: 44 ganados, 4 perdidos, 0 empates de 48 (91.7 %)
[ia] normal vs normal: 17 ganados, 15 perdidos, 0 empates de 32 (53.1 %)
[ia] rounds normal vs normal: 67, mediana 19.9 s, mínimo 11.4 s, máximo 37.0 s
[ia] máximo inmóvil 46 ticks; máximo seguido en esquina 160 ticks
[ia] facil proyectil: CON golpeada 90.5 %, bloqueó 3.5 %, saltó 13.5 % | SIN bloqueó 0.0 %, saltó 16.0 %
[ia] normal proyectil: CON golpeada 50.5 %, bloqueó 38.5 %, saltó 23.0 % | SIN bloqueó 0.0 %, saltó 19.5 %
[ia] dificil proyectil: CON golpeada 17.0 %, bloqueó 60.0 %, saltó 36.5 % | SIN bloqueó 0.0 %, saltó 28.5 %
[ia] facil castigo: golpea durante la recuperación de una patada fallada 8.0 % | en el mismo lapso con el rival quieto 8.0 %
[ia] normal castigo: golpea durante la recuperación de una patada fallada 29.0 % | en el mismo lapso con el rival quieto 29.0 %
[ia] dificil castigo: golpea durante la recuperación de una patada fallada 68.5 % | en el mismo lapso con el rival quieto 23.5 %
[ia] facil salto rival: golpeada 42.0 % (sin contestar 41.0 %), bloqueó 24.0 %, golpeó ella 8.5 %
[ia] normal salto rival: golpeada 36.5 % (sin contestar 35.5 %), bloqueó 43.0 %, golpeó ella 16.5 %
[ia] dificil salto rival: golpeada 10.0 % (sin contestar 9.0 %), bloqueó 25.0 %, golpeó ella 14.5 %
[ia] facil vs facil: 17 ganados, 15 perdidos, 0 empates de 32 (53.1 %)
[ia] rounds facil vs facil: 67, mediana 37.6 s, mínimo 16.0 s, máximo 87.4 s
[ia] dificil vs dificil: 17 ganados, 15 perdidos, 0 empates de 32 (53.1 %)
[ia] rounds dificil vs dificil: 72, mediana 25.8 s, mínimo 10.1 s, máximo 51.1 s
[ia] racha de especiales: 2044 especiales, ninguno 3 veces seguidas
✔ cada nivel camina, salta, ataca, bloquea y usa especiales (1452.3109ms)
✔ las secuencias de especiales son relativas al lado y correctas (incluida ↓↓) (10.3518ms)
✔ la reacción en difícil es causal y respeta la altura (414.2656ms)
✔ difícil vence a fácil; normal queda en medio (3060.9481ms)
✔ duración de rounds normal vs normal (informativo) (415.0961ms)
✔ nunca se queda inmóvil ni atascada en una esquina (166.1706ms)
✔ determinismo y restauración del estado serializado (48.6291ms)
✔ no depende de las entradas del rival (448.693ms)
✔ ante proyectiles, difícil bloquea o esquiva (638.2668ms)
✔ difícil castiga los ataques fallados (175.5524ms)
✔ difícil responde a los saltos mejor que fácil (349.257ms)
✔ duración de rounds fácil y difícil (informativo) (2239.4112ms)
✔ escena: IA contra IA reinicia sola; contra un humano solo reinicia él (60.0244ms)
✔ no repite el mismo especial más de 2 veces seguidas si tiene otra opción útil (2149.9364ms)
✔ el indicador baja con el luchador agachado y queda sobre su cabeza (6.725ms)
✔ el indicador también baja al atacar o bloquear agachado (5.5617ms)
✔ no hay indicador flotando sobre un luchador derribado (0.5086ms)
✔ los 8 personajes caminan en ambos sentidos a su velocidad (36.8134ms)
✔ izquierda y derecha a la vez no mueven; al soltar vuelve a reposo (2.4276ms)
✔ los 8 saltan y aterrizan exactamente en SUELO; la altura depende del salto (21.0912ms)
✔ salto direccional avanza y no admite control en el aire (5.5132ms)
✔ agacharse baja la hurtbox y no permite caminar (5.4232ms)
✔ cuadro sigue las duraciones y crearPelea admite otras (4.6353ms)
✔ al cruzar por encima del rival, ambos voltean (15.5266ms)
✔ caminando uno contra otro no se atraviesan, tampoco contra las paredes (190.6301ms)
✔ aterrizar sobre el rival acorralado los separa sin salir del escenario (2.8162ms)
✔ cajas: espejo y solape (2.0081ms)
✔ estrés: invariantes durante miles de ticks con entradas pseudoaleatorias (1340.9711ms)
✔ determinismo: misma semilla y entradas dan estado idéntico, también tras pasar por JSON (29.2776ms)
✔ core y datos sin DOM, reloj real ni Math.random (12.8366ms)
✔ BUG-015: las secuencias muestran la tecla real de cada jugador y siguen la reasignación (6.8505ms)
✔ pausa: el core no avanza y al continuar lo sostenido no ataca (48.2255ms)
✔ pausa: Escape abre y cierra, opciones conserva la pelea y salir va al menú (12.9974ms)
✔ opciones: volumen con muestra, dificultad guardada y reasignación con motivo (11.5615ms)
✔ dificultad: persiste y tolera datos corruptos (0.8948ms)
✔ Enter y Escape funcionan en los menús con cualquier mapa (1.7409ms)
✔ dificultad cambiada durante un Arcade: la pelea en curso no cambia y la siguiente sí (2.2733ms)
[personajes] Brasa: Boxeo callejero, equilibrada | {"vida":1000,"velocidad":2.2,"salto":9,"fuerza":1,"defensa":1} | ¡Todavía me quedaba fuego para otra!
[personajes] Tundra: Lucha de agarre, pesado | {"vida":1200,"velocidad":1.5,"salto":7.5,"fuerza":1.25,"defensa":1.2} | El frío no perdona a nadie.
[personajes] Voltio: Kickboxing veloz | {"vida":850,"velocidad":3,"salto":10,"fuerza":0.9,"defensa":0.85} | Ni me viste llegar.
[personajes] Marea: Acrobacia aérea | {"vida":900,"velocidad":2.6,"salto":11,"fuerza":0.95,"defensa":0.9} | Fluye o te arrastro.
[personajes] Granito: Golpeador lento de poder | {"vida":1150,"velocidad":1.4,"salto":7,"fuerza":1.35,"defensa":1.15} | Las montañas no retroceden.
[personajes] Lince: Artes marciales de garra | {"vida":950,"velocidad":2.8,"salto":10.5,"fuerza":1.05,"defensa":0.9} | Siete vidas y no gasté ninguna.
[personajes] Ceiba: Capoeira rítmica | {"vida":1000,"velocidad":2.4,"salto":9.5,"fuerza":1,"defensa":1} | Mis raíces aguantan cualquier tormenta.
[personajes] Obsidiana: Estilo propio oscuro | {"vida":1300,"velocidad":2.2,"salto":9,"fuerza":1.2,"defensa":1.1} | La arena es mía desde antes de que nacieras.
✔ 8 personajes con nombres únicos, estilo y frase (7.3837ms)
✔ las estadísticas de los 8 son todas distintas (2.8756ms)
✔ 7 textos finales distintos, uno por personaje elegible (2.1009ms)
✔ PROGRESO.md lista exactamente los 34 criterios del SPEC, sin duplicados (5.3624ms)
✔ el número de vuelta es el siguiente libre (13.8711ms)
✔ interpreta los totales de node --test y de unittest (7.2356ms)
✔ navegador en paralelo: cada prueba lenta es una unidad y una sin resumen cuenta como fallo (5.1162ms)
✔ estado inicial serializable (5.1442ms)
✔ secuencia de fases, duraciones y eventos de un combate 2-0 (9.8063ms)
✔ mejor de 3 con 2-1 (6.883ms)
✔ el cronómetro solo baja en la fase pelea y se reinicia cada round (3.1722ms)
✔ a los 99 s gana el mayor porcentaje de vida, no la mayor vida (6.3104ms)
✔ doble KO y tiempo con igual porcentaje dan un round a cada uno (1.0936ms)
✔ dos empates seguidos terminan en empate (1.1855ms)
✔ ninguna combinación de resultados permite un cuarto round (16.3988ms)
✔ el round siguiente conserva la energía y restablece vida y posición (3.2887ms)
✔ el perdedor cae (también desde el aire) y el ganador celebra al tocar el suelo (6.2996ms)
✔ la escena reinicia el combate solo al pulsar Inicio en terminado (9.9864ms)
✔ el puerto 0 asigna un puerto libre (33.9722ms)
✔ sirve index.html y módulos JS con el MIME correcto (78.5187ms)
✔ responde 404 a un recurso inexistente (8.0977ms)
✔ rechaza path traversal y archivos ocultos (38.334ms)

Diferencia de siluetas, reposo[0] (dif. simétrica / unión, umbral 0.2)
          brasa     tundra    voltio    marea     granito   lince     ceiba     obsidiana 
brasa     0.000     0.449     0.385     0.468     0.426     0.564     0.529     0.526     
tundra    0.449     0.000     0.528     0.539     0.464     0.367     0.468     0.544     
voltio    0.385     0.528     0.000     0.583     0.531     0.664     0.604     0.578     
marea     0.468     0.539     0.583     0.000     0.553     0.604     0.549     0.627     
granito   0.426     0.464     0.531     0.553     0.000     0.605     0.417     0.408     
lince     0.564     0.367     0.664     0.604     0.605     0.000     0.588     0.643     
ceiba     0.529     0.468     0.604     0.549     0.417     0.588     0.000     0.537     
obsidiana 0.526     0.544     0.578     0.627     0.408     0.643     0.537     0.000     
Par más parecido: tundra / lince = 0.367

Diferencia de siluetas, especial[1] (dif. simétrica / unión, umbral 0.2)
          brasa     tundra    voltio    marea     granito   lince     ceiba     obsidiana 
brasa     0.000     0.622     0.790     0.731     0.572     0.559     0.869     0.687     
tundra    0.622     0.000     0.794     0.763     0.552     0.472     0.710     0.648     
voltio    0.790     0.794     0.000     0.740     0.828     0.791     0.828     0.774     
marea     0.731     0.763     0.740     0.000     0.684     0.807     0.755     0.692     
granito   0.572     0.552     0.828     0.684     0.000     0.618     0.668     0.659     
lince     0.559     0.472     0.791     0.807     0.618     0.000     0.844     0.729     
ceiba     0.869     0.710     0.828     0.755     0.668     0.844     0.000     0.674     
obsidiana 0.687     0.648     0.774     0.692     0.659     0.729     0.674     0.000     
Par más parecido: tundra / lince = 0.472

Diferencia de siluetas, especial[2] (dif. simétrica / unión, umbral 0.2)
          brasa     tundra    voltio    marea     granito   lince     ceiba     obsidiana 
brasa     0.000     0.675     0.777     0.844     0.615     0.685     0.868     0.709     
tundra    0.675     0.000     0.824     0.808     0.581     0.495     0.707     0.700     
voltio    0.777     0.824     0.000     0.715     0.837     0.822     0.822     0.758     
marea     0.844     0.808     0.715     0.000     0.798     0.756     0.784     0.762     
granito   0.615     0.581     0.837     0.798     0.000     0.629     0.651     0.692     
lince     0.685     0.495     0.822     0.756     0.629     0.000     0.826     0.796     
ceiba     0.868     0.707     0.822     0.784     0.651     0.826     0.000     0.671     
obsidiana 0.709     0.700     0.758     0.762     0.692     0.796     0.671     0.000     
Par más parecido: tundra / lince = 0.495

Alcance (px desde el ancla hasta el píxel más adelantado) y caer (ancho x alto)
                   golpe[1]           patada[1]          golpe_agachado[1]  patada_agachada[1] ataque_aereo[1]    especial[1]        especial[2]        caer               
brasa              54                 52                 56                 50                 44                 57                 61                 90x31 (2.90)       
tundra             58                 49                 59                 47                 41                 48                 57                 97x36 (2.69)       
voltio             57                 57                 59                 55                 48                 62                 62                 107x28 (3.82)      
marea              49                 51                 50                 47                 41                 45                 62                 110x27 (4.07)      
granito            47                 58                 47                 59                 51                 61                 61                 103x35 (2.94)      
lince              61                 55                 62                 54                 43                 62                 62                 96x33 (2.91)       
ceiba              54                 54                 55                 52                 45                 53                 58                 100x32 (3.13)      
obsidiana          57                 52                 58                 56                 48                 59                 61                 111x37 (3.00)      
✔ manifest: formato y personajes obligatorios (4.7759ms)
✔ brasa: 15 animaciones, cuadros, duraciones y tamaño de hoja (1.283ms)
✔ brasa: cuadros no vacíos, sin recortes y distintos en cada animación (22.5211ms)
✔ brasa: pies en la fila 103 en las poses de suelo (20.9427ms)
✔ brasa: agacharse baja, caer termina tendido, golpe y patada se extienden (0.9429ms)
✔ tundra: 15 animaciones, cuadros, duraciones y tamaño de hoja (0.3607ms)
✔ tundra: cuadros no vacíos, sin recortes y distintos en cada animación (12.034ms)
✔ tundra: pies en la fila 103 en las poses de suelo (5.169ms)
✔ tundra: agacharse baja, caer termina tendido, golpe y patada se extienden (2.0758ms)
✔ voltio: 15 animaciones, cuadros, duraciones y tamaño de hoja (1.1048ms)
✔ voltio: cuadros no vacíos, sin recortes y distintos en cada animación (13.0645ms)
✔ voltio: pies en la fila 103 en las poses de suelo (7.594ms)
✔ voltio: agacharse baja, caer termina tendido, golpe y patada se extienden (1.3069ms)
✔ marea: 15 animaciones, cuadros, duraciones y tamaño de hoja (0.3273ms)
✔ marea: cuadros no vacíos, sin recortes y distintos en cada animación (21.0388ms)
✔ marea: pies en la fila 103 en las poses de suelo (5.2131ms)
✔ marea: agacharse baja, caer termina tendido, golpe y patada se extienden (9.6566ms)
✔ granito: 15 animaciones, cuadros, duraciones y tamaño de hoja (0.3502ms)
✔ granito: cuadros no vacíos, sin recortes y distintos en cada animación (14.7908ms)
✔ granito: pies en la fila 103 en las poses de suelo (4.9838ms)
✔ granito: agacharse baja, caer termina tendido, golpe y patada se extienden (1.2244ms)
✔ lince: 15 animaciones, cuadros, duraciones y tamaño de hoja (0.2972ms)
✔ lince: cuadros no vacíos, sin recortes y distintos en cada animación (18.4872ms)
✔ lince: pies en la fila 103 en las poses de suelo (6.975ms)
✔ lince: agacharse baja, caer termina tendido, golpe y patada se extienden (0.7989ms)
✔ ceiba: 15 animaciones, cuadros, duraciones y tamaño de hoja (0.2202ms)
✔ ceiba: cuadros no vacíos, sin recortes y distintos en cada animación (10.6057ms)
✔ ceiba: pies en la fila 103 en las poses de suelo (9.4659ms)
✔ ceiba: agacharse baja, caer termina tendido, golpe y patada se extienden (1.3776ms)
✔ obsidiana: 15 animaciones, cuadros, duraciones y tamaño de hoja (0.2927ms)
✔ obsidiana: cuadros no vacíos, sin recortes y distintos en cada animación (14.5474ms)
✔ obsidiana: pies en la fila 103 en las poses de suelo (7.1268ms)
✔ obsidiana: agacharse baja, caer termina tendido, golpe y patada se extienden (1.8477ms)
✔ siluetas de reposo[0] distintas entre cada par de personajes (26.89ms)
✔ siluetas de especial[1] distintas entre cada par de personajes (11.7501ms)
✔ siluetas de especial[2] distintas entre cada par de personajes (10.5242ms)
✔ brasa: reposo se mueve de forma visible con los pies fijos (1.7127ms)
✔ tundra: reposo se mueve de forma visible con los pies fijos (1.1472ms)
✔ voltio: reposo se mueve de forma visible con los pies fijos (0.6349ms)
✔ marea: reposo se mueve de forma visible con los pies fijos (0.698ms)
✔ granito: reposo se mueve de forma visible con los pies fijos (1.0451ms)
✔ lince: reposo se mueve de forma visible con los pies fijos (1.0801ms)
✔ ceiba: reposo se mueve de forma visible con los pies fijos (1.0294ms)
✔ obsidiana: reposo se mueve de forma visible con los pies fijos (1.0624ms)
✔ alcance de ataques y proporción del último cuadro de caer (11.3494ms)
✔ generación determinista y hojas al día (1423.0788ms)
✔ los predeterminados no repiten teclas ni usan reservadas (15.9963ms)
✔ cada tecla predeterminada produce el bit de su acción y su jugador (8.1993ms)
✔ ambos jugadores pulsan varias teclas a la vez (3.195ms)
✔ dos teclas de una acción: soltar una no libera la otra (0.7494ms)
✔ una pulsación corta se ve en exactamente una lectura (2.8685ms)
✔ blur, liberarTodo y visibilitychange liberan todo (10.61ms)
✔ preventDefault solo en teclas asignadas y sin modificadores (1.4406ms)
✔ reasignar sustituye las teclas, libera estados y persiste (3.9029ms)
✔ reasignar a una tecla propia de la acción es válido (0.9896ms)
✔ reasignar rechaza duplicados, reservadas y argumentos inválidos sin cambiar nada (1.0763ms)
✔ mapa() devuelve una copia profunda (0.5847ms)
✔ restaurar vuelve a predeterminados y persiste (1.3208ms)
✔ datos guardados corruptos dan los predeterminados (10.6362ms)
✔ un almacén que lanza, o ausente, no rompe (1.2245ms)
✔ si acceder a window.localStorage lanza, se crea igualmente (2.4074ms)
✔ destruir quita las escuchas y libera todo (0.5068ms)
✔ la entrada de menú solo marca flancos e ignora lo que ya estaba abajo (6.9367ms)
✔ gestor: el cambio se aplica al terminar el tick y rechaza escenas desconocidas (3.1103ms)
✔ una tecla sostenida no salta dos pantallas y patada vuelve atrás (2.2104ms)
✔ Versus: cursores independientes, deshacer, escenario y datos de la pelea (4.6254ms)
✔ Arcade: solo P1 elige entre 7 y pasa a la escalera con la dificultad pedida (1.8064ms)
✔ hay 4 escenarios con nombre y las secuencias se muestran con flechas (0.7267ms)
ℹ tests 256
ℹ suites 0
ℹ pass 256
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 12616.4449
[código 0]
