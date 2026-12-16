// Gestor de escenas en pila (p. ej. pelea con la pausa encima).
// Contrato de escena: { nombre, entrar(params), salir?(), paso(entradas), render(ctx), estado() }
// Opcional: eventos() (para el gancho de pruebas). entradas = { j1, j2, sistema }.
// salir() se llama cuando la escena deja la pila (quitar o cambiar).

export function crearGestorEscenas() {
  const pila = [];
  const actual = () => pila[pila.length - 1] ?? null;

  function apilar(escena, params) {
    pila.push(escena);
    escena.entrar?.(params);
  }

  return {
    actual,
    apilar,
    /** Quita la escena superior y la devuelve. */
    quitar() {
      const escena = pila.pop() ?? null;
      escena?.salir?.();
      return escena;
    },
    /** Vacía la pila y entra en la escena dada. */
    cambiar(escena, params) {
      while (pila.length) pila.pop().salir?.();
      apilar(escena, params);
    },
    /** Solo avanza la escena superior. */
    paso: (entradas) => actual()?.paso(entradas),
    /** Dibuja de abajo arriba, para que las superposiciones se vean encima. */
    render(ctx) {
      for (const escena of pila) escena.render(ctx);
    },
    nombre: () => actual()?.nombre ?? null,
    /** Nombres de toda la pila, de abajo arriba. */
    nombres: () => pila.map((e) => e.nombre),
    estado: () => actual()?.estado?.() ?? null,
    eventos: () => actual()?.eventos?.() ?? [],
  };
}
