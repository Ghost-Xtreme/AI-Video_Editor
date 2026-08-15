@echo off
setlocal
cd /d "%~dp0"

if exist "..\.venv312\Scripts\python.exe" (
  "..\.venv312\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8000
) else (
  python -m uvicorn main:app --host 127.0.0.1 --port 8000
)

endlocal

