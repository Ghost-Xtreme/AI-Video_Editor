$ErrorActionPreference = "Stop"

$BackendDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDirectory = Split-Path -Parent $BackendDirectory
$ProjectPython = Join-Path $ProjectDirectory ".venv312\Scripts\python.exe"

Set-Location $BackendDirectory

if (Test-Path $ProjectPython) {
    & $ProjectPython -m uvicorn main:app --host 127.0.0.1 --port 8000
} else {
    python -m uvicorn main:app --host 127.0.0.1 --port 8000
}

