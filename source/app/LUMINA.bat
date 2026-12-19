@echo off
setlocal
rem LUMINA Launcher - запускает локальный офлайн-ИИ в отдельном окне приложения (Edge, Chrome или Firefox).
set "APP=%~dp0standalone.html"
set "P="

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "P=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined P if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "P=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined P if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "P=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined P if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "P=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined P if exist "%ProgramFiles%\Mozilla Firefox\firefox.exe" set "P=%ProgramFiles%\Mozilla Firefox\firefox.exe"
if not defined P if exist "%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe" set "P=%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe"

if not defined P (
  start "" "%APP%"
  exit /b 0
)

echo %P% | find /I "firefox.exe" >nul
if not errorlevel 1 (
  start "" "%P%" -kiosk "%APP%"
  exit /b 0
)

set "UD=%LOCALAPPDATA%\LuminaAI\Profile"
if not exist "%UD%" mkdir "%UD%"
start "" "%P%" --app="file:///%APP:\=/%" --user-data-dir="%UD%" --no-first-run --no-default-browser-check --window-size=1440,900 --start-fullscreen
exit /b 0
