$ErrorActionPreference = 'Stop'

$DesktopAppDir = $PSScriptRoot
$VbsPath = Join-Path $DesktopAppDir 'Launch-ScholarOS.vbs'
$IcoPath = Join-Path $DesktopAppDir 'ScholarOS.ico'
$StopBat = Join-Path $DesktopAppDir 'Stop-ScholarOS.bat'
$UpdateBat = Join-Path $DesktopAppDir 'Update-ScholarOS-Desktop.bat'

if (-not (Test-Path $VbsPath)) { throw "Missing $VbsPath" }
if (-not (Test-Path $IcoPath)) { throw "Missing $IcoPath" }

$ws = New-Object -ComObject WScript.Shell

# 1. Desktop shortcut
$desktopPath = [Environment]::GetFolderPath('Desktop')
$desktopShortcutPath = Join-Path $desktopPath 'ScholarOS.lnk'
$sc = $ws.CreateShortcut($desktopShortcutPath)
$sc.TargetPath = "$env:SystemRoot\System32\wscript.exe"
$sc.Arguments = "`"$VbsPath`""
$sc.WorkingDirectory = $DesktopAppDir
$sc.IconLocation = "$IcoPath,0"
$sc.Description = 'ScholarOS — Hoc tap & On thi offline moi luc'
$sc.Save()

# 2. Start Menu folder
$startPrograms = [Environment]::GetFolderPath('Programs')
$startFolder = Join-Path $startPrograms 'ScholarOS'
New-Item -ItemType Directory -Force -Path $startFolder | Out-Null

$smMain = $ws.CreateShortcut((Join-Path $startFolder 'ScholarOS.lnk'))
$smMain.TargetPath = "$env:SystemRoot\System32\wscript.exe"
$smMain.Arguments = "`"$VbsPath`""
$smMain.WorkingDirectory = $DesktopAppDir
$smMain.IconLocation = "$IcoPath,0"
$smMain.Description = 'ScholarOS — Hoc tap & On thi offline moi luc'
$smMain.Save()

$smStop = $ws.CreateShortcut((Join-Path $startFolder 'Tat ScholarOS Server.lnk'))
$smStop.TargetPath = $StopBat
$smStop.WorkingDirectory = $DesktopAppDir
$smStop.IconLocation = "$env:SystemRoot\System32\shell32.dll,27"
$smStop.Description = 'Tat may chu nen ScholarOS Desktop'
$smStop.Save()

$smUpd = $ws.CreateShortcut((Join-Path $startFolder 'Cap nhat ScholarOS.lnk'))
$smUpd.TargetPath = $UpdateBat
$smUpd.WorkingDirectory = $DesktopAppDir
$smUpd.IconLocation = "$env:SystemRoot\System32\shell32.dll,238"
$smUpd.Description = 'Build va cap nhat ScholarOS Desktop tu ma nguon moi nhat'
$smUpd.Save()

Write-Output "SHORTCUT_DESKTOP=$desktopShortcutPath"
Write-Output "SHORTCUT_STARTMENU=$(Join-Path $startFolder 'ScholarOS.lnk')"
