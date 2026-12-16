# buscar_python.ps1 — Encuentra un Python REAL (ignora el acceso directo falso de Microsoft Store)
# Se usa con:  . .\buscar_python.ps1 ;  $py = Get-PythonReal

function Test-PythonReal($exe) {
    if (-not $exe) { return $false }
    if ($exe -like "*\WindowsApps\*") { return $false }   # alias de Microsoft Store: no es Python
    try {
        $v = & $exe --version 2>&1 | Out-String
        return ($v -match "Python 3\.(\d+)" -and [int]$Matches[1] -ge 10)
    } catch { return $false }
}

function Get-PythonReal {
    # 1) Comandos en el PATH
    foreach ($c in @("py", "python", "python3")) {
        $cmd = Get-Command $c -ErrorAction SilentlyContinue
        if ($cmd -and (Test-PythonReal $cmd.Source)) { return $cmd.Source }
    }
    # 2) Rutas de instalación típicas
    $rutas = @(
        "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe",
        "$env:ProgramFiles\Python3*\python.exe",
        "${env:ProgramFiles(x86)}\Python3*\python.exe",
        "C:\Python3*\python.exe",
        "$env:WINDIR\py.exe"
    )
    foreach ($r in $rutas) {
        $hallado = Get-ChildItem -Path $r -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
        if ($hallado -and (Test-PythonReal $hallado.FullName)) { return $hallado.FullName }
    }
    return $null
}
