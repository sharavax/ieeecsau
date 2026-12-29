@echo off
if not exist "%~dp0backend\target\chapter-website.jar" call "%~dp0build.bat" || (pause & exit /b 1)
cd /d "%~dp0backend"
echo Starting. When you see "Started ChapterApplication", open http://localhost:8090
echo To stop the website, press Ctrl+C here.
java -jar target\chapter-website.jar
pause
