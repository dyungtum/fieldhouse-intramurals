# Makes a one-time setup link on the court unit over SSH and opens it in this computer's browser.
param([string]$PiHost='basketball.local', [string]$PiUser='pi')
$ErrorActionPreference='Stop'
if ($PiHost -notmatch '^[a-zA-Z0-9][a-zA-Z0-9.-]*$' -or $PiUser -notmatch '^[a-z_][a-z0-9_-]*$') {
    throw 'Supply a DNS hostname and an SSH username.'
}
$link=(ssh "$PiUser@$PiHost" 'bash ~/.local/share/fieldhouse/current/device/claim.sh' | Select-Object -Last 1)
if ($LASTEXITCODE -or $link -notmatch '^https://[a-zA-Z0-9.-]+:\d+/pair#[0-9A-Z]{4}-[0-9A-Z]{4}$') { throw 'The unit did not answer with a setup link.' }
Start-Process $link
Write-Host 'The setup page is open in your browser. The link works once, for 30 minutes.'
