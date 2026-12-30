/* ═══ system/android/teclado ═══
   Versión de pruebas: lo que va fijo en la pantalla, con el teclado abierto.
   - En Android no se ve lo de abajo (`html.typing`, css/pruebas/android). Chrome corre la pantalla para que se vea lo que se escribe, y la barra de pestañas y los
     mandos del entreno se quedaban justo encima del teclado: tapaban una quinta parte de lo poco que queda a la vista. (En el iPhone se quedan detrás de él.)
   - Los avisos de arriba (core/toast) bajan lo que el móvil haya corrido la pantalla, también en el iPhone: si no, no se veían.
   Define: KEYS_MIN, keysUp, noticeDown
*/
import { deviceOS } from '../../core/platform.js';
import { $ } from '../../core/util.js';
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
const noticeDown = () => {
  const v = /** @type {VisualViewport} */ (window.visualViewport);
  const t = /** @type {HTMLElement | null} */ (document.querySelector('#tt .toast'));
  if (t)
    t.style.marginTop = v.scale < 1.05 && v.offsetTop > 0 ? Math.round(v.offsetTop) + 'px' : '';
};
if (window.visualViewport) {
  for (const what of ['resize', 'scroll'])
    window.visualViewport.addEventListener(what, noticeDown);
  /* y el que sale con la pantalla ya corrida */
  new MutationObserver(noticeDown).observe($('#tt'), { childList: true });
}
