// Los 3 niveles de la IA. Solo datos. Tiempos en ticks (60 por segundo), chances de 0 a 1.
//
// retardo: antigüedad de lo que "ve" del rival (tiempo de reacción real).
// intervalo: cada cuánto elige qué hacer cuando nadie la amenaza.
// reaccion: chance de defenderse de cada ataque o proyectil que ve venir.
// acierto: chance de elegir la guardia (alta o baja) correcta.
// saltarProyectil: chance de saltar un proyectil en vez de bloquearlo.
// castigo: chance de atacar a un rival que falló y está recuperándose.
// combo: chance de encadenar cuando su golpe conecta.
// atacar: chance de atacar en cada decisión con el rival a tiro.
// especial: chance de usar un especial en una decisión.
// esperar: chance de quedarse quieta en una decisión (huecos).
// guardia: chance de cubrirse sin ver ningún ataque, estando cerca.
// retirada: chance de dar un paso atrás estando cerca, cuando no ataca ni se cubre.
// memoria: ticks que recuerda los ataques vistos; con dos o más, el rival "repite" (0 = no lee).
// cerca: distancia a la que actúa sobre esa repetición.
// contra: chance de contragolpear en la pausa que sigue a un ataque repetido.
// anticipa: chance de mantener la guardia en esa pausa, esperando el siguiente.

export const NIVELES_IA = Object.freeze({
  facil: Object.freeze({
    retardo: 16, intervalo: 30, reaccion: 0.22, acierto: 0.5, saltarProyectil: 0,
    castigo: 0.05, combo: 0.05, atacar: 0.4, especial: 0.04, esperar: 0.35, guardia: 0.08, retirada: 0.33, memoria: 0, cerca: 0, contra: 0, anticipa: 0,
  }),
  normal: Object.freeze({
    retardo: 6, intervalo: 18, reaccion: 0.65, acierto: 0.75, saltarProyectil: 0.15,
    castigo: 0.4, combo: 0.4, atacar: 0.6, especial: 0.12, esperar: 0.15, guardia: 0.03, retirada: 0.33, memoria: 90, cerca: 130, contra: 0.15, anticipa: 0.3,
  }),
  dificil: Object.freeze({
    retardo: 6, intervalo: 8, reaccion: 0.95, acierto: 0.97, saltarProyectil: 0.35,
    castigo: 0.9, combo: 0.85, atacar: 0.25, especial: 0.06, esperar: 0.03, guardia: 0, retirada: 0, memoria: 90, cerca: 130, contra: 0.15, anticipa: 0.2,
  }),
});
