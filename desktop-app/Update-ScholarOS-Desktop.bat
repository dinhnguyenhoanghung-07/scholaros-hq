@echo off
setlocal
echo === Cap nhat ScholarOS Desktop App ===
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Stop-ScholarOS.ps1"
cd /d "%~dp0..\app\client"
call npm.cmd run build
if errorlevel 1 (
  echo [LOI] Build that bai!
  pause
  exit /b 1
)
node "%~dp0build-desktop-app.mjs"
if errorlevel 1 (
  echo [LOI] Dong goi desktop app that bai!
  pause
  exit /b 1
)
echo [XONG] Da cap nhat ScholarOS Desktop App thanh cong! Bam icon ScholarOS tren Desktop de mo lai.
pause
