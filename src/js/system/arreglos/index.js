/* ═══ system/arreglos ═══
   Solo en la versión de pruebas (pruebas/arreglos.js; README.md): los fallos de la app publicada que salieron en el análisis del
   25-12-2026, arreglados aquí primero. Lo que cambia dentro de módulos de la app publicada va en pruebas/parches/20-arreglos.json;
   lo que se puede añadir por fuera, en esta carpeta.
   Define: appMain
*/
import './dia.js';
import './toques.js';
/* la pantalla (#app) es lo principal de la página: así los lectores de pantalla saltan a ella sin pasar por la barra de pestañas */
const appMain = document.getElementById('app');
if (appMain)
  appMain.setAttribute('role', 'main');
