#!/bin/bash
# abre las dos compilaciones por turnos en el simulador y apunta lo que miden (driver.js lo manda al servidor)
U=$(cat /tmp/udid); P=8123; mkdir -p /tmp/cap; : > /tmp/medidas.txt
(python3 diag/servir.py > /tmp/servir.log 2>&1 &) ; sleep 4
xcrun simctl ui $U appearance dark
va() { # <compilación> <escena y opciones> <veces que tiene que decir algo> <segundos como mucho>
  P=$((P+1)); xcrun simctl launch --terminate-running-process $U com.diag.sf "http://127.0.0.1:$P/$1/index.html?e=$2" > /dev/null
  for i in $(seq 1 $(($4 / 3))); do sleep 3; [ "$(grep -c "MEDIDA?" /tmp/servir.log)" -ge $((BASE + $3)) ] && break; done
  echo "$1 $2: $(($(grep -c "MEDIDA?" /tmp/servir.log) - BASE)) medidas en $((i * 3)) s"; BASE=$(grep -c "MEDIDA?" /tmp/servir.log)
  xcrun simctl io $U screenshot --type=png /tmp/cap/$1-$P.png > /dev/null 2>&1 || true; }
BASE=0
va pruebas "pantallas&n=2" 1 260
for v in 1 2; do va previa abrir 1 120; va pruebas abrir 1 120; done
for v in 1 2; do va previa "pantallas&n=5" 4 520; va pruebas "pantallas&n=5" 4 520; done
python3 - > /tmp/medidas.txt <<'PY'
import re, urllib.parse
for l in open('/tmp/servir.log'):
    m = re.search(r'GET /MEDIDA\?(\S+)', l)
    if m: print('MEDIDA', urllib.parse.unquote(m.group(1)))
PY
