[CmdletBinding()]
param(
    [switch]$ValidateOnly,
    [switch]$ImportSecretStore,
    [switch]$ImportSecretStoreFromPipe,
    [switch]$ProvisionFromNeonCli,
    [switch]$RefreshBackendPassword,
    [switch]$RefreshStorageCredential,
    [switch]$StartMobileCloudBackend
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

# This script is intentionally self-contained and Windows PowerShell 5.1 compatible.
# It never writes credentials to disk, Git, command arguments, or the console.
$expectedGitBranch = 'integration/complete-haushaltsapp-consolidation'
$expectedProjectId = 'green-rice-05247782'
$expectedCloudBranch = 'dev-cloud-storage'
$expectedBranchId = 'br-quiet-base-bgggo9zw'
$expectedDatabaseHost = 'ep-bitter-tooth-bgyfmw8z.c-9.eu-central-1.aws.neon.tech'
$expectedStorageEndpoint = 'https://br-quiet-base-bgggo9zw.storage.c-9.eu-central-1.aws.neon.tech'
$expectedRegion = 'eu-central-1'
$expectedDatabase = 'haushaltsapp'
$expectedRole = 'haushaltsapp_cloud_backend'
$credentialTargets = @{
    BackendPassword = 'Haushaltsapp/Neon/dev-cloud-storage/backend-password'
    StorageAccessKeyId = 'Haushaltsapp/Neon/dev-cloud-storage/storage-access-key-id'
    StorageSecretAccessKey = 'Haushaltsapp/Neon/dev-cloud-storage/storage-secret-access-key'
}
$environmentNames = @(
    'NODE_ENV', 'CLOUD_STORAGE_EXPERIMENTAL', 'CLOUD_STORAGE_BRANCH',
    'NEON_PROJECT_ID', 'CLOUD_STORAGE_BRANCH_ID', 'DATABASE_URL',
    'DATABASE_SSL', 'DB_POOL_MAX', 'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY', 'AWS_ENDPOINT_URL_S3', 'AWS_REGION',
    'RUN_NEON_CLOUD_STORAGE_TEST', 'NEON_CLOUD_STORAGE_TEST_APPROVED',
    'CLOUD_BACKUP_FEATURE_ENABLED', 'CLOUD_BACKUP_TEST_LOGIN_ENABLED',
    'MOBILE_CLOUD_UI_TEST', 'PORT', 'DEV_HOST', 'DB_PATH'
)

$previousEnvironment = @{}
$plainSecrets = @()
$backendPassword = $null
$storageAccessKeyId = $null
$storageSecretAccessKey = $null
$databaseUrl = $null
$testDatabasePath = $null

function Fail-Safely {
    param([string]$Message)
    throw $Message
}

function Get-PlainTextFromSecureString {
    param([Security.SecureString]$SecureValue)
    if ($null -eq $SecureValue) { Fail-Safely 'Eine erforderliche geschützte Eingabe fehlt.' }
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureValue)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}

function Set-ProcessEnvironmentValue {
    param([string]$Name, [string]$Value)
    [Environment]::SetEnvironmentVariable($Name, $Value, 'Process')
}

function Restore-ProcessEnvironment {
    foreach ($name in $environmentNames) {
        $saved = $previousEnvironment[$name]
        if ($saved.Exists) {
            [Environment]::SetEnvironmentVariable($name, $saved.Value, 'Process')
        }
        else {
            [Environment]::SetEnvironmentVariable($name, $null, 'Process')
        }
    }
}

function Sanitize-Output {
    param([AllowNull()][string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return '' }
    $clean = $Text
    foreach ($secret in $plainSecrets) {
        if (-not [string]::IsNullOrEmpty($secret)) {
            $clean = $clean.Replace($secret, '[REDACTED]')
        }
    }
    if ($null -ne $databaseUrl -and $databaseUrl.Length -gt 0) {
        $clean = $clean.Replace($databaseUrl, '[REDACTED_DATABASE_URL]')
    }
    return $clean
}

function Initialize-WindowsCredentialApi {
    if ($null -ne ('HaushaltsappWindowsCredential' -as [type])) { return }
    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class HaushaltsappWindowsCredential {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct NativeCredential {
        public UInt32 Flags;
        public UInt32 Type;
        public IntPtr TargetName;
        public IntPtr Comment;
        public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
        public UInt32 CredentialBlobSize;
        public IntPtr CredentialBlob;
        public UInt32 Persist;
        public UInt32 AttributeCount;
        public IntPtr Attributes;
        public IntPtr TargetAlias;
        public IntPtr UserName;
    }

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern bool CredWrite(ref NativeCredential credential, UInt32 flags);

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern bool CredRead(string target, UInt32 type, UInt32 flags, out IntPtr credential);

    [DllImport("advapi32.dll", SetLastError = true)]
    public static extern void CredFree(IntPtr credential);

    [DllImport("kernel32.dll", SetLastError = true)]
    public static extern IntPtr GetStdHandle(Int32 standardHandle);

    [DllImport("kernel32.dll", SetLastError = true)]
    public static extern bool GetConsoleMode(IntPtr consoleHandle, out UInt32 mode);

    [DllImport("kernel32.dll", SetLastError = true)]
    public static extern bool SetConsoleMode(IntPtr consoleHandle, UInt32 mode);

    public static string ReadValue(string target) {
        IntPtr credentialPointer;
        if (!CredRead(target, 1, 0, out credentialPointer)) return null;
        try {
            NativeCredential credential = (NativeCredential)Marshal.PtrToStructure(credentialPointer, typeof(NativeCredential));
            if (credential.CredentialBlobSize == 0 || credential.CredentialBlob == IntPtr.Zero) return null;
            byte[] bytes = new byte[credential.CredentialBlobSize];
            Marshal.Copy(credential.CredentialBlob, bytes, 0, bytes.Length);
            return System.Text.Encoding.UTF8.GetString(bytes);
        }
        finally {
            CredFree(credentialPointer);
        }
    }
}
"@
}

function Write-WindowsCredentialValue {
    param([string]$Target, [string]$Value)
    if ([string]::IsNullOrEmpty($Value)) { Fail-Safely 'Leerer Secret-Wert kann nicht gespeichert werden.' }
    Initialize-WindowsCredentialApi
    $targetPointer = [Runtime.InteropServices.Marshal]::StringToCoTaskMemUni($Target)
    $userPointer = [Runtime.InteropServices.Marshal]::StringToCoTaskMemUni($expectedRole)
    $bytes = [Text.Encoding]::UTF8.GetBytes($Value)
    $blobPointer = [Runtime.InteropServices.Marshal]::AllocCoTaskMem($bytes.Length)
    try {
        [Runtime.InteropServices.Marshal]::Copy($bytes, 0, $blobPointer, $bytes.Length)
        $credential = New-Object HaushaltsappWindowsCredential+NativeCredential
        $credential.Type = 1
        $credential.TargetName = $targetPointer
        $credential.UserName = $userPointer
        $credential.CredentialBlob = $blobPointer
        $credential.CredentialBlobSize = [UInt32]$bytes.Length
        $credential.Persist = 2
        if (-not [HaushaltsappWindowsCredential]::CredWrite([ref]$credential, 0)) {
            Fail-Safely 'Windows Credential Manager konnte den geschützten Wert nicht speichern.'
        }
    }
    finally {
        if ($blobPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::FreeCoTaskMem($blobPointer) }
        if ($userPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::FreeCoTaskMem($userPointer) }
        if ($targetPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::FreeCoTaskMem($targetPointer) }
        $bytes = $null
        $Value = $null
    }
}

function Read-WindowsCredentialValue {
    param([string]$Target)
    Initialize-WindowsCredentialApi
    return [HaushaltsappWindowsCredential]::ReadValue($Target)
}

function Disable-ConsoleInputEcho {
    # The pipe path is intended for an already-authorized local process. When
    # that process is attached to a Windows console/PTY, disable echo before
    # reading the three lines and return enough state for exact restoration.
    try {
        $handle = [HaushaltsappWindowsCredential]::GetStdHandle(-10)
        [UInt32]$mode = 0
        if ($handle -eq [IntPtr]::Zero -or -not [HaushaltsappWindowsCredential]::GetConsoleMode($handle, [ref]$mode)) {
            return $null
        }
        $echoFlag = [UInt32]4
        $disabledMode = [UInt32]($mode -band ([UInt32](-bnot $echoFlag)))
        if (-not [HaushaltsappWindowsCredential]::SetConsoleMode($handle, $disabledMode)) {
            return $null
        }
        return [pscustomobject]@{ Handle = $handle; Mode = $mode }
    }
    catch {
        # A non-console stdin (for example a secure inherited pipe) needs no
        # console-mode change and remains a valid handoff path.
        return $null
    }
}

function Restore-ConsoleInputEcho {
    param([AllowNull()][object]$State)
    if ($null -eq $State) { return }
    try { [void][HaushaltsappWindowsCredential]::SetConsoleMode($State.Handle, [UInt32]$State.Mode) } catch { }
}

function Read-ProtectedCredentialsFromStore {
    $values = @{
        BackendPassword = Read-WindowsCredentialValue $credentialTargets.BackendPassword
        StorageAccessKeyId = Read-WindowsCredentialValue $credentialTargets.StorageAccessKeyId
        StorageSecretAccessKey = Read-WindowsCredentialValue $credentialTargets.StorageSecretAccessKey
    }
    if ([string]::IsNullOrEmpty($values.BackendPassword) -or
        [string]::IsNullOrEmpty($values.StorageAccessKeyId) -or
        [string]::IsNullOrEmpty($values.StorageSecretAccessKey)) {
        return $null
    }
    return $values
}

function Import-ProtectedCredentialsFromStandardInput {
    $backendSecure = Read-Host "Passwort für $expectedRole" -AsSecureString
    $accessSecure = Read-Host 'Neon Storage Access Key ID' -AsSecureString
    $secretSecure = Read-Host 'Neon Storage Secret Access Key' -AsSecureString
    $backend = Get-PlainTextFromSecureString $backendSecure
    $access = Get-PlainTextFromSecureString $accessSecure
    $secret = Get-PlainTextFromSecureString $secretSecure
    try {
        Write-WindowsCredentialValue $credentialTargets.BackendPassword $backend
        Write-WindowsCredentialValue $credentialTargets.StorageAccessKeyId $access
        Write-WindowsCredentialValue $credentialTargets.StorageSecretAccessKey $secret
    }
    finally {
        $backend = $null
        $access = $null
        $secret = $null
    }
}

function Import-ProtectedCredentialsFromPipe {
    # Internal handoff only: an already-authorized local process may provide the
    # three values through stdin. They are never command arguments, files, Git,
    # or console output. The public/manual path remains Read-Host -AsSecureString.
    $values = @()
    $consoleState = Disable-ConsoleInputEcho
    try {
        for ($index = 0; $index -lt 3; $index++) {
            $line = [Console]::In.ReadLine()
            if ($null -eq $line -or [string]::IsNullOrEmpty($line)) {
                Fail-Safely 'Die geschützte lokale Secret-Übergabe war unvollständig.'
            }
            $values += $line
        }
        Write-WindowsCredentialValue $credentialTargets.BackendPassword $values[0]
        Write-WindowsCredentialValue $credentialTargets.StorageAccessKeyId $values[1]
        Write-WindowsCredentialValue $credentialTargets.StorageSecretAccessKey $values[2]
    }
    finally {
        Restore-ConsoleInputEcho $consoleState
        $consoleState = $null
        for ($index = 0; $index -lt $values.Count; $index++) { $values[$index] = $null }
        $values = $null
    }
}

function Invoke-NodeTest {
    param([string]$ProjectRoot)
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = 'node'
    $startInfo.Arguments = 'scripts/neon-cloud-storage-backup-test.cjs'
    $startInfo.WorkingDirectory = $ProjectRoot
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $startInfo
    try {
        if (-not $process.Start()) { Fail-Safely 'Der Node-Testprozess konnte nicht gestartet werden.' }
        $stdout = $process.StandardOutput.ReadToEnd()
        $stderr = $process.StandardError.ReadToEnd()
        $process.WaitForExit()
        return [pscustomobject]@{
            ExitCode = $process.ExitCode
            Stdout = (Sanitize-Output $stdout)
            Stderr = (Sanitize-Output $stderr)
        }
    }
    finally {
        $process.Dispose()
    }
}

function Invoke-MobileCloudBackend {
    param([string]$ProjectRoot)
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = 'node'
    $startInfo.Arguments = 'backend/server.js'
    $startInfo.WorkingDirectory = $ProjectRoot
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $startInfo
    $process.add_OutputDataReceived({ param($sender, $event) })
    $process.add_ErrorDataReceived({ param($sender, $event) })
    try {
        if (-not $process.Start()) { Fail-Safely 'Das lokale Cloud-Backend konnte nicht gestartet werden.' }
        $process.BeginOutputReadLine()
        $process.BeginErrorReadLine()
        $ready = $false
        for ($attempt = 0; $attempt -lt 100; $attempt++) {
            if ($process.HasExited) { break }
            try {
                $response = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8787/health' -TimeoutSec 1
                if ($response.StatusCode -eq 200) { $ready = $true; break }
            }
            catch { }
            Start-Sleep -Milliseconds 100
        }
        if (-not $ready) {
            if ($process.HasExited) { Fail-Safely 'Das lokale Cloud-Backend wurde beendet, bevor es erreichbar war.' }
            Fail-Safely 'Das lokale Cloud-Backend wurde nicht rechtzeitig erreichbar.'
        }
        Write-Output 'CLOUD_BACKEND_READY: isoliertes Backend läuft mit direktem Neon-Storage-Transport.'
        $process.WaitForExit()
        return $process.ExitCode
    }
    finally {
        if ($null -ne $process) {
            if (-not $process.HasExited) {
                try { $process.Kill() } catch { }
                try { $process.WaitForExit() } catch { }
            }
            $process.Dispose()
        }
    }
}

function Invoke-NeonCliJson {
    param([string[]]$Arguments)
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $npxCommand = Get-Command npx.cmd -ErrorAction SilentlyContinue
    if ($null -eq $npxCommand -or [string]::IsNullOrEmpty($npxCommand.Source)) {
        Fail-Safely 'npx.cmd wurde für die lokale Neon CLI nicht gefunden.'
    }
    $startInfo.FileName = $npxCommand.Source
    $startInfo.Arguments = (($Arguments | ForEach-Object { '"' + $_.Replace('"', '\"') + '"' }) -join ' ')
    $startInfo.WorkingDirectory = $projectRoot
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $startInfo
    try {
        if (-not $process.Start()) { Fail-Safely 'Die lokale Neon CLI konnte nicht gestartet werden.' }
        $stdout = $process.StandardOutput.ReadToEnd()
        $stderr = $process.StandardError.ReadToEnd()
        $process.WaitForExit()
        if ($process.ExitCode -ne 0) {
            $diagnostic = ($stderr -replace '(?i)(password|token|secret|api[_-]?key)\s*[:=].*', '$1=[REDACTED]').Trim()
            if ([string]::IsNullOrEmpty($diagnostic)) { $diagnostic = 'keine CLI-Fehlerdetails' }
            Fail-Safely ("Die lokale Neon CLI hat den angeforderten Vorgang abgelehnt: " + $diagnostic)
        }
        try {
            return ($stdout | ConvertFrom-Json)
        }
        catch {
            Fail-Safely 'Die lokale Neon CLI lieferte kein erwartetes JSON-Ergebnis.'
        }
    }
    finally {
        $process.Dispose()
        $stdout = $null
        $stderr = $null
    }
}

function Get-JsonProperty {
    param([object]$Object, [string[]]$Names)
    foreach ($name in $Names) {
        $property = $Object.PSObject.Properties[$name]
        if ($null -ne $property -and $null -ne $property.Value) { return $property.Value }
    }
    return $null
}

function Provision-FromNeonCli {
    param(
        [switch]$RefreshBackendPassword,
        [switch]$RefreshStorageCredential
    )
    Initialize-WindowsCredentialApi
    $existingBackendPassword = Read-WindowsCredentialValue $credentialTargets.BackendPassword
    $existingAccessKey = Read-WindowsCredentialValue $credentialTargets.StorageAccessKeyId
    $existingSecretKey = Read-WindowsCredentialValue $credentialTargets.StorageSecretAccessKey
    $newPassword = $existingBackendPassword
    $passwordWasReset = $false
    $resetResult = $null

    $credentialList = Invoke-NeonCliJson @(
        '--yes', 'neon@latest', '--no-analytics', '-o', 'json',
        'credentials', 'list', '--project-id', $expectedProjectId, '--branch', $expectedBranchId
    )
    if ($credentialList -isnot [Array]) { $credentialList = @($credentialList) }
    $now = [DateTimeOffset]::UtcNow
    $usable = @($credentialList | Where-Object {
        $revokedAt = Get-JsonProperty $_ @('revoked_at')
        $expiresAt = Get-JsonProperty $_ @('expires_at')
        $_.branch_id -eq $expectedBranchId -and
        $_.scopes -contains 'storage:read' -and
        $_.scopes -contains 'storage:write' -and
        ($null -eq $revokedAt -or $revokedAt -eq '') -and
        ($null -eq $expiresAt -or $expiresAt -eq '' -or [DateTimeOffset]::Parse($expiresAt) -gt $now)
    } | Sort-Object { [DateTimeOffset]::Parse($_.created_at) } -Descending)
    if ($usable.Count -eq 0) {
        # Create only when the existing branch credentials are absent, expired,
        # revoked, or otherwise unusable. Repeated test starts therefore reuse
        # the newest valid credential instead of rotating on every run.
        $created = Invoke-NeonCliJson @(
            '--yes', 'neon@latest', '--no-analytics', '-o', 'json',
            'credentials', 'create',
            '--project-id', $expectedProjectId,
            '--branch', $expectedBranchId,
            '--name', 'haushaltsapp-neon-synthetic',
            '--scope', 'storage:read',
            '--scope', 'storage:write'
        )
        $createdData = Get-JsonProperty $created @('data')
        if ($null -eq $createdData) { $createdData = $created }
        $createdTokenId = Get-JsonProperty $createdData @('token_id', 'id')
        if ([string]::IsNullOrEmpty($createdTokenId)) { Fail-Safely 'Die Neon CLI lieferte kein neues branchgebundenes Storage-Credential.' }
        $usable = @($createdData)
    }
    $selected = $usable[0]
    # token_id is the public credential identifier required by the Neon CLI
    # reveal command; the secret access key is never passed as an argument.
    $selectedTokenId = Get-JsonProperty $selected @('token_id', 'id')
    if ([string]::IsNullOrEmpty($selectedTokenId)) { Fail-Safely 'Die Neon CLI lieferte keine branchgebundene Credential-ID.' }
    $revealed = $null
    $accessKey = $existingAccessKey
    $secretKey = $existingSecretKey
    $storageWasRevealed = $false
    if ($RefreshBackendPassword -or [string]::IsNullOrEmpty($existingBackendPassword)) {
        $resetResult = Invoke-NeonCliJson @(
            '--yes', 'neon@latest', '--no-analytics', '-o', 'json',
            'roles', 'reset-password', $expectedRole,
            '--project-id', $expectedProjectId, '--branch', $expectedBranchId
        )
        $resetData = Get-JsonProperty $resetResult @('data')
        if ($null -eq $resetData) { $resetData = $resetResult }
        $newPassword = Get-JsonProperty $resetData @('password', 'role_password')
        if ([string]::IsNullOrEmpty($newPassword)) { Fail-Safely 'Die Neon CLI lieferte kein Rollenpasswort zurück.' }
        $passwordWasReset = $true
    }
    if ($RefreshStorageCredential -or
        [string]::IsNullOrEmpty($existingAccessKey) -or
        $existingAccessKey -ne $selectedTokenId -or
        [string]::IsNullOrEmpty($existingSecretKey)) {
        $revealed = Invoke-NeonCliJson @(
            '--yes', 'neon@latest', '--no-analytics', '-o', 'json',
            'credentials', 'reveal', $selectedTokenId,
            '--project-id', $expectedProjectId, '--branch', $expectedBranchId
        )
        $revealData = Get-JsonProperty $revealed @('data')
        if ($null -eq $revealData) { $revealData = $revealed }
        # Neon Object Storage maps token_id to AWS_ACCESS_KEY_ID.
        # api_token is the Neon API credential and must never be used for S3 signing.
        $accessKey = Get-JsonProperty $revealData @('token_id', 'access_key_id')
        $secretKey = Get-JsonProperty $revealData @('s3_secret_access_key', 'secret_access_key')
        if ([string]::IsNullOrEmpty($accessKey) -or [string]::IsNullOrEmpty($secretKey)) {
            Fail-Safely 'Die Neon CLI lieferte keine vollständigen Storage-Credentials zurück.'
        }
        $storageWasRevealed = $true
    }
    try {
        Write-WindowsCredentialValue $credentialTargets.BackendPassword $newPassword
        Write-WindowsCredentialValue $credentialTargets.StorageAccessKeyId $accessKey
        Write-WindowsCredentialValue $credentialTargets.StorageSecretAccessKey $secretKey
        if ($passwordWasReset -or $storageWasRevealed) {
            Write-Output 'SECRET_STORE_PROVISIONED: Fehlende oder veraltete Testzugangsdaten wurden geschützt aktualisiert.'
        }
        else {
            Write-Output 'SECRET_STORE_ALREADY_VALID: Vorhandene Testzugangsdaten und branchgebundene Gültigkeit wurden beibehalten.'
        }
    }
    finally {
        $existingBackendPassword = $null
        $existingAccessKey = $null
        $existingSecretKey = $null
        $newPassword = $null
        $accessKey = $null
        $secretKey = $null
        $selectedTokenId = $null
        $resetResult = $null
        $credentialList = $null
        $revealed = $null
    }
}

try {
    foreach ($name in $environmentNames) {
        $existing = [Environment]::GetEnvironmentVariable($name, 'Process')
        $previousEnvironment[$name] = [pscustomobject]@{
            Exists = ($null -ne $existing)
            Value = $existing
        }
    }

    $scriptPath = [IO.Path]::GetFullPath($MyInvocation.MyCommand.Path)
    $scriptsDirectory = Split-Path -Parent $scriptPath
    $projectRoot = [IO.Path]::GetFullPath((Join-Path $scriptsDirectory '..'))
    if (-not (Test-Path -LiteralPath (Join-Path $projectRoot '.git'))) {
        Fail-Safely 'Das Projektverzeichnis konnte nicht sicher ermittelt werden.'
    }

    $gitBranch = (& git -C $projectRoot branch --show-current 2>$null | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $gitBranch -ne $expectedGitBranch) {
        Fail-Safely "Falscher Git-Entwicklungsbranch. Erwartet: $expectedGitBranch. Erkannt: $gitBranch"
    }

    $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
    if ($null -eq $nodeCommand) { Fail-Safely 'Node.js wurde nicht gefunden.' }
    $nodeVersionText = (& node --version 2>$null | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersionText -notmatch '^v(\d+)') {
        Fail-Safely 'Die Node.js-Version konnte nicht geprüft werden.'
    }
    $nodeMajor = [int]$Matches[1]
    if ($nodeMajor -lt 22) { Fail-Safely "Node.js 22 oder neuer ist erforderlich; erkannt wurde $nodeVersionText." }

    $requiredFiles = @(
        'backend/package.json',
        'backend/node_modules/pg/package.json',
        'backend/node_modules/@aws-sdk/client-s3/package.json',
        'scripts/neon-cloud-storage-backup-test.cjs'
    )
    foreach ($relativePath in $requiredFiles) {
        if (-not (Test-Path -LiteralPath (Join-Path $projectRoot $relativePath))) {
            Fail-Safely "Benötigte lokale Abhängigkeit oder Datei fehlt: $relativePath"
        }
    }

    if ($ValidateOnly) {
        Write-Output 'VALIDATE_ONLY: Projektpfad, Git-Branch, Node.js-Version, Testskript und lokale Abhängigkeiten sind gültig.'
        exit 0
    }

    if ($ImportSecretStore) {
        Import-ProtectedCredentialsFromStandardInput
        Write-Output 'SECRET_STORE_INITIALIZED: Windows Credential Manager wurde für den isolierten Neon-Testbranch eingerichtet.'
        exit 0
    }

    if ($ImportSecretStoreFromPipe) {
        Import-ProtectedCredentialsFromPipe
        Write-Output 'SECRET_STORE_INITIALIZED: Windows Credential Manager wurde für den isolierten Neon-Testbranch eingerichtet.'
        exit 0
    }

    if ($ProvisionFromNeonCli) {
        Provision-FromNeonCli -RefreshBackendPassword:$RefreshBackendPassword -RefreshStorageCredential:$RefreshStorageCredential
        exit 0
    }

    $storedCredentials = Read-ProtectedCredentialsFromStore
    if ($null -eq $storedCredentials) {
        Fail-Safely 'Windows Credential Manager enthält nicht alle erforderlichen Neon-Testzugangsdaten.'
    }
    $backendPassword = $storedCredentials.BackendPassword
    $storageAccessKeyId = $storedCredentials.StorageAccessKeyId
    $storageSecretAccessKey = $storedCredentials.StorageSecretAccessKey
    $plainSecrets += @($backendPassword, $storageAccessKeyId, $storageSecretAccessKey)

    if ([string]::IsNullOrWhiteSpace($backendPassword) -or
        [string]::IsNullOrWhiteSpace($storageAccessKeyId) -or
        [string]::IsNullOrWhiteSpace($storageSecretAccessKey)) {
        Fail-Safely 'Mindestens eine geschützte Zugangseingabe war leer.'
    }

    # URI escaping keeps credentials out of command arguments while preserving the
    # exact direct Neon host. The Node pg adapter enforces rejectUnauthorized=true.
    $escapedUser = [Uri]::EscapeDataString($expectedRole)
    $escapedPassword = [Uri]::EscapeDataString($backendPassword)
    $databaseUrl = "postgresql://$escapedUser`:$escapedPassword@$expectedDatabaseHost/$expectedDatabase`?sslmode=require&channel_binding=require&application_name=haushaltsapp-neon-synthetic-test"

    $processValues = @{
        NODE_ENV = 'development'
        CLOUD_STORAGE_EXPERIMENTAL = '1'
        CLOUD_STORAGE_BRANCH = $expectedCloudBranch
        NEON_PROJECT_ID = $expectedProjectId
        CLOUD_STORAGE_BRANCH_ID = $expectedBranchId
        DATABASE_URL = $databaseUrl
        DATABASE_SSL = 'true'
        DB_POOL_MAX = '5'
        AWS_ACCESS_KEY_ID = $storageAccessKeyId
        AWS_SECRET_ACCESS_KEY = $storageSecretAccessKey
        AWS_ENDPOINT_URL_S3 = $expectedStorageEndpoint
        AWS_REGION = $expectedRegion
        RUN_NEON_CLOUD_STORAGE_TEST = '1'
        NEON_CLOUD_STORAGE_TEST_APPROVED = '1'
    }
    if ($StartMobileCloudBackend) {
        $testDatabasePath = Join-Path ([IO.Path]::GetTempPath()) ('haushaltsapp-cloud-ui-' + ([Guid]::NewGuid().ToString('N')) + '.sqlite')
        $processValues.CLOUD_BACKUP_FEATURE_ENABLED = '1'
        $processValues.CLOUD_BACKUP_TEST_LOGIN_ENABLED = '1'
        $processValues.MOBILE_CLOUD_UI_TEST = '1'
        $processValues.PORT = '8787'
        $processValues.DEV_HOST = '127.0.0.1'
        $processValues.DB_PATH = $testDatabasePath
    }
    foreach ($entry in $processValues.GetEnumerator()) {
        Set-ProcessEnvironmentValue $entry.Key $entry.Value
    }

    # These checks are local and deterministic; they do not open a network connection.
    if ($processValues.NEON_PROJECT_ID -ne $expectedProjectId -or
        $processValues.CLOUD_STORAGE_BRANCH_ID -ne $expectedBranchId -or
        $processValues.AWS_ENDPOINT_URL_S3 -ne $expectedStorageEndpoint -or
        $processValues.AWS_REGION -ne $expectedRegion -or
        ([Uri]$databaseUrl).Host -ne $expectedDatabaseHost -or
        ([Uri]$databaseUrl).AbsolutePath -ne "/$expectedDatabase") {
        Fail-Safely 'Die feste Neon-Zielvalidierung ist fehlgeschlagen.'
    }
    if (([Uri]$databaseUrl).Host -match '-pooler\.') {
        Fail-Safely 'Der Pooler ist unzulässig; es muss der direkte Neon-Host verwendet werden.'
    }

    Write-Output "Starte synthetischen Test gegen direkten Neon-Host $expectedDatabaseHost. TLS-Zertifikats- und Hostnamenprüfung bleiben aktiviert."
    if ($StartMobileCloudBackend) {
        $backendExitCode = Invoke-MobileCloudBackend $projectRoot
        Write-Output "CLOUD_BACKEND_EXIT_CODE: $backendExitCode"
        exit $backendExitCode
    }
    $result = Invoke-NodeTest $projectRoot
    if (-not [string]::IsNullOrWhiteSpace($result.Stdout)) { Write-Output $result.Stdout.TrimEnd() }
    if (-not [string]::IsNullOrWhiteSpace($result.Stderr)) { Write-Output ("TEST_STDERR: " + $result.Stderr.TrimEnd()) }
    Write-Output "NEON_TEST_EXIT_CODE: $($result.ExitCode)"
    exit $result.ExitCode
}
catch {
    $message = Sanitize-Output $_.Exception.Message
    Write-Output "Neon-Test nicht ausgeführt oder fehlgeschlagen: $message"
    exit 1
}
finally {
    Restore-ProcessEnvironment
    $backendPassword = $null
    $storageAccessKeyId = $null
    $storageSecretAccessKey = $null
    $databaseUrl = $null
    $testDatabasePath = $null
    $plainSecrets = @()
}
