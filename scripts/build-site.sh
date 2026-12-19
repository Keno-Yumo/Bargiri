#!/usr/bin/env bash
# آماده‌سازی پوشه website برای انتشار: ساخت برنامه، کپی نسخه وب در website/app و کپی APK و فونت‌ها
set -euo pipefail

cd "$(dirname "$0")/.."
BUN="${FREEBUFF_BUN:-bun}"

"$BUN" run build

rm -rf website/app
cp -r dist website/app
mkdir -p website/assets/fonts
cp website/app/assets/vazirmatn-*.woff2 website/assets/fonts/
cp website/app/icons/icon-192.png website/favicon.png

if [ -f release/Bargiri-1.0.0.apk ]; then
  cp release/Bargiri-1.0.0.apk website/Bargiri-1.0.0.apk
fi

echo "پوشه website آماده انتشار است."
