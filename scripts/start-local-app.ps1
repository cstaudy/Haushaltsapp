[CmdletBinding()]
param(
  [switch]$TwoUserTest,
  [switch]$Web,
  [int]$MetroPort = 8081,
  [int]$ApiPort = 8787
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$mobile = Join-Path $root 'mobile'
if (-not (Test-Path (Join-Path $mobile 'package.json'))) { throw 'Mobile-Projekt nicht gefunden.' }
if (-not (Test-Path (Join-Path $mobile 'node_modules'))) { throw 'Mobile-Abhängigkeiten fehlen. Zuerst im Ordner mobile npm.cmd install ausführen.' }

$environmentNames = @(
  'EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST',
  'EXPO_PUBLIC_CLOUD_BACKUP_FEATURE_ENABLED', 'MOBILE_TWO_USER_UI_TEST',
  'SHARED_FINANCE_EXPERIMENTAL', 'NODE_ENV', 'DB_PATH', 'DEV_HOST',
  'PILOT_WEB_ORIGIN'
)
$previousEnvironment = @{}
foreach ($name in $environmentNames) { $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
$backendProcess = $null

try {
  $env:EXPO_PUBLIC_CLOUD_BACKUP_FEATURE_ENABLED = '0'
  if ($TwoUserTest) {
    $env:EXPO_PUBLIC_API_URL = "http://127.0.0.1:$ApiPort"
    $env:EXPO_PUBLIC_MOBILE_TWO_USER_UI_TEST = '1'
    $env:MOBILE_TWO_USER_UI_TEST = '1'
    $env:SHARED_FINANCE_EXPERIMENTAL = '1'
    $env:NODE_ENV = 'test'
    $env:DB_PATH = ':memory:'
    $env:DEV_HOST = '127.0.0.1'
    if ($Web) { $env:PILOT_WEB_ORIGIN = "http://127.0.0.1:$MetroPort" }
    $backendProcess = Start-Process -FilePath 'node.exe' -ArgumentList @('backend/server.js') -WorkingDirectory $root -PassThru -WindowStyle Hidden
    Write-Host "Synthetischer Loopback-Backendtest gestartet: http://127.0.0.1:$ApiPort"
  }
  $expoArguments = @('expo', 'start', '--localhost', '--port', "$MetroPort")
  if ($Web) { $expoArguments += '--web' }
  Write-Host "Starte echte Expo-App aus $mobile"
  Push-Location $mobile
  try { & npx.cmd @expoArguments } finally { Pop-Location }
}
finally {
  if ($backendProcess -and -not $backendProcess.HasExited) {
    Stop-Process -Id $backendProcess.Id -Force
    Write-Host 'Synthetischer Loopback-Backendtest beendet.'
  }
  foreach ($name in $environmentNames) {
    $value = $previousEnvironment[$name]
    [Environment]::SetEnvironmentVariable($name, $value, 'Process')
  }
}
