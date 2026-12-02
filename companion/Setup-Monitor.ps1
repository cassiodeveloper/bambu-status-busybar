param([string]$SecretsPath = (Join-Path $PSScriptRoot 'config.local.enc'))
$ErrorActionPreference = 'Stop'
$printerHost = Read-Host 'Printer IP'
$printerSerial = Read-Host 'Printer serial number'
$printerAccess = Read-Host 'Printer LAN access code' -AsSecureString
$printerFingerprint = Read-Host 'Verified printer certificate SHA-256 fingerprint'
$computerAddress = Read-Host 'This computer LAN IP (the BUSY Bar must reach it)'
$bridgeToken = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$config = @{
  printerHost = $printerHost
  printerSerial = $printerSerial
  printerAccessCode = [System.Net.NetworkCredential]::new('', $printerAccess).Password
  printerFingerprint = $printerFingerprint
  printerName = 'P2S'
  bridgeHost = $computerAddress
  bridgePort = 17844
  bridgeToken = $bridgeToken
  healthPort = 17843
  staleSeconds = 30
}
$config | ConvertTo-Json -Compress | ConvertTo-SecureString -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $SecretsPath
Write-Output 'Configuration encrypted with Windows DPAPI for this Windows user. Keep it private.'
Write-Output "Set the BUSY Bar app Companion URL to http://${computerAddress}:17844"
Write-Output "Set the app Companion access token to $bridgeToken"
$config = $null; $bridgeToken = $null
