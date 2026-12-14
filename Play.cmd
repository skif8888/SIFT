@echo off
setlocal DisableDelayedExpansion
set "game=%~dp0index.html"
if not exist "%~dp0src\main.js" goto extract
if not exist "%game%" goto extract
set "url=file:///%game:\=/%"
for %%B in (
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe"
  "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
) do if exist "%%~fB" (
  start "" "%%~fB" "--app=%url%"
  exit /b
)
start "" "%game%"
exit /b
:extract
echo Extract the whole SIFT folder before playing.
pause
exit /b 1
