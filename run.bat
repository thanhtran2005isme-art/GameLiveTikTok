@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Boss Battle LIVE - Simulation Mode

echo.
echo ======================================================
echo       BOSS BATTLE LIVE - SIMULATION MODE
echo ======================================================
echo.

if not exist "package.json" goto :invalid_folder
where node >nul 2>nul
if errorlevel 1 goto :missing_node
where npm >nul 2>nul
if errorlevel 1 goto :missing_npm

echo [INFO] Node.js:
node -v
node -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit((major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22 ? 0 : 1)"
if errorlevel 1 goto :unsupported_node

if not exist "node_modules\.bin\vite.cmd" goto :install_dependencies
if not exist "node_modules\.bin\tsx.cmd" goto :install_dependencies
goto :start_services

:install_dependencies
echo [INFO] Installing missing dependencies...
call npm install
if errorlevel 1 goto :failed

:start_services
echo.
echo [INFO] Starting Backend directly before Frontend...
echo [INFO] Dashboard: http://127.0.0.1:5173/
echo [INFO] Game:      http://127.0.0.1:5173/game
echo [INFO] Health:    http://127.0.0.1:3001/api/health
echo [INFO] Mode:      SIMULATION ONLY
echo.
echo Press Ctrl+C to stop both services.
echo ------------------------------------------------------
call npm run dev
set "APP_EXIT_CODE=%ERRORLEVEL%"
if "%APP_EXIT_CODE%"=="0" exit /b 0
echo.
echo [ERROR] Dev launcher stopped. Exit code: %APP_EXIT_CODE%
echo [TIP] Check the Backend log above and the local .env file.
echo [TIP] Expected HOST=127.0.0.1 and PORT=3001.
echo [TIP] Port check: netstat -ano ^| findstr :3001
pause
exit /b %APP_EXIT_CODE%

:invalid_folder
echo [ERROR] package.json not found. Place run.bat in repository root.
goto :failed
:missing_node
echo [ERROR] Node.js not found. Install Node.js 20.19+ or 22.12+.
goto :failed
:missing_npm
echo [ERROR] npm not found. Check Node.js installation.
goto :failed
:unsupported_node
echo [ERROR] Unsupported Node.js version. Requires 20.19+ or 22.12+.
goto :failed
:failed
echo.
pause
exit /b 1
