/* ═══ pruebas/cristal ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): el estilo Cristal, como el Liquid Glass del iPhone, pedido por el propietario el 23-12-2026: la barra de
   abajo, de vidrio y con su gota, y lo demás, liso.
   Su código está en src/js/profile/cristal (README.md) y su aspecto, en src/css/pruebas/cristal.css; lo que cambia en módulos de la
   app publicada (core/ui, core/tabbar, la Librería, Overview…) va en parches/16-cristal.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../profile/….
*/
import '../profile/cristal/index.js';
