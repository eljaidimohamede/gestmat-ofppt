@echo off
rem Cree une branche de fonctionnalite, valide les modifications et les envoie sur GitHub.
rem Usage : 3-nouvelle-fonctionnalite.bat US4-declarer-probleme "US4 : formulaire d'incident"
if "%~2"=="" (echo Usage : %~nx0 NOM_BRANCHE "MESSAGE" & exit /b 1)
cd /d "%~dp0.."
git checkout -b feature/%1 2>nul || git checkout feature/%1
git add -A
git commit -m %2
git push -u origin feature/%1
echo Branche envoyee. Ouvrez une Pull Request sur GitHub : feature/%1 vers main
pause
