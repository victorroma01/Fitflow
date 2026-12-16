/* ═══ programs/arrastrar/arrastre ═══
   Solo en la versión de pruebas (pruebas/programas.js; README.md). Mover una tarjeta de una lista manteniéndola pulsada y
   arrastrándola (pedido por el propietario el 16-12-2026), en lugar de con flechas: los días al ordenar un programa o la
   semana, y los ejercicios al editar un día.
   Una lista son los elementos con el mismo data-drag (la acción que la reordena, en el registro A) y su data-i (su sitio en la
   lista, de 0 en adelante). Al soltar, se llama a A[data-drag](orden), con orden[k] = el data-i de la tarjeta que queda en el
   sitio k; esa acción cambia los datos y repinta. Una tarjeta con data-drag-fixed no se mueve ni deja que otra ocupe su sitio
   (un día ya hecho, el EMOM o el AMRAP del final).
   - Con el dedo: se mantiene pulsada en cualquier parte (HOLD_MS); si antes se mueve, es desplazar la página y no se levanta.
     Sobre su asa (.drag-handle, las tres rayas) se levanta al momento. Levantada, la página no se desplaza con el dedo
     (touchmove, que no es pasivo, lo impide) y se desplaza sola cerca del borde de la zona que se desplaza.
   - Con el ratón, igual (pulsar y mantener, o el asa).
   - Con el teclado: en el asa, las flechas arriba y abajo la mueven un sitio.
   Al levantarse, vibra un poco (si el móvil puede y está activado en Ajustes: profile/feedback, buzz).
   El clic que sigue a soltar no hace nada (no abre «Cambiar» ni ningún botón de la tarjeta), y lo que se escribe (campos,
   selectores) no levanta la tarjeta.
   Define: HOLD_MS, SLOP, EDGE, SETTLE, press, drag, quietUntil, lastTouch, itemOf, isField, listOf, isFixed, scroller, viewport, cancelPress, begin, place, frame, reorder, move, dropCard, keyMove, startPress, setup, validOrder, LINES, dragHandle
*/
import { A } from '../../core/registry.js';
import { say } from '../../core/i18n.js';
import { html, raw } from '../../core/html.js';
import { buzz } from '../../profile/feedback.js';
/* lo que se mantiene pulsada antes de levantarse (ms), lo que puede moverse el dedo antes (px), el margen del borde en que la
   página se desplaza sola (px) y lo que tarda en asentarse al soltar (ms) */
const HOLD_MS = 350;
const SLOP = 8;
const EDGE = 72;
const SETTLE = 160;
/** @typedef {{ it: HTMLElement, x: number, y: number, ly: number, timer: number }} Press */
/** @typedef {{ name: string, el: HTMLElement, items: HTMLElement[], fixed: boolean[], grab: number, y: number, ty: number,
    sc: Element, raf: number }} Drag */
/** @type {Press | null} una pulsación que aún no ha levantado la tarjeta */
let press = null;
/** @type {Drag | null} la tarjeta levantada */
let drag = null;
/* hasta cuándo no vale un clic (el que sigue a soltar) y la última vez que se tocó la pantalla (el ratón que el navegador simula
   después no cuenta) */
let quietUntil = 0;
let lastTouch = 0;
/** La tarjeta de una lista que hay en `t` o lo contiene. @param {EventTarget | null} t @returns {HTMLElement | null} */
const itemOf = t => t instanceof Element ? /** @type {HTMLElement | null} */ (t.closest('[data-drag][data-i]')) : null;
/* lo que se escribe o se elige no levanta la tarjeta */
const isField = (/** @type {EventTarget | null} */ t) => t instanceof Element && !!t.closest('input, select, textarea, [contenteditable]');
/** Las tarjetas de la lista `name`, en el orden en que están. @param {string} name */
const listOf = name => /** @type {HTMLElement[]} */ ([...document.querySelectorAll('[data-drag][data-i]')].filter(x => /** @type {HTMLElement} */ (x).dataset.drag == name));
const isFixed = (/** @type {Element} */ x) => x.hasAttribute('data-drag-fixed');
/** La zona que se desplaza con la tarjeta dentro: la primera que tiene más contenido que alto, o la página. @param {Element} el */
const scroller = el => {
  for (let p = el.parentElement; p && p != document.body; p = p.parentElement) {
    const s = getComputedStyle(p).overflowY;
    if ((s == 'auto' || s == 'scroll') && p.scrollHeight > p.clientHeight)
      return p;
  }
  return document.scrollingElement || document.documentElement;
};
/* lo que se ve de esa zona, arriba y abajo, en la pantalla */
const viewport = (/** @type {Element} */ sc) => {
  if (sc == document.scrollingElement || sc == document.documentElement)
    return { top: 0, bottom: innerHeight };
  const r = sc.getBoundingClientRect();
  return { top: Math.max(0, r.top), bottom: Math.min(innerHeight, r.bottom) };
};
const cancelPress = () => {
  if (press)
    clearTimeout(press.timer);
  press = null;
};
/* levanta la tarjeta de la pulsación: la lista, qué no se mueve y dónde se agarró */
const begin = () => {
  const p = press;
  cancelPress();
  if (!p || !p.it.isConnected)
    return;
  const name = /** @type {string} */ (p.it.dataset.drag);
  const items = listOf(name);
  const fixed = items.map(isFixed);
  if (fixed[items.indexOf(p.it)] || items.filter((_, k) => !fixed[k]).length < 2)
    return;
  /* se agarra por donde está ahora el dedo (puede haberse movido un poco al mantenerla) */
  drag = { name, el: p.it, items, fixed, grab: p.ly - p.it.getBoundingClientRect().top, y: p.ly, ty: 0, sc: scroller(p.it), raf: 0 };
  document.documentElement.classList.add('dragging');
  p.it.classList.add('drag-lifted');
  buzz(12);
  drag.raf = requestAnimationFrame(frame);
};
/** Pone la tarjeta levantada bajo el dedo, esté donde esté en la lista. @param {Drag} d */
const place = d => {
  const top = d.el.getBoundingClientRect().top - d.ty;
  d.ty = d.y - d.grab - top;
  d.el.style.transform = `translateY(${d.ty}px) scale(1.02)`;
};
/* cada fotograma, mientras está levantada: se desplaza sola cerca del borde, busca su sitio y la pone bajo el dedo */
const frame = () => {
  const d = drag;
  if (!d)
    return;
  if (!d.el.isConnected) {
    dropCard();
    return;
  }
  const v = viewport(d.sc);
  const by = d.y < v.top + EDGE ? -Math.ceil((v.top + EDGE - d.y) / EDGE * 14) : d.y > v.bottom - EDGE ? Math.ceil((d.y - v.bottom + EDGE) / EDGE * 14) : 0;
  if (by)
    d.sc.scrollTop += by;
  reorder(d);
  place(d);
  d.raf = requestAnimationFrame(frame);
};
/** Su sitio: el de las demás que se mueven cuyo centro queda por encima del suyo. Los centros se miden donde está cada tarjeta
    en la página (offsetTop), no donde se ve mientras se desliza: así no va y viene. Si cambia, se recolocan las tarjetas (las
    fijas, en su sitio) y las que se mueven se deslizan al nuevo. @param {Drag} d */
const reorder = d => {
  const cur = listOf(d.name);
  const others = cur.filter(x => x != d.el && !isFixed(x));
  /* de la página a la pantalla: lo que hay entre el sitio de la levantada en la página y en la pantalla, sin su desplazamiento */
  const base = d.el.getBoundingClientRect().top - d.ty - d.el.offsetTop;
  const mid = d.y - d.grab + d.el.offsetHeight / 2;
  const m = others.filter(x => base + x.offsetTop + x.offsetHeight / 2 < mid).length;
  const moving = cur.filter(x => !isFixed(x));
  if (moving.indexOf(d.el) == m)
    return;
  others.splice(m, 0, d.el);
  /* las fijas, en el sitio que tenían al empezar; las demás, en orden, en los huecos */
  const next = d.items.map((x, k) => d.fixed[k] ? x : /** @type {HTMLElement} */ (others.shift()));
  const before = new Map(cur.map(x => [x, x.getBoundingClientRect().top]));
  const parent = /** @type {Node} */ (cur[0].parentNode);
  let ref = /** @type {ChildNode | null} */ (cur[0]);
  /* desde donde empieza la lista: todas juntas, en el orden nuevo */
  for (const x of next) {
    if (x != ref)
      parent.insertBefore(x, ref);
    ref = /** @type {ChildNode | null} */ (x.nextSibling);
  }
  /* cada una sale de donde se veía (también si aún se deslizaba) y se desliza a su sitio nuevo */
  for (const x of next) {
    if (x == d.el)
      continue;
    x.classList.remove('drag-slide');
    x.style.transform = '';
    const dy = /** @type {number} */ (before.get(x)) - x.getBoundingClientRect().top;
    if (!dy)
      continue;
    x.style.transform = `translateY(${dy}px)`;
    void x.offsetHeight;
    x.classList.add('drag-slide');
    x.style.transform = '';
  }
};
/** El dedo o el ratón se mueve a `y` (en la pantalla). @param {number} y */
const move = y => {
  if (drag)
    drag.y = y;
};
/** Suelta la tarjeta: se asienta en su sitio y, si el orden cambió, se llama a su acción con el nuevo. */
const dropCard = () => {
  const d = drag;
  drag = null;
  if (!d)
    return;
  cancelAnimationFrame(d.raf);
  document.documentElement.classList.remove('dragging');
  quietUntil = Date.now() + 450;
  const order = listOf(d.name).map(x => +(x.dataset.i || 0));
  d.el.classList.add('drag-slide');
  d.el.style.transform = '';
  setTimeout(() => {
    d.el.classList.remove('drag-lifted', 'drag-slide');
    for (const x of d.items) {
      x.classList.remove('drag-slide');
      x.style.transform = '';
    }
    if (order.some((v, k) => v != k) && typeof A[d.name] == 'function')
      A[d.name](order);
  }, SETTLE);
};
/** Con el teclado, en el asa: la tarjeta sube (-1) o baja (1) un sitio, saltando las fijas. @param {HTMLElement} it @param {number} by */
const keyMove = (it, by) => {
  const name = /** @type {string} */ (it.dataset.drag);
  const items = listOf(name);
  const k = items.indexOf(it);
  let t = k + by;
  while (t >= 0 && t < items.length && isFixed(items[t]))
    t += by;
  if (isFixed(it) || t < 0 || t >= items.length || typeof A[name] != 'function')
    return;
  const order = items.map(x => +(x.dataset.i || 0));
  [order[k], order[t]] = [order[t], order[k]];
  A[name](order);
  /* repintada, el asa de la tarjeta en su sitio nuevo sigue con el foco, para seguir moviéndola */
  requestAnimationFrame(() => {
    const h = listOf(name).find(x => x.dataset.i == String(t));
    const b = h && /** @type {HTMLElement | null} */ (h.querySelector('.drag-handle'));
    if (b)
      b.focus();
  });
};
/** Una pulsación en `t`, en (x, y): sobre el asa, levanta la tarjeta al momento; en el resto, al mantenerla. @param {EventTarget | null} t @param {number} x @param {number} y */
const startPress = (t, x, y) => {
  cancelPress();
  const it = itemOf(t);
  if (!it || drag || isFixed(it) || isField(t))
    return;
  press = { it, x, y, ly: y, timer: setTimeout(begin, HOLD_MS) };
  if (t instanceof Element && t.closest('.drag-handle'))
    begin();
};
/* lo que escucha, una vez: en el documento, para todas las listas que se pinten */
const setup = () => {
  /* mientras se mantiene: si el dedo se aleja, es desplazar la página; si no, se apunta dónde está */
  const far = (/** @type {number} */ x, /** @type {number} */ y) => {
    if (!press)
      return false;
    press.ly = y;
    return Math.hypot(x - press.x, y - press.y) > SLOP;
  };
  document.addEventListener('touchstart', e => {
    lastTouch = Date.now();
    if (e.touches.length != 1) {
      cancelPress();
      return;
    }
    startPress(e.target, e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    const t = e.touches[0];
    if (drag) {
      if (e.cancelable)
        e.preventDefault();
      move(t.clientY);
    }
    else if (far(t.clientX, t.clientY))
      cancelPress();
  }, { passive: false });
  const end = () => {
    lastTouch = Date.now();
    if (drag)
      dropCard();
    else
      cancelPress();
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
  document.addEventListener('mousedown', e => {
    if (e.button == 0 && Date.now() - lastTouch > 800)
      startPress(e.target, e.clientX, e.clientY);
  });
  document.addEventListener('mousemove', e => {
    if (drag) {
      e.preventDefault();
      move(e.clientY);
    }
    else if (far(e.clientX, e.clientY))
      cancelPress();
  });
  document.addEventListener('mouseup', () => {
    if (drag)
      dropCard();
    else
      cancelPress();
  });
  /* con el ratón, una imagen de la tarjeta no se arrastra sola (el arrastre del navegador se quedaría el gesto) */
  document.addEventListener('dragstart', e => {
    if (itemOf(e.target))
      e.preventDefault();
  });
  /* el menú de mantener pulsado (Android) o el del ratón no sale mientras se levanta una tarjeta */
  document.addEventListener('contextmenu', e => {
    if (press || drag)
      e.preventDefault();
  });
  /* el clic que sigue a soltar una tarjeta no pulsa nada de ella (ni de lo que haya quedado debajo) */
  document.addEventListener('click', e => {
    if (Date.now() < quietUntil) {
      quietUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  document.addEventListener('keydown', e => {
    const h = e.target instanceof Element && e.target.closest('.drag-handle');
    const it = h && itemOf(h);
    if (!it || (e.key != 'ArrowUp' && e.key != 'ArrowDown'))
      return;
    e.preventDefault();
    keyMove(it, e.key == 'ArrowUp' ? -1 : 1);
  });
};
if (typeof document != 'undefined')
  setup();
/** ¿`order` es un orden de `n` tarjetas, cada sitio una vez? Lo comprueba cada acción antes de cambiar nada.
    @param {any} order @param {number} n */
export const validOrder = (order, n) => Array.isArray(order) && order.length == n && new Set(order).size == n && order.every(v => Number.isInteger(v) && v >= 0 && v < n);
/* las tres rayas del asa */
const LINES = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
/** El asa de una tarjeta: las tres rayas a la derecha. No hace falta pulsar en ella (toda la tarjeta se puede mantener pulsada),
    pero con ella se levanta al momento y, con el teclado, se mueve con las flechas. @param {string} what lo que se mueve, para
    leerlo en voz alta («Día 2 · Pecho», «Sentadilla») */
export const dragHandle = what => html`
  <button type="button" class="drag-handle touch-target" aria-label="${say `Mover ${what}`}" aria-keyshortcuts="ArrowUp ArrowDown">
    ${raw(LINES)}
  </button>`;
