# jugar.ps1 — Cierre del experimento y validación humana del juego
# 1. Restaura la suspensión de la PC (30 min con corriente)
# 2. Vuelve a abrir OneDrive
# 3. (Opcional, con -Respaldo) crea un ZIP del experimento sin node_modules ni .venv
# 4. Crea la plantilla VALIDACION_HUMANA.md para documentar tu sesión de juego
# 5. Levanta el juego en http://127.0.0.20:8080 (sin tocar el código que hizo la IA) y lo abre en el navegador
#
# Uso:  clic derecho > "Ejecutar con PowerShell"
#   o:  powershell -ExecutionPolicy Bypass -File .\jugar.ps1
#       powershell -ExecutionPolicy Bypass -File .\jugar.ps1 -Respaldo
#       powershell -ExecutionPolicy Bypass -File .\jugar.ps1 -IP 127.0.0.20 -Puerto 8090
param(
    [string]$IP = "127.0.0.20",
    [int]$Puerto = 8080,
    [switch]$Respaldo
)

$ErrorActionPreference = "Continue"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $aqui
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$host.UI.RawUI.WindowTitle = "RUDOS: Pixel Arena - cierre del experimento"

function Titulo($t) { Write-Host "`n==== $t ====" -ForegroundColor Cyan }
function Ok($t)     { Write-Host "  [OK] $t" -ForegroundColor Green }
function Aviso($t)  { Write-Host "  [!]  $t" -ForegroundColor Yellow }
function Falla($t)  { Write-Host "  [X]  $t" -ForegroundColor Red }

# ───────────── 1) Suspensión ─────────────
Titulo "1/5  Suspension de la PC"
powercfg /change standby-timeout-ac 30 2>$null
if ($LASTEXITCODE -eq 0) {
    Ok "Suspension restaurada: 30 min con corriente."
} else {
    Aviso "Se necesita permiso de administrador para restaurarla; acepta el aviso de Windows."
    Start-Process powershell -Verb RunAs -Wait -ArgumentList "-NoProfile -Command powercfg /change standby-timeout-ac 30; powercfg /change hibernate-timeout-ac 0"
    Ok "Suspension restaurada: 30 min con corriente."
}

# ───────────── 2) OneDrive ─────────────
Titulo "2/5  OneDrive"
if (Get-Process OneDrive -ErrorAction SilentlyContinue) {
    Ok "OneDrive ya esta abierto."
} else {
    $rutas = @("$env:LOCALAPPDATA\Microsoft\OneDrive\OneDrive.exe",
               "$env:ProgramFiles\Microsoft OneDrive\OneDrive.exe",
               "${env:ProgramFiles(x86)}\Microsoft OneDrive\OneDrive.exe")
    $exe = $rutas | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($exe) {
        Start-Process $exe -ArgumentList "/background"
        Ok "OneDrive abierto; volvera a sincronizar la carpeta del experimento."
    } else {
        Aviso "No encontre OneDrive; abrelo desde el menu Inicio."
    }
}

# ───────────── 3) Respaldo (opcional) ─────────────
Titulo "3/5  Respaldo del experimento"
if ($Respaldo) {
    $padre = Split-Path -Parent $aqui
    $nombre = Split-Path -Leaf $aqui
    $zip = Join-Path $padre ("{0}_respaldo_{1}.zip" -f $nombre, (Get-Date -Format "yyyyMMdd_HHmm"))
    Write-Host "  Creando $zip (sin node_modules, .venv ni __pycache__)..." -ForegroundColor White
    tar.exe -a -c -f "$zip" --exclude=node_modules --exclude=.venv --exclude=__pycache__ -C "$padre" "$nombre"
    if ($LASTEXITCODE -eq 0 -and (Test-Path $zip)) {
        Ok ("Respaldo listo: {0} ({1:N1} MB)" -f $zip, ((Get-Item $zip).Length / 1MB))
    } else {
        Falla "No se pudo crear el respaldo."
    }
} else {
    Ok "Omitido (para crearlo, ejecuta con -Respaldo)."
}

# ───────────── 4) Plantilla de validación humana ─────────────
Titulo "4/5  Plantilla de validacion humana"
$plantilla = Join-Path $aqui "VALIDACION_HUMANA.md"
if (Test-Path $plantilla) {
    Ok "VALIDACION_HUMANA.md ya existe; no se sobrescribe."
} else {
    $fecha = Get-Date -Format "yyyy-MM-dd HH:mm"
    @"
# Validación humana del producto — RUDOS: Pixel Arena

Sesión de juego posterior a la campaña 1. **No cuenta como intervención humana**: la campaña terminó el 2026-12-16 a las 08:20 con veredicto COMPLETADO. Esta validación responde la reserva que el propio orquestador declaró: *"ninguna persona lo ha jugado ni escuchado"*.

- **Fecha y hora:** $fecha
- **Quién juega:**
- **Equipo, navegador y teclado:**
- **Dirección usada:** http://${IP}:$Puerto/

## Lista de verificación (marca con x)

### Arranque y menús
- [ ] El juego carga sin errores visibles
- [ ] Pantalla de título y menú principal
- [ ] Selección de personaje y de escenario
- [ ] Pausa (Escape) y menú de opciones

### Combate
- [ ] Caminar, saltar, agacharse
- [ ] Golpes y patadas altos, bajos y aéreos
- [ ] Bloqueo de pie y agachado
- [ ] Combos (ej. golpe, golpe, patada)
- [ ] Especiales de al menos 4 personajes (secuencias del README)
- [ ] Barra de energía y especiales con costo
- [ ] Rounds al mejor de 3, cronómetro y pantallas de KO

### Modos
- [ ] Versus con dos personas en el mismo teclado
- [ ] Arcade en Normal hasta el jefe (Obsidiana) y el final del personaje
- [ ] IA en Fácil, Normal y Difícil (¿se siente justa?)

### Sonido y opciones
- [ ] Música de menú y de pelea
- [ ] Efectos de golpe, bloqueo, especial y KO
- [ ] Control de volumen
- [ ] Reasignar controles

## Calificación (1 = muy mal, 5 = excelente)

| Aspecto | Calificación | Comentario |
|---|---|---|
| Diversión | | |
| Control y respuesta | | |
| Arte de personajes y escenarios | | |
| Música y efectos | | |
| Dificultad de la IA | | |
| Estabilidad (sin errores ni congelamientos) | | |

## Bugs encontrados por el humano

| # | Qué pasó | Cómo reproducirlo | Gravedad |
|---|---|---|---|
| 1 | | | |

## Conclusión del investigador

(¿El producto cumple lo que prometen las pruebas automáticas? ¿Qué no detectaron las pruebas?)

---
CORE Consultoría de Sistemas · Conectamos tecnología, impulsamos soluciones
"@ | Set-Content -Path $plantilla -Encoding UTF8
    Ok "Creada VALIDACION_HUMANA.md; anota ahi tu sesion de juego."
}
Start-Process notepad.exe -ArgumentList "`"$plantilla`""

# ───────────── 5) Servidor y navegador ─────────────
Titulo "5/5  Juego"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Falla "No encuentro Node.js; instalalo o ejecuta instalar.ps1."
    Read-Host "Enter para salir"; exit 1
}
if (-not (Test-Path (Join-Path $aqui "trabajador\index.html"))) {
    Falla "No encuentro trabajador\index.html."
    Read-Host "Enter para salir"; exit 1
}
# Buscar un puerto libre en esa IP
$p = $Puerto
for ($i = 0; $i -lt 20; $i++) {
    $ocupado = Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue |
               Where-Object { $_.LocalAddress -eq $IP -or $_.LocalAddress -eq "0.0.0.0" -or $_.LocalAddress -eq "::" }
    if (-not $ocupado) { break }
    Aviso "El puerto $p esta ocupado; pruebo el $($p + 1)."
    $p++
}
$url = "http://${IP}:$p/"
$cmdServidor = "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; `$host.UI.RawUI.WindowTitle='Servidor RUDOS ($url)'; Set-Location -LiteralPath '$aqui'; node servir_juego.mjs --host $IP --port $p"
Start-Process powershell -ArgumentList @("-NoExit", "-NoProfile", "-Command", $cmdServidor)

$listo = $false
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 500
    try { Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2 | Out-Null; $listo = $true; break } catch {}
}
if ($listo) {
    Ok "Servidor listo en $url"
    Start-Process $url
    Ok "Juego abierto en tu navegador. El sonido empieza con la primera tecla."
} else {
    Falla "El servidor no respondio en $url. Revisa la ventana 'Servidor RUDOS'."
}

Write-Host @"

  Controles: J1 = WASD + F (golpe) / G (patada) / Enter (pausa)
             J2 = flechas + K (golpe) / L (patada) / P (pausa)
  Especiales y detalles: trabajador\README.md
  Para detener el juego: cierra la ventana 'Servidor RUDOS' o presiona Ctrl+C en ella.
"@ -ForegroundColor White
Read-Host "Enter para cerrar esta ventana"
