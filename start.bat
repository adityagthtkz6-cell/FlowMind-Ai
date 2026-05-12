@echo off
title FlowMind AI - Startup
color 0A

echo.
echo  =============================================
echo   FlowMind AI - Starting All Services
echo  =============================================
echo.

:: Start Backend
echo  [1/2] Starting Backend (FastAPI)...
start "FlowMind Backend" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\uvicorn main:app --port 8000 --host 0.0.0.0"

:: Wait a moment for backend to initialize
timeout /t 5 /nobreak >nul

:: Start Frontend
echo  [2/2] Starting Frontend (Next.js)...
start "FlowMind Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo  =============================================
echo   Both servers starting in separate windows!
echo.
echo   Frontend : http://localhost:3000
echo   Backend  : http://localhost:8000
echo   Analytics: http://localhost:3000/analytics
echo  =============================================
echo.
echo  Wait ~20 seconds then open your browser.
echo  Press any key to open the app in browser...
pause >nul

start http://localhost:3000
