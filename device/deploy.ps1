# Run in Windows PowerShell or PowerShell 7 from a reviewed checkout with a pushed commit.
param([string]$PiHost='basketball.local', [string]$PiUser='pi', [switch]$CreateStaff)
$ErrorActionPreference='Stop'
if ($PiHost -notmatch '^[a-zA-Z0-9][a-zA-Z0-9.-]*$' -or $PiUser -notmatch '^[a-z_][a-z0-9_-]*$') {
    throw 'Supply a DNS hostname and an SSH username.'
}
$sha=git -C "$PSScriptRoot/.." rev-parse HEAD
if ($LASTEXITCODE -or $sha -notmatch '^[a-f0-9]{40}$') { throw 'No local commit found.' }
$short=$sha.Substring(0,10)
$install=@'
set -euo pipefail
umask 077
stage=$(mktemp -d)
curl -fsSL --retry 3 https://codeload.github.com/dyungtum/fieldhouse-intramurals/tar.gz/COMMIT | tar -xz --strip-components=1 -C "$stage"
cd "$stage"
FIELDHOUSE_VERSION=SHORT bash device/install.sh HOSTNAME
base=$HOME/.local/share/fieldhouse
"$base/venv/bin/python" device/test_vision.py
"$base/venv/bin/python" tests/practice.py
PYTHON="$base/venv/bin/python" "$base/node/bin/node" tests/camera-loop.cjs
"$base/venv/bin/python" device/benchmark.py 60
vcgencmd get_throttled
'@
$install=$install.Replace('COMMIT',$sha).Replace('SHORT',$short).Replace('HOSTNAME',$PiHost)
if ($CreateStaff) {
    $install+="`nbash device/staff.sh director organizer`nbash device/staff.sh scorer scorekeeper"
}
$raw=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($install.Replace("`r",'')))
# No quotes in the remote command. Windows PowerShell 5.1 drops them.
ssh -t "$PiUser@$PiHost" ('f=$(mktemp); echo '+$raw+' | base64 -d > $f; bash $f; s=$?; rm -f $f; exit $s')
if ($LASTEXITCODE) { throw 'Check installation output before using the device.' }
