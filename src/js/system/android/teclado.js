/* ═══ system/android/teclado ═══
   Versión de pruebas: con el teclado de Android abierto, no se ve lo que va fijo abajo (`html.typing`, css/pruebas/android).
   Chrome corre la pantalla para que se vea lo que se escribe, y la barra de pestañas y los mandos del entreno se quedaban justo encima del teclado: tapaban
   una quinta parte de lo poco que queda a la vista. (En el iPhone se quedan detrás de él.)
   Define: KEYS_MIN, keysUp
*/
import { deviceOS } from '../../core/platform.js';
/* si lo que se ve mide esto menos que la pantalla, es que hay un teclado: la barra de direcciones quita bastante menos */
const KEYS_MIN = 150;
const keysUp = () => {
  const v = /** @type {VisualViewport} */ (window.visualViewport);
  const root = document.documentElement;
  /* (con la página ampliada con dos dedos, lo que se ve no dice nada del teclado) */
  root.classList.toggle('typing', v.scale < 1.05 && root.clientHeight - v.height > KEYS_MIN);
};
if (deviceOS() == 'android' && window.visualViewport)
  window.visualViewport.addEventListener('resize', keysUp);
