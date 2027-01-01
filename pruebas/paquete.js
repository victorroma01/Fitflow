/* ═══ pruebas/paquete ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): cómo se abre y cómo se pone al día esta versión, en el formato de la app publicada (partida en
   archivos y con su service worker), de la revisión general que pidió el propietario el 01-01-2027; y la cinta «Versión de prueba».
   Su código está en src/js/system/paquete (README.md); lo que cambia en system/updates, core/lazy y el service worker va en
   parches/28-paquete.json. El diagnóstico de Supabase (src/js/system/supabase) lo carga él, al abrirlo.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../system/….
*/
import '../system/paquete/index.js';
