/* ═══ pruebas/appcheck ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): el token de App Check se guarda en el móvil mientras vale, y al volver a abrir la app no hace
   falta cargar reCAPTCHA otra vez. De la revisión general que pidió el propietario el 22-12-2026. Su código está en
   src/js/cloud/appcheck-guardado (README.md); lo que cambia en cloud/appcheck y cloud/net va en parches/14-appcheck.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../cloud/….
*/
import '../cloud/appcheck-guardado/index.js';
