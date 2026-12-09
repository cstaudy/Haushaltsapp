[CmdletBinding()]
param(
  [ValidateRange(2, 2147483647)]
  [int] $VersionCode = 2,
  [ValidatePattern('^[0-9][0-9A-Za-z.+-]{0,31}$')]
  [string] $VersionName = '0.1.0-test.2',
  [string] $OutputApk = '',
  [ValidatePattern('^[A-Z]:$')]
  [string] $DriveLetter = 'X:',
  [ValidatePattern('^[A-Z]:$')]
  [string] $NativeDriveLetter = 'Q:',
  [string] $GradleUserHome = ''
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$keystorePath = [Environment]::GetEnvironmentVariable('HAUSHALTSAPP_TEST_KEYSTORE_PATH')
$storePassword = [Environment]::GetEnvironmentVariable('HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD')
$keyPassword = [Environment]::GetEnvironmentVariable('HAUSHALTSAPP_TEST_KEY_PASSWORD')
$oldMinimumVersion = [Environment]::GetEnvironmentVariable('HAUSHALTSAPP_MIN_VERSION_CODE')

try {
  if ([string]::IsNullOrWhiteSpace($keystorePath) -or [string]::IsNullOrEmpty($storePassword) -or [string]::IsNullOrEmpty($keyPassword)) {
    throw 'Geschützte Android-Signaturvariablen fehlen; Release-Build abgebrochen.'
  }
  if (-not (Test-Path -LiteralPath $keystorePath -PathType Leaf)) {
    throw 'Geschützter Android-Keystore wurde nicht gefunden; Release-Build abgebrochen.'
  }
  $resolvedRepo = (Resolve-Path -LiteralPath $repo).Path.TrimEnd('\')
  $resolvedKeyStore = (Resolve-Path -LiteralPath $keystorePath).Path
  if ($resolvedKeyStore.StartsWith($resolvedRepo + '\', [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Der Android-Keystore darf nicht im Git-Checkout liegen; Release-Build abgebrochen.'
  }

  $env:HAUSHALTSAPP_MIN_VERSION_CODE = [string]$VersionCode
  & (Join-Path $PSScriptRoot 'build-android-debug-short-path.ps1') `
    -DriveLetter $DriveLetter `
    -NativeDriveLetter $NativeDriveLetter `
    -GradleUserHome $GradleUserHome `
    -GradleTask 'app:assembleRelease' `
    -VersionCode $VersionCode `
    -VersionName $VersionName `
    -ApplicationId 'app.haushalt.planer.test'
  if ($LASTEXITCODE -ne 0) { throw 'Geschützter Android-Release-Build ist fehlgeschlagen.' }

  $apk = Join-Path $repo 'mobile\android\app\build\outputs\apk\release\app-release.apk'
  node (Join-Path $PSScriptRoot 'verify-android-release-apk.cjs') $apk
  if ($LASTEXITCODE -ne 0) { throw 'Release-APK-Zertifikat oder Update-Metadaten sind nicht zulässig.' }

  if (-not [string]::IsNullOrWhiteSpace($OutputApk)) {
    if (Test-Path -LiteralPath $OutputApk) { throw 'Ausgabedatei existiert bereits; kein Überschreiben.' }
    $outputDirectory = Split-Path -Parent $OutputApk
    if ($outputDirectory) { New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null }
    Copy-Item -LiteralPath $apk -Destination $OutputApk -ErrorAction Stop
  }
  Write-Output 'Geschützter Android-Release-Build und Zertifikatsprüfung erfolgreich.'
} finally {
  if ($null -eq $oldMinimumVersion) { Remove-Item Env:HAUSHALTSAPP_MIN_VERSION_CODE -ErrorAction SilentlyContinue }
  else { $env:HAUSHALTSAPP_MIN_VERSION_CODE = $oldMinimumVersion }
}
