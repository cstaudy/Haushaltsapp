[CmdletBinding()]
param(
  [ValidatePattern('^[A-Z]:$')]
  [string] $DriveLetter = 'X:',
  [string] $GradleUserHome = '',
  [switch] $ResetCmakeCache
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$androidProject = Join-Path $repo 'mobile\android'

$androidUserHome = Join-Path $env:TEMP 'haushaltsapp-android-user'
$kotlinRunfiles = Join-Path $env:TEMP 'haushaltsapp-kotlin-runfiles'
$mapped = $false
$exitCode = 1
$cmakeBackup = $null
$oldAndroidUserHome = $env:ANDROID_USER_HOME
$oldKotlinRunfiles = $env:KOTLIN_DAEMON_RUNFILES_PATH

try {
  if (-not (Test-Path -LiteralPath $androidProject -PathType Container)) {
    throw "Android-Projekt nicht gefunden: $androidProject"
  }

  $existingMapping = subst | Select-String -SimpleMatch "$DriveLetter\:"
  if ($existingMapping) {
    throw "Laufwerk $DriveLetter ist bereits belegt; aus Sicherheitsgruenden wird nicht umgebogen."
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

  subst $DriveLetter $repo
  if ($LASTEXITCODE -ne 0) {
    throw "Temporary drive $DriveLetter could not be created."
  }
  $mapped = $true

  if ([string]::IsNullOrWhiteSpace($GradleUserHome)) {
    # Keep Gradle's transform cache on a physically short path. A subst alias
    # shortens the project path, but Windows APIs can resolve an alias back to
    # its original path when Ninja opens files from the Gradle user home.
    $GradleUserHome = Join-Path $env:SystemDrive 'haushaltsapp-gradle-user'
  }
  New-Item -ItemType Directory -Force -Path $GradleUserHome | Out-Null

  Push-Location (Join-Path $DriveLetter 'mobile\android')
  try {
    & '.\gradlew.bat' '-g' $GradleUserHome 'app:assembleDebug' '--no-daemon' '-Pkotlin.compiler.execution.strategy=in-process'
    $exitCode = $LASTEXITCODE
  } finally {
    Pop-Location
  }
} catch {
  Write-Error $_
  $exitCode = 1
} finally {
  if ($mapped) {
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
}

exit $exitCode
