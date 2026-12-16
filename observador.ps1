# observador.ps1 — Ventana OBSERVADOR: ejecuta la CAMPAÑA AUTÓNOMA (campana.py), que encadena corridas:
#   relay (orquestador <-> trabajador) -> veredicto -> agente analista -> nueva corrida -> ... -> COMPLETADO
# Lo abre iniciar.ps1. Si la campaña se cae, la reinicia sola:
#   Código 0 = la campaña terminó (objetivo logrado, no convergió, o Ctrl+C) -> se detiene.
#   Otro     = se cayó -> espera 1 min y reanuda.

$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $aqui
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$env:PYTHONIOENCODING = "utf-8"
$host.UI.RawUI.WindowTitle = "OBSERVADOR - campaña autónoma (tecla i = intervenir, Ctrl+C = detener)"

. (Join-Path $aqui "buscar_python.ps1")
$py = Get-PythonReal
if (-not $py) {
    Write-Host "ERROR: no encuentro un Python real (solo el acceso directo de Microsoft Store). Corre instalar.ps1." -ForegroundColor Red
    Read-Host "Enter para salir"
    exit 1
}

$reinicios = 0
$env:CAMPANA_AUTOREINICIO = "0"
while ($true) {
    & $py "campana.py"
    $codigo = $LASTEXITCODE
    if ($codigo -eq 0) {
        Write-Host "`nCampaña terminada. Revisa corridas\BITACORA_EXPERIMENTO.md y corridas\reporte_comparativo.html" -ForegroundColor Green
        break
    }
    $reinicios++
    if ($reinicios -gt 50) {
        Write-Host "Demasiados reinicios (50). Me detengo para que revises corridas\campana.log" -ForegroundColor Red
        break
    }
    $env:CAMPANA_AUTOREINICIO = "1"
    Write-Host ("`n[{0}] La campaña salio con codigo {1}. Autorreinicio #{2} en 60 s... (Ctrl+C para cancelar)" -f (Get-Date -Format "HH:mm:ss"), $codigo, $reinicios) -ForegroundColor Yellow
    Start-Sleep -Seconds 60
}
