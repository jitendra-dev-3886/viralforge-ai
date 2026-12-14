
@echo off
title ViralFlow Launcher

cd /d "%~dp0"

echo =================================
echo       Starting ViralFlow
echo =================================

:: Start FastAPI
start "ViralFlow Backend" cmd /k "cd /d "%~dp0backend" && venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

:: Start React
start "ViralFlow Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --host 0.0.0.0"

echo.
echo Startup commands executed.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:5173
