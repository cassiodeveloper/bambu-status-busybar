param(
  [Parameter(Mandatory = $true)][string]$SecretsPath,
  [switch]$Background,
  [string]$LogDirectory = (Join-Path $PSScriptRoot 'logs.local')
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules/mqtt'))) {
  throw 'Dependencies are missing. Run npm ci in this directory first.'
}
$secureConfig = (Get-Content -LiteralPath $SecretsPath -Raw).Trim() | ConvertTo-SecureString
$configJson = [System.Net.NetworkCredential]::new('', $secureConfig).Password
$settings = $configJson | ConvertFrom-Json
$localPort = if ($settings.healthPort) { $settings.healthPort } else { 17843 }
$existingMonitor = $null
try { $existingMonitor = Invoke-RestMethod -Uri "http://127.0.0.1:$localPort/status" -TimeoutSec 2 } catch { }
if ($existingMonitor.service -eq 'bambu-status-bridge') {
  Write-Output "BambuStatus companion is already running. PID: $($existingMonitor.pid)"
  exit 0
}
$settings = $null
$oldConfig = $env:BAMBU_STATUS_CONFIG_JSON
try {
  $env:BAMBU_STATUS_CONFIG_JSON = $configJson
  $entry = Join-Path $PSScriptRoot 'src/main.js'
  if ($Background) {
    New-Item -ItemType Directory -Path $LogDirectory -Force | Out-Null
    $monitorProcess = Start-Process -FilePath (Get-Command node).Source -ArgumentList @('"' + $entry + '"') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $LogDirectory 'monitor.log') -RedirectStandardError (Join-Path $LogDirectory 'error.log') -PassThru
    Write-Output "BambuStatus companion started. PID: $($monitorProcess.Id)"
  } else {
    & node $entry
  }
} finally {
  $env:BAMBU_STATUS_CONFIG_JSON = $oldConfig
  $configJson = $null
}

