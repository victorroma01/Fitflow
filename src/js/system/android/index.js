/* ═══ system/android ═══
   Versión de pruebas (pedido el 25-12-2026): lo que hace falta para que la app vaya en Android como en el iPhone. Lo cuenta su README.md.
   - El botón y el gesto «atrás», varias veces seguidas (./atras).
   - Con el teclado abierto, sin lo que va fijo abajo (./teclado).
   - `html.android`, para lo que solo es de aspecto (css/pruebas/android).
   Lo demás está donde le toca: su manifiesto, en build.py (pruebas_install); y lo que cambia en la app publicada, en sus parches.
*/
import './atras.js';
import './teclado.js';
import { deviceOS } from '../../core/platform.js';
if (deviceOS() == 'android')
  document.documentElement.classList.add('android');
