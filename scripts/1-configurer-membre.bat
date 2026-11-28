@echo off
chcp 65001 >nul
echo Qui etes-vous ?
echo   1) Mohammed El Jaidi  (Scrum Master)
echo   2) Walid Isaoui       (Product Owner)
echo   3) Abdillah Kaidi     (Developpeur)
set /p c=Choix : 
if "%c%"=="1" set nom=Mohammed El Jaidi
if "%c%"=="2" set nom=Walid Isaoui
if "%c%"=="3" set nom=Abdillah Kaidi
if not defined nom (echo Choix invalide. & exit /b 1)
set /p mail=Votre e-mail GitHub : 
git config user.name "%nom%"
git config user.email "%mail%"
echo Git configure pour : %nom% ^<%mail%^>
pause
