@echo off
title Update ScholarOS Android APK
cd /d "%~dp0\..\app\client"
echo [1/2] Building latest ScholarOS web bundle...
call npm.cmd run build
if errorlevel 1 exit /b 1
echo [2/2] Syncing and building ScholarOS.apk...
powershell -ExecutionPolicy Bypass -File "%~dp0\build-apk.ps1"
if errorlevel 1 exit /b 1
echo Done! APK is saved at "%~dp0\release\ScholarOS.apk"
pause
