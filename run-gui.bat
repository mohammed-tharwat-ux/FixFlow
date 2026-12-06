

@echo off
title FixFlow - Smart Maintenance ^& Incident Management System
echo ================================================================================
echo       FIXFLOW - SMART MAINTENANCE ^& INCIDENT MANAGEMENT DESKTOP APP
echo ================================================================================
echo Starting JavaFX Desktop GUI Application...
echo.

where mvn >nul 2>nul
if %ERRORLEVEL% equ 0 (
    call mvn javafx:run
) else if exist "%USERPROFILE%\.maven\maven-3.9.16\bin\mvn.cmd" (
    call "%USERPROFILE%\.maven\maven-3.9.16\bin\mvn.cmd" javafx:run
) else (
    if exist "C:\Program Files\Apache\Maven\maven-mvnd-1.0.6-windows-amd64\mvn\bin\mvn.cmd" (
        call "C:\Program Files\Apache\Maven\maven-mvnd-1.0.6-windows-amd64\mvn\bin\mvn.cmd" javafx:run
    ) else (
        echo Maven was not found. Install Maven or add its bin folder to PATH.
        pause
        exit /b 1
    )
)

if %ERRORLEVEL% neq 0 (
    echo.
    echo Application terminated or encountered an error.
    pause
)
