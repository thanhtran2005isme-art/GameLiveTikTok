@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Tarot LIVE - Windows

echo.
echo ======================================================
echo       TAROT LIVE - WINDOWS CONTROL ROOM
echo ======================================================
echo.

if not exist "package.json" goto :invalid_folder
where node >nul 2>nul
if errorlevel 1 goto :missing_node
where npm >nul 2>nul
if errorlevel 1 goto :missing_npm

echo [INFO] Node.js:
node -v
node -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit((major === 22 && minor >= 13) || major >= 24 ? 0 : 1)"
if errorlevel 1 goto :unsupported_node

if not exist "node_modules\.bin\vite.cmd" goto :install_dependencies
if not exist "node_modules\.bin\tsx.cmd" goto :install_dependencies
if not exist "node_modules\tiktok-live-connector\package.json" goto :install_dependencies
goto :start_services

:install_dependencies
echo [INFO] Installing missing dependencies...
call npm install
if errorlevel 1 goto :failed

:start_services
echo.
echo [INFO] Starting Backend directly before Frontend...
echo [INFO] Dashboard: http://127.0.0.1:5173/
echo [INFO] LIVE:      http://127.0.0.1:5173/tarot-live
echo [INFO] 3D Preview: http://127.0.0.1:5173/tarot-host-test
echo [INFO] Health:    http://127.0.0.1:3001/api/health
echo [INFO] Mode:      Simulation / manual TikTok LIVE connection
echo [INFO] Database: data\tarot.sqlite (default)
echo [TIP] Voice setup (once): npm run setup:luna-voice
echo [TIP] Capture the LIVE overlay window in TikTok LIVE Studio.
echo.
echo Press Ctrl+C to stop both services.
echo ------------------------------------------------------
call npm run dev
set "APP_EXIT_CODE=%ERRORLEVEL%"
echo.
if not "%APP_EXIT_CODE%"=="0" goto :app_failed
echo [INFO] Development services stopped. Exit code: 0
goto :app_end

:app_failed
echo [ERROR] Development services stopped. Exit code: %APP_EXIT_CODE%
echo [TIP] Check the Backend error and the local .env file.
echo [TIP] Expected HOST=127.0.0.1 and PORT=3001.
echo [TIP] Port check: netstat -ano ^| findstr :3001

:app_end
echo [INFO] Session log: "%CD%\logs\dev-session.log"
echo [INFO] This window will stay open so you can read errors.
echo [INFO] Press any key when you have finished reading.
pause >nul
exit /b %APP_EXIT_CODE%

:invalid_folder
echo [ERROR] package.json not found. Place run.bat in repository root.
goto :failed
:missing_node
echo [ERROR] Node.js not found. Install Node.js 22.13+ (Node 22) or 24+.
goto :failed
:missing_npm
echo [ERROR] npm not found. Check Node.js installation.
goto :failed
:unsupported_node
echo [ERROR] Unsupported Node.js version. Requires 22.13+ (Node 22) or 24+.
goto :failed
:failed
echo.
echo [INFO] Window stays open until you press a key.
pause >nul
exit /b 1
