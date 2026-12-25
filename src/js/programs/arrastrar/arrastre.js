/* ═══ programs/arrastrar/arrastre ═══
   Solo en la versión de pruebas (pruebas/programas.js; README.md). Mover una tarjeta de una lista manteniéndola pulsada y
   arrastrándola (pedido por el propietario el 16-12-2026), en lugar de con flechas: los días al ordenar un programa o la
   semana, y los ejercicios al editar un día.
   Una lista son los elementos con el mismo data-drag (la acción que la reordena, en el registro A) y su data-i (su sitio en la
   lista, de 0 en adelante), todos en el mismo contenedor. Al soltar, se llama a A[data-drag](orden), con orden[k] = el data-i
   de la tarjeta que queda en el sitio k; esa acción cambia los datos y repinta. Una tarjeta con data-drag-fixed no se mueve ni
   deja que otra ocupe su sitio (un día ya hecho, el EMOM o el AMRAP del final).
   - Con el dedo: se mantiene pulsada en cualquier parte (HOLD_MS); si antes se mueve, es desplazar la página y no se levanta.
     Mientras se mantiene, se hunde un poco (se ve que va a pasar algo); al levantarse, crece y lleva sombra. Sobre su asa
     (.drag-handle, las tres rayas) se levanta al momento. Levantada, la página no se desplaza con el dedo (holdPage lo
     impide) y, cuando el dedo la lleva cerca del borde, se desplaza sola, más deprisa cuanto más cerca.
   - Con el ratón, igual (pulsar y mantener, o el asa).
   - Con el teclado: en el asa, las flechas arriba y abajo la mueven un sitio.
   Fluidez (rehecho el 16-12-2026 a petición del propietario): mientras se arrastra, nada cambia de sitio en la página. La
   tarjeta y las demás solo se desplazan (translate), que el navegador mueve sin recolocar nada, y en cada fotograma solo se mira
   dónde está la lista (las posiciones de las tarjetas se toman una vez, al levantarla). Una tarjeta le deja el sitio cuando la
   que se arrastra la cubre hasta la mitad (su borde pasa el centro de la otra, más HYST px para que no tiemble en la frontera)
   y se aparta deslizándose (SLIDE_MS, con la curva de iOS); si cambia de destino a medio camino, sigue desde donde va. Al
   soltar, la tarjeta se posa en su sitio con la misma curva y, cuando llega, las tarjetas se colocan en su orden nuevo y se
   quitan los desplazamientos en el mismo fotograma: no se ve ningún salto. Al pasar a otro sitio, el móvil da un toque muy
   corto (si puede y está activado en Ajustes: profile/feedback, buzz). Con «Reducir animaciones», todo va sin deslizarse.
   El clic que sigue a soltar no hace nada (no abre «Cambiar» ni ningún botón de la tarjeta), y lo que se escribe (campos,
   selectores) no levanta la tarjeta.
   Define: HOLD_MS, PRESS_MS, SLOP, EDGE, MAX_SPEED, SLIDE_MS, HYST, SPLIT, press, drag, settling, quietUntil, lastTouch, itemOf, isField, listOf, isFixed, still, setY, origin, noEntry, scroller, cancelPress, layout, begin, frame, dropCard, keyMove, startPress, holdPage, holdSoon, holdLists, setup, validOrder, LINES, dragHandle
*/
import { A } from '../../core/registry.js';
import { say } from '../../core/i18n.js';
import { html, raw } from '../../core/html.js';
import { buzz } from '../../profile/feedback.js';
/* lo que se mantiene pulsada antes de levantarse y antes de hundirse (ms), y lo que puede moverse el dedo antes (px) */
const HOLD_MS = 300;
const PRESS_MS = 110;
const SLOP = 8;
/* el margen del borde en que la página se desplaza sola (px) y su velocidad más alta (px por ms, junto al borde) */
const EDGE = 80;
const MAX_SPEED = 1.1;
/* lo que tarda una tarjeta en apartarse o en posarse (ms; con su curva, en css/pruebas/arrastrar.css) */
const SLIDE_MS = 220;
/* lo que el borde de la que se arrastra tiene que pasar el centro de otra para quitarle el sitio (px) */
const HYST = 6;
/* las propiedades translate y scale por separado (Safari 14.1, Chrome 104): la tarjeta crece con su transición mientras sigue
   al dedo sin ninguna. Sin ellas, transform (y no crece) */
const SPLIT = typeof CSS != 'undefined' && !!CSS.supports && CSS.supports('translate', '0 1px') && CSS.supports('scale', '1');
/** @typedef {{ it: HTMLElement, x: number, y: number, ly: number, timer: number, sink: number }} Press */
/** @typedef {{ name: string, el: HTMLElement, items: HTMLElement[], fixed: boolean[], from: number, box: HTMLElement,
    top: number[], h: number[], gap: number[], order: number[], slotTop: number[], grab: number, y: number, y0: number,
    armed: boolean, sc: HTMLElement | null, sb: string, vtop: number, vbottom: number, acc: number, raf: number, last: number }} Drag */
/** @type {Press | null} una pulsación que aún no ha levantado la tarjeta */
let press = null;
/** @type {Drag | null} la tarjeta levantada */
let drag = null;
/** @type {null | (() => void)} lo que falta al posarse una tarjeta (mientras, no se levanta otra) */
let settling = null;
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
/* «Reducir animaciones» (Ajustes, o el del sistema): las tarjetas no se deslizan (css/77-experience), así que no se espera */
const still = () => document.documentElement.classList.contains('reduce-motion') || typeof matchMedia == 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Desplaza `el` `y` px en vertical (0: a su sitio). @param {HTMLElement} el @param {number} y */
const setY = (el, y) => {
  if (SPLIT)
    el.style.translate = y ? `0 ${y}px` : '';
  else
    el.style.transform = y ? `translate3d(0,${y}px,0)` : '';
};
/** Dónde empieza en la pantalla el contenido de `box`: su borde, menos lo que lleva desplazado si es él el que se desplaza
    (una ventana cuyas tarjetas van sueltas en ella). @param {HTMLElement} box */
const origin = box => box.getBoundingClientRect().top - (box == document.documentElement ? 0 : box.scrollTop);
/** Repintada la lista, sin su entrada: las tarjetas que se pintan de nuevo en una ventana entran deslizándose y apareciendo
    (css/40-sheets-motion, rsi); tras moverlas, ya estaban a la vista y en su sitio, así que esa entrada (y la de lo que llevan
    dentro) se da por acabada (no parpadean ni bajan 10 px). Al momento y en el fotograma siguiente, por si se repinta después.
    @param {string} name */
const noEntry = name => {
  const done = () => listOf(name).forEach(x => x.getAnimations && x.getAnimations({ subtree: true }).forEach(a => {
    if ('animationName' in a)
      a.finish();
  }));
  done();
  requestAnimationFrame(done);
};
/** Lo que se desplaza con la tarjeta dentro: la primera zona con más contenido que alto o, si no hay, la página. Nada si antes
    hay una capa fija (una ventana que cabe entera): desplazar la página de detrás no la movería.
    @param {Element} el @returns {HTMLElement | null} */
const scroller = el => {
  for (let p = el.parentElement; p && p != document.body && p != document.documentElement; p = p.parentElement) {
    const s = getComputedStyle(p);
    if ((s.overflowY == 'auto' || s.overflowY == 'scroll') && p.scrollHeight > p.clientHeight)
      return p;
    if (s.position == 'fixed')
      return null;
  }
  return /** @type {HTMLElement} */ (document.scrollingElement || document.documentElement);
};
const cancelPress = () => {
  if (press) {
    clearTimeout(press.timer);
    clearTimeout(press.sink);
    press.it.classList.remove('drag-pressing');
  }
  press = null;
};
/** Las posiciones de la lista con las tarjetas en `order` (order[k]: la que va en el sitio k): cada una a continuación de la
    anterior, con el hueco que había entre esos dos sitios. Las demás se deslizan a la suya; la levantada no (va con el dedo):
    se apunta dónde se posará. @param {Drag} d @param {number[]} order */
const layout = (d, order) => {
  let at = d.top[0];
  order.forEach((i, k) => {
    if (k)
      at += d.h[order[k - 1]] + d.gap[k - 1];
    d.slotTop[i] = at;
    if (i != d.from)
      setY(d.items[i], at - d.top[i]);
  });
  d.order = order;
};
/* levanta la tarjeta de la pulsación: la lista, qué no se mueve, dónde está cada tarjeta dentro de su contenedor (una sola vez:
   después no se mide nada más que dónde está el contenedor) y por dónde se agarró */
const begin = () => {
  const p = press;
  cancelPress();
  if (!p || !p.it.isConnected || drag || settling)
    return;
  const name = /** @type {string} */ (p.it.dataset.drag);
  const items = listOf(name);
  const fixed = items.map(isFixed);
  const from = items.indexOf(p.it);
  const box = /** @type {HTMLElement} */ (p.it.parentElement);
  if (fixed[from] || items.filter((_, k) => !fixed[k]).length < 2 || items.some(x => x.parentElement != box))
    return;
  const base = origin(box);
  const rects = items.map(x => x.getBoundingClientRect());
  /* la pulsada aún se está hundiendo: su tamaño de verdad, sin la escala */
  const s = parseFloat(getComputedStyle(p.it).scale) || 1;
  const top = rects.map((r, k) => k == from ? r.top - (r.height / s - r.height) / 2 - base : r.top - base);
  const h = rects.map((r, k) => k == from ? r.height / s : r.height);
  const gap = top.slice(1).map((t, k) => t - top[k] - h[k]);
  const sc = scroller(p.it);
  const doc = sc == document.scrollingElement || sc == document.documentElement;
  const view = sc && !doc ? sc.getBoundingClientRect() : null;
  drag = { name, el: p.it, items, fixed, from, box, top, h, gap, order: items.map((_, k) => k), slotTop: top.slice(), grab: p.ly - base - top[from],
    y: p.ly, y0: p.ly, armed: false, sc, sb: sc ? sc.style.scrollBehavior : '', vtop: view ? Math.max(0, view.top) : 0,
    vbottom: view ? Math.min(innerHeight, view.bottom) : innerHeight, acc: 0, raf: 0, last: 0 };
  /* la página se desplaza sola a saltos de un fotograma: sin el desplazamiento suave de la app (css/20-visual-refresh) */
  if (sc)
    sc.style.scrollBehavior = 'auto';
  document.documentElement.classList.add('dragging');
  items.forEach((x, k) => x.classList.add(k == from ? 'drag-lifted' : 'drag-shift'));
  buzz(12);
  drag.raf = requestAnimationFrame(frame);
};
/** Cada fotograma, mientras está levantada: la página se desplaza sola si el dedo está cerca del borde (según el tiempo pasado,
    para que vaya igual a 60 y a 120 fotogramas por segundo; no al levantarla, hasta que el dedo se mueve), la tarjeta va bajo
    el dedo y, si cubre hasta la mitad la de al lado, cambian de sitio (de una en una, las que haga falta). @param {number} now */
const frame = now => {
  const d = drag;
  if (!d)
    return;
  if (!d.el.isConnected) {
    dropCard(true);
    return;
  }
  const dt = d.last ? Math.min(34, now - d.last) : 16;
  d.last = now;
  d.armed = d.armed || Math.abs(d.y - d.y0) > SLOP;
  const into = !d.sc || !d.armed ? 0 : d.y < d.vtop + EDGE ? -(d.vtop + EDGE - d.y) : d.y > d.vbottom - EDGE ? d.y - d.vbottom + EDGE : 0;
  if (into && d.sc) {
    const k = Math.min(1, Math.abs(into) / EDGE);
    d.acc += Math.sign(into) * MAX_SPEED * k * k * dt;
    const step = Math.trunc(d.acc);
    if (step) {
      d.sc.scrollTop += step;
      d.acc -= step;
    }
  }
  /* la tarjeta, dentro de su contenedor: donde está el dedo, menos por dónde se agarró */
  const at = d.y - d.grab - origin(d.box);
  setY(d.el, at - d.top[d.from]);
  /* la de al lado que se mueve (las fijas no: se pasa por encima), abajo (1) o arriba (-1) */
  const next = (/** @type {number} */ by) => {
    let k = d.order.indexOf(d.from) + by;
    while (k >= 0 && k < d.order.length && d.fixed[d.order[k]])
      k += by;
    return k >= 0 && k < d.order.length ? d.order[k] : -1;
  };
  const mid = (/** @type {number} */ i) => d.slotTop[i] + d.h[i] / 2;
  let moved = false;
  for (let n = d.items.length; n > 0; n--) {
    const down = next(1);
    const up = next(-1);
    const to = down >= 0 && at + d.h[d.from] - HYST > mid(down) ? down : up >= 0 && at + HYST < mid(up) ? up : -1;
    if (to < 0)
      break;
    /* se cambian: las que se mueven, en su orden con estas dos al revés; las fijas, en su sitio */
    const moving = d.order.filter(i => !d.fixed[i]).map(i => i == d.from ? to : i == to ? d.from : i);
    layout(d, d.fixed.map((f, k) => f ? k : /** @type {number} */ (moving.shift())));
    moved = true;
  }
  if (moved)
    buzz(8);
  d.raf = requestAnimationFrame(frame);
};
/** Suelta la tarjeta: se posa en su sitio y, al llegar, las tarjetas se colocan en su orden nuevo y se quitan los
    desplazamientos, en el mismo fotograma (no se ve ningún salto); entonces, si el orden cambió, se llama a su acción.
    `lost`: la lista ya no está (se repintó mientras): se deja todo como estaba, sin acción. @param {boolean} [lost] */
const dropCard = lost => {
  const d = drag;
  drag = null;
  if (!d)
    return;
  cancelAnimationFrame(d.raf);
  document.documentElement.classList.remove('dragging');
  if (d.sc)
    d.sc.style.scrollBehavior = d.sb;
  quietUntil = Date.now() + 450;
  const changed = d.order.some((i, k) => i != k);
  let timer = 0;
  const settle = () => {
    clearTimeout(timer);
    settling = null;
    d.items.forEach(x => {
      x.classList.remove('drag-lifted', 'drag-shift', 'drag-settle');
      setY(x, 0);
    });
    if (lost || !d.el.isConnected)
      return;
    /* en su orden nuevo, de una vez: donde ya se veían */
    let ref = /** @type {ChildNode | null} */ (d.items[0]);
    for (const i of d.order) {
      const x = d.items[i];
      if (x != ref)
        d.box.insertBefore(x, ref);
      ref = /** @type {ChildNode | null} */ (x.nextSibling);
    }
    if (changed && typeof A[d.name] == 'function') {
      const sc = d.sc;
      const keep = sc ? sc.scrollTop : 0;
      A[d.name](d.order.map(i => +(d.items[i].dataset.i || 0)));
      noEntry(d.name);
      /* y la página, donde estaba (si al repintarla se ha vuelto arriba) */
      const now = listOf(d.name)[0];
      const sc2 = sc && sc.isConnected ? sc : now && scroller(now);
      if (sc2 && sc2.scrollTop != keep) {
        const b = sc2.style.scrollBehavior;
        sc2.style.scrollBehavior = 'auto';
        sc2.scrollTop = keep;
        sc2.style.scrollBehavior = b;
      }
    }
  };
  if (lost || still()) {
    settle();
    return;
  }
  /* se posa: se desliza a su sitio y, a la vez, deja de crecer y de llevar sombra */
  d.el.classList.add('drag-settle');
  d.el.classList.remove('drag-lifted');
  setY(d.el, d.slotTop[d.from] - d.top[d.from]);
  settling = settle;
  timer = setTimeout(settle, SLIDE_MS + 20);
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
  noEntry(name);
  /* repintada, el asa de la tarjeta en su sitio nuevo sigue con el foco, para seguir moviéndola */
  requestAnimationFrame(() => {
    const h = listOf(name).find(x => x.dataset.i == String(t));
    const b = h && /** @type {HTMLElement | null} */ (h.querySelector('.drag-handle'));
    if (b)
      b.focus();
  });
};
/** Una pulsación en `t`, en (x, y): sobre el asa, levanta la tarjeta al momento; en el resto, al mantenerla (y, antes, se
    hunde un poco). Mientras otra se posa, nada. @param {EventTarget | null} t @param {number} x @param {number} y */
const startPress = (t, x, y) => {
  cancelPress();
  const it = itemOf(t);
  if (!it || drag || settling || isFixed(it) || isField(t))
    return;
  press = { it, x, y, ly: y, timer: setTimeout(begin, HOLD_MS), sink: setTimeout(() => it.classList.add('drag-pressing'), PRESS_MS) };
  if (t instanceof Element && t.closest('.drag-handle'))
    begin();
};
/* Con una tarjeta levantada, el dedo no desplaza la página. Eso lo hace un touchmove que no es pasivo, y donde hay uno el navegador espera a la app
   cada vez que se empieza a desplazar algo. Por eso va solo en las listas que se pueden ordenar, y no en todo el documento (hasta el 25-12-2026) */
const holdPage = (/** @type {TouchEvent} */ e) => {
  if (drag && e.cancelable)
    e.preventDefault();
};
/* las listas recién pintadas: cada una lo recibe una vez (repetirlo en la misma no hace nada) */
let holdSoon = false;
const holdLists = () => {
  holdSoon = false;
  new Set([...document.querySelectorAll('[data-drag][data-i]')].map(x => x.parentElement)).forEach(box => box && box.addEventListener('touchmove', holdPage, { passive: false }));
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
    if (drag)
      drag.y = t.clientY;
    else if (far(t.clientX, t.clientY))
      cancelPress();
  }, { passive: true });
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
      drag.y = e.clientY;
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
export const dragHandle = what => {
  /* se está pintando una lista: en cuanto esté puesta, holdLists */
  if (!holdSoon) {
    holdSoon = true;
    queueMicrotask(holdLists);
  }
  return html`
    <button type="button" class="drag-handle touch-target" aria-label="${say `Mover ${what}`}" aria-keyshortcuts="ArrowUp ArrowDown">
      ${raw(LINES)}
    </button>`;
};
