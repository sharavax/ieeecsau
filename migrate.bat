@echo off
rem Copies the content of the local site to the online one. Run start.bat first.
cd /d "%~dp0frontend"
node migrate.mjs
pause
