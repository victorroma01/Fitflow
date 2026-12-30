#!/bin/bash
mkdir -p /tmp/cap; : > /tmp/medidas.txt
(python3 diag/servir.py > /tmp/servir.log 2>&1 &); sleep 4
adb wait-for-device
# el tamaño del Galaxy S23: 1080 × 2340, a 480 ppp (360 × 780)
adb shell wm size 1080x2340; adb shell wm density 480
adb shell cmd uimode night yes
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.gestural
adb shell settings put system screen_off_timeout 1800000
adb shell settings put global hide_error_dialogs 1
adb shell dumpsys package com.android.chrome | grep -m1 versionName
adb shell "echo 'chrome --disable-fre --no-default-browser-check --no-first-run --disable-notifications' > /data/local/tmp/chrome-command-line"
adb shell am set-debug-app --persistent com.android.chrome
adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS
for p in $(seq 8123 8150); do adb reverse tcp:$p tcp:$p > /dev/null; done
timeout 1500 node diag/android.mjs 2>&1 | tee -a /tmp/medidas.txt
python3 - >> /tmp/medidas.txt <<'PY'
import re, urllib.parse
for l in open('/tmp/servir.log'):
    m = re.search(r'GET /MEDIDA\?(\S+)', l)
    if m: print('MEDIDA', urllib.parse.unquote(m.group(1)))
PY
timeout 20 adb devices; sudo dmesg | tail -25; free -m; timeout 40 adb logcat -d 2>/dev/null | grep -iE 'FATAL|crash|Fatal signal|lowmemorykiller|chromium.*ERROR' | tail -25
ls -la /tmp/cap
exit 0
