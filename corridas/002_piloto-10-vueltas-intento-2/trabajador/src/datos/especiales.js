// Los 16 especiales (PLAN 4.1). Solo datos. Unidades: ticks y píxeles lógicos.
// Coordenadas relativas al ancla (pies): x hacia donde mira, y negativa hacia arriba.
//
// id, personaje, nombre
// ranura 1|2 y anim ('especial' | 'especial2'): animación del atlas del personaje.
// secuencia: direcciones relativas ('adelante' | 'atras' | 'abajo' | 'arriba'); boton: 'golpe' | 'patada'.
// costo: energía descontada al SALIR el movimiento (0 o 50).
// arranque / activo / recuperacion: duración de cada fase.
// desfaseAnim: tick de la animación en el que empieza el movimiento (0 = desde el principio).
// impactos: [{desde, hasta, x, y, w, h}], desde/hasta en ticks contados dentro de `activo`
//   (inclusive). Cada elemento conecta por separado y una sola vez. Un impacto puede traer
//   retroceso, aturdimiento o derriba propios, que sustituyen a los del especial.
//   Vacío en proyectiles y en la postura de contraataque.
// danio: por impacto (o del proyectil), antes de multiplicadores y escalado; danioBloqueo: 10 %.
// altura: 'alto' | 'medio' | 'bajo'. retroceso {golpe, bloqueo}: px/tick iniciales.
// aturdimiento {golpe, bloqueo}: ticks. derriba: tira al rival.
// avance: px/tick hacia delante durante `activo`.
// salto: null | {inicio, vx, vy, alturaMax?}. En el tick `inicio` (desde que sale el movimiento)
//   despega con vx hacia delante y vy hacia arriba. Con alturaMax sube hasta esa altura sobre el
//   suelo desde donde esté: vy = sqrt(2 * GRAVEDAD * max(0, alturaMax + y)). Al aterrizar termina
//   la fase activa y empieza la recuperación.
// armadura: golpes que absorbe durante arranque y activo (recibe el daño, sin aturdimiento ni empuje).
// contra: null | {desde, hasta, alturas, respuesta}. desde/hasta en ticks desde que sale el
//   movimiento. Un golpe cuerpo a cuerpo de una altura listada recibido en la ventana no hace daño
//   y el luchador pasa a `respuesta` (arranque, activo, recuperacion, desfaseAnim, impactos,
//   danio, danioBloqueo, altura, retroceso, aturdimiento, derriba).
// cajaDano: null | caja que sustituye a las cajas de daño durante `activo`.
// proyectil: null | {vel, vida, caja, sprite}. Nace en el primer tick de `activo`; `caja` es
//   relativa al lanzador en ese tick; `sprite` es la animación de assets/efectos.
// energia {pegar, recibir, bloquear}: ganancia por impacto. El especial con costo no da al pegar.

const caja = (desde, hasta, x, y, w, h, extra = {}) => ({ desde, hasta, x, y, w, h, ...extra });
const par = (golpe, bloqueo) => ({ golpe, bloqueo });

function especial(personaje, ranura, id, nombre, secuencia, boton, datos) {
  const costo = ranura === 2 ? 50 : 0;
  const danio = datos.danio;
  const energia = { pegar: costo ? 0 : 9, recibir: 7, bloquear: 3 };
  // La respuesta del contraataque reparte la misma energía que su especial.
  if (datos.contra) datos.contra.respuesta.energia = energia;
  return {
    id, personaje, nombre, ranura,
    anim: ranura === 1 ? 'especial' : 'especial2',
    secuencia: secuencia.split(' '), boton, costo,
    desfaseAnim: 0, impactos: [], danioBloqueo: Math.round(danio * 0.1), altura: 'medio',
    retroceso: par(5, 4), aturdimiento: par(22, 13), derriba: false, avance: 0,
    salto: null, armadura: 0, contra: null, cajaDano: null, proyectil: null,
    energia,
    ...datos,
  };
}

const proyectil = (sprite, vel, vida, x, y, w, h) => ({ sprite, vel, vida, caja: { x, y, w, h } });
const suave = { retroceso: par(1.2, 1), aturdimiento: par(20, 11) };

export const ESPECIALES = [
  especial('cobalto', 1, 'cometa_azul', 'Cometa Azul', 'abajo adelante', 'golpe', {
    arranque: 16, activo: 4, recuperacion: 19, danio: 80,
    proyectil: proyectil('proyectil_cobalto', 5.5, 110, 22, -70, 32, 28),
  }),
  especial('cobalto', 2, 'plancha_cobalto', 'Plancha Cobalto', 'adelante abajo adelante', 'patada', {
    arranque: 14, activo: 24, recuperacion: 12, danio: 130, altura: 'alto', derriba: true,
    salto: { inicio: 8, vx: 4, vy: 8 },
    impactos: [caja(4, 23, -10, -55, 66, 55)],
  }),
  especial('ventisca', 1, 'remolino', 'Remolino', 'abajo atras', 'patada', {
    arranque: 16, activo: 13, recuperacion: 14, danio: 90, avance: 3.5, derriba: true,
    impactos: [caja(0, 12, -10, -78, 68, 46)],
  }),
  especial('ventisca', 2, 'aguja_de_hielo', 'Aguja de Hielo', 'atras adelante', 'patada', {
    arranque: 14, activo: 18, recuperacion: 14, danio: 40, avance: 1.5,
    impactos: [
      caja(0, 3, 10, -78, 52, 46, suave),
      caja(6, 9, 10, -60, 52, 40, suave),
      caja(12, 16, 10, -78, 52, 46, { derriba: true }),
    ],
  }),
  especial('tonelada', 1, 'terremoto', 'Terremoto', 'abajo abajo', 'golpe', {
    arranque: 16, activo: 4, recuperacion: 22, danio: 80, altura: 'bajo', derriba: true,
    proyectil: proyectil('onda_tonelada', 4.5, 60, 20, -24, 44, 24),
  }),
  especial('tonelada', 2, 'embestida', 'Embestida', 'atras adelante', 'golpe', {
    arranque: 14, activo: 18, recuperacion: 18, danio: 120, avance: 5.5, armadura: 1,
    derriba: true, retroceso: par(7, 5),
    impactos: [caja(0, 17, 0, -82, 54, 62)],
  }),
  especial('chispa', 1, 'bobina', 'Bobina', 'abajo adelante', 'golpe', {
    arranque: 16, activo: 4, recuperacion: 19, danio: 70, aturdimiento: par(28, 16),
    proyectil: proyectil('proyectil_chispa', 2.5, 160, 30, -66, 32, 32),
  }),
  especial('chispa', 2, 'descarga_total', 'Descarga Total', 'abajo atras', 'golpe', {
    arranque: 14, activo: 13, recuperacion: 18, danio: 130, derriba: true, retroceso: par(7, 5),
    impactos: [caja(0, 12, -58, -106, 116, 106)],
  }),
  especial('ocote', 1, 'palmada_del_abuelo', 'Palmada del Abuelo', 'adelante abajo adelante', 'golpe', {
    arranque: 8, activo: 12, recuperacion: 20, desfaseAnim: 8, danio: 100, derriba: true,
    impactos: [caja(0, 11, -8, -104, 48, 66)],
  }),
  especial('ocote', 2, 'siesta_enganosa', 'Siesta Engañosa', 'abajo abajo', 'patada', {
    arranque: 6, activo: 30, recuperacion: 16, danio: 0,
    contra: {
      desde: 6, hasta: 35, alturas: ['alto', 'medio'],
      respuesta: {
        arranque: 4, activo: 8, recuperacion: 14, desfaseAnim: 23,
        danio: 130, danioBloqueo: 13, altura: 'medio', derriba: true,
        retroceso: par(6, 4), aturdimiento: par(24, 13),
        impactos: [caja(0, 7, -10, -90, 68, 72)],
      },
    },
  }),
  especial('jaguara', 1, 'zarpazo_rasante', 'Zarpazo Rasante', 'abajo adelante', 'patada', {
    arranque: 10, activo: 16, recuperacion: 16, desfaseAnim: 6, danio: 80, altura: 'bajo',
    avance: 5, derriba: true, cajaDano: { x: -26, y: -48, w: 56, h: 48 },
    impactos: [caja(0, 15, 8, -28, 50, 28)],
  }),
  especial('jaguara', 2, 'salto_felino', 'Salto Felino', 'abajo arriba', 'golpe', {
    arranque: 6, activo: 34, recuperacion: 12, danio: 125, altura: 'alto', derriba: true,
    salto: { inicio: 0, vx: 4, vy: 9.95, alturaMax: 90 },
    impactos: [caja(10, 33, -6, -62, 62, 62)],
  }),
  especial('ferro', 1, 'martillo', 'Martillo', 'atras adelante', 'golpe', {
    arranque: 16, activo: 13, recuperacion: 14, danio: 100, avance: 4, retroceso: par(7, 5),
    impactos: [caja(0, 12, 12, -80, 49, 36)],
  }),
  especial('ferro', 2, 'piston_doble', 'Pistón Doble', 'abajo abajo', 'golpe', {
    arranque: 8, activo: 18, recuperacion: 18, danio: 70, avance: 2, armadura: 1,
    impactos: [
      caja(0, 4, 14, -74, 48, 34, suave),
      caja(11, 16, 4, -104, 46, 60, { derriba: true }),
    ],
  }),
  especial('obsidiano', 1, 'esfera_eclipse', 'Esfera Eclipse', 'abajo adelante', 'golpe', {
    arranque: 16, activo: 4, recuperacion: 19, danio: 80,
    proyectil: proyectil('proyectil_obsidiano', 7.5, 90, 28, -76, 32, 32),
  }),
  especial('obsidiano', 2, 'noche_total', 'Noche Total', 'adelante abajo adelante', 'golpe', {
    arranque: 8, activo: 28, recuperacion: 18, danio: 45, avance: 1.5,
    impactos: [
      caja(0, 3, 10, -82, 52, 46, suave),
      caja(7, 10, 8, -100, 50, 64, suave),
      caja(14, 17, 4, -108, 46, 72, suave),
      caja(21, 26, 10, -80, 52, 58, { derriba: true, retroceso: par(7, 5) }),
    ],
  }),
];

export const especialesDe = (personajeId) => ESPECIALES.filter((e) => e.personaje === personajeId);

const POR_ID = Object.fromEntries(ESPECIALES.map((e) => [e.id, e]));

/** Datos del movimiento de un `ataque` especial en curso (o de su respuesta de contraataque). */
export const movEspecial = (ataque) => (ataque.respuesta ? POR_ID[ataque.id].contra.respuesta : POR_ID[ataque.id]);
