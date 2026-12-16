# iniciar.ps1 — Arranca el experimento Auto Vibe Coding
# Abre 3 ventanas de PowerShell COMO ADMINISTRADOR:
#   1. ORQUESTADOR  (espejo en vivo de Opus)
#   2. TRABAJADOR   (espejo en vivo de Sonnet + subagentes)
#   3. OBSERVADOR   (la campaña autónoma: relay + analista + corridas; aqui intervienes con la tecla i)
#
# Uso:  powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
#   (la campaña decide sola si continúa la corrida en curso, repite, escala o ya terminó)

$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1) Elevar a administrador (un solo aviso de UAC; las 3 ventanas heredan el permiso)
$esAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $esAdmin) {
    $argumentos = "-NoProfile -ExecutionPolicy Bypass -File `"$($MyInvocation.MyCommand.Path)`""
    Write-Host "Solicitando permisos de administrador..." -ForegroundColor Cyan
    Start-Process powershell -Verb RunAs -ArgumentList $argumentos
    exit
}

Set-Location -LiteralPath $aqui
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$env:PYTHONIOENCODING = "utf-8"

. (Join-Path $aqui "buscar_python.ps1")
$py = Get-PythonReal
if (-not $py) {
    Write-Host "ERROR: no encuentro un Python real (solo el acceso directo de Microsoft Store). Corre instalar.ps1." -ForegroundColor Red
    Read-Host "Enter para salir"
    exit 1
}

# 2) Verificaciones
foreach ($cmd in @("claude", "git", $py)) {
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Host "ERROR: no encuentro '$cmd'. Revisa LEEME.md (Paso 1)." -ForegroundColor Red
        Read-Host "Enter para salir"
        exit 1
    }
}

# 3) Preparar espejos (la campaña prepara cada corrida por su cuenta)
& $py "campana.py" "--preparar"
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR al preparar la carpeta." -ForegroundColor Red
    Read-Host "Enter para salir"
    exit 1
}

# 4) Abrir las 3 ventanas (ya como administrador)
$espejos = @(
    @{ Titulo = "ORQUESTADOR (Opus) - espejo en vivo"; Log = "orquestador.log"; Color = "DarkBlue" },
    @{ Titulo = "TRABAJADOR (Sonnet + Haiku + Opus) - espejo en vivo"; Log = "trabajador.log"; Color = "DarkGreen" }
)
foreach ($e in $espejos) {
    $ruta = Join-Path $aqui ("espejo\" + $e.Log)
    $cmdEspejo = "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; `$host.UI.RawUI.WindowTitle='$($e.Titulo)'; `$host.UI.RawUI.BackgroundColor='$($e.Color)'; Clear-Host; Write-Host '$($e.Titulo)' -ForegroundColor Yellow; Get-Content -LiteralPath '$ruta' -Wait -Tail 60 -Encoding UTF8"
    Start-Process powershell -ArgumentList @("-NoExit", "-NoProfile", "-Command", $cmdEspejo)
}

$obs = Join-Path $aqui "observador.ps1"
$argsObs = @("-NoExit", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "`"$obs`"")
Start-Process powershell -ArgumentList $argsObs

Write-Host "Listo: se abrieron ORQUESTADOR, TRABAJADOR y OBSERVADOR. Puedes cerrar esta ventana." -ForegroundColor Green
Start-Sleep -Seconds 4
