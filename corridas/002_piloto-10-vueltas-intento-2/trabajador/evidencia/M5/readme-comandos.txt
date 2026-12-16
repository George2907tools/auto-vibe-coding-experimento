COMANDOS DEL README COMPROBADOS - 2026-12-16 05:23:30 (vuelta 010)

1) npm start (con PORT=0 para tomar un puerto libre; detenido a los 15 s)
   
   > rudos-pixel-arena@0.1.0 start
   > node tools/servidor.js
   
   Servidor en http://127.0.0.1:54836/
   GET / -> 200 text/html; charset=utf-8
   GET /src/main.js -> 200
   El puerto por defecto 8080 se tomo de tools/servidor.js; no se arranco en 8080.

2) npm test
   ℹ tests 249
   ℹ pass 249
   ℹ fail 0
   ℹ duration_ms 47312.6896

3) py -3.12 -m venv <temporal> + pip install -r requirements.txt (en tests/tmp-doc/venv, luego borrado; no se recreo .venv)
   Successfully installed greenlet-3.5.6 pillow-13.0.0 playwright-1.66.0
   exit 0

4) Scripts de tools/assets, en el orden del README, con el Python de ese entorno.
   Ejecutados sobre una COPIA (tests/tmp-doc/copia) para no escribir en assets/ ni evidencia/M0/.
   generar_sprites -> exit 0
   hoja_contactos -> exit 0
   generar_fondos -> exit 0
   generar_efectos -> exit 0
   generar_audio -> exit 0
   validar_assets -> exit 0
   armar_manifiesto -> exit 0
   sha256 de los 31 archivos de assets/: regenerados identicos a los del proyecto.

NO ejecutado: npm run regresion (se corre al final de la vuelta).
