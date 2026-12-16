// Valores por defecto del juego. Modulo puro. Las teclas son valores de KeyboardEvent.code
// (posicion fisica: WASD funciona igual en teclados AZERTY o Dvorak).

export const TECLAS_POR_DEFECTO = Object.freeze({
  p1: Object.freeze({ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', punch: 'KeyF', kick: 'KeyG' }),
  p2: Object.freeze({ up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', punch: 'KeyK', kick: 'KeyL' }),
  global: Object.freeze({ pause: 'Escape', confirm: 'Enter' }),
});
