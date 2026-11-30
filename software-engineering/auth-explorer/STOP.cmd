@echo off
rem ── Auth Explorer stopper — frees port 3002 ──────────────────────────────
echo Killing anything listening on port 3002...
powershell -NoProfile -Command "$p=(Get-NetTCPConnection -LocalPort 3002 -State Listen -ErrorAction SilentlyContinue).OwningProcess; if($p){ Stop-Process -Id $p -Force; Write-Host 'Killed port 3002' } else { Write-Host 'Nothing running on 3002' }"
echo Done.
pause
