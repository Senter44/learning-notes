@echo off
rem ── API Battle Arena launcher ─────────────────────────────────────────────
rem Double-click this file. First run installs dependencies (a minute or two).
rem Keep the window open while playing; close it or Ctrl+C to stop everything.
cd /d "%~dp0"
title API Battle Arena (ports 3010-3015)

where npm >nul 2>nul
if errorlevel 1 (
  echo [!] npm not found - install Node.js from https://nodejs.org first.
  pause
  exit /b 1
)

if not exist node_modules (
  echo First run: installing dependencies... this can take a minute or two.
  call npm install
  if errorlevel 1 (
    echo.
    echo [!] npm install failed - see the errors above.
    pause
    exit /b 1
  )
)

echo.
echo Starting all 6 servers... dashboard will be at http://localhost:3015
echo Keep this window open. Close it (or Ctrl+C) to stop.
echo.
call npm start
pause
