/* ═══ pruebas/tema ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): solo el tema oscuro, pedido por el propietario el 16-12-2026; el icono de la app sigue al
   tema del móvil. Su código está en src/js/profile/tema (README.md); lo que cambia en módulos de la app publicada
   (core/state, profile/settings, profile/appearance, system/updates) va en parches/09-tema.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../profile/….
*/
import '../profile/tema/index.js';
