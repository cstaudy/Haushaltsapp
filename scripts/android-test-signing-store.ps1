Set-StrictMode -Version Latest

# Local-only support for the separately packaged Android test release.
# Secrets are generated and handled only in this process, Windows Credential
# Manager, and Windows DPAPI-protected files outside the Git checkout.

$script:AndroidTestSigningTarget = 'Haushaltsapp/Android/new-test-release'
$script:AndroidTestSigningAlias = 'haushaltsapp-new-test'
$script:AndroidTestSigningPackage = 'app.haushalt.planer.test2'

function Get-AndroidTestSigningRoot {
  $configured = [Environment]::GetEnvironmentVariable('HAUSHALTSAPP_NEW_TEST_SIGNING_HOME')
  if ([string]::IsNullOrWhiteSpace($configured)) {
    $configured = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Haushaltsapp\TestSigning\new-test-release'
  }
  $resolved = [IO.Path]::GetFullPath($configured)
  $repo = (Resolve-Path (Split-Path -Parent $PSScriptRoot)).Path.TrimEnd('\')
  if ($resolved.StartsWith($repo + '\', [StringComparison]::OrdinalIgnoreCase) -or $resolved.Equals($repo, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Der neue Android-Testkeystore darf nicht im Git-Checkout liegen.'
  }
  return $resolved
}

function Get-AndroidTestSigningPaths {
  $root = Get-AndroidTestSigningRoot
  [pscustomobject]@{
    Root = $root
    Keystore = Join-Path $root 'haushaltsapp-new-test-release.p12'
    EncryptedKeystoreBackup = Join-Path $root 'haushaltsapp-new-test-release.p12.dpapi'
    EncryptedPasswordBackup = Join-Path $root 'haushaltsapp-new-test-release.password.dpapi'
    Metadata = Join-Path $root 'metadata.json'
    CredentialTarget = $script:AndroidTestSigningTarget
  }
}

function Ensure-AndroidTestSigningNativeTypes {
  if (-not ('HaushaltsappDpapi' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class HaushaltsappDpapi
{
    [StructLayout(LayoutKind.Sequential)]
    private struct DATA_BLOB
    {
        public int cbData;
        public IntPtr pbData;
    }

    [DllImport("crypt32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool CryptProtectData(ref DATA_BLOB pDataIn, string szDataDescr, IntPtr pOptionalEntropy, IntPtr pvReserved, IntPtr pPromptStruct, int dwFlags, ref DATA_BLOB pDataOut);

    [DllImport("crypt32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool CryptUnprotectData(ref DATA_BLOB pDataIn, IntPtr ppszDataDescr, IntPtr pOptionalEntropy, IntPtr pvReserved, IntPtr pPromptStruct, int dwFlags, ref DATA_BLOB pDataOut);

    [DllImport("kernel32.dll")]
    private static extern IntPtr LocalFree(IntPtr hMem);

    private static byte[] Transform(byte[] input, bool protect)
    {
        var source = new DATA_BLOB();
        var result = new DATA_BLOB();
        source.cbData = input.Length;
        source.pbData = Marshal.AllocHGlobal(input.Length);
        try
        {
            Marshal.Copy(input, 0, source.pbData, input.Length);
            var ok = protect
                ? CryptProtectData(ref source, "Haushaltsapp new Android test signing", IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, 0, ref result)
                : CryptUnprotectData(ref source, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, 0, ref result);
            if (!ok) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            var output = new byte[result.cbData];
            Marshal.Copy(result.pbData, output, 0, result.cbData);
            return output;
        }
        finally
        {
            if (source.pbData != IntPtr.Zero) Marshal.FreeHGlobal(source.pbData);
            if (result.pbData != IntPtr.Zero) LocalFree(result.pbData);
        }
    }

    public static byte[] Protect(byte[] input) { return Transform(input, true); }
    public static byte[] Unprotect(byte[] input) { return Transform(input, false); }
}
'@
  }
  if (-not ('HaushaltsappCredentialStore' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;

public static class HaushaltsappCredentialStore
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct CREDENTIAL
    {
        public uint Flags;
        public uint Type;
        [MarshalAs(UnmanagedType.LPWStr)] public string TargetName;
        [MarshalAs(UnmanagedType.LPWStr)] public string Comment;
        public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
        public uint CredentialBlobSize;
        public IntPtr CredentialBlob;
        public uint Persist;
        public uint AttributeCount;
        public IntPtr Attributes;
        [MarshalAs(UnmanagedType.LPWStr)] public string TargetAlias;
        [MarshalAs(UnmanagedType.LPWStr)] public string UserName;
    }

    [DllImport("advapi32.dll", EntryPoint = "CredWriteW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CredWrite(ref CREDENTIAL credential, uint flags);

    [DllImport("advapi32.dll", EntryPoint = "CredReadW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CredRead(string target, uint type, uint flags, out IntPtr credential);

    [DllImport("advapi32.dll", EntryPoint = "CredFree", SetLastError = true)]
    private static extern bool CredFree(IntPtr credential);

    public static void Write(string target, string userName, byte[] secret)
    {
        var blob = Marshal.AllocHGlobal(secret.Length);
        try
        {
            Marshal.Copy(secret, 0, blob, secret.Length);
            var credential = new CREDENTIAL
            {
                Type = 1,
                TargetName = target,
                Comment = "Protected local test signing credential",
                CredentialBlobSize = (uint)secret.Length,
                CredentialBlob = blob,
                Persist = 2,
                UserName = userName
            };
            if (!CredWrite(ref credential, 0)) throw new Win32Exception(Marshal.GetLastWin32Error());
        }
        finally { Marshal.FreeHGlobal(blob); }
    }

    public static byte[] Read(string target)
    {
        IntPtr pointer;
        if (!CredRead(target, 1, 0, out pointer))
        {
            var error = Marshal.GetLastWin32Error();
            if (error == 1168) return null;
            throw new Win32Exception(error);
        }
        try
        {
            var credential = Marshal.PtrToStructure<CREDENTIAL>(pointer);
            var secret = new byte[credential.CredentialBlobSize];
            if (secret.Length > 0) Marshal.Copy(credential.CredentialBlob, secret, 0, secret.Length);
            return secret;
        }
        finally { CredFree(pointer); }
    }
}
'@
  }
}

function Set-AndroidTestSigningOwnerAcl {
  param([Parameter(Mandatory)][string]$Path)
  $acl = Get-Acl -LiteralPath $Path
  $acl.SetAccessRuleProtection($true, $false)
  $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $rule = New-Object Security.AccessControl.FileSystemAccessRule($sid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
  $acl.SetAccessRule($rule)
  try {
    Set-Acl -LiteralPath $Path -AclObject $acl
  } catch [System.Security.AccessControl.PrivilegeNotHeldException] {
    Write-Verbose 'Die standardmaessige lokale Benutzer-ACL bleibt erhalten; DPAPI und Credential Manager schuetzen die Testsignatur zusaetzlich.'
  }
}

function Ensure-AndroidTestSigningDirectory {
  param([Parameter(Mandatory)][pscustomobject]$Paths)
  New-Item -ItemType Directory -Force -Path $Paths.Root | Out-Null
  Set-AndroidTestSigningOwnerAcl -Path $Paths.Root
}

function New-AndroidTestSigningPassword {
  $bytes = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return ([Convert]::ToBase64String($bytes)).TrimEnd('=')
}

function Invoke-AndroidTestKeytool {
  param(
    [Parameter(Mandatory)][string[]]$Arguments,
    [Parameter(Mandatory)][string]$Password,
    [Parameter(Mandatory)][AllowEmptyString()][string[]]$PromptLines
  )
  $keytool = (Get-Command keytool.exe -ErrorAction Stop).Source
  $startInfo = New-Object Diagnostics.ProcessStartInfo
  $startInfo.FileName = $keytool
  $startInfo.UseShellExecute = $false
  $startInfo.CreateNoWindow = $true
  $startInfo.RedirectStandardInput = $true
  $startInfo.RedirectStandardOutput = $true
  $startInfo.RedirectStandardError = $true
  $startInfo.Arguments = ($Arguments | ForEach-Object {
    '"' + ([string]$_).Replace('"', '\\"') + '"'
  }) -join ' '
  $process = New-Object Diagnostics.Process
  $process.StartInfo = $startInfo
  if (-not $process.Start()) { throw 'keytool konnte nicht gestartet werden.' }
  try {
    foreach ($line in $PromptLines) { $process.StandardInput.WriteLine($line) }
    $process.StandardInput.Close()
    $stdout = $process.StandardOutput.ReadToEnd()
    $stderr = $process.StandardError.ReadToEnd()
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) { throw "keytool fehlgeschlagen (Exit $($process.ExitCode))." }
    return [pscustomobject]@{ StdOut = $stdout; StdErr = $stderr }
  } finally {
    $process.Dispose()
  }
}

function Write-AndroidTestSigningMetadata {
  param([Parameter(Mandatory)][pscustomobject]$Paths, [Parameter(Mandatory)][hashtable]$Metadata)
  $json = $Metadata | ConvertTo-Json -Depth 5
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  [IO.File]::WriteAllText($Paths.Metadata, $json + [Environment]::NewLine, $utf8)
}

function Get-AndroidTestSigningMetadata {
  param([Parameter(Mandatory)][pscustomobject]$Paths)
  if (-not (Test-Path -LiteralPath $Paths.Metadata -PathType Leaf)) {
    return @{
      schema = 'haushaltsapp.android-test-signing.v1'
      packageName = $script:AndroidTestSigningPackage
      alias = $script:AndroidTestSigningAlias
      lastVersionCode = 0
      certificateSha256 = $null
    }
  }
  return Get-Content -LiteralPath $Paths.Metadata -Raw | ConvertFrom-Json
}

function Get-AndroidTestSigningPassword {
  param([Parameter(Mandatory)][pscustomobject]$Paths)
  Ensure-AndroidTestSigningNativeTypes
  $bytes = [HaushaltsappCredentialStore]::Read($Paths.CredentialTarget)
  if ($null -eq $bytes -or $bytes.Length -eq 0) { throw 'Geschuetzte Android-Testsignatur ist im Windows Credential Manager nicht verfuegbar.' }
  return [Text.Encoding]::UTF8.GetString($bytes)
}

function Initialize-AndroidTestSigningStore {
  $paths = Get-AndroidTestSigningPaths
  Ensure-AndroidTestSigningDirectory -Paths $paths
  $existing = @($paths.Keystore, $paths.EncryptedKeystoreBackup, $paths.EncryptedPasswordBackup, $paths.Metadata | Where-Object { Test-Path -LiteralPath $_ })
  if ($existing.Count -gt 0) { throw 'Der separate Android-Testsignaturspeicher existiert bereits; kein Ueberschreiben.' }
  Ensure-AndroidTestSigningNativeTypes
  $password = New-AndroidTestSigningPassword
  try {
    [void](Invoke-AndroidTestKeytool -Arguments @(
      '-genkeypair', '-alias', $script:AndroidTestSigningAlias, '-keyalg', 'RSA',
      '-keysize', '3072', '-sigalg', 'SHA256withRSA', '-validity', '3650',
      '-storetype', 'PKCS12', '-keystore', $paths.Keystore,
      '-dname', 'CN=Haushaltsapp neuer Test, OU=Development, O=Haushaltsapp, L=Local, ST=Local, C=DE'
    ) -Password $password -PromptLines @($password, $password, ''))
    [HaushaltsappCredentialStore]::Write($paths.CredentialTarget, $script:AndroidTestSigningAlias, [Text.Encoding]::UTF8.GetBytes($password))
    [IO.File]::WriteAllBytes($paths.EncryptedKeystoreBackup, [HaushaltsappDpapi]::Protect([IO.File]::ReadAllBytes($paths.Keystore)))
    [IO.File]::WriteAllBytes($paths.EncryptedPasswordBackup, [HaushaltsappDpapi]::Protect([Text.Encoding]::UTF8.GetBytes($password)))
    Write-AndroidTestSigningMetadata -Paths $paths -Metadata @{
      schema = 'haushaltsapp.android-test-signing.v1'
      packageName = $script:AndroidTestSigningPackage
      alias = $script:AndroidTestSigningAlias
      storeType = 'PKCS12'
      keyAlgorithm = 'RSA'
      keyBits = 3072
      createdAt = (Get-Date).ToUniversalTime().ToString('o')
      protectedCredential = 'Windows Credential Manager'
      encryptedBackup = 'Windows DPAPI CurrentUser'
      lastVersionCode = 0
      certificateSha256 = $null
    }
    Write-Output "Separater Android-Testsignaturspeicher eingerichtet: $($paths.Root)"
  } finally {
    $password = $null
  }
}

function Restore-AndroidTestSigningStoreFromBackup {
  $paths = Get-AndroidTestSigningPaths
  if (Test-Path -LiteralPath $paths.Keystore -PathType Leaf) { throw 'Der separate Android-Testkeystore existiert bereits; keine Wiederherstellung.' }
  if (-not (Test-Path -LiteralPath $paths.EncryptedKeystoreBackup -PathType Leaf) -or -not (Test-Path -LiteralPath $paths.EncryptedPasswordBackup -PathType Leaf)) {
    throw 'Die verschluesselte Android-Testsignatur-Sicherung ist unvollstaendig.'
  }
  Ensure-AndroidTestSigningNativeTypes
  Ensure-AndroidTestSigningDirectory -Paths $paths
  $keyBytes = [HaushaltsappDpapi]::Unprotect([IO.File]::ReadAllBytes($paths.EncryptedKeystoreBackup))
  $passwordBytes = [HaushaltsappDpapi]::Unprotect([IO.File]::ReadAllBytes($paths.EncryptedPasswordBackup))
  [IO.File]::WriteAllBytes($paths.Keystore, $keyBytes)
  [HaushaltsappCredentialStore]::Write($paths.CredentialTarget, $script:AndroidTestSigningAlias, $passwordBytes)
  Write-Output "Separater Android-Testkeystore aus geschuetzter lokaler Sicherung wiederhergestellt: $($paths.Root)"
}
