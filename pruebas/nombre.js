/* ═══ pruebas/nombre ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): el nombre nuevo de la app, «STRATAFIT Training & Nutrition», pedido por el propietario el
   24-12-2026. Dónde sale y dónde sigue «StrataFit», en src/js/system/nombre (README.md); lo que cambia en módulos de la app
   publicada va en parches/17-nombre.json, y el título de la página, en build.py.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../system/….
*/
import '../system/nombre/index.js';
