@echo off
rem LTH Studio : mise en ligne de TOUS les jeux (Cave Roller, Moon Crown) en un double-clic.
rem Un seul code du telephone, un seul "O". Chaque jeu garde son propre acces AWS.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Outils LTH\TOUT_DEPLOYER_LTH.ps1" %*
echo.
pause
