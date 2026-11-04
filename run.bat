@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Boss Battle LIVE - MVP 2

echo.
echo ================================================
echo          BOSS BATTLE LIVE - MVP 2
echo ================================================
echo.

if not exist "package.json" goto :invalid_folder

where node >nul 2>nul
if errorlevel 1 goto :missing_node
where npm >nul 2>nul
if errorlevel 1 goto :missing_npm

echo [INFO] Node.js: 
node -v
node -e "const [major, minor] = process.versions.node.split('.').map(Number); const valid = (major === 20 && minor >= 19) || (major >= 22 && (major > 22 || minor >= 12)); process.exit(valid ? 0 : 1)"
if errorlevel 1 goto :unsupported_node

if not exist "node_modules\.bin\vite.cmd" goto :install_dependencies
if not exist "node_modules\.bin\tsx.cmd" goto :install_dependencies
if not exist "node_modules\.bin\concurrently.cmd" goto :install_dependencies
goto :start_services

:install_dependencies
echo [INFO] Dependencies chua day du. Dang chay npm install...
call npm install
if errorlevel 1 goto :failed

:start_services
echo.
echo [INFO] Dang khoi dong Frontend va Backend...
echo [INFO] Frontend: http://127.0.0.1:5173/
echo [INFO] Game Display: http://127.0.0.1:5173/game
echo [INFO] Backend health: http://127.0.0.1:5173/api/health
echo.
echo Nhan Ctrl+C de dung ca hai service.
echo -----------------------------------------------
call npm run dev
set "APP_EXIT_CODE=%ERRORLEVEL%"
if not "%APP_EXIT_CODE%"=="0" (
  echo.
  echo [WARN] Dev server da dung voi ma loi %APP_EXIT_CODE%.
  pause
)
exit /b %APP_EXIT_CODE%

:invalid_folder
echo [ERROR] Khong tim thay package.json.
echo Hay dat run.bat trong thu muc goc cua repository GameLiveTikTok.
goto :failed

:missing_node
echo [ERROR] Khong tim thay Node.js. Hay cai Node.js 20.19+ hoac 22.12+.
goto :failed

:missing_npm
echo [ERROR] Khong tim thay npm. Hay kiem tra lai cai dat Node.js.
goto :failed

:unsupported_node
echo [ERROR] Phien ban Node.js khong duoc ho tro.
echo Yeu cau: Node.js 20.19+ hoac 22.12+.
goto :failed

:failed
echo.
pause
exit /b 1
