#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/assets/android-icons"
RES="$ROOT/android/app/src/main/res"
if [ ! -d "$ROOT/android/app/src/main" ]; then
  echo "Android platform has not been added yet." >&2
  exit 1
fi
mkdir -p "$RES/drawable-nodpi" "$RES/values" "$RES/mipmap-anydpi-v26"
cp "$SRC/drawable-nodpi/ic_launcher_foreground.png" "$RES/drawable-nodpi/"
cp "$SRC/colors.xml" "$RES/values/ic_launcher_background.xml"
cp "$SRC/mipmap-anydpi-v26/"*.xml "$RES/mipmap-anydpi-v26/"
for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  mkdir -p "$RES/mipmap-$density"
  cp "$SRC/mipmap-$density/"*.png "$RES/mipmap-$density/"
done
# Ensure the generated Android manifest uses the custom launcher assets.
MANIFEST="$ROOT/android/app/src/main/AndroidManifest.xml"
if [ -f "$MANIFEST" ]; then
  python3 - "$MANIFEST" <<'PY'
from pathlib import Path
import re, sys
p=Path(sys.argv[1])
s=p.read_text()
s2=re.sub(r'android:icon="@[^"]+"', 'android:icon="@mipmap/ic_launcher"', s, count=1)
s2=re.sub(r'android:roundIcon="@[^"]+"', 'android:roundIcon="@mipmap/ic_launcher_round"', s2, count=1)
if 'android:icon=' not in s2 or 'android:roundIcon=' not in s2:
    def patch_application(match):
        tag=match.group(0)
        if 'android:icon=' not in tag:
            tag=tag[:-1] + ' android:icon="@mipmap/ic_launcher">'
        if 'android:roundIcon=' not in tag:
            tag=tag[:-1] + ' android:roundIcon="@mipmap/ic_launcher_round">'
        return tag
    s2=re.sub(r'<application\b[^>]*>', patch_application, s2, count=1)
p.write_text(s2)
PY
fi
echo "SoundSticker launcher icons installed."
