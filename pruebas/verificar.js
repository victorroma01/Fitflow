/* ═══ pruebas/verificar ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): los valores de los productos que corrigen los usuarios los verifica la administración, pedido por el
   propietario el 30-12-2026. Su código está en src/js/nutrition/verificar (README.md); lo que cambia en módulos de la app publicada
   (account/admin, cloud/erase y los textos legales) va en parches/24-verificar.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../nutrition/….
*/
import '../nutrition/verificar/index.js';
