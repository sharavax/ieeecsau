@echo off
rem Rebuilds the website after a code change.
cd /d "%~dp0frontend"
call npm install --no-fund --no-audit || exit /b 1
call npm run build || exit /b 1
cd /d "%~dp0backend"
call mvn -q -B package || exit /b 1
echo Build finished.
