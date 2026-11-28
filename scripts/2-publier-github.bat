@echo off
rem Publie le projet sur un depot GitHub vide (public = open source).
rem Usage : 2-publier-github.bat https://github.com/COMPTE/gestmat-ofppt.git
if "%~1"=="" (echo Usage : %~nx0 URL_DU_DEPOT & exit /b 1)
cd /d "%~dp0.."
if not exist .git git init -b main
git add -A
git commit -m "Initial commit : application GestMat (licence MIT)"
git remote remove origin 2>nul
git remote add origin %1
git push -u origin main
echo Depot publie : %1
pause
