[CmdletBinding()]
param(
  [ValidateRange(1, 2147483647)]
  [int] $VersionCode = 1,
  [ValidatePattern('^[0-9][0-9A-Za-z.+-]{0,31}$')]
  [string] $VersionName = '0.1.0-newtest.1',
  [string] $OutputApk = '',
  [ValidatePattern('^[A-Z]:$')]
  [string] $DriveLetter = 'X:',
  [ValidatePattern('^[A-Z]:$')]
  [string] $NativeDriveLetter = 'Q:',
  [string] $GradleUserHome = '',
  [switch] $ResetCmakeCache
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$applicationId = 'app.haushalt.planer.test2'
. (Join-Path $PSScriptRoot 'android-test-signing-store.ps1')
$paths = Get-AndroidTestSigningPaths
$metadata = Get-AndroidTestSigningMetadata -Paths $paths
$lastVersionCode = [int]($metadata.lastVersionCode)
$oldEnvironment = @{}
$environmentNames = @(
  'HAUSHALTSAPP_TEST_KEYSTORE_PATH', 'HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD',
  'HAUSHALTSAPP_TEST_KEY_PASSWORD', 'HAUSHALTSAPP_TEST_KEY_ALIAS',
  'HAUSHALTSAPP_EXPECTED_PACKAGE', 'HAUSHALTSAPP_EXPECTED_CERTIFICATE_SHA256',
  'HAUSHALTSAPP_MIN_VERSION_CODE'
)

try {
  if (-not (Test-Path -LiteralPath $paths.Keystore -PathType Leaf)) {
    throw 'Separater Android-Testkeystore fehlt; zuerst initialize-android-new-test-signing.ps1 ausfuehren.'
  }
  if ($lastVersionCode -ge $VersionCode) {
    throw "VersionCode $VersionCode ist kein Upgrade ueber den bereits verifizierten Stand $lastVersionCode."
  }
  if (-not [string]::IsNullOrWhiteSpace($OutputApk)) {
    $resolvedRepo = (Resolve-Path -LiteralPath $repo).Path.TrimEnd('\')
    $resolvedOutput = [IO.Path]::GetFullPath($OutputApk)
    if ($resolvedOutput.StartsWith($resolvedRepo + '\', [StringComparison]::OrdinalIgnoreCase)) {
      throw 'Die separate Test-APK darf nicht im Git-Checkout abgelegt werden.'
    }
    if (Test-Path -LiteralPath $resolvedOutput) { throw 'Ausgabedatei existiert bereits; kein Ueberschreiben.' }
  }
  $password = Get-AndroidTestSigningPassword -Paths $paths
  foreach ($name in $environmentNames) { $oldEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
  $env:HAUSHALTSAPP_TEST_KEYSTORE_PATH = $paths.Keystore
  $env:HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD = $password
  $env:HAUSHALTSAPP_TEST_KEY_PASSWORD = $password
  $env:HAUSHALTSAPP_TEST_KEY_ALIAS = [string]$metadata.alias
  $env:HAUSHALTSAPP_EXPECTED_PACKAGE = $applicationId
  $env:HAUSHALTSAPP_MIN_VERSION_CODE = [string]$VersionCode
  if (-not [string]::IsNullOrWhiteSpace([string]$metadata.certificateSha256)) {
    $env:HAUSHALTSAPP_EXPECTED_CERTIFICATE_SHA256 = [string]$metadata.certificateSha256
  } else {
    Remove-Item Env:HAUSHALTSAPP_EXPECTED_CERTIFICATE_SHA256 -ErrorAction SilentlyContinue
  }
  if ([string]::IsNullOrWhiteSpace($GradleUserHome)) {
    $GradleUserHome = Join-Path $env:TEMP 'g'
  }

  $buildParameters = @{
    DriveLetter = $DriveLetter
    NativeDriveLetter = $NativeDriveLetter
    GradleUserHome = $GradleUserHome
    GradleTask = 'app:assembleRelease'
    VersionCode = $VersionCode
    VersionName = $VersionName
    ApplicationId = $applicationId
  }
  if ($ResetCmakeCache) { $buildParameters.ResetCmakeCache = $true }
  & (Join-Path $PSScriptRoot 'build-android-debug-short-path.ps1') @buildParameters
  if ($LASTEXITCODE -ne 0) { throw 'Separater Android-Test-Release-Build ist fehlgeschlagen.' }

  $apk = Join-Path $repo 'mobile\android\app\build\outputs\apk\release\app-release.apk'
  $verificationOutput = @(node (Join-Path $PSScriptRoot 'verify-android-release-apk.cjs') $apk)
  if ($LASTEXITCODE -ne 0) { throw 'Signatur, Paket oder Versionsmetadaten der neuen Test-APK sind ungueltig.' }
  $verification = ($verificationOutput -join [Environment]::NewLine) | ConvertFrom-Json
  if ($verification.packageName -ne $applicationId -or [int]$verification.versionCode -ne $VersionCode) {
    throw 'Die neue Test-APK hat nicht die erwartete Paket- oder Versionsmetadaten.'
  }

  if (-not [string]::IsNullOrWhiteSpace($OutputApk)) {
    $resolvedOutput = [IO.Path]::GetFullPath($OutputApk)
    $outputDirectory = Split-Path -Parent $resolvedOutput
    if ($outputDirectory) { New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null }
    Copy-Item -LiteralPath $apk -Destination $resolvedOutput -ErrorAction Stop
  }

  $metadataTable = @{
    schema = 'haushaltsapp.android-test-signing.v1'
    packageName = $applicationId
    alias = [string]$metadata.alias
    storeType = [string]$metadata.storeType
    keyAlgorithm = [string]$metadata.keyAlgorithm
    keyBits = [int]$metadata.keyBits
    createdAt = [string]$metadata.createdAt
    protectedCredential = [string]$metadata.protectedCredential
    encryptedBackup = [string]$metadata.encryptedBackup
    lastVersionCode = $VersionCode
    lastVersionName = [string]$verification.versionName
    certificateSha256 = [string]$verification.certificateSha256
    lastApkSha256 = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToUpperInvariant()
    lastVerifiedAt = (Get-Date).ToUniversalTime().ToString('o')
  }
  Write-AndroidTestSigningMetadata -Paths $paths -Metadata $metadataTable
  Write-Output "Neue separate Android-Test-Release-APK verifiziert: Paket $applicationId, VersionCode $VersionCode, Zertifikat $($verification.certificateSha256)"
} finally {
  foreach ($name in $environmentNames) {
    $oldValue = $oldEnvironment[$name]
    if ($null -eq $oldValue) { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
    else { Set-Item "Env:$name" $oldValue }
  }
  $password = $null
}
