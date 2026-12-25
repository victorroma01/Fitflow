/* ═══ pruebas/compartir ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): «Compartir App», en Perfil, con el enlace de la app y su código QR, pedido por el propietario el
   25-12-2026. Su código está en src/js/system/compartir (README.md). No tiene parches: la tarjeta la pide profile/perfil.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../system/….
*/
import '../system/compartir/index.js';
