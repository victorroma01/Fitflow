#!/usr/bin/env bash
# Compila y pasa todas las pruebas sobre la compilación actual.  Uso: bash tests/run.sh
# Son dos partes: «app» (las comprobaciones del código y la app publicada) y «pruebas» (la versión de pruebas). Con SF_PARTE se
# pasa solo una: así GitHub las pasa a la vez, cada una en su máquina, y se espera la mitad. Sin ella, las dos.
# En GitHub Actions, cada fallo se publica además como anotación (visible en la solicitud de fusión sin abrir el registro).
set -uo pipefail
cd "$(dirname "$0")/.."
fallos=0
# Cada prueba tiene un tiempo máximo (SF_LIMIT, en segundos; la más larga, la del contraste, tarda unos 5 minutos en GitHub): una que se
# quede colgada se para, dice dónde estaba (tests/browser.py) y se repite, una vez. Si entonces acaba bien, queda como aviso y no como fallo:
# es lo que le pasa a veces al WebKit de Linux con los vídeos (docs/tecnica/pruebas.md, «En GitHub»). Una que falla no se repite nunca.
limite=${SF_LIMIT:-600}
# lo que dice una prueba sale al momento: si hay que pararla, se ve hasta dónde llegó
export PYTHONUNBUFFERED=1
# Al final de cada prueba, lo que ha tardado (en segundos), para saber cuáles alargan la batería.
inicio_bateria=$SECONDS
# una anotación de GitHub (visible en la solicitud de fusión sin abrir el registro): el tipo, el título y el texto
anota() {
  [ -n "${GITHUB_ACTIONS:-}" ] || return 0
  local texto=${3//'%'/'%25'}; texto=${texto//$'\r'/'%0D'}; texto=${texto//$'\n'/'%0A'}
  echo "::$1 title=$2::$texto"
}
run() {
  echo; echo "── $*"
  local desde=$SECONDS out code vez
  for vez in 1 2; do
    out=$(timeout -k 20 "$limite" "$@" 2>&1); code=$?
    if [ $code -ne 124 ] && [ $code -ne 137 ]; then break; fi
    if [ $vez -eq 2 ]; then out="$out"$'\n'"FALLA: no ha terminado en $limite s, dos veces, y se ha parado"; break; fi
    echo "$out"
    echo "   se ha quedado colgada ($limite s): se repite"
    anota warning "Colgada, se repite: $*" "$(echo "$out" | tail -25)"
  done
  echo "$out"
  echo "   ($((SECONDS - desde)) s)"
  if [ $code -ne 0 ]; then
    fallos=$((fallos + 1))
    anota error "Falla: $*" "$( (echo "$out" | grep -E "FALLA|ERROR|Error|error|sin formatear|Traceback" | head -15; echo '…'; echo "$out" | tail -12) )"
  fi
}
parte=${SF_PARTE:-todo}
if [ "$parte" != pruebas ]; then
  run node tools/format.js --check
  run node tools/format_css.js --check
  run node tools/modindex.js --check
  run node tools/figboxes.js --check
  run node tools/pruebas_figuras.js --check
  run python3 build.py --check
  run node tools/types.js
  run node tools/classes.js --check tests/clases-1.0.32.txt
  run node tools/i18n.js --check
  run python3 tests/changelog.py
  run node --test --test-reporter=dot tests/claves.test.mjs
  run node --test --test-reporter=dot tests/enlaces.test.mjs
  run node --test --test-reporter=dot tests/readme.test.mjs
  run node --test --test-reporter=dot tests/flujos.test.mjs
  run node --test --test-reporter=dot tests/aviso.test.mjs
  run node --test --test-reporter=dot tests/templates.test.mjs
  run node --test --test-reporter=dot tests/classes.test.mjs
  run node --test --test-reporter=dot tests/merge.test.mjs
  run node --test --test-reporter=dot tests/exinfo.test.mjs
  run node --test --test-reporter=dot tests/library.test.mjs
  run node --test --test-reporter=dot tests/ondemand.test.mjs
  run node --test --test-reporter=dot tests/fast.test.mjs
  run node --test --test-reporter=dot tests/calc.test.mjs
  run node --test --test-reporter=dot tests/parts.test.mjs
  run node --test --test-reporter=dot tests/fig3d.test.mjs
  run node --test --test-reporter=dot tests/cuentas.test.mjs
  run node --test --test-reporter=dot tests/limpieza.test.mjs
  run node --test --test-reporter=dot tests/errores.test.mjs
  run node --test --test-reporter=dot tests/legal.test.mjs
  run node --test --test-reporter=dot tests/equipment.test.mjs
  run node --test --test-reporter=dot tests/catalog.test.mjs
  run node --test --test-reporter=dot tests/i18n.test.mjs
  run node --test --test-reporter=dot tests/nutricion_v5.test.mjs
  run node --test --test-reporter=dot tests/v5_codigos.test.mjs
  run node --test --test-reporter=dot tests/supabase_activo.test.mjs
  run node --test --test-reporter=dot tests/enganches.test.mjs
  run node --test --test-reporter=dot tests/animaciones.test.mjs
  run node --test --test-reporter=dot tests/nombres.test.mjs
  run node --test --test-reporter=dot tests/quincena.test.mjs
  run python3 tests/smoke.py dist/stratafit.html
  run python3 tests/smoke.py dist/app/index.html
  run python3 tests/abrir.py
  run python3 tests/figures.py dist/stratafit.html
  run python3 tests/security.py dist/stratafit.html
  run python3 tests/a11y.py dist/stratafit.html
  run python3 tests/layout.py dist/stratafit.html
  # el contraste se mide en Chromium: los colores son los mismos en cualquier navegador
  if [ "${SF_BROWSER:-chromium}" = chromium ]; then run python3 tests/contrast.py dist/stratafit.html; fi
  run python3 tests/features.py dist/stratafit.html
  run python3 tests/foods.py dist/stratafit.html
  run python3 tests/programs.py dist/stratafit.html
  run python3 tests/session.py dist/stratafit.html
  run python3 tests/training.py dist/stratafit.html
  run python3 tests/ondemand.py dist/stratafit.html
  run python3 tests/fast.py dist/stratafit.html
  run python3 tests/followup.py dist/stratafit.html
  run python3 tests/experience.py dist/stratafit.html
  run python3 tests/ux.py dist/stratafit.html
  run python3 tests/safety.py dist/stratafit.html
  run python3 tests/arreglos.py dist/stratafit.html
  run python3 tests/storage.py dist/stratafit.html
  run python3 tests/calc.py dist/stratafit.html
  run python3 tests/dashboard.py dist/stratafit.html
  run python3 tests/render.py dist/stratafit.html
  run python3 tests/english.py dist/stratafit.html
  # con la app en inglés los textos miden otra cosa: los tamaños de pantalla y las zonas táctiles, también en inglés
  run env SF_LOCALE=en-US python3 tests/layout.py dist/stratafit.html
  run env SF_LOCALE=en-US python3 tests/a11y.py dist/stratafit.html
  # la app con App Check configurado con valores de prueba y su CSP (dist/appcheck/): la usa tests/cloud.py
  run python3 build.py --appcheck
  run python3 tests/cloud.py dist/stratafit.html
  # pruebas al azar del guardado y la sincronización: diez semillas (cada una, una secuencia distinta de 80 pasos con fallos)
  run python3 tests/syncfuzz.py dist/stratafit.html 1-10 80
  run python3 tests/login.py dist/stratafit.html
  run python3 tests/covers.py dist/stratafit.html
  run python3 tests/deploy.py dist/app
fi
if [ "$parte" != app ]; then
  # la versión de pruebas (pruebas/README.md: temporal): primero, sus pantallas y las de la app (tamaños, nombres, zonas táctiles y
  # contraste) y, después, cada cosa que lleva, con un Supabase y un Firebase de prueba
  # (sin la otra parte, falta compilar la app publicada, con la que se compara)
  if [ "$parte" = pruebas ]; then run python3 build.py; fi
  run python3 build.py --pruebas
  run python3 tests/paquete.py dist/pruebas/index.html dist/app/index.html
  run python3 tests/abrir.py --pruebas
  run python3 tests/layout.py dist/pruebas/index.html
  run python3 tests/a11y.py dist/pruebas/index.html
  if [ "${SF_BROWSER:-chromium}" = chromium ]; then run python3 tests/contrast.py dist/pruebas/index.html --only=oscuro; fi
  run python3 tests/supabase_pruebas.py dist/pruebas/index.html
  run python3 tests/nutricion_v5.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/v5_codigos.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/v5_fluidez.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/v5_plantilla.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/v5_corregir.py dist/pruebas/index.html
  run python3 tests/verificar.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/programas_fijos.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/cuenta_correo.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/ondulante.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/arrastrar.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/animaciones.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/privacidad.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/nombres.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/tema.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/inicio.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/perfil.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/avisos.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/errores.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/cuentas_totales.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/contacto.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/borrado.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/syncfuzz.py dist/pruebas/index.html 1-6 80
  run python3 tests/compartir.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/android.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/logros.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/medidas.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/recorrido.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/pantallas.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/cristal.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/gota.py dist/pruebas/index.html
  run python3 tests/nombre.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/ficha.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/mapa.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/carta.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/cardio.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/quincena.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/appcheck_guardado.py dist/pruebas/index.html dist/stratafit.html
  run python3 tests/arreglos.py dist/pruebas/index.html
  # (solo se mide en Chromium)
  if [ "${SF_BROWSER:-chromium}" = chromium ]; then run python3 tests/memoria.py dist/pruebas/index.html 6; fi
fi
echo
echo "La batería entera: $(( (SECONDS - inicio_bateria) / 60 )) min $(( (SECONDS - inicio_bateria) % 60 )) s"
if [ $fallos -eq 0 ]; then echo "Todas las pruebas correctas"; else echo "$fallos pruebas fallan"; exit 1; fi
