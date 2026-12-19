#!/usr/bin/env bash
# ساخت APK اندروید از فایل‌های وب
# پیش‌نیاز: JAVA_HOME (JDK 21) و ANDROID_HOME (Android SDK با platforms;android-35 و build-tools;35.0.0)
set -euo pipefail

cd "$(dirname "$0")/.."
BUN="${FREEBUFF_BUN:-bun}"

if [ -z "${JAVA_HOME:-}" ] || [ -z "${ANDROID_HOME:-}" ]; then
  echo "JAVA_HOME و ANDROID_HOME را تنظیم کنید (JDK 21 و Android SDK)." >&2
  exit 1
fi

"$BUN" run build
"$BUN" x cap sync android

cd android
./gradlew assembleDebug --console=plain

APK="app/build/outputs/apk/debug/app-debug.apk"
mkdir -p ../release
cp "$APK" ../release/Bargiri-1.0.0.apk
echo "APK ساخته شد: release/Bargiri-1.0.0.apk"
