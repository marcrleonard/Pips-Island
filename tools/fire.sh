#!/bin/sh
# Run with the intended profile open and unlocked.
set -eu
cd "$(dirname "$0")/.."
app=com.marcrleonard.pipsisland
case "${1:-install}" in
    install|launch) ;;
    *) echo "Usage: sh tools/fire.sh [install|launch]" >&2; exit 2 ;;
esac
adb get-state >/dev/null
current=$(adb shell am get-current-user)
profile=$(printf '%s' "$current" | tr -d '\r')
case "$profile" in
    ''|*[!0-9]*) echo "Couldn't identify the open Fire profile: $current" >&2; exit 1 ;;
esac
if [ "$profile" = 0 ]; then
    echo "The owner profile is open. Switch to Amazon Kids and run this again." >&2
    exit 1
fi
if [ "${1:-install}" = install ]; then
    echo "Installing Pip's Island for Fire user $profile"
    adb install -r --user "$profile" dist/Pips-Island.apk
fi
adb shell am start -W --user "$profile" -a android.intent.action.MAIN \
    -c android.intent.category.LAUNCHER -n "$app/.MainActivity"
