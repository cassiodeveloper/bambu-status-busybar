param([int]$HealthPort = 17843)
$ErrorActionPreference = 'Stop'
$status = Invoke-RestMethod -Uri "http://127.0.0.1:$HealthPort/status" -TimeoutSec 3
$monitorProcess = Get-CimInstance Win32_Process -Filter "ProcessId = $($status.pid)"
$expectedEntry = Join-Path $PSScriptRoot 'src/main.js'
if ($monitorProcess.Name -ne 'node.exe' -or -not $monitorProcess.CommandLine.Contains($expectedEntry)) {
  throw 'Process does not match this BambuStatus installation; nothing stopped.'
}
Stop-Process -Id $status.pid
Write-Output 'Data companion stopped. Use Back on BUSY Bar to exit the on-device app.'
