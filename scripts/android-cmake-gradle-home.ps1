function Set-HaushaltsappAndroidGradleProperties {
  [CmdletBinding()]
  param([Parameter(Mandatory = $true)][string] $GradleUserHome)

  if ([string]::IsNullOrWhiteSpace($GradleUserHome)) {
    throw 'Ein projektspezifisches Gradle-User-Home ist erforderlich.'
  }
  New-Item -ItemType Directory -Force -Path $GradleUserHome | Out-Null

  $propertiesPath = Join-Path $GradleUserHome 'gradle.properties'
  $properties = if (Test-Path -LiteralPath $propertiesPath -PathType Leaf) {
    @(Get-Content -LiteralPath $propertiesPath)
  } else {
    @()
  }
  $required = [ordered]@{
    'android.cmakeVersion' = '3.31.6'
    'expo.android.cmakeObjectPathMax' = '2048'
  }
  $changed = $false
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
    Set-Content -LiteralPath $propertiesPath -Value $properties -Encoding ascii
  }
}
