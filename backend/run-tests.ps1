$ErrorActionPreference = "Stop"
$BackendDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDirectory = Split-Path -Parent $BackendDirectory
$ProjectPython = Join-Path $ProjectDirectory ".venv312\Scripts\python.exe"
Set-Location $BackendDirectory

if (Test-Path $ProjectPython) {
    & $ProjectPython -m pytest
} else {
    python -m pytest
}

