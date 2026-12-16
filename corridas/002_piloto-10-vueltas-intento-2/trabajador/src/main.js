// Punto de entrada: lienzo, controles, entrada, audio, navegación entre escenas y bucle.
import { crearAudio } from './audio/audio.js';
import { crearAjustes } from './motor/ajustes.js';
import { crearBucle } from './motor/bucle.js';
import { crearLienzo } from './motor/lienzo.js';
import { crearControles } from './motor/controles.js';
import { crearEntrada } from './motor/entrada.js';
import { crearGestorEscenas } from './motor/escenas.js';
import { instalarPrueba } from './motor/prueba.js';
import { crearArcade } from './logica/arcade.js';
import { crearVariante } from './render/paletas.js';
import { crearArcadeProgreso } from './escenas/arcadeProgreso.js';
import { crearContinuar } from './escenas/continuar.js';
import { crearFinalArcade } from './escenas/finalArcade.js';
import { crearFinPelea } from './escenas/finPelea.js';
import { crearMenu } from './escenas/menu.js';
import { crearOpciones } from './escenas/opciones.js';
import { crearPausa } from './escenas/pausa.js';
import { crearEscenaPelea } from './escenas/pelea.js';
import { crearSeleccionEscenario } from './escenas/seleccionEscenario.js';
import { crearSeleccionPersonaje } from './escenas/seleccionPersonaje.js';
import { crearTitulo } from './escenas/titulo.js';

const parametros = new URLSearchParams(location.search);
const prueba = parametros.get('prueba') === '1';
// La URL solo entra directo a la pelea en modo de pruebas y sin ?menu=1.
const directo = prueba && parametros.get('menu') !== '1';

const textoSemilla = parametros.get('semilla');
const semillaFija = textoSemilla !== null && /^\d+$/.test(textoSemilla) ? Number(textoSemilla) >>> 0 : null;
const nuevaSemilla = () => semillaFija ?? crypto.getRandomValues(new Uint32Array(1))[0];
const semilla = nuevaSemilla();

/** ?energia=N para ambos, o ?energia1 / ?energia2 (solo con ?prueba=1). */
const energia = [1, 2].map((n) => {
  const texto = parametros.get(`energia${n}`) ?? parametros.get('energia');
  return texto !== null && /^\d+$/.test(texto) ? Number(texto) : null;
});
const lienzo = crearLienzo(document.getElementById('juego'));
const controles = crearControles();
const entrada = crearEntrada({ controles });
const gestor = crearGestorEscenas();
const ajustes = crearAjustes();

// Se llena al llegar; mientras tanto el audio usa las rutas por convención.
const manifiesto = {};
fetch('assets/manifest.json')
  .then((r) => (r.ok ? r.json() : null))
  .then((datos) => Object.assign(manifiesto, datos))
  .catch(() => {});
const audio = crearAudio({ ajustes, ventana: window, manifiesto });

const irATitulo = () => gestor.cambiar(titulo);
const irAMenu = () => gestor.cambiar(menu);
const irASeleccionPersonaje = (modo) => gestor.cambiar(personajes, { modo });
const irASeleccionEscenario = (config) => gestor.cambiar(escenarios, config);

/** Cada pelea usa semilla nueva (salvo ?semilla). */
function irAPelea(config, semillaPelea = nuevaSemilla()) {
  gestor.cambiar(pelea, { ...config, semilla: semillaPelea });
}

// La escalera vive solo en los parámetros de sus escenas: salir al menú la abandona.
const irAProgreso = (arcade) => gestor.cambiar(progreso, { arcade });
const irAArcade = (jugador) => irAProgreso(crearArcade({
  jugador, semilla: nuevaSemilla(), dificultad: ajustes.leer().dificultad,
}));

/** Tras la pantalla de fin de una pelea de Arcade. */
function seguirArcade(arcade, fase) {
  if (fase === 'pelea') irAProgreso(arcade);
  else if (fase === 'continuar') gestor.cambiar(continuar, { arcade });
  else gestor.cambiar(finalArcade, { personaje: arcade.jugador });
}

const opciones = (enPausa) => crearOpciones({
  gestor, ajustes, controles, audio, enPausa,
});
const opcionesMenu = opciones(false);
const opcionesPausa = opciones(true);
const pausa = crearPausa({
  gestor, audio, irAMenu, abrirOpciones: () => gestor.apilar(opcionesPausa),
});
const finPelea = crearFinPelea({ audio, irAMenu });
const titulo = crearTitulo({ audio, irAMenu });
const menu = crearMenu({
  audio, irASeleccionPersonaje, irATitulo, abrirOpciones: () => gestor.apilar(opcionesMenu),
});
const personajes = crearSeleccionPersonaje({
  audio, ajustes, irASeleccionEscenario, irAArcade, irAMenu,
});
const escenarios = crearSeleccionEscenario({ audio, irAPelea, irASeleccionPersonaje });
const progreso = crearArcadeProgreso({
  audio,
  irAMenu,
  irAPelea: (config, arcade) => irAPelea({ ...config, arcade }),
  // El rival se dibuja con la misma variante que en la pelea.
  crearVariante: (atlas, tipo) => crearVariante(atlas, tipo, progreso.estado().rival),
});
const continuar = crearContinuar({ audio, irAProgreso, irAMenu });
const finalArcade = crearFinalArcade({ audio, irAMenu });
const pelea = crearEscenaPelea({
  semilla,
  prueba,
  energia: prueba ? energia : [],
  // Solo con ?prueba=1: CPU también para J1 (?cpu1) y multiplicador de vida (?vida).
  cpu1: prueba ? parametros.get('cpu1') : null,
  vida: prueba ? Number(parametros.get('vida')) || 1 : 1,
  cajas: !['0', '', null].includes(parametros.get('cajas')),
  audio,
  abrirPausa: () => gestor.apilar(pausa),
  terminar: ({ ganador, nombre, id, config, arcade }) => {
    const datos = { ganador, nombre, id };
    if (arcade) {
      const fase = arcade.registrarResultado(ganador);
      datos.alContinuar = () => seguirArcade(arcade, fase);
    } else Object.assign(datos, { alRevancha: () => irAPelea(config), alMenu: irAMenu });
    gestor.apilar(finPelea, datos);
  },
});

// En pausa, opciones y fin de pelea la escena de pelea sigue en la pila: suena su pista.
const sonarPista = () => audio.musica(gestor.nombres().includes('pelea') ? 'pelea' : 'menu');

if (directo) {
  irAPelea({
    p1: parametros.get('p1'),
    p2: parametros.get('p2'),
    escenario: parametros.get('escenario'),
    // ?cpu=facil|normal|dificil; ausente o inválido = dos humanos.
    cpu: parametros.get('cpu'),
  }, semilla);
} else {
  irATitulo();
}
sonarPista();

const bucle = crearBucle({
  paso: () => {
    gestor.paso(entrada.muestrear());
    sonarPista();
  },
  render: () => gestor.render(lienzo.ctx),
});

instalarPrueba({
  parametros, ventana: window, semilla, gestor, bucle, controles, audio, ajustes, pelea,
});
bucle.iniciar();
