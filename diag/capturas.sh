#!/bin/bash
U=$(cat /tmp/udid); mkdir -p /tmp/cap; chmod 777 /tmp/cap
(python3 diag/servir.py > /tmp/servir.log 2>&1 &) ; sleep 5
xcrun simctl ui $U appearance dark
xcrun simctl status_bar $U override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 || true
# el teclado del móvil, y sin su aviso de la primera vez
defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false
xcrun simctl spawn $U defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true
xcrun simctl spawn $U defaults write com.apple.Preferences DidShowContinuousPathIntroduction -bool true
cat > /tmp/prueba.py <<'PY'
import signal, subprocess, sys, time
u, name, test = sys.argv[1:4]
v = subprocess.Popen(['xcrun', 'simctl', 'io', u, 'recordVideo', '--codec', 'h264', '--force', '/tmp/v_%s.mov' % name], preexec_fn=lambda: signal.signal(signal.SIGINT, signal.SIG_DFL), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(3)
with open('/tmp/prueba_%s.log' % name, 'w') as f:
    subprocess.run(['xcodebuild', 'test-without-building', '-project', '/tmp/P/SF.xcodeproj', '-scheme', 'SF', '-destination', 'id=' + u, '-derivedDataPath', '/tmp/DD', '-only-testing:SFUI/Toques/' + test], stdout=f, stderr=subprocess.STDOUT, timeout=900)
v.send_signal(signal.SIGINT)
try: v.wait(40)
except subprocess.TimeoutExpired: v.kill()
PY
prueba() { # nombre del vídeo, prueba
  python3 /tmp/prueba.py $U $1 $2 || true
  avconvert --preset Preset960x540 --source /tmp/v_$1.mov --output /tmp/cap/v_$1.mov --replace > /tmp/av.log 2>&1 || { tail -3 /tmp/av.log; cp /tmp/v_$1.mov /tmp/cap/; }
  grep -E "SFTOQUE|error:|Test Case.*(passed|failed)|Executed" /tmp/prueba_$1.log >> /tmp/medidas.txt || tail -60 /tmp/prueba_$1.log >> /tmp/medidas.txt
}
: > /tmp/medidas.txt
prueba p test15Verificar
prueba r test16Rechazar
prueba g test10Kcal
prueba i test11Sal
prueba o test14Lotes
rm -f /tmp/cap/*.mov
python3 - >> /tmp/medidas.txt <<'PY'
import re, urllib.parse
for l in open('/tmp/servir.log'):
    m = re.search(r'GET /MEDIDA\?(\S+)', l)
    if m: print('MEDIDA', urllib.parse.unquote(m.group(1)))
PY
ls -la /tmp/cap
