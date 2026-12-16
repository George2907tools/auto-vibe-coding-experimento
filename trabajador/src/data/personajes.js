// Los 8 personajes (PLAN.md, sección 3). Secuencias relativas a hacia dónde mira el luchador.
// cuerpo: medidas en píxeles de la hurtbox y de la caja de empuje.

const especial = (id, nombre, secuencia, costo = 0) => ({ id, nombre, secuencia, costo });

export const PERSONAJES = [
  {
    id: 'brasa', nombre: 'Brasa', estilo: 'Boxeo callejero, equilibrada',
    estadisticas: { vida: 1000, velocidad: 2.2, salto: 9.0, fuerza: 1.0, defensa: 1.0 },
    cuerpo: { ancho: 42, alto: 86, altoAgachado: 64 },
    especiales: [
      especial('puno_igneo', 'Puño Ígneo', ['abajo', 'adelante', 'golpe']),
      especial('remolino_ardiente', 'Remolino Ardiente', ['abajo', 'atras', 'patada'], 50),
    ],
    frase: '¡Todavía me quedaba fuego para otra!',
  },
  {
    id: 'tundra', nombre: 'Tundra', estilo: 'Lucha de agarre, pesado',
    estadisticas: { vida: 1200, velocidad: 1.5, salto: 7.5, fuerza: 1.25, defensa: 1.2 },
    cuerpo: { ancho: 52, alto: 78, altoAgachado: 62 },
    especiales: [
      especial('embestida_glaciar', 'Embestida Glaciar', ['atras', 'adelante', 'golpe']),
      especial('avalancha', 'Avalancha', ['abajo', 'abajo', 'golpe'], 50),
    ],
    frase: 'El frío no perdona a nadie.',
  },
  {
    id: 'voltio', nombre: 'Voltio', estilo: 'Kickboxing veloz',
    estadisticas: { vida: 850, velocidad: 3.0, salto: 10.0, fuerza: 0.9, defensa: 0.85 },
    cuerpo: { ancho: 36, alto: 92, altoAgachado: 66 },
    especiales: [
      especial('patada_relampago', 'Patada Relámpago', ['abajo', 'adelante', 'patada']),
      especial('descarga_total', 'Descarga Total', ['abajo', 'atras', 'golpe'], 50),
    ],
    frase: 'Ni me viste llegar.',
  },
  {
    id: 'marea', nombre: 'Marea', estilo: 'Acrobacia aérea',
    estadisticas: { vida: 900, velocidad: 2.6, salto: 11.0, fuerza: 0.95, defensa: 0.9 },
    cuerpo: { ancho: 50, alto: 84, altoAgachado: 60 },
    especiales: [
      especial('ola_giratoria', 'Ola Giratoria', ['abajo', 'adelante', 'patada']),
      especial('resaca', 'Resaca', ['atras', 'abajo', 'adelante', 'golpe'], 40),
    ],
    frase: 'Fluye o te arrastro.',
  },
  {
    id: 'granito', nombre: 'Granito', estilo: 'Golpeador lento de poder',
    estadisticas: { vida: 1150, velocidad: 1.4, salto: 7.0, fuerza: 1.35, defensa: 1.15 },
    cuerpo: { ancho: 54, alto: 100, altoAgachado: 74 },
    especiales: [
      especial('puno_sismico', 'Puño Sísmico', ['abajo', 'abajo', 'golpe'], 30),
    ],
    frase: 'Las montañas no retroceden.',
  },
  {
    id: 'lince', nombre: 'Lince', estilo: 'Artes marciales de garra',
    estadisticas: { vida: 950, velocidad: 2.8, salto: 10.5, fuerza: 1.05, defensa: 0.9 },
    cuerpo: { ancho: 56, alto: 66, altoAgachado: 48 },
    especiales: [
      especial('zarpazo', 'Zarpazo', ['adelante', 'abajo', 'adelante', 'golpe']),
      especial('salto_felino', 'Salto Felino', ['abajo', 'adelante', 'patada'], 40),
    ],
    frase: 'Siete vidas y no gasté ninguna.',
  },
  {
    id: 'ceiba', nombre: 'Ceiba', estilo: 'Capoeira rítmica',
    estadisticas: { vida: 1000, velocidad: 2.4, salto: 9.5, fuerza: 1.0, defensa: 1.0 },
    cuerpo: { ancho: 60, alto: 82, altoAgachado: 64 },
    especiales: [
      especial('raiz_barredora', 'Raíz Barredora', ['abajo', 'atras', 'patada']),
      especial('semilla_estallante', 'Semilla Estallante', ['abajo', 'adelante', 'golpe'], 50),
    ],
    frase: 'Mis raíces aguantan cualquier tormenta.',
  },
  {
    id: 'obsidiana', nombre: 'Obsidiana', estilo: 'Estilo propio oscuro', jefe: true,
    estadisticas: { vida: 1300, velocidad: 2.2, salto: 9.0, fuerza: 1.2, defensa: 1.1 },
    cuerpo: { ancho: 60, alto: 96, altoAgachado: 72 },
    especiales: [
      especial('esquirla_negra', 'Esquirla Negra', ['abajo', 'adelante', 'golpe']),
      especial('eclipse', 'Eclipse', ['abajo', 'atras', 'golpe'], 60),
    ],
    frase: 'La arena es mía desde antes de que nacieras.',
  },
];

const POR_ID = new Map(PERSONAJES.map((p) => [p.id, p]));

export function obtenerPersonaje(id) {
  const personaje = POR_ID.get(id);
  if (!personaje) throw new Error(`Personaje desconocido: ${id}`);
  return personaje;
}
