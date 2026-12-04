# Build

Prereqs (check against current Capacitor 8 docs): Node 22+, JDK 21, Android Studio with SDK 36, `ANDROID_HOME` set.

```bash
npm install
npm run build
npx cap add android            # first time only
./scripts/post-add-android.sh  # minSdk 26 + portrait
npx cap sync android
cd android && ./gradlew assembleDebug
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`. Release: configure signing in `android/app/build.gradle`, then `./gradlew assembleRelease`.

## Verification status and build risks (this code has not been compiled as Android)
- `native-plugins/soundsticker/android/build.gradle` pins AGP 8.13.0, Kotlin 2.1.0, media3 1.8.0. If Gradle complains, align them with the versions in the generated `android/build.gradle`.
- Media3 Transformer APIs (`Presentation`, `ChannelMixingMatrix`, `Effects`) may differ slightly by version.
- Debug APK was **not** produced here: Android SDK / Gradle wrapper are absent in this workspace, and dependency installation could not complete.
- `npm test` can run without Android dependencies. `npm run build` requires installed npm dependencies.
