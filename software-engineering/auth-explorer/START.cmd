@echo off
rem ── Auth Explorer launcher ────────────────────────────────────────────────
rem Double-click this file. First run installs dependencies.
rem Keep the window open while playing; close it or Ctrl+C to stop.
cd /d "%~dp0"
title Auth Explorer (port 3002)

where npm >nul 2>nul
if errorlevel 1 (
  echo [!] npm not found - install Node.js from https://nodejs.org first.
  pause
  exit /b 1
)

if not exist node_modules (
  echo First run: installing dependencies...
  call npm install
  if errorlevel 1 (
    echo.
    echo [!] npm install failed - see the errors above.
    pause
    exit /b 1
  )
)

if not exist .env (
  echo Creating .env from .env.example - GitHub OAuth stays optional.
  copy /y .env.example .env >nul
)

echo.
echo Starting Auth Explorer at http://localhost:3002
echo Demo credentials: alice / password123  -  bob / letmein
echo Keep this window open. Close it (or Ctrl+C) to stop.
echo.
call npm start
pause
