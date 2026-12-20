@echo off
rem Moon Crown : toute la mise en ligne des statistiques et du tableau de bord en un double-clic (20/12/2026).
rem Un seul code du telephone, un seul "O". Rien n'est renvoye si c'est deja en ligne.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Outils\TOUT_DEPLOYER.ps1" %*
echo.
pause
