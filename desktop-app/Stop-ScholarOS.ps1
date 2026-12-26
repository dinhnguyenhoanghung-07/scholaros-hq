$ErrorActionPreference = 'SilentlyContinue'
$PidFile = Join-Path $env:LOCALAPPDATA 'ScholarOS\server.pid'
if (Test-Path $PidFile) {
  $targetPid = (Get-Content $PidFile | Select-Object -First 1).Trim()
  if ($targetPid -match '^\d+$') {
    $proc = Get-Process -Id ([int]$targetPid) -ErrorAction SilentlyContinue
    if ($proc -and $proc.ProcessName -eq 'node') {
      Stop-Process -Id $proc.Id -Force
      Write-Output "Stopped ScholarOS server (PID $($proc.Id))."
    }
  }
  Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}
# Fallback: stop any leftover node process bound specifically to port 4179
$conn = Get-NetTCPConnection -LocalPort 4179 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($conn) {
  $p = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
  if ($p -and $p.ProcessName -eq 'node') {
    Stop-Process -Id $p.Id -Force
    Write-Output "Stopped ScholarOS listener on port 4179 (PID $($p.Id))."
  }
}
Write-Output 'Done.'
