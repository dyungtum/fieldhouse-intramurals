#!/bin/bash
# Run once on the unit with: sudo bash device/wifi.sh
# Lets the camera service join a Wi-Fi network by itself. It grants those two rights to that one account, nothing else.
set -euo pipefail
account=${1:-${SUDO_USER:-}}
[[ $EUID == 0 && $account =~ ^[a-z_][a-z0-9_-]*$ && $account != root ]] || { echo 'Run with sudo from the account that runs Fieldhouse'; exit 1; }
id "$account" >/dev/null
systemctl is-active --quiet NetworkManager || { echo 'This system does not use NetworkManager'; exit 1; }
rule=/etc/polkit-1/rules.d/60-fieldhouse-wifi.rules
install -d -m 0750 -g polkitd /etc/polkit-1/rules.d
cat >"$rule" <<EOF
// Fieldhouse: join the Wi-Fi a phone shows the cameras. Written by device/wifi.sh. Delete this file to undo it.
polkit.addRule(function(action, subject) {
  if (subject.user == "$account" && ["org.freedesktop.NetworkManager.network-control",
      "org.freedesktop.NetworkManager.settings.modify.system"].indexOf(action.id) >= 0)
    return polkit.Result.YES;
});
EOF
chmod 0644 "$rule"
echo "Wi-Fi setup is on for $account"
