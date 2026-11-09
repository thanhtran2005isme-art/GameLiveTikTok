@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Boss Battle LIVE - MVP 2.6 Simulation Mode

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
if not exist "node_modules\.bin\concurrently.cmd" goto :install_dependencies
goto :start_services

:install_dependencies
echo [INFO] Installing missing dependencies...
call npm install
if errorlevel 1 goto :failed

:start_services
echo.
echo [INFO] Starting Backend first on 127.0.0.1:3001...
echo [INFO] Frontend starts ONLY after Backend health is ready.
echo [INFO] If Backend cannot start, the launcher shows an error.
echo [INFO] Dashboard:    http://127.0.0.1:5173/
echo [INFO] Game Display: http://127.0.0.1:5173/game
echo [INFO] Backend:      http://127.0.0.1:3001/api/health
echo [INFO] Input mode:   SIMULATION ONLY - no TikTok connection
echo.
echo Press Ctrl+C to stop both services.
echo ------------------------------------------------------
call npm run dev

set "APP_EXIT_CODE=%ERRORLEVEL%"
if not "%APP_EXIT_CODE%"=="0" (
  echo.
  echo [ERROR] Development services stopped (code %APP_EXIT_CODE%).
  echo [TIP] Check the Backend log. Confirm .env HOST=127.0.0.1 and PORT=3001.
  echo [TIP] Check port 3001: netstat -ano ^| findstr :3001
  pause
)
exit /b %APP_EXIT_CODE%

:invalid_folder
echo [ERROR] package.json not found. Place run.bat in the repository root.
goto :failed

:missing_node
echo [ERROR] Node.js not found. Install Node.js 20.19+ or 22.12+.
goto :failed

:missing_npm
echo [ERROR] npm not found. Check your Node.js installation.
goto :failed

:unsupported_node
echo [ERROR] Unsupported Node.js version.
echo [ERROR] Requires Node.js 20.19+ or 22.12+.
goto :failed

:failed
echo.
pause
exit /b 1
