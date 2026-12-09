[CmdletBinding()]
param(
  [ValidateRange(1, 2147483647)]
  [int] $VersionCode = 1,
  [ValidatePattern('^[0-9][0-9A-Za-z.+-]{0,31}$')]
  [string] $VersionName = '0.1.0-alternative.1',
  [ValidatePattern('^[A-Z]:$')]
  [string] $DriveLetter = 'X:',
  [ValidatePattern('^[A-Z]:$')]
  [string] $NativeDriveLetter = 'Q:',
  [string] $GradleUserHome = ''
)

$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'build-android-debug-short-path.ps1') `
  -DriveLetter $DriveLetter `
  -NativeDriveLetter $NativeDriveLetter `
  -GradleUserHome $GradleUserHome `
  -GradleTask 'app:assembleDebug' `
  -VersionCode $VersionCode `
  -VersionName $VersionName `
  -ApplicationId 'app.haushalt.planer.alternative'
if ($LASTEXITCODE -ne 0) { throw 'Alternative Android-Testinstallation konnte nicht gebaut werden.' }
Write-Output 'Alternative Android-Testinstallation vorbereitet: separates Paket app.haushalt.planer.alternative.'
