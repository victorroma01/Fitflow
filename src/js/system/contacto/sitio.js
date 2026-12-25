/* ═══ system/contacto/sitio ═══
   Versión de pruebas: dónde queda cada cosa en la página del chat, y cómo llega hasta ahí. La página va de arriba abajo de la pantalla; la barra donde
   se escribe, abajo y por delante; y los mensajes acaban justo encima de ella.
   - Lo que cambia de sitio se ve ir (talkMove): al salir o irse el teclado, al crecer lo que se escribe y cuando sale o llega un mensaje. Se coloca
     todo de una vez y se mueve con `transform`: no hay que volver a colocar ni a pintar nada por el camino.
   - El teclado del móvil sale por encima de la app, que no se entera: aquí se mira lo que tapa. Todo sube y baja a la vez que él, no cuando ya ha
     llegado: el iPhone avisa al final, así que se cuenta con lo que va a medir (keyPlan).
   - Para que se vea dónde se escribe, el móvil corre la pantalla entera. Aquí no hace falta, y daba un salto de media pantalla: al Android se le dice
     que no lo haga (keyBoard) y al iPhone no se le da motivo (keyTouch).
   Define: TALK_NEAR, TALK_GLIDE, KEY_WAIT, FIELD_MIN, FIELD_MAX, talkSheet, atEnd, talkCalm, toEnd, place, moves, put, talkStart, talkMove, talkEnter, fieldSize, talkGrow, wholeHeight, keyBoard, keySizes, keySoon, keyTimer, keyNow, talkFit, keyPlan, keyTouch
*/
import { deviceOS } from '../../core/platform.js';
import { $ } from '../../core/util.js';
/* a menos de esto del final, la conversación baja sola con cada mensaje; más arriba, se está leyendo lo de antes y no se mueve */
const TALK_NEAR = 90;
/* más o menos, como se mueve el teclado del iPhone */
const TALK_GLIDE = { duration: 280, easing: 'cubic-bezier(.22,.72,.2,1)' };
/* lo que se espera a que el teclado salga desde que se toca donde se escribe. Si no sale, es que hay uno de verdad */
const KEY_WAIT = 2500;
/* lo que mide el campo donde se escribe: con una línea y con seis, que es hasta donde crece */
const FIELD_MIN = 44;
const FIELD_MAX = 142;
/** La página de la conversación, que es lo que se desplaza. */
const talkSheet = () => {
  const list = $('#talk');
  return list && /** @type {HTMLElement} */ (list.closest('.sheet'));
};
/** ¿Se está viendo el final de la conversación? */
export const atEnd = () => {
  const p = talkSheet();
  return !!p && p.scrollHeight - p.scrollTop - p.clientHeight < TALK_NEAR;
};
/* sin animaciones: lo pide su sistema, o Ajustes → Reducir animaciones */
const talkCalm = () => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Baja hasta el último mensaje. `slow`: se ve bajar. @param {any} [slow] */
export const toEnd = slow => {
  const p = talkSheet();
  if (p)
    p.scrollTo({ top: p.scrollHeight, behavior: slow && !talkCalm() ? 'smooth' : 'instant' });
};
/* cómo está puesta la página: lo que tapa el teclado, lo que se ha corrido la pantalla hacia arriba y lo que mide el campo */
let place = { low: 0, up: 0, field: FIELD_MIN };
/** lo que se está moviendo @type {Animation[]} */
let moves = [];
/** Pone cada cosa en su sitio. @param {Partial<typeof place>} change */
const put = change => {
  place = { ...place, ...change };
  const { low, up, field } = place;
  const page = talkSheet();
  const bar = $('#tkb');
  const open = low + up > 40;
  $('#tkt').style.height = field + 'px';
  bar.style.bottom = low + 'px';
  bar.classList.toggle('up', open);
  page.style.paddingBottom = open ? low + field + 36 + 'px' : `calc(${field + 28}px + max(14px,env(safe-area-inset-bottom,0px)))`;
  /* si se ha corrido la pantalla, el título baja con ella, y lo de encima, del color del fondo */
  page.style.top = up + 'px';
  page.style.boxShadow = up ? `0 -${up}px 0 var(--bg)` : '';
};
/** Con la página recién puesta: todo en su sitio y en el último mensaje. */
export const talkStart = () => {
  moves = [];
  keySoon = null;
  if (keyBoard)
    keyBoard.overlaysContent = true;
  put({ low: 0, up: 0, field: fieldSize() });
  toEnd();
  talkFit();
};
/** Hace `change`, que cambia algo de sitio, y lo que se mueve con él se ve ir desde donde estaba. `end`: acaba en el último mensaje; si no, solo si ya se
    veía. `still`: de golpe. Devuelve si se ve el final. @param {() => void} change @param {any} [end] @param {any} [still] */
export const talkMove = (change, end, still) => {
  const page = talkSheet();
  const down = !!end || atEnd();
  const parts = still || talkCalm() ? [] : [$('#tkb'), ...[...page.children].filter(e => !e.matches('.cr-top'))];
  const from = parts.map(e => e.getBoundingClientRect().top);
  moves.forEach(m => m.cancel());
  moves = [];
  change();
  if (down)
    toEnd();
  const by = parts.map((e, i) => Math.round(from[i] - e.getBoundingClientRect().top));
  parts.forEach((e, i) => {
    /* (más de una pantalla no es moverse: es otra cosa) */
    if (by[i] && Math.abs(by[i]) < page.clientHeight)
      moves.push(e.animate([{ transform: `translateY(${by[i]}px)` }, { transform: 'translateY(0)' }], TALK_GLIDE));
  });
  return down;
};
/** Los mensajes que acaban de salir o de llegar, que aparecen subiendo un poco. @param {Element[]} L */
export const talkEnter = L => {
  if (!talkCalm())
    L.forEach(e => e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }], TALK_GLIDE));
};
/** Lo que tiene que medir el campo para lo que lleva escrito. */
const fieldSize = () => {
  const f = /** @type {HTMLTextAreaElement} */ ($('#tkt'));
  if (!f.value)
    return FIELD_MIN;
  f.style.height = FIELD_MIN + 'px';
  const need = f.scrollHeight;
  f.style.height = place.field + 'px';
  return Math.max(FIELD_MIN, Math.min(FIELD_MAX, need));
};
/** El campo crece con lo que se escribe, hasta seis líneas. `within`: dentro de otro cambio (talkMove). @param {any} [within] */
export const talkGrow = within => {
  const field = fieldSize();
  if (field == place.field)
    return;
  if (within)
    put({ field });
  else
    talkMove(() => put({ field }));
};
/* ── el teclado del móvil ── */
/* lo que mide la pantalla sin contar el teclado. En el iPhone es lo que ocupa #sh, que va fijo (css/pruebas/pantallas): innerHeight a veces lo
   descuenta y a veces no */
const wholeHeight = () => $('#sh').offsetHeight || document.documentElement.clientHeight;
/* En Android, la app puede encargarse ella del sitio del teclado. Entonces Chrome (y Samsung Internet) ni encoge lo que se ve ni corre la pantalla, y dice
   lo que tapa en cuanto empieza a salir. Solo para el chat: en los demás campos de la app lo sigue haciendo él. Firefox no sabe: ahí se mira lo que se ve */
/** @type {any} */
const keyBoard = deviceOS() == 'android' && /** @type {any} */ (navigator).virtualKeyboard || null;
/* lo que midió el teclado la última vez, por lo que mide la pantalla: de pie y tumbada no es lo mismo. 0: no salió */
/** @type {Record<number, number>} */
const keySizes = {};
/** Lo que va a tapar el teclado, mientras sale (lo que mide) o se va (0). null: lo que tapa ahora. @type {number | null} */
let keySoon = null;
/** @type {any} */
let keyTimer = 0;
/** Lo que tapa el teclado por abajo (low) y lo que se ha corrido la pantalla hacia arriba (up), ahora. */
const keyNow = () => {
  if (keyBoard && keyBoard.overlaysContent)
    return { low: Math.round(keyBoard.boundingRect.height), up: 0 };
  const v = window.visualViewport;
  /* con la página ampliada con dos dedos, lo que se ve no dice nada del teclado */
  if (!v || v.scale > 1.05)
    return { low: 0, up: 0 };
  const up = Math.max(0, Math.round(v.offsetTop));
  return { low: Math.max(0, Math.round(wholeHeight() - up - v.height)), up };
};
/** La barra, encima del teclado, y los mensajes, encima de la barra. */
const talkFit = () => {
  if (!talkSheet())
    return;
  const now = keyNow();
  const size = now.low + now.up;
  const open = size > 40;
  if (open)
    keySizes[wholeHeight()] = size;
  /* ya ha salido, o ya se ha ido */
  if (open == !!keySoon)
    keySoon = null;
  if (keySoon != null)
    now.low = keySoon;
  /* si se ha corrido la pantalla, todo está ya en otro sitio y no hay nada que acompañar */
  if (now.low != place.low || now.up != place.up)
    talkMove(() => put(now), 0, now.up != place.up);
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
  const f = $('#tkt');
  /* tocar lo demás de la barra («Enviar», también apagado) no le quita el foco a lo que se escribe: el teclado se queda abierto */
  if (f && e.target != f && e.target instanceof Element && e.target.closest('#tkb'))
    e.preventDefault();
  /* Al tocar donde se escribe, el iPhone corre la pantalla entera para dejarlo en el centro de lo que se seguirá viendo con el teclado. Mira dónde
     está justo en ese momento, antes de avisar con `focus`. Así que se pone la barra en ese centro, y no corre nada; y antes de que se pinte, está ya
     en su sitio, subiendo a la vez que el teclado. La primera vez no se sabe lo que mide: en los iPhone con Face ID, 403 px; en los demás, media
     pantalla. Lo que se falle, lo corre a medias */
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
  if (!keyTouch && f && f.id == 'tkt' && e.target instanceof Element && e.target.closest('#sh .sheet') && !e.target.closest('button,a'))
    /** @type {HTMLElement} */ (f).blur();
});
document.addEventListener('focusout', e => {
  if (e.target == $('#tkt'))
    keyPlan(0);
});
document.addEventListener('focusin', e => {
  const here = e.target == $('#tkt');
  if (keyBoard && e.target instanceof Element && e.target.matches('input,textarea'))
    keyBoard.overlaysContent = here;
  /* al volver a la app, el iPhone le devuelve el foco sin haber cerrado el teclado */
  if (keySoon === 0 && !keyTouch && here) {
    keySoon = null;
    talkFit();
  }
});
if (keyBoard)
  keyBoard.addEventListener('geometrychange', talkFit);
if (window.visualViewport)
  for (const w of ['resize', 'scroll'])
    window.visualViewport.addEventListener(w, talkFit);
