// Escena provisional jugable (T-09; se sustituye en M4): dos personajes movidos con el teclado.
// Parametros URL: escenario, p1, p2; con ?test=1&boxes=1 se dibujan las cajas.
import { escenarioPorId } from '../data/stages.js';
import { crearMatch, pasoMatch } from '../engine/match.js';
import { inputVacio } from '../input/bindings.js';
import { medioDe } from '../engine/physics.js';
import { dibujarFondo, dibujarHud, dibujarLuchador } from '../render/renderer.js';
import { crearEfectos, dibujarCajas, dibujarSombra, recortesDeCabeza } from '../render/effects.js';
import { leerParametros } from './escenaPrueba.js';

export function crearEscenaJuego({ assets, search }) {
  const ids = Object.keys(assets.personajes);
  const params = leerParametros(search, ids, Object.keys(assets.personajes[ids[0]].animaciones));
  const escenario = escenarioPorId(params.escenario);
  const datos = Object.fromEntries(Object.entries(assets.personajes).map(([id, p]) => [id, p.datos]));
  const match = crearMatch({ p1: params.p1, p2: params.p2, datos, stageId: params.escenario });
  const q = new URLSearchParams(search);
  const verCajas = q.get('test') === '1' && q.get('boxes') === '1';
  const efectos = crearEfectos(assets.fx);
  const registro = []; // ultimos eventos, para la API de prueba
  let entrada = { p1: inputVacio(), p2: inputVacio() };
  const datosDe = () => match.luchadores.map((f) => datos[f.id]);

  return {
    nombre: 'prueba',
    update(nueva) {
      if (nueva) entrada = nueva;
      efectos.update();
      const eventos = pasoMatch(match, entrada.p1, entrada.p2);
      efectos.emitir(eventos);
      for (const e of eventos) registro.push({ ...e, paso: match.paso });
      if (registro.length > 40) registro.splice(0, registro.length - 40);
    },
    render(ctx) {
      const camara = efectos.camara(match.camara);
      const fs = match.luchadores;
      dibujarFondo(ctx, escenario, assets.capas, camara);
      for (const f of fs) dibujarSombra(ctx, f, camara);
      // El jugador 1 se dibuja encima, salvo que el 2 este atacando: su golpe debe verse.
      const orden = fs[1].ataque && !fs[0].ataque ? [0, 1] : [1, 0];
      for (const i of orden) dibujarLuchador(ctx, assets.personajes[fs[i].id], fs[i], camara);
      recortesDeCabeza(fs, datosDe()).forEach((r, i) => {
        if (!r) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.round(r[0]) - Math.round(camara), Math.round(r[1]), r[2], r[3]);
        ctx.clip();
        dibujarLuchador(ctx, assets.personajes[fs[i].id], fs[i], camara);
        ctx.restore();
      });
      efectos.dibujar(ctx, camara);
      if (verCajas) dibujarCajas(ctx, fs, datosDe(), camara);
      dibujarHud(ctx, fs);
    },
    estado: () => ({
      modo: 'juego',
      escenario: params.escenario,
      camara: match.camara,
      pasos: match.paso,
      congelado: match.congelado,
      entrada,
      eventos: registro.slice(),
      efectos: efectos.lista(),
      luchadores: match.luchadores.map((f) => ({
        id: f.id, estado: f.estado, anim: f.anim, frame: f.frame, x: f.x, y: f.y, altura: f.altura,
        mirando: f.mirando, medio: medioDe(f), vida: f.vida, vidaMax: f.stats.vida, ataque: f.ataque?.id ?? null,
      })),
    }),
  };
}
