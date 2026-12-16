# Cómo crear un personaje (`tools/personajes/<id>.js`)

Un archivo por personaje; no se toca código común. Exporta `default { ... }`. Ejemplos: `brasa.js` (mínimo), `tundra.js` (guardia + especial + ajustes), `granito.js` (accesorio pintado a mano).

Vista previa (no toca `assets/`, solo importa tu archivo):

    node tools/gen-sprites.js --solo <id> --previa evidencia/M0/previa-<id>.png

La generación completa (`node tools/gen-sprites.js`, `node tools/gen-muestrario.js`, `node --test tests/sprites.test.js`) la corre uno solo, al final.

## Campos

| Campo | Obligatorio | Contenido |
|---|---|---|
| `id`, `orden` | sí | `id` = nombre del archivo. Orden: brasa 1, tundra 2, voltio 3, marea 4, granito 5, lince 6, ceiba 7, obsidiana 8 |
| `manga` | sí | `'larga'`, `'corta'` o `'sin'` |
| `medidas` | sí | px (complexión y altura), ver abajo |
| `paleta` | sí | `#rrggbb`: `piel, pelo, ropa, pantalon, detalle, bota, guante, efecto` |
| `guardia` | no | pose parcial: postura propia (reposo, caminar y ataques que parten de ella) |
| `especial` | no | exactamente 4 poses parciales sobre la guardia; duraciones [6,6,6,10], activos 1 y 2 |
| `efectoEspecial` | no | `'orbe'` (defecto), `'estela'` (embestida), `'zarpas'`, `'barrida'`, `'oscuro'`, `'impacto'` (golpe al suelo) |
| `accesorios` | no | `{ nombre: { color: 'claveDePaleta', ... } }` |
| `ajustes` | no | `{ animacion: { indiceCuadro: poseParcial } }`, valores absolutos, se aplican al final |
| `pintar` | no | `detras, torso, cabeza` `(g, { e, m })`; `brazo(g, { e, m, brazo })`, `pierna(g, { e, m, pierna })` |

`medidas`: `torso, muslo, espinilla, brazo, antebrazo` (largos; suman la altura), `cintura, pecho, hombro, cadera` (ancho), `cuello, grosorCuello, cabezaAncho, cabezaAlto`, `grosorMuslo, grosorRodilla, grosorTobillo, grosorHombro, grosorCodo, grosorMuneca`, `puno, bota, pie`. Opcionales: `cabezaAdelante` (encorvado), `alturaHombro` (0..1, defecto 0.9), `bajaGuardia` (baja las manos en guardia si tapan la cara).
El cuadro es de 128x112: la figura en reposo más alta probada (granito) casi llega arriba; para alto y delgado no pases mucho de torso 30, pierna 23+23.

## Accesorios

| Nombre | Opciones (además de `color`, defecto `detalle`) | Pensado para |
|---|---|---|
| `cresta` | `alto` (8) | voltio |
| `cintaLarga` | `largo` (30) | marea |
| `orejeras` | `radio` (4.5), con orejas puntiagudas | lince |
| `capa` | `largo` (46), `ancho` (20) | obsidiana |
| `mascara` | `completa` (false = media cara), `ojos` ([r,g,b]) | obsidiana |
| `pantalonAncho` | `extra` (3); color defecto `pantalon` | ceiba |

## Formato de pose

- `cad: [x px desde el ancla, altura de cadera en largos de pierna]` (0.9 de pie, 0.45 agachado)
- `inc`: inclinación del torso en grados (+ adelante); `cab`: inclinación extra de cabeza
- `mf`, `mt`: mano delantera/trasera respecto a su hombro, en largos de brazo (+x adelante, +y abajo)
- `pf`, `pt`: tobillo delantero/trasero `[x desde el ancla, elevación]`, en largos de pierna
- `cara`: `'normal'|'dolor'|'grito'|'feliz'|'ko'`
- `fx`: 0..3, intensidad del efecto (sin `fx` no se dibuja); `efecto`: cambia el tipo en ese cuadro
- `resp`: px que bajan cadera, torso y brazos sin mover los pies

Guardia común: `{ cad: [0, 0.9], inc: 8, cab: 0, mf: [0.56, -0.02], mt: [0.4, 0.12], pf: [0.3, 0], pt: [-0.32, 0] }`. En `reposo` la altura de cadera la fija la animación (0.92) más la diferencia de tu guardia; para una guardia encorvada usa `cad` menor, `inc` mayor y `medidas.cabezaAdelante`.

## Lo que verifica la prueba

- Cuadros no vacíos, sin tocar el borde y distintos dentro de cada animación.
- Pies en la fila 103 en poses de suelo.
- `agacharse` baja al menos 10 px respecto a reposo.
- Último cuadro de `caer`: ancho > 1.5 × alto (apunta a 2 o más; si no, ajusta `ajustes.caer[3]`, ver tundra).
- Cuadro 1 de `golpe, patada, golpe_agachado, patada_agachada`: llega a x >= 100 y se extiende 8 px o más que reposo.

Nombres y diseños originales; nada de personajes comerciales ni personas reales.
