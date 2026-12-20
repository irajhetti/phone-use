#!/usr/bin/env bash
# Build keeper.apk with only a JDK and the Android SDK (no Gradle, no Android Studio).
set -euo pipefail
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-$HOME/.local/opt/android-sdk}
BT=$SDK/build-tools/34.0.0
JAR=$SDK/platforms/android-33/android.jar
KS=${KEYSTORE:-$HOME/.android/debug.keystore}
rm -rf build && mkdir -p build/classes
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias androiddebugkey \
  -keyalg RSA -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null
"$BT/aapt2" link --manifest AndroidManifest.xml -I "$JAR" --min-sdk-version 30 --target-sdk-version 35 \
  --version-code 2 --version-name 0.2 -o build/unsigned.apk
javac -source 8 -target 8 -bootclasspath "$JAR" -Xlint:-options -d build/classes $(find src -name '*.java')
"$BT/d8" --release --min-api 30 --lib "$JAR" --output build $(find build/classes -name '*.class')
(cd build && zip -qj unsigned.apk classes.dex)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --out keeper.apk build/aligned.apk
echo "built $(pwd)/keeper.apk"
