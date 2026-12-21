#!/bin/bash
set -eu
umask 077
cd "$HOME/.local/share/fieldhouse"
read -r -s -p "New password for $1 (14 or more characters): " STAFF_PASSWORD
echo
export STAFF_PASSWORD FIELDHOUSE_DB="$PWD/data/fieldhouse.sqlite"
node/bin/node current/server/accounts.mjs "$1" "$2"
echo "Saved $1"
