#!/usr/bin/env bash
# Run once after `npx cap add android`: minSdk 26 + portrait orientation.
set -euo pipefail
sed -i 's/minSdkVersion = [0-9]*/minSdkVersion = 26/' android/variables.gradle
M=android/app/src/main/AndroidManifest.xml
grep -q screenOrientation "$M" || sed -i 's/<activity /<activity android:screenOrientation="portrait" /' "$M"
echo "minSdk=26, portrait set. Check android/variables.gradle targetSdkVersion/compileSdkVersion = latest stable."
