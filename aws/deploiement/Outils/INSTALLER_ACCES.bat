@echo off
rem A lancer UNE SEULE FOIS : cree l acces de mise en ligne de Moon Crown (role lth-deploiement-mooncrown).
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0INSTALLER_ACCES.ps1" %*
echo.
pause
