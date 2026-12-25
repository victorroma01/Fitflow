/* ═══ system/arreglos ═══
   Solo en la versión de pruebas (pruebas/arreglos.js; README.md): los fallos de la app publicada que salieron en el análisis del
   25-12-2026, arreglados aquí primero. Lo que cambia dentro de módulos de la app publicada va en pruebas/parches/20-arreglos.json;
   lo que se puede añadir por fuera, en esta carpeta.
   Define: appMain
*/
import { A } from '../../core/registry.js';
import './dia.js';
import './toques.js';
/* la pantalla (#app) es lo principal de la página: así los lectores de pantalla saltan a ella sin pasar por la barra de pestañas */
const appMain = document.getElementById('app');
if (appMain)
  appMain.setAttribute('role', 'main');
/* el menú con el móvil tumbado: su columna recibe los toques para poder desplazarse (css/pruebas/arreglos). Uno en un hueco lo cierra, como
   de pie, cuando pasa a lo que hay detrás */
document.addEventListener('click', e => {
  if (e.target instanceof Element && e.target.matches('.menu-items, .menu-title'))
    A.closeMenu();
});
