function Set-HaushaltsappAndroidGradleProperties {
  [CmdletBinding()]
  param([Parameter(Mandatory = $true)][string] $GradleUserHome)

  if ([string]::IsNullOrWhiteSpace($GradleUserHome)) {
    throw 'Ein projektspezifisches Gradle-User-Home ist erforderlich.'
  }
  New-Item -ItemType Directory -Force -Path $GradleUserHome | Out-Null

  $propertiesPath = Join-Path $GradleUserHome 'gradle.properties'
  [string[]]$properties = @()
  if (Test-Path -LiteralPath $propertiesPath -PathType Leaf) {
    $properties = @(Get-Content -LiteralPath $propertiesPath)
  }
  $changed = $false
  # Repair the exact malformed two-line write produced by the previous
  # Set-Content implementation. This file contained only these generated
  # settings; unrelated Gradle properties are never rewritten as a migration.
  if ($properties.Length -eq 1 -and $properties[0] -ceq 'android.cmakeVersion=3.31.6expo.android.cmakeObjectPathMax=2048') {
    $properties = @('android.cmakeVersion=3.31.6', 'expo.android.cmakeObjectPathMax=2048')
    $changed = $true
  }
  $required = [ordered]@{
    'android.cmakeVersion' = '3.31.6'
    'expo.android.cmakeObjectPathMax' = '2048'
    # SDK 58's first cold Windows release build exhausted the default 512 MiB
    # metaspace while Gradle compiled several native modules in parallel.
    # Keep heap bounded and serialize project tasks in this isolated Gradle home.
    'org.gradle.jvmargs' = '-Xmx2048m -XX:MaxMetaspaceSize=1024m'
    'org.gradle.parallel' = 'false'
  }
  foreach ($name in $required.Keys) {
    $pattern = '^\s*' + [Regex]::Escape($name) + '\s*=(.*)$'
    $matches = @($properties | Where-Object { $_ -match $pattern })
    if ($matches.Count -gt 1) {
      throw "Gradle user home contains duplicate setting $name; refusing an ambiguous build."
    }
    if ($matches.Count -eq 1) {
      $value = ([Regex]::Match($matches[0], $pattern).Groups[1].Value).Trim()
      if ($value -ne $required[$name]) {
        throw "Gradle user home has a conflicting $name setting; refusing to override it."
      }
    } else {
      $properties += "$name=$($required[$name])"
      $changed = $true
    }
  }
  if ($changed) {
    [IO.File]::WriteAllLines($propertiesPath, [string[]]$properties, [Text.UTF8Encoding]::new($false))
  }
}
