/* ═══ pruebas/cuentas ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): Administración enseña cuántas cuentas hay y no quién es quién, pedido por el propietario el
   31-12-2026. Su código está en src/js/account/cuentas (README.md); lo que cambia en account/admin y cloud/firestore va en
   parches/27-cuentas.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../account/….
*/
import '../account/cuentas/index.js';
