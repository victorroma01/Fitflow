/* ═══ pruebas/errores ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): los fallos de la app, que llegan solos a quien la mantiene si la persona lo permite, pedido por el propietario
   el 31-12-2026. Su código está en src/js/system/errores (README.md); lo que cambia en cloud/session, cloud/erase y la Política de
   privacidad va en parches/26-errores.json, y su regla de Firestore (appErrors), en firestore.rules.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../system/….
*/
import '../system/errores/index.js';
