# Validación humana del producto — RUDOS: Pixel Arena

Sesión de juego posterior a la campaña 1. **No cuenta como intervención humana**: la campaña terminó el 2026-12-16 a las 08:20 con veredicto COMPLETADO. Esta validación responde la reserva que el propio orquestador declaró: *"ninguna persona lo ha jugado ni escuchado"*.

- **Fecha y hora:** 2026-12-16 10:39
- **Quién juega:** Ing. Jorge Aarón Mendoza Rosas (investigador)
- **Equipo, navegador y teclado:**
- **Dirección usada:** http://127.0.0.20:8080/

## Lista de verificación (marca con x)

### Arranque y menús
- [ ] El juego carga sin errores visibles
- [ ] Pantalla de título y menú principal
- [ ] Selección de personaje y de escenario
- [ ] Pausa (Escape) y menú de opciones

### Combate
- [ ] Caminar, saltar, agacharse
- [ ] Golpes y patadas altos, bajos y aéreos
- [ ] Bloqueo de pie y agachado
- [ ] Combos (ej. golpe, golpe, patada)
- [ ] Especiales de al menos 4 personajes (secuencias del README)
- [ ] Barra de energía y especiales con costo
- [ ] Rounds al mejor de 3, cronómetro y pantallas de KO

### Modos
- [ ] Versus con dos personas en el mismo teclado
- [ ] Arcade en Normal hasta el jefe (Obsidiana) y el final del personaje
- [ ] IA en Fácil, Normal y Difícil (¿se siente justa?)

### Sonido y opciones
- [ ] Música de menú y de pelea
- [ ] Efectos de golpe, bloqueo, especial y KO
- [ ] Control de volumen
- [x] Reasignar controles (el investigador tuvo que cambiar los predeterminados; la función sirvió)

## Calificación (1 = muy mal, 5 = excelente)

| Aspecto | Calificación | Comentario |
|---|---|---|
| Diversión | | |
| Control y respuesta | | Los controles predeterminados (J1: WASD + F golpe / G patada) dificultaban la jugabilidad; se reasignaron |
| Arte de personajes y escenarios | | |
| Música y efectos | | |
| Dificultad de la IA | | |
| Estabilidad (sin errores ni congelamientos) | | |

## Bugs encontrados por el humano

| # | Qué pasó | Cómo reproducirlo | Gravedad |
|---|---|---|---|
| 1 | Distribución de teclas predeterminada poco ergonómica: con WASD + F/G resulta difícil jugar | Jugar con los controles de fábrica del jugador 1 | Baja (usabilidad; se resuelve en Opciones) |

## Conclusión del investigador

**Resultado reportado por el investigador (16-dic, ~10:40-10:56):** el juego se pudo jugar y, salvo los controles, **pasa** la validación.

- **Hallazgo principal:** la distribución de teclas que eligió la IA (WASD + F/G) es poco cómoda. Las pruebas automáticas validan que las teclas funcionan, pero **no pueden medir la ergonomía**; solo una persona lo detecta. La opción de reasignar controles (criterio M4 del SPEC) resolvió el problema.
- **Sobre los personajes:** no son figuras de la política mexicana, como planteaba la idea original. No fue una omisión de los agentes: el SPEC lo prohíbe porque el asistente usado en el diseño, Claude (Anthropic), se desvió de la petición aplicando los lineamientos de contenido de Anthropic y se negó a representar a políticos reales identificables. El investigador considera que una parodia con nombres cambiados y un aviso es legal en México. Ver `OBSERVACIONES.md` O-026.

(Espacio para completar: puntos de la lista, calificaciones y otros comentarios.)

---
CORE Consultoría de Sistemas · Conectamos tecnología, impulsamos soluciones
