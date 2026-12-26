$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Split-Path -Parent $scriptDir
$clientDir = Join-Path $repoRoot 'app\client'
$androidDir = Join-Path $scriptDir 'android'
$releaseDir = Join-Path $scriptDir 'release'
$apkSrc = Join-Path $androidDir 'app\build\outputs\apk\debug\app-debug.apk'
$apkDst = Join-Path $releaseDir 'ScholarOS.apk'

# 1. Resolve JDK 21
$localJdk = Join-Path $env:LOCALAPPDATA 'Android\jdk-21'
if (Test-Path (Join-Path $localJdk 'bin\java.exe')) {
    $env:JAVA_HOME = $localJdk
    $env:PATH = "$localJdk\bin;$env:PATH"
} elseif (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    throw "JDK 21 not found at $localJdk and JAVA_HOME is unset."
}

# 2. Resolve Android SDK
$localSdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
if (Test-Path (Join-Path $localSdk 'cmdline-tools\latest\bin\sdkmanager.bat')) {
    $env:ANDROID_HOME = $localSdk
    $env:ANDROID_SDK_ROOT = $localSdk
} elseif (-not $env:ANDROID_HOME) {
    throw "Android SDK not found at $localSdk and ANDROID_HOME is unset."
}

Write-Host "JAVA_HOME = $env:JAVA_HOME"
Write-Host "ANDROID_HOME = $env:ANDROID_HOME"

# 3. Ensure latest web dist exists
if (-not (Test-Path (Join-Path $clientDir 'dist\index.html'))) {
    Write-Host "[android-app] Building app/client dist..."
    Push-Location $clientDir
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
    Pop-Location
}

# 4. Sync web dist into Capacitor Android project
Write-Host "[android-app] Syncing web assets into Android project..."
node (Join-Path $scriptDir 'sync-android.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 5. Write android/local.properties with forward slashes
$sdkEscaped = $env:ANDROID_HOME -replace '\\', '/'
Set-Content -Path (Join-Path $androidDir 'local.properties') -Value "sdk.dir=$sdkEscaped" -Encoding ASCII

# 6. Build APK via Gradle Wrapper
Write-Host "[android-app] Running gradlew assembleDebug..."
Push-Location $androidDir
try {
    .\gradlew.bat assembleDebug --no-daemon
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}

if (-not (Test-Path $apkSrc)) {
    throw "APK build reported success but output missing at $apkSrc"
}

New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
Copy-Item -Path $apkSrc -Destination $apkDst -Force

$info = Get-Item $apkDst
$hash = (Get-FileHash -Path $apkDst -Algorithm SHA256).Hash
Write-Host ""
Write-Host "=== SCHOLAROS ANDROID APK READY ==="
Write-Host "Path   : $($info.FullName)"
Write-Host "Size   : $([math]::Round($info.Length / 1MB, 2)) MB ($($info.Length) bytes)"
Write-Host "SHA256 : $hash"
