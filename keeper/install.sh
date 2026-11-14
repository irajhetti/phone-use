#!/usr/bin/env bash
# Install ADB Keeper on the connected phone and give it the one permission it needs.
set -euo pipefail
cd "$(dirname "$0")"
P=dev.phoneuse.keeper
[ -f keeper.apk ] || ./build.sh
adb install -r keeper.apk
adb shell pm grant $P android.permission.WRITE_SECURE_SETTINGS
# Xiaomi blocks start-up receivers unless "Autostart" is allowed (op 10008); harmless elsewhere.
adb shell cmd appops set $P 10008 allow 2>/dev/null || echo "note: allow Autostart for ADB Keeper in the Security app"
adb shell dumpsys deviceidle whitelist +$P >/dev/null
adb shell am start -n $P/.Main >/dev/null   # first run: leaves the "stopped" state and starts the 5-minute chain
sleep 2; adb logcat -d -s ADBKeeper | tail -1
