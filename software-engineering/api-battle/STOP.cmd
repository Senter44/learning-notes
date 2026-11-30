@echo off
rem ── API Battle Arena stopper — frees ports 3010-3015 ─────────────────────
cd /d "%~dp0"
echo Killing anything listening on ports 3010-3015...
powershell -NoProfile -Command "3010,3011,3012,3013,3014,3015 | ForEach-Object { $p=(Get-NetTCPConnection -LocalPort $_ -State Listen -ErrorAction SilentlyContinue).OwningProcess; if($p){ Stop-Process -Id $p -Force; Write-Host \"Killed port $_\" } }"
echo Done.
pause
