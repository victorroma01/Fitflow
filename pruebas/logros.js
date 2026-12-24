/* ═══ pruebas/logros ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): los logros, en el Dashboard y ya no en Perfil, con las medallas redibujadas y los exclusivos de los días
   señalados, pedido por el propietario el 24-12-2026. Su código está en src/js/extras/logros (README.md); lo que cambia en
   dashboard/home, extras/achievements y profile/analysis va en parches/19-logros.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../extras/….
*/
import '../extras/logros/index.js';
