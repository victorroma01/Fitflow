/* ═══ system/contacto/teclado ═══
   Versión de pruebas: dónde queda cada cosa en la página del chat, sobre todo con el teclado del móvil abierto. El teclado sale por encima de la
   app, que no se entera por el CSS: la página sigue midiendo lo mismo, y aquí se le dice cuánto le tapa (--kb). La barra donde se escribe se pone
   encima de él, y los mensajes acaban encima de la barra (css/pruebas/contacto).
   - Suben y bajan a la vez que el teclado, no cuando ya ha llegado: el iPhone avisa al final, así que se cuenta con lo que va a medir (keyPlan).
   - El iPhone, además, corre la pantalla entera para que se vea dónde se escribe. Aquí no hace falta, y daba un salto de media pantalla (keyTouch).
   Define: NEAR, KEY_GLIDE, KEY_WAIT, talkSheet, atEnd, toEnd, wholeHeight, keySizes, keySoon, keyTimer, keyPlace, keyMoves, keyNow, talkFit, keyPlan, keyTouch
*/
import { deviceOS } from '../../core/platform.js';
import { $ } from '../../core/util.js';
/* a menos de esto del final, la conversación baja sola con cada mensaje; más arriba, se está leyendo lo de antes y no se mueve */
const NEAR = 90;
/* más o menos, como se mueve el teclado del iPhone */
const KEY_GLIDE = { duration: 280, easing: 'cubic-bezier(.22,.72,.2,1)' };
/* lo que se espera a que el teclado salga desde que se toca donde se escribe. Si no sale, es que hay uno de verdad */
const KEY_WAIT = 2500;
/** La página de la conversación, que es lo que se desplaza. */
const talkSheet = () => {
  const list = $('#talk');
  return list && /** @type {HTMLElement} */ (list.closest('.sheet'));
};
/** ¿Se está viendo el final de la conversación? */
export const atEnd = () => {
  const p = talkSheet();
  return !!p && p.scrollHeight - p.scrollTop - p.clientHeight < NEAR;
};
/** Baja hasta el último mensaje. */
export const toEnd = () => {
  const p = talkSheet();
  if (p)
    p.scrollTop = p.scrollHeight;
};
/* lo que mide la pantalla sin contar el teclado. En el iPhone es lo que ocupa #sh, que va fijo (css/pruebas/pantallas): innerHeight a veces lo
   descuenta y a veces no */
const wholeHeight = () => $('#sh').offsetHeight || document.documentElement.clientHeight;
/* lo que midió el teclado la última vez, por lo que mide la pantalla: de pie y tumbada no es lo mismo. 0: no salió */
/** @type {Record<number, number>} */
const keySizes = {};
/** Lo que va a tapar el teclado, mientras sale (lo que mide) o se va (0). null: lo que tapa ahora. @type {number | null} */
let keySoon = null;
/** @type {any} */
let keyTimer = 0;
/* cómo está puesta la página: lo que tapa el teclado y lo que se ha corrido la pantalla */
let keyPlace = [0, 0];
/** lo que se está moviendo @type {Animation[]} */
let keyMoves = [];
/** Lo que tapa el teclado por abajo y lo que se ha corrido la pantalla hacia arriba, ahora. */
const keyNow = () => {
  const v = window.visualViewport;
  /* con la página ampliada con dos dedos, lo que se ve no dice nada del teclado */
  if (!v || v.scale > 1.05)
    return [0, 0];
  const up = Math.max(0, Math.round(v.offsetTop));
  return [Math.max(0, Math.round(wholeHeight() - up - v.height)), up];
};
/** Pone la barra encima del teclado y los mensajes encima de la barra. `still`: de golpe, sin que se vean moverse. @param {any} [still] */
export const talkFit = still => {
  const page = talkSheet();
  if (!page)
    return;
  const now = keyNow();
  const size = now[0] + now[1];
  const open = size > 40;
  if (open)
    keySizes[wholeHeight()] = size;
  /* ya ha salido, o ya se ha ido */
  if (open == !!keySoon)
    keySoon = null;
  if (keySoon != null)
    now[0] = keySoon;
  if (!still && now[0] == keyPlace[0] && now[1] == keyPlace[1])
    return;
  const host = $('#sh');
  const bar = $('#tkb');
  const down = atEnd();
  /* si se ha corrido la pantalla, todo está ya en otro sitio y no hay nada que acompañar */
  const quick = still || now[1] != keyPlace[1] || document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parts = [bar, ...[...page.children].filter(e => !e.matches('.cr-top'))];
  const from = quick ? [] : parts.map(e => e.getBoundingClientRect().top);
  keyMoves.forEach(m => m.cancel());
  keyMoves = [];
  keyPlace = now;
  host.style.setProperty('--kb', now[0] + 'px');
  host.style.setProperty('--kt', now[1] + 'px');
  bar.classList.toggle('up', now[0] + now[1] > 40);
  if (down)
    toEnd();
  /* ya está todo en su sitio: ahora se ve llegar desde donde estaba */
  from.forEach((y, i) => {
    const by = Math.round(y - parts[i].getBoundingClientRect().top);
    if (!by)
      return;
    const path = [{ transform: `translateY(${by}px)` }, { transform: 'translateY(0)' }];
    keyMoves.push(parts[i].animate(path, KEY_GLIDE));
    /* el fundido de detrás de la barra (css/pruebas/cristal), con ella */
    if (parts[i] == bar)
      keyMoves.push(host.animate(path, { ...KEY_GLIDE, pseudoElement: '::after' }));
  });
};
/** El teclado va a tapar `size` px: 0, se cierra. @param {number} size */
const keyPlan = size => {
  keySoon = size;
  talkFit();
  clearTimeout(keyTimer);
  keyTimer = setTimeout(() => {
    if (keySoon == null)
      return;
    if (keySoon)
      keySizes[wholeHeight()] = 0;
    keySoon = null;
    talkFit();
  }, KEY_WAIT);
};
/* se acaba de tocar donde se escribe */
let keyTouch = 0;
document.addEventListener('mousedown', e => {
  /* tocar «Enviar» no le quita el foco a lo que se escribe: el teclado se queda abierto */
  if (e.target instanceof Element && e.target.closest('.talk-send'))
    e.preventDefault();
  /* Al tocar donde se escribe, el iPhone corre la pantalla entera para dejarlo en el centro de lo que se seguirá viendo con el teclado. Mira dónde
     está justo en ese momento, antes de avisar con `focus`. Así que se pone la barra en ese centro, y no corre nada; y antes de que se pinte, está ya
     en su sitio, subiendo a la vez que el teclado. La primera vez no se sabe lo que mide: en los iPhone con Face ID, 403 px; en los demás, media
     pantalla. Lo que se falle, lo corre a medias */
  const f = $('#tkt');
  if (!f || e.target != f || document.activeElement == f || deviceOS() != 'ios')
    return;
  const all = wholeHeight();
  const size = all in keySizes ? keySizes[all] : Math.round(innerWidth > innerHeight ? all * .58 : Math.min(403, all / 2));
  if (!size)
    return;
  const bar = $('#tkb');
  const at = f.getBoundingClientRect();
  bar.style.transform = `translateY(${Math.round((all - size - at.top - at.bottom) / 2)}px)`;
  keyTouch = 1;
  requestAnimationFrame(() => {
    keyTouch = 0;
    bar.style.transform = '';
    if (document.activeElement == f)
      keyPlan(size);
  });
});
/* tocar la conversación cierra el teclado, como en las apps de mensajes (con la barra en el centro, el mismo toque que lo abre cae en ella) */
document.addEventListener('click', e => {
  const f = document.activeElement;
  if (!keyTouch && f && f.id == 'tkt' && e.target instanceof Element && e.target.closest('#sh .sheet') && !e.target.closest('button'))
    /** @type {HTMLElement} */ (f).blur();
});
document.addEventListener('focusout', e => {
  if (e.target == $('#tkt'))
    keyPlan(0);
});
/* al volver a la app, el iPhone le devuelve el foco sin haber cerrado el teclado */
document.addEventListener('focusin', e => {
  if (keySoon === 0 && !keyTouch && e.target == $('#tkt')) {
    keySoon = null;
    talkFit();
  }
});
if (window.visualViewport)
  for (const w of ['resize', 'scroll'])
    window.visualViewport.addEventListener(w, () => talkFit());
