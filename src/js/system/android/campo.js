/* ═══ system/android/campo ═══
   Versión de pruebas: entrar en un campo al acabar el toque, y no al empezarlo, que es lo que hace el navegador. Cómo esté todo en ese momento decide lo que hace
   después el teléfono: dónde pone la pantalla, si se conserva lo marcado y si saca su menú de copiar y pegar.
   Define: enterAfterTap
*/
/** Los campos que diga `mine`. En uno que ya está abierto, el toque es el de siempre: pone el cursor. @param {(t: HTMLInputElement) => unknown} mine
    @param {() => void} [before] lo que cambia justo antes de entrar */
export const enterAfterTap = (mine, before) => {
  const field = (/** @type {EventTarget | null} */ t) => t instanceof HTMLInputElement && document.activeElement != t && mine(t) ? t : null;
  document.addEventListener('mousedown', e => {
    if (field(e.target))
      e.preventDefault();
  });
  document.addEventListener('click', e => {
    const t = field(e.target);
    if (!t)
      return;
    if (before)
      before();
    t.focus();
  });
};
