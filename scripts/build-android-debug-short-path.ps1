[CmdletBinding()]
param(
  [ValidatePattern('^[A-Z]:$')]
  [string] $DriveLetter = 'X:',
  [ValidatePattern('^[A-Z]:$')]
  [string] $NativeDriveLetter = 'Q:',
  [string] $GradleUserHome = '',
  [ValidateSet('app:assembleDebug', 'app:assembleRelease')]
  [string] $GradleTask = 'app:assembleDebug',
  [ValidateRange(1, 2147483647)]
  [int] $VersionCode = 1,
  [ValidatePattern('^[0-9][0-9A-Za-z.+-]{0,31}$')]
  [string] $VersionName = '0.1.0',
  [ValidatePattern('^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$')]
  [string] $ApplicationId = 'app.haushalt.planer.test',
  [switch] $ResetCmakeCache
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'android-cmake-gradle-home.ps1')
$repo = Split-Path -Parent $PSScriptRoot
$repoShort = (& cmd.exe /d /c "for %I in (`"$repo`") do @echo %~sI").Trim()
$androidProject = Join-Path $repo 'mobile\android'

$androidUserHome = Join-Path $env:TEMP 'haushaltsapp-android-user'
$kotlinRunfiles = Join-Path $env:TEMP 'haushaltsapp-kotlin-runfiles'
$mapped = $false
$exitCode = 1
$cmakeBackup = $null
$oldAndroidUserHome = $env:ANDROID_USER_HOME
$oldKotlinRunfiles = $env:KOTLIN_DAEMON_RUNFILES_PATH
$oldPhysicalRoot = $env:HAUSHALTSAPP_PHYSICAL_ROOT
$oldLongRoot = $env:HAUSHALTSAPP_LONG_ROOT
$oldShortNodeModulesRoot = $env:HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT

function Protect-AndroidBuildDiagnosticText {
  param([AllowEmptyString()][string]$Text)
  $safeText = $Text
  foreach ($name in @('HAUSHALTSAPP_TEST_KEYSTORE_PASSWORD', 'HAUSHALTSAPP_TEST_KEY_PASSWORD')) {
    $secret = [Environment]::GetEnvironmentVariable($name, 'Process')
    if (-not [string]::IsNullOrEmpty($secret)) {
      $safeText = $safeText.Replace($secret, '[REDACTED]')
    }
  }
  return $safeText
}

try {
  if (-not (Test-Path -LiteralPath $androidProject -PathType Container)) {
    throw "Android-Projekt nicht gefunden: $androidProject"
  }

  $existingMapping = subst | Select-String -SimpleMatch "$DriveLetter\:"
  if ($existingMapping) {
    throw "Laufwerk $DriveLetter ist bereits belegt; aus Sicherheitsgruenden wird nicht umgebogen."
  }
  $existingNativeMapping = subst | Select-String -SimpleMatch "$NativeDriveLetter\:"
  if ($existingNativeMapping -or $NativeDriveLetter -eq $DriveLetter) {
    throw "Laufwerk $NativeDriveLetter ist bereits belegt oder identisch mit dem Projektalias; aus Sicherheitsgruenden wird nicht umgebogen."
  }

  if ($ResetCmakeCache) {
    $cmakeCache = Join-Path $repo 'mobile\android\app\.cxx'
    if (Test-Path -LiteralPath $cmakeCache -PathType Container) {
      $cmakeBackup = Join-Path $env:TEMP ('haushaltsapp-cxx-backup-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
      if (Test-Path -LiteralPath $cmakeBackup) {
        throw "CMake-Backupziel existiert bereits: $cmakeBackup"
      }
      Move-Item -LiteralPath $cmakeCache -Destination $cmakeBackup
      Write-Output "Moved generated CMake state to $cmakeBackup"
    }
  }

  New-Item -ItemType Directory -Force -Path $androidUserHome, $kotlinRunfiles | Out-Null
  $env:ANDROID_USER_HOME = $androidUserHome
  $env:KOTLIN_DAEMON_RUNFILES_PATH = $kotlinRunfiles
# Resolve Node modules through the same mapped root Gradle uses. Mixing the
# physical C: path with the X: project path makes React Native codegen reject
# otherwise valid files as having different Windows roots.
$env:HAUSHALTSAPP_PHYSICAL_ROOT = "$DriveLetter\mobile"
$env:HAUSHALTSAPP_LONG_ROOT = Join-Path $repo 'mobile'
$env:HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT = "$NativeDriveLetter\"

  subst $DriveLetter $repoShort
  if ($LASTEXITCODE -ne 0) {
    throw "Temporary drive $DriveLetter could not be created."
  }
  $mapped = $true
  subst $NativeDriveLetter (Join-Path $repoShort 'mobile\node_modules')
  if ($LASTEXITCODE -ne 0) {
    throw "Temporary Node modules drive $NativeDriveLetter could not be created."
  }

  if ([string]::IsNullOrWhiteSpace($GradleUserHome)) {
    # Keep Gradle's transform cache on a physically short path. A subst alias
    # shortens the project path, but Windows APIs can resolve an alias back to
    # its original path when Ninja opens files from the Gradle user home.
    $GradleUserHome = Join-Path $env:SystemDrive 'haushaltsapp-gradle-user'
  }
  # Expo SDK 58's default CMake/Ninja pair can fail on Windows paths even when
  # the project is mounted through SUBST. Use only this build's Gradle home.
  Set-HaushaltsappAndroidGradleProperties -GradleUserHome $GradleUserHome

  Push-Location (Join-Path $DriveLetter 'mobile\android')
  try {
    $gradleArgs = @('-g', $GradleUserHome, $GradleTask, '--no-daemon', '-Pkotlin.compiler.execution.strategy=in-process', "-Pandroid.versionCode=$VersionCode", "-Pandroid.versionName=$VersionName", "-Pandroid.applicationId=$ApplicationId")
    if ($GradleTask -eq 'app:assembleRelease') {
      # Explicitly carry the protected release intent through Gradle's project
      # evaluation; task-name normalization alone proved insufficient on the
      # Windows wrapper path and silently selected the debug signer.
      $gradleArgs += '-Phaushaltsapp.testRelease=true'
    }
    & '.\gradlew.bat' @gradleArgs 2>&1 | ForEach-Object {
      Write-Output (Protect-AndroidBuildDiagnosticText -Text ([string]$_))
    }
    $exitCode = $LASTEXITCODE
  } finally {
    Pop-Location
  }
} catch {
  Write-Error (Protect-AndroidBuildDiagnosticText -Text ([string]$_))
  $exitCode = 1
} finally {
  if ($mapped) {
    subst $NativeDriveLetter '/d' | Out-Null
    subst $DriveLetter '/d' | Out-Null
  }

  if ($null -eq $oldAndroidUserHome) {
    Remove-Item Env:ANDROID_USER_HOME -ErrorAction SilentlyContinue
  } else {
    $env:ANDROID_USER_HOME = $oldAndroidUserHome
  }
  if ($null -eq $oldKotlinRunfiles) {
    Remove-Item Env:KOTLIN_DAEMON_RUNFILES_PATH -ErrorAction SilentlyContinue
  } else {
    $env:KOTLIN_DAEMON_RUNFILES_PATH = $oldKotlinRunfiles
  }
  if ($null -eq $oldPhysicalRoot) {
    Remove-Item Env:HAUSHALTSAPP_PHYSICAL_ROOT -ErrorAction SilentlyContinue
  } else {
    $env:HAUSHALTSAPP_PHYSICAL_ROOT = $oldPhysicalRoot
  }
  if ($null -eq $oldLongRoot) {
    Remove-Item Env:HAUSHALTSAPP_LONG_ROOT -ErrorAction SilentlyContinue
  } else {
    $env:HAUSHALTSAPP_LONG_ROOT = $oldLongRoot
  }
  if ($null -eq $oldShortNodeModulesRoot) {
    Remove-Item Env:HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT -ErrorAction SilentlyContinue
  } else {
    $env:HAUSHALTSAPP_SHORT_NODE_MODULES_ROOT = $oldShortNodeModulesRoot
  }
}

exit $exitCode
