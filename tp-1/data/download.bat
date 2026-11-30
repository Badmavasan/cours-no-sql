@echo off
rem Telecharge le jeu de donnees du TP (Windows, ~12 Mo).
rem Usage, depuis le dossier tp-1 :   data\download.bat
rem Facultatif : sans ce fichier, "docker compose up -d" telecharge les donnees lui-meme.
setlocal
cd /d "%~dp0"

rem Si Docker a cree un dossier vide a la place du fichier, on l'enleve.
if exist "restaurants.json\" rmdir "restaurants.json"

curl.exe -L --fail -o restaurants.json https://raw.githubusercontent.com/mongodb/docs-assets/primer-dataset/primer-dataset.json
if errorlevel 1 (
  echo ECHEC du telechargement. Verifiez votre connexion Internet.
  exit /b 1
)

for /f %%n in ('find /c /v "" ^< restaurants.json') do echo OK : %%n restaurants telecharges
echo Lancez maintenant :  docker compose up -d
