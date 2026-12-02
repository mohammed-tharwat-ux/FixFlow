@echo off
cd /d "%~dp0"
where mvn >nul 2>nul
if errorlevel 1 (
    echo Maven was not found. Install Maven and JDK 17+ first.
    pause
    exit /b 1
)
mvn -q compile exec:java
pause
