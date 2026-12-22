/* ═══ pruebas/inicio ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): la app se abre siempre en Workout y Ajustes ya no tiene «Al abrir la app», pedido por el
   propietario el 17-12-2026. Su código está en src/js/profile/inicio (README.md); lo que cambia en módulos de la app publicada
   (core/tabbar, profile/settings) va en parches/10-inicio.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../profile/….
*/
import '../profile/inicio/index.js';
