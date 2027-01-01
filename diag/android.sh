#!/bin/bash
mkdir -p /tmp/cap; : > /tmp/medidas.txt
(python3 diag/servir.py > /tmp/servir.log 2>&1 &); sleep 4
adb wait-for-device
adb shell wm size 1080x2340; adb shell wm density 480
adb shell cmd uimode night yes
adb shell settings put system screen_off_timeout 1800000
adb shell settings put global hide_error_dialogs 1
adb shell dumpsys package com.android.chrome | grep -m1 versionName
adb shell "echo 'chrome --disable-fre --no-default-browser-check --no-first-run --disable-notifications' > /data/local/tmp/chrome-command-line"
adb shell am set-debug-app --persistent com.android.chrome
adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS
for p in $(seq 8123 8162); do adb reverse tcp:$p tcp:$p > /dev/null; done
P=8123; BASE=0
va() { P=$((P+1)); adb shell am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.VIEW -d "'http://127.0.0.1:$P/$1/index.html?e=$2'" > /dev/null
  for i in $(seq 1 $(($4 / 3))); do sleep 3; [ "$(grep -c "MEDIDA?" /tmp/servir.log)" -ge $((BASE + $3)) ] && break; adb get-state > /dev/null 2>&1 || { echo "el emulador se ha caído"; exit 1; }; done
  echo "$1 $2: $(($(grep -c "MEDIDA?" /tmp/servir.log) - BASE)) medidas en $((i * 3)) s"; BASE=$(grep -c "MEDIDA?" /tmp/servir.log)
  adb exec-out screencap -p > /tmp/cap/a-$1-$P.png; adb shell am force-stop com.android.chrome; sleep 2; }
va pruebas "pantallas&n=2" 1 300
for v in 1 2; do va previa abrir 1 180; va pruebas abrir 1 180; done
for v in 1 2; do va previa "pantallas&n=4" 3 560; va pruebas "pantallas&n=4" 3 560; done


python3 - > /tmp/medidas.txt <<'PY'
import re, urllib.parse
for l in open('/tmp/servir.log'):
    m = re.search(r'GET /MEDIDA\?(\S+)', l)
    if m: print('MEDIDA', urllib.parse.unquote(m.group(1)))
PY
exit 0
