/* ═══ pruebas/android ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): lo que hace falta para que la app vaya en Android como en el iPhone, pedido por el propietario el 25-12-2026.
   Su código está en src/js/system/android (README.md); lo que cambia en core/back y core/ui va en parches/21-android.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../system/….
*/
import '../system/android/index.js';
