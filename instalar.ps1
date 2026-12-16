# instalar.ps1 — Instalacion y arranque automatico del experimento Auto Vibe Coding
# Hace TODO lo de LEEME.md por ti:
#   1. Se eleva a administrador
#   2. Evita que la PC se duerma
#   3. Pausa OneDrive
#   4. Instala lo que falte: Git, Node.js, Python, Claude Code
#   5. Verifica tu sesion de Claude (y te abre el login si hace falta)
#   6. Arranca la CAMPANA AUTONOMA en 3 ventanas: pilotos, analista, escalamiento... hasta el 100%
#
# No pregunta nada (salvo el login de Claude si no tienes sesion). Si se interrumpe, ejecutalo de nuevo y continua.
#
# Uso:  clic derecho > "Ejecutar con PowerShell"
#   o:  powershell -ExecutionPolicy Bypass -File .\instalar.ps1

$ErrorActionPreference = "Continue"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path

# ───────────── 1) Elevar a administrador ─────────────
$esAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $esAdmin) {
    Write-Host "Solicitando permisos de administrador..." -ForegroundColor Cyan
    Start-Process powershell -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$($MyInvocation.MyCommand.Path)`""
    exit
}

Set-Location -LiteralPath $aqui
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$env:PYTHONIOENCODING = "utf-8"
$host.UI.RawUI.WindowTitle = "INSTALADOR - Experimento Auto Vibe Coding"
Start-Transcript -Path (Join-Path $aqui "instalacion.log") -Append | Out-Null

function Titulo($t)  { Write-Host "`n==== $t ====" -ForegroundColor Cyan }
function Ok($t)      { Write-Host "  [OK] $t" -ForegroundColor Green }
function Aviso($t)   { Write-Host "  [!]  $t" -ForegroundColor Yellow }
function Falla($t)   { Write-Host "  [X]  $t" -ForegroundColor Red }
function Pregunta($t, $def = "S") {
    $r = Read-Host "  $t [S/N] (Enter = $def)"
    if ([string]::IsNullOrWhiteSpace($r)) { $r = $def }
    return $r.Trim().ToUpper().StartsWith("S")
}
function Salir($codigo) {
    Stop-Transcript | Out-Null
    Read-Host "`nEnter para cerrar"
    exit $codigo
}
function RefrescarPath {
    $maquina = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $usuario = [Environment]::GetEnvironmentVariable("Path", "User")
    $extra = @("$env:USERPROFILE\.local\bin", "$env:APPDATA\npm", "$env:ProgramFiles\Git\cmd", "$env:ProgramFiles\nodejs")
    $env:Path = (@($maquina, $usuario) + $extra) -join ";"
}
function Existe($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

Write-Host @"

  ============================================================
     EXPERIMENTO AUTO VIBE CODING - instalacion automatica
     CORE Consultoria de Sistemas
  ============================================================
  Carpeta: $aqui
"@ -ForegroundColor White

# ───────────── 2) Que la PC no se duerma ─────────────
Titulo "1/6  Energia"
powercfg /change standby-timeout-ac 0 | Out-Null
powercfg /change hibernate-timeout-ac 0 | Out-Null
Ok "Suspension desactivada con corriente (al terminar: powercfg /change standby-timeout-ac 30)"

# ───────────── 3) OneDrive ─────────────
Titulo "2/6  OneDrive"
if ($aqui -like "*OneDrive*") {
    Get-Process OneDrive -ErrorAction SilentlyContinue | Stop-Process -Force
    Ok "OneDrive cerrado para que no sincronice miles de archivos (reabrelo desde Inicio al terminar)."
} else {
    Ok "La carpeta no esta en OneDrive."
}

# ───────────── 4) Requisitos ─────────────
Titulo "3/6  Requisitos"
RefrescarPath
$tieneWinget = Existe "winget"
$paquetes = @(
    @{ Cmd = "git";    Id = "Git.Git";              Nombre = "Git" },
    @{ Cmd = "node";   Id = "OpenJS.NodeJS.LTS";    Nombre = "Node.js LTS" }
)
foreach ($p in $paquetes) {
    $hay = (Existe $p.Cmd) -or ($p.Alt -and (Existe $p.Alt))
    if ($hay) { Ok "$($p.Nombre) instalado"; continue }
    if (-not $tieneWinget) {
        Falla "Falta $($p.Nombre) y no hay winget para instalarlo. Instalalo a mano (ver LEEME.md) y vuelve a correr este script."
        Salir 1
    }
    Aviso "Instalando $($p.Nombre)..."
    winget install --id $p.Id -e --silent --accept-package-agreements --accept-source-agreements --scope machine
    RefrescarPath
    if ((Existe $p.Cmd) -or ($p.Alt -and (Existe $p.Alt))) { Ok "$($p.Nombre) instalado" }
    else { Falla "No se pudo instalar $($p.Nombre). Instalalo a mano y vuelve a correr este script."; Salir 1 }
}

if (Existe "claude") {
    Ok "Claude Code instalado ($(claude --version 2>$null))"
} else {
    Aviso "Instalando Claude Code..."
    try { Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression } catch { Aviso "Instalador nativo fallo: $_" }
    RefrescarPath
    if (-not (Existe "claude") -and (Existe "npm")) {
        Aviso "Probando con npm..."
        npm install -g @anthropic-ai/claude-code
        RefrescarPath
    }
    if (Existe "claude") { Ok "Claude Code instalado" } else { Falla "No se pudo instalar Claude Code."; Salir 1 }
}

# Python: hay que ignorar el acceso directo falso de Microsoft Store ("python" que abre la tienda)
. (Join-Path $aqui "buscar_python.ps1")
$py = Get-PythonReal
if (-not $py) {
    if (-not $tieneWinget) { Falla "No hay Python real y no hay winget. Instala Python 3.12 desde python.org (marca 'Add to PATH')."; Salir 1 }
    Aviso "No hay Python real (solo el acceso directo de Microsoft Store). Instalando Python 3.12..."
    winget install --id Python.Python.3.12 -e --silent --accept-package-agreements --accept-source-agreements --scope machine
    if ($LASTEXITCODE -ne 0) {
        winget install --id Python.Python.3.12 -e --silent --accept-package-agreements --accept-source-agreements
    }
    RefrescarPath
    $py = Get-PythonReal
}
if ($py) { Ok "Python real: $py" } else { Falla "No se pudo instalar Python. Instala Python 3.12 desde python.org (marca 'Add to PATH') y vuelve a correr este script."; Salir 1 }

# ───────────── 6) Sesion de Claude ─────────────
Titulo "4/6  Sesion de Claude Code"
New-Item -ItemType Directory -Force -Path (Join-Path $aqui "trabajador") | Out-Null
function ProbarClaude {
    Push-Location (Join-Path $aqui "trabajador")
    $salida = "responde solo: OK" | claude -p --model haiku --output-format json 2>&1 | Out-String
    Pop-Location
    return ($salida -match '"is_error"\s*:\s*false')
}
$intentos = 0
while (-not (ProbarClaude)) {
    $intentos++
    if ($intentos -gt 2) { Falla "No pude confirmar la sesion de Claude Code."; Salir 1 }
    Aviso "Claude Code no tiene sesion iniciada (o no confia en la carpeta)."
    Write-Host "  Se abrira Claude Code aqui mismo:" -ForegroundColor White
    Write-Host "   - Inicia sesion con tu cuenta de Claude (se abre el navegador)" -ForegroundColor White
    Write-Host "   - Si pregunta si confias en la carpeta, responde que SI" -ForegroundColor White
    Write-Host "   - Luego escribe /exit para volver a este instalador" -ForegroundColor White
    Read-Host "  Enter para abrir Claude Code"
    Push-Location (Join-Path $aqui "trabajador"); claude; Pop-Location
}
Ok "Claude Code responde correctamente"

# ───────────── 5) Campana autonoma ─────────────
Titulo "5/6  Campana autonoma"
& $py "campana.py" "--preparar"
$reg = Join-Path $aqui "corridas\registro.json"
if (Test-Path $reg) {
    $r = Get-Content $reg -Raw -Encoding UTF8 | ConvertFrom-Json
    Ok "Corridas previas: $($r.corridas.Count). La campana continua donde se quedo."
    if ($r.siguiente_sugerida) { Ok "Siguiente paso previsto: $($r.siguiente_sugerida.fase)" }
} else {
    Ok "Primera vez: la campana empieza con el Piloto de 10 vueltas."
}
Write-Host @"

  Desde aqui ya no se te pregunta nada. El sistema, solo:
    1. Corre un piloto de 10 vueltas (orquestador Opus + trabajador Sonnet con subagentes).
    2. Lo califica: REPETIR (hubo dependencia humana), APTA (cero dependencia) o COMPLETADO (100%).
    3. Si hay que repetir, el AGENTE ANALISTA (Opus) diagnostica la corrida y reescribe los prompts.
    4. Repite o escala (10 -> 100 -> 200 -> 400 vueltas) hasta llegar al 100% del desarrollo.
  Todo queda documentado en corridas\ (bitacora, registro, reportes y cada corrida archivada).
"@ -ForegroundColor White

# ───────────── 6) Arranque ─────────────
Titulo "6/6  Arranque"
Write-Host @"
  Se abriran 3 ventanas como administrador:
    - ORQUESTADOR (azul)  : lo que revisa y ordena Opus
    - TRABAJADOR  (verde) : lo que hace Sonnet y sus subagentes
    - OBSERVADOR          : la campana (relay + analista). Tecla i = intervenir, Ctrl+C = detener
  Para tu experimento: no toques nada. Cualquier intervencion queda registrada y cuenta.
"@ -ForegroundColor White
Stop-Transcript | Out-Null
& (Join-Path $aqui "iniciar.ps1")
