@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to run Card Studio.
  echo Install it from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
start "Card Studio" http://localhost:4173
node server.js
pause
