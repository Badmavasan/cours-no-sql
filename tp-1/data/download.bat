@echo off
rem Downloads the dataset of the lab (Windows, about 12 MB; not stored in git).
rem Usage, from the tp-1 folder, in PowerShell or in the Command Prompt:   .\data\download.bat
rem Optional: without this file, "docker compose up -d" downloads the data by itself.
setlocal
cd /d "%~dp0"

rem If Docker created an empty folder in place of the file, remove it.
if exist "restaurants.json\" rmdir "restaurants.json"

curl.exe -L --fail -o restaurants.json https://raw.githubusercontent.com/mongodb/docs-assets/primer-dataset/primer-dataset.json
if errorlevel 1 (
  echo FAILED: the download did not work. Check your Internet connection.
  exit /b 1
)

for /f %%n in ('find /c /v "" ^< restaurants.json') do echo OK: %%n restaurants downloaded
echo Now run:  docker compose up -d
