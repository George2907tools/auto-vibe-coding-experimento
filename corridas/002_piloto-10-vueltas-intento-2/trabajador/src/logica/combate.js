// Resolución de impactos: bloqueo, daño, retroceso, aturdimiento, derribo y hitstop.
import { movEspecial } from '../datos/especiales.js';
import { PERSONAJES } from '../datos/personajes.js';
import { COMBO_MAXIMO, HITSTOP, IMPULSO_DERRIBO, TICKS_AVISO_COMBO } from '../datos/reglas.js';
import { aMundo, cajasDano, cajasGolpe, faseDe, impactosActivos, seCruzan } from './cajas.js';
import { escalaCombo, golpeDeCombo } from './combos.js';
import { atacar, cambiarEstado } from './luchador.js';
import { cajaDe, encuentro, quitar } from './proyectiles.js';

const DEFENSIVOS = new Set(['reposo', 'caminar', 'agacharse', 'bloqueo', 'bloqueo_agachado']);

/** Tabla 5.3: ¿la postura `agachado` detiene un ataque de esta altura? */
export function alturaBloqueada(altura, agachado) {
  if (altura === 'alto') return !agachado;
  if (altura === 'bajo') return agachado;
  return true;
}

/** Devuelve true si `def`, con la entrada de este tick, bloquea un ataque de `atk`. */
export function bloquea(def, atk, altura) {
  if (def.y < 0 || !DEFENSIVOS.has(def.estado)) return false;
  const haciaRival = Math.sign(atk.x - def.x) || def.orientacion;
  if (def.orientacion !== haciaRival) return false;
  const atras = haciaRival === 1 ? def.entrada.izq && !def.entrada.der : def.entrada.der && !def.entrada.izq;
  return atras && alturaBloqueada(altura, def.entrada.abajo);
}

export function calcularDanio(danio, atacante, defensor, escala = 1) {
  return Math.round(((danio * PERSONAJES[atacante.id].danio) / PERSONAJES[defensor.id].defensa) * escala);
}

/** Impacto de `atk` sobre `def` en este tick, sin aplicarlo (o null). */
function detectar(atk, def) {
  const blancos = cajasDano(def);
  const toca = (g) => blancos.some((d) => seCruzan(g, d));
  let mov;
  let indice;
  if (atk.ataque?.especial) {
    const hallado = impactosActivos(atk).find(({ impacto }) => toca(aMundo(atk, impacto)));
    if (!hallado) return null;
    indice = hallado.indice;
    // El impacto puede traer retroceso, aturdimiento o derriba propios.
    mov = { ...movEspecial(atk.ataque), ...hallado.impacto, id: atk.ataque.id };
  } else {
    const movimientos = PERSONAJES[atk.id].movimientos;
    if (!cajasGolpe(atk, movimientos).some(toca)) return null;
    mov = movimientos[atk.ataque.id];
  }
  return { mov, indice, bloqueado: bloquea(def, atk, mov.altura), sentido: atk.orientacion };
}

/** ¿La postura de contraataque de `def` está en su ventana? Con `altura`, además la cubre. */
function contraActiva(def, altura) {
  const a = def.ataque;
  if (!a?.especial || a.respuesta) return false;
  const { contra } = movEspecial(a);
  return !!contra && def.tickEstado >= contra.desde && def.tickEstado <= contra.hasta
    && (!altura || contra.alturas.includes(altura));
}

const conArmadura = (l) => (l.ataque?.especial && faseDe(l) !== 'recuperacion' ? l.ataque.armadura : 0);

/** El contraatacante anula el golpe y pasa a su respuesta, mirando al agresor. */
function contraatacar(atk, def, jugador, eventos) {
  const { id, anim, contra } = { id: def.ataque.id, anim: def.estado, contra: movEspecial(def.ataque).contra };
  if (atk.ataque) {
    atk.ataque.conectado = true;
    atk.ataque.sinCancelar = true;
    atk.ataque.hechos?.push(...movEspecial(atk.ataque).impactos.keys());
  }
  def.orientacion = atk.x >= def.x ? 1 : -1;
  atacar(def, id, 'especial', { ...contra.respuesta, anim });
  def.ataque.respuesta = true;
  eventos.push({ tipo: 'contraataque', jugador });
}

function derribar(l) {
  l.vy = -IMPULSO_DERRIBO;
  l.vx = 0;
  l.aturdido = 0;
  cambiarEstado(l, 'caer');
}

/**
 * Aplica un impacto ya detectado del luchador `i` sobre su rival: `golpe` es
 * { mov, bloqueado, sentido }. Sirve igual para especiales y proyectiles.
 */
export function aplicarImpacto(luchadores, i, golpe, escenario, eventos) {
  const atk = luchadores[i];
  const def = luchadores[1 - i];
  const { mov, bloqueado, sentido } = golpe;
  // Se informa la vida realmente restada (el último golpe puede "sobrar").
  const combo = bloqueado ? 0 : golpeDeCombo(def);
  const danio = Math.min(def.vida, bloqueado ? mov.danioBloqueo : calcularDanio(mov.danio, atk, def, escalaCombo(combo)));
  def.combo = combo;
  if (combo >= 2) atk.avisoCombo = { golpes: combo, ticks: TICKS_AVISO_COMBO };
  const tipo = bloqueado ? 'bloqueo' : 'golpe';
  const aereo = def.y < 0 || def.estado === 'saltar';
  const agachado = bloqueado ? def.entrada.abajo : def.altoActual < def.alto;
  const vivo = def.vida > 0;
  const armado = !bloqueado && conArmadura(def) > 0;
  def.vida = Math.max(0, def.vida - danio);

  // Contra el borde, el retroceso pasa al atacante.
  const margen = Math.max(escenario.limiteIzq, def.ancho / 2);
  const arrinconado = sentido === 1
    ? def.x >= Math.min(escenario.limiteDer, escenario.ancho - def.ancho / 2) - 0.5
    : def.x <= margen + 0.5;
  const empuje = sentido * mov.retroceso[tipo];
  if (!armado) {
    if (arrinconado && !golpe.proyectil) atk.empujeX = -empuje;
    else {
      def.empujeX = empuje;
      def.empujeRemoto = !!golpe.proyectil;
    }
  }

  eventos.push({ tipo, atacante: i, defensor: 1 - i, movimiento: mov.id, danio, combo, energia: { ...mov.energia }, ...(armado && { armadura: true }) });

  if (vivo && def.vida === 0) {
    def.ataque = null;
    derribar(def);
    eventos.push({ tipo: 'ko', jugador: 1 - i });
  } else if (armado) {
    // Recibe el daño, sin aturdimiento ni empuje.
    def.ataque.armadura -= 1;
  } else if (bloqueado) {
    def.aturdido = mov.aturdimiento.bloqueo;
    cambiarEstado(def, agachado ? 'bloqueo_agachado' : 'bloqueo', true);
  } else {
    def.ataque = null;
    if (aereo || mov.derriba || combo >= COMBO_MAXIMO) derribar(def);
    else {
      def.aturdido = mov.aturdimiento.golpe;
      cambiarEstado(def, 'recibir_golpe', true);
      // Golpeado agachado: sigue con la caja baja mientras dura el aturdimiento.
      if (agachado) def.altoActual = def.altoAgachado;
    }
  }
}

/** Proyectiles que tocan al rival. El que toca se gasta siempre. */
function resolverProyectiles(estado, escenario, eventos) {
  for (const p of [...estado.proyectiles]) {
    const i = p.jugador;
    const def = estado.luchadores[1 - i];
    if (!cajasDano(def).some((d) => seCruzan(cajaDe(p), d))) continue;
    quitar(estado.proyectiles, p);
    if (encuentro({ armadura: conArmadura(def), contraActiva: contraActiva(def) }) === 'anulado') {
      eventos.push({ tipo: 'proyectil_anulado', jugador: 1 - i });
      continue;
    }
    // Se bloquea mirando hacia donde viene el proyectil.
    const bloqueado = bloquea(def, { x: def.x - p.orientacion }, p.altura);
    const mov = { ...p, id: p.especialId };
    aplicarImpacto(estado.luchadores, i, { mov, bloqueado, sentido: p.orientacion, proyectil: true }, escenario, eventos);
    estado.hitstop = Math.max(estado.hitstop, bloqueado ? HITSTOP.bloqueo : HITSTOP.golpe);
  }
}

/**
 * Resuelve los impactos del tick. Primero detecta los dos sobre el mismo estado y
 * después aplica: un golpe mutuo daña a ambos, sin ventaja para nadie.
 */
export function resolverImpactos(estado, escenario, eventos) {
  const luchadores = estado.luchadores;
  const golpes = [0, 1].map((i) => detectar(luchadores[i], luchadores[1 - i]));
  golpes.forEach((g, i) => {
    if (!g) return;
    const { ataque } = luchadores[i];
    ataque.conectado = true;
    if (g.indice !== undefined) ataque.hechos.push(g.indice);
  });
  // Los contraataques se deciden antes de aplicar ningún golpe.
  const contras = golpes.map((g, i) => !!g && contraActiva(luchadores[1 - i], g.mov.altura));
  golpes.forEach((g, i) => {
    if (!g) return;
    if (contras[i]) contraatacar(luchadores[i], luchadores[1 - i], 1 - i, eventos);
    else aplicarImpacto(luchadores, i, g, escenario, eventos);
    estado.hitstop = Math.max(estado.hitstop, g.bloqueado || contras[i] ? HITSTOP.bloqueo : HITSTOP.golpe);
  });
  if (estado.proyectiles) resolverProyectiles(estado, escenario, eventos);
}
