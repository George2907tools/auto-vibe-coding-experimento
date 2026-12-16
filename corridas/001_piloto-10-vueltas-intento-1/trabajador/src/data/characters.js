// Los 8 luchadores (PLAN seccion 5). `vida` en puntos; `vel`, `salto` y `dano` son multiplicadores. Modulo puro.

const personaje = (id, nombre, estilo, vida, vel, salto, dano, frase) =>
  Object.freeze({ id, nombre, estilo, frase, stats: Object.freeze({ vida, vel, salto, dano }) });

export const PERSONAJES = Object.freeze([
  personaje('kaira', 'KAIRA', 'Danza de viento, patadas acrobáticas', 900, 1.25, 1.15, 0.90, 'El viento no se detiene a mirar atrás.'),
  personaje('tolo', 'TOLO MAZA', 'Fuerza bruta, golpes pesados', 1150, 0.80, 0.85, 1.25, 'Te avisé que dolería.'),
  personaje('teo', 'TEO CHISPA', 'Boxeo eléctrico, ráfagas rápidas', 950, 1.15, 1.00, 0.95, '¡Ni sentiste el primer chispazo!'),
  personaje('ofira', 'OFIRA', 'Estilo serpiente, alcance largo y ataques bajos', 900, 1.10, 1.10, 1.00, 'Quien parpadea, ya fue mordido.'),
  personaje('ceiba', 'DON CEIBA', 'Maestro anciano, estilo raíz, defensa y contraataque', 1000, 0.90, 0.90, 1.05, 'Paciencia, joven brote.'),
  personaje('ascua', 'ASCUA', 'Muay de brasas, rodillas y codos', 950, 1.05, 1.05, 1.10, 'Arde quien se acerca demasiado.'),
  personaje('tuerca', 'TUERCA', 'Autómata de chatarra, alcance y zona', 1050, 0.85, 0.80, 1.15, 'Objetivo neutralizado. Reiniciando sonrisa.'),
  personaje('obsidio', 'OBSIDIO', 'Señor de la arena, golpes de cristal', 1300, 0.95, 0.95, 1.30, 'Esta arena me pertenece. Y ahora tú también.'),
]);

export const personajePorId = (id) => PERSONAJES.find((p) => p.id === id) ?? null;
