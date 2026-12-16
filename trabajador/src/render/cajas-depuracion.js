// Dibujo de depuración (?cajas=1): hurtbox, hitbox activa y caja de empuje. Solo lee el estado.
import { ALTO_PANTALLA } from '../core/constantes.js';
import { hurtbox, cajaEmpuje } from '../core/cajas.js';
import { hitbox } from '../core/combate.js';
import { cajaProyectil } from '../core/proyectil.js';

const TIPOS = [
  { nombre: 'Hurtbox', borde: '#00ff66', relleno: 'rgba(0, 255, 102, 0.18)', caja: hurtbox },
  { nombre: 'Hitbox', borde: '#ff1f3d', relleno: 'rgba(255, 31, 61, 0.45)', caja: hitbox },
  { nombre: 'Empuje', borde: '#ffe600', relleno: null, caja: cajaEmpuje },
];

export function dibujarCajas(ctx, estado) {
  const camaraX = Math.round(estado.camara.x);
  ctx.save();
  ctx.lineWidth = 1;
  // Primero empuje y hurtbox; la hitbox queda encima.
  for (const { borde, relleno, caja } of [TIPOS[2], TIPOS[0], TIPOS[1]]) {
    for (const l of estado.luchadores) {
      // Derribado es invulnerable: no tiene hurtbox que mostrar.
      const c = caja === hurtbox && l.estado === 'caer' ? null : caja(l);
      if (!c) continue;
      const x = Math.round(c.x) - camaraX;
      const y = Math.round(c.y);
      if (relleno) {
        ctx.fillStyle = relleno;
        ctx.fillRect(x, y, Math.round(c.ancho), Math.round(c.alto));
      }
      ctx.strokeStyle = borde;
      ctx.strokeRect(x + 0.5, y + 0.5, Math.round(c.ancho) - 1, Math.round(c.alto) - 1);
    }
  }
  ctx.strokeStyle = TIPOS[1].borde;
  for (const p of estado.proyectiles) {
    const c = cajaProyectil(p);
    ctx.strokeRect(Math.round(c.x) - camaraX + 0.5, Math.round(c.y) + 0.5, c.ancho - 1, c.alto - 1);
  }
  // Leyenda, sobre el suelo para no tapar el HUD ni los carteles.
  const y = ALTO_PANTALLA - 18;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.fillRect(6, y, 228, 14);
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  TIPOS.forEach(({ nombre, borde }, i) => {
    ctx.fillStyle = borde;
    ctx.fillRect(12 + i * 76, y + 3, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(nombre, 24 + i * 76, y + 7);
  });
  ctx.restore();
}
