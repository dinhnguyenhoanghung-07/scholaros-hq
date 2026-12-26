$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$repoRoot = 'C:\Users\LAPTOP\.gemini\antigravity\scratch\scholaros-hq'
$resDir = Join-Path $repoRoot 'android-app\android\app\src\main\res'
$maskableSrc = Join-Path $repoRoot 'app\client\public\pwa-maskable-512x512.png'
$iconSrc = Join-Path $repoRoot 'app\client\public\pwa-512x512.png'

$maskImg = [System.Drawing.Image]::FromFile($maskableSrc)
$iconImg = [System.Drawing.Image]::FromFile($iconSrc)
$maskBmp = New-Object System.Drawing.Bitmap($maskImg)
$bgColor = $maskBmp.GetPixel(4, 4)
$bgHex = ('#{0:X2}{1:X2}{2:X2}' -f $bgColor.R, $bgColor.G, $bgColor.B)
Write-Host "Detected icon background: $bgHex"

function Save-ResizedPng($srcImage, [int]$size, [string]$outPath, [bool]$roundClip = $false, [double]$scale = 1.0, $fillColor = $null) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    if ($roundClip) {
        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $path.AddEllipse(0, 0, $size, $size)
        $g.SetClip($path)
        $path.Dispose()
    }

    if ($null -ne $fillColor) {
        $brush = New-Object System.Drawing.SolidBrush($fillColor)
        $g.FillRectangle($brush, 0, 0, $size, $size)
        $brush.Dispose()
    }

    $drawSize = [int][Math]::Round($size * $scale)
    $offset = [int][Math]::Round(($size - $drawSize) / 2.0)
    $g.DrawImage($srcImage, $offset, $offset, $drawSize, $drawSize)
    $g.Dispose()

    $dir = Split-Path $outPath -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

function Save-SplashPng($srcImage, [int]$w, [int]$h, [string]$outPath) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $cream = [System.Drawing.ColorTranslator]::FromHtml('#FAF9F6')
    $g.Clear($cream)

    $logoSize = [int][Math]::Round([Math]::Min($w, $h) * 0.24)
    $x = [int][Math]::Round(($w - $logoSize) / 2.0)
    $y = [int][Math]::Round(($h - $logoSize) / 2.0)

    # Rounded square container for logo on warm cream splash
    $radius = [int][Math]::Round($logoSize * 0.22)
    $rect = New-Object System.Drawing.Rectangle($x, $y, $logoSize, $logoSize)
    $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $gp.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
    $gp.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
    $gp.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
    $gp.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
    $gp.CloseFigure()
    $g.SetClip($gp)
    $g.DrawImage($srcImage, $rect)
    $g.ResetClip()
    $gp.Dispose()
    $g.Dispose()

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

# Update ic_launcher_background.xml
$bgXml = @"
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">$bgHex</color>
</resources>
"@
Set-Content -Path (Join-Path $resDir 'values\ic_launcher_background.xml') -Value $bgXml -Encoding UTF8

# Generate mipmap icons for all densities
$densities = @(
    @{ name = 'mipmap-mdpi';    launcher = 48;  fg = 108 },
    @{ name = 'mipmap-hdpi';    launcher = 72;  fg = 162 },
    @{ name = 'mipmap-xhdpi';   launcher = 96;  fg = 216 },
    @{ name = 'mipmap-xxhdpi';  launcher = 144; fg = 324 },
    @{ name = 'mipmap-xxxhdpi'; launcher = 192; fg = 432 }
)

foreach ($d in $densities) {
    $dir = Join-Path $resDir $d.name
    Save-ResizedPng $iconImg $d.launcher (Join-Path $dir 'ic_launcher.png') $false 1.0 $bgColor
    Save-ResizedPng $maskImg $d.launcher (Join-Path $dir 'ic_launcher_round.png') $true 1.0 $bgColor
    Save-ResizedPng $maskImg $d.fg (Join-Path $dir 'ic_launcher_foreground.png') $false 0.88 $bgColor
}

# Update splash PNGs to match exact existing dimensions
$splashFiles = Get-ChildItem -Path $resDir -Recurse -Filter 'splash.png'
foreach ($sf in $splashFiles) {
    $existing = [System.Drawing.Image]::FromFile($sf.FullName)
    $w = $existing.Width
    $h = $existing.Height
    $existing.Dispose()
    Save-SplashPng $maskImg $w $h $sf.FullName
}

$maskBmp.Dispose()
$maskImg.Dispose()
$iconImg.Dispose()
Write-Host "Updated $($densities.Count) mipmap densities and $($splashFiles.Count) splash screens!"
