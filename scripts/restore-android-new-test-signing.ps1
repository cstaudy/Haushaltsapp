[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'android-test-signing-store.ps1')
Restore-AndroidTestSigningStoreFromBackup
