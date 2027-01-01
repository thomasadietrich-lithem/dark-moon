@echo off
rem LTH Studio - tableau de bord commun depuis le bureau (code du telephone).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0TABLEAU_DE_BORD.ps1"
if errorlevel 1 pause
