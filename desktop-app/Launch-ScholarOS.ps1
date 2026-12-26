$ErrorActionPreference = 'Stop'

$Port = 4179
$Url = "http://127.0.0.1:$Port"
$HealthUrl = "$Url/api/ai/status"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$RuntimeDir = Join-Path $RepoRoot 'app\client\.desktop-runtime'
$ServerTs = Join-Path $RuntimeDir 'server.ts'
$DistIndex = Join-Path $RuntimeDir 'dist\index.html'
$AppDataRoot = Join-Path $env:LOCALAPPDATA 'ScholarOS'
$ProfileDir = Join-Path $AppDataRoot 'BrowserProfile'
$PidFile = Join-Path $AppDataRoot 'server.pid'
$LogOut = Join-Path $AppDataRoot 'server.log'
$LogErr = Join-Path $AppDataRoot 'server.err.log'

New-Item -ItemType Directory -Force -Path $AppDataRoot | Out-Null
New-Item -ItemType Directory -Force -Path $ProfileDir | Out-Null

function Test-ScholarServer {
  try {
    $resp = Invoke-WebRequest -Uri $HealthUrl -TimeoutSec 1 -UseBasicParsing
    return ($resp.StatusCode -eq 200)
  } catch {
    return $false
  }
}

function Show-ErrorDialog([string]$msg) {
  Add-Type -AssemblyName PresentationFramework -ErrorAction SilentlyContinue
  if ([System.Management.Automation.PSTypeName]'System.Windows.MessageBox'.Type) {
    [System.Windows.MessageBox]::Show($msg, 'ScholarOS Desktop', 'OK', 'Error') | Out-Null
  } else {
    Write-Error $msg
  }
}

if (-not (Test-ScholarServer)) {
  if (-not (Test-Path $ServerTs) -or -not (Test-Path $DistIndex)) {
    Show-ErrorDialog "Missing ScholarOS runtime files at:`n$RuntimeDir`n`nPlease run Update-ScholarOS-Desktop.bat first."
    exit 1
  }

  $nodeExe = (Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
  if (-not $nodeExe) {
    $fallbackNode = 'C:\Program Files\nodejs\node.exe'
    if (Test-Path $fallbackNode) { $nodeExe = $fallbackNode }
  }
  if (-not $nodeExe) {
    Show-ErrorDialog "Node.js not found. Please install Node.js 22+ to run ScholarOS Desktop."
    exit 1
  }

  $env:NODE_ENV = 'production'
  $env:PORT = "$Port"
  $env:SCHOLAROS_HOST = '127.0.0.1'

  # Add MSYS2 g++ to PATH if installed so local C++17 runner works inside ScholarOS
  if (Test-Path 'C:\msys64\ucrt64\bin\g++.exe') {
    $env:PATH = "C:\msys64\ucrt64\bin;$env:PATH"
  }

  $proc = Start-Process `
    -FilePath $nodeExe `
    -ArgumentList 'server.ts' `
    -WorkingDirectory $RuntimeDir `
    -WindowStyle Hidden `
    -RedirectStandardOutput $LogOut `
    -RedirectStandardError $LogErr `
    -PassThru

  Set-Content -Path $PidFile -Value "$($proc.Id)" -Encoding ASCII

  $ready = $false
  for ($i = 0; $i -lt 50; $i++) {
    Start-Sleep -Milliseconds 300
    if (Test-ScholarServer) {
      $ready = $true
      break
    }
    if ($proc.HasExited) {
      break
    }
  }

  if (-not $ready) {
    $errTail = if (Test-Path $LogErr) { (Get-Content $LogErr -Tail 12) -join "`n" } else { '' }
    Show-ErrorDialog "ScholarOS local server failed to start on $Url.`n`n$errTail"
    exit 1
  }
}

$edgeCandidates = @(
  'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
  'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe'
)
$browserExe = $edgeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $browserExe) {
  Start-Process $Url
  exit 0
}

$argsList = @(
  "--app=$Url",
  "--user-data-dir=`"$ProfileDir`"",
  '--window-size=1360,860',
  '--no-first-run',
  '--disable-default-apps',
  '--disable-features=msEdgeSidebarV2'
)
Start-Process -FilePath $browserExe -ArgumentList $argsList
