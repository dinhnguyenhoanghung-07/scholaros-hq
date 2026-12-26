$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$srcPng = 'C:\Users\LAPTOP\.gemini\antigravity\scratch\scholaros-hq\app\client\public\pwa-512x512.png'
$dstIco = 'C:\Users\LAPTOP\.gemini\antigravity\scratch\scholaros-hq\desktop-app\ScholarOS.ico'

$sizes = @(16, 32, 48, 64, 256)
$pngBytesList = @()

$srcImg = [System.Drawing.Image]::FromFile($srcPng)
try {
  foreach ($s in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($s, $s)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.Clear([System.Drawing.Color]::Transparent)
      $g.DrawImage($srcImg, 0, 0, $s, $s)
    } finally {
      $g.Dispose()
    }
    $ms = New-Object System.IO.MemoryStream
    try {
      $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
      $pngBytesList += ,($ms.ToArray())
    } finally {
      $ms.Dispose()
      $bmp.Dispose()
    }
  }
} finally {
  $srcImg.Dispose()
}

$fs = [System.IO.File]::Create($dstIco)
$bw = New-Object System.IO.BinaryWriter($fs)
try {
  $bw.Write([UInt16]0)
  $bw.Write([UInt16]1)
  $bw.Write([UInt16]$sizes.Count)

  $offset = 6 + (16 * $sizes.Count)
  for ($i = 0; $i -lt $sizes.Count; $i++) {
    $sz = $sizes[$i]
    $dim = if ($sz -ge 256) { [byte]0 } else { [byte]$sz }
    $bytes = $pngBytesList[$i]
    $bw.Write($dim)
    $bw.Write($dim)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([UInt16]1)
    $bw.Write([UInt16]32)
    $bw.Write([UInt32]$bytes.Length)
    $bw.Write([UInt32]$offset)
    $offset += $bytes.Length
  }
  foreach ($bytes in $pngBytesList) {
    $bw.Write($bytes)
  }
} finally {
  $bw.Dispose()
  $fs.Dispose()
}

Write-Output "Created multi-size ICO: $dstIco ($((Get-Item $dstIco).Length) bytes)"
