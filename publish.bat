@echo off
rem Puts the current content of the local site online. Run start.bat first.
cd /d "%~dp0frontend"
node publish.mjs --push
pause
