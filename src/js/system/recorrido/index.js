/* ═══ system/recorrido ═══
   Versión de pruebas (pedido el 17-12-2026): el recorrido de la app, más largo y detallado, con lo nuevo de la versión de
   pruebas, fluido y con «Omitir» siempre a mano. Lo cuenta su README.md.
   - Sustituye al de system/tour, que le pasa el arranque, «atrás» y «Ver el recorrido» (cuatro parches: ffPruebas,
     tourCheck, A.tourSkip y A.tourReplay). Como aquel: sale una vez por cuenta, cuando la app está libre (en una cuenta nueva, tras la bienvenida con
     sus datos), lo da por visto al contestar (S.tourSeen, en las preferencias de la cuenta) y se vuelve a ver en Ajustes.
   - Seis apartados y sus pasos (pasos.js): cada paso ilumina una parte de la app y la explica, abriendo la pestaña o la página
     que haga falta (Overview, Programas o Ajustes) y cerrándola después.
   - Fluido: la tarjeta y el foco no se rehacen de un paso a otro: el foco se desliza hasta su sitio (y lo sigue si la página se
     desplaza), el texto cambia con un fundido, la página se desplaza suave y la tarjeta pasa arriba o abajo deslizándose. Sin
     animaciones si el usuario las ha quitado (Reducir animaciones) o lo pide su sistema.
   - Siempre se puede salir: «Omitir» arriba de la tarjeta en cada paso, «atrás» del sistema y Escape. Se avanza y retrocede con
     «Siguiente» y «Atrás», deslizando la tarjeta de lado o con las flechas del teclado, y se salta a otro apartado con su marca.
   Define: rcHooks, rc, rcTries, rcRepaint, RC_LERP, RC_PAD, rcReduced, rcSteps, rcRoot, rcSheetHtml, rcStepHtml, rcTargets, rcRect, rcScroller, rcTopSafe, rcBring, rcDock, rcFrame, rcLoop, rcWake, rcFill, rcGo, rcEnd, rcOpen, rcMount, rcFinale, rcCheck, rcKey, rcSwipe  · acciones/registros: 6
*/
import { $ } from '../../core/util.js';
import { A } from '../../core/registry.js';
import { S, saveState, setOverviewMode, setWeightView } from '../../core/state.js';
import { icon } from '../../core/icons.js';
import { appBusy, sheet } from '../../core/ui.js';
import { html } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { signedIn } from '../../cloud/session.js';
import { syncBusy } from '../../cloud/sync.js';
import { welcomeShow } from '../welcome.js';
import { RC_CHAPTERS, RC_PAGES, RC_STEPS } from './pasos.js';
import '../../i18n/en-recorrido.js';
const rcHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** El recorrido abierto: i, el paso (-1, la bienvenida; steps.length, «¡Listo!»); steps, los que valen hoy; again, visto desde
    Ajustes; from, la pestaña de antes; page, la página que ha abierto; cur, dónde está el foco; raf y quiet, el bucle que lo
    mueve; x0 y y0, dónde empezó a deslizarse la tarjeta.
    @type {any} */
let rc = null;
/* intentos de sacarlo al arrancar, esperando a que la app esté libre (uno por segundo) */
let rcTries = 0;
/* si la app se vuelve a pintar debajo (llega una sincronización), el foco sigue a lo que ilumina */
const rcRepaint = typeof MutationObserver != 'undefined' ? new MutationObserver(() => rcWake()) : null;
/* lo que se acerca el foco a su sitio en cada fotograma, y el margen alrededor de lo iluminado */
const RC_LERP = .2;
const RC_PAD = 7;
const rcReduced = () => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
/* los pasos que valen ahora (sin programa, por ejemplo, no hay semana ni Overview) */
const rcSteps = () => RC_STEPS.filter(st => !st.when || st.when());
const rcRoot = () => {
  let r = $('#tour');
  if (!r) {
    r = document.createElement('div');
    r.id = 'tour';
    document.body.appendChild(r);
  }
  return r;
};
/* la bienvenida y «¡Listo!»: una hoja como las de la app, que no se cierra tocando fuera */
const rcSheetHtml = (/** @type {string} */ ic, /** @type {string} */ t, /** @type {any} */ p, /** @type {any} */ extra, /** @type {any} */ buttons) => html`
  <div class="backdrop"></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rch">
    <div class="intro-panel">
      <div class="intro-icon">${icon(ic, 30)}</div>
      <h3 id="rch">${t}</h3>
      <p class="muted">${p}</p>
      ${extra}
      ${buttons}
    </div>
  </div>`;
/* la tarjeta de los pasos y el foco: se pintan una vez y cada paso cambia lo de dentro */
const rcStepHtml = () => html`
  <div class="rc-shield"></div>
  <div class="rc-spot" aria-hidden="true"></div>
  <div class="rc-tip" role="dialog" aria-modal="true" aria-labelledby="rch" aria-describedby="rcp" data-side="bottom">
    <div class="rc-head"><span class="rc-where"></span><button class="rc-skip" data-a="rcSkip">Omitir</button></div>
    <div class="rc-body" aria-live="polite"><b id="rch" class="rc-title"></b><p id="rcp" class="rc-text"></p></div>
    <div class="rc-marks">
      ${RC_CHAPTERS.map((c, k) => html`<button class="rc-mark" data-a="rcChapter" data-i="${k}" aria-label="${c.t}"><i></i></button>`)}
    </div>
    <div class="rc-foot">
      <button class="rc-back" data-a="rcBack">Atrás</button>
      <button class="primary rc-next" data-a="rcNext">Siguiente</button>
    </div>
  </div>`;
/** Lo que ilumina el paso: sus elementos que están en la página y se ven. */
const rcTargets = (/** @type {any} */ st) => {
  const v = st.el && st.el();
  return /** @type {HTMLElement[]} */ ((Array.isArray(v) ? v : [v]).filter(e => e && e.isConnected && e.getClientRects().length));
};
/** El rectángulo que los abarca a todos, con el redondeo del primero; null si no hay ninguno. */
const rcRect = (/** @type {HTMLElement[]} */ els) => {
  if (!els.length)
    return null;
  let l = Infinity;
  let t = Infinity;
  let r = -Infinity;
  let b = -Infinity;
  for (const e of els) {
    const q = e.getBoundingClientRect();
    l = Math.min(l, q.left);
    t = Math.min(t, q.top);
    r = Math.max(r, q.right);
    b = Math.max(b, q.bottom);
  }
  return { x: l, y: t, w: r - l, h: b - t, rad: Math.min(28, parseFloat(getComputedStyle(els[0]).borderTopLeftRadius) || 14) };
};
/** Lo que se desplaza para llevar `e` a la vista: la página de una hoja o, si no, la ventana. */
const rcScroller = (/** @type {HTMLElement} */ e) => {
  for (let p = e.parentElement; p && p != document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o == 'auto' || o == 'scroll') && p.scrollHeight > p.clientHeight + 2)
      return p;
  }
  return null;
};
/* arriba, lo que tapa: la banda del iPhone y lo que se queda pegado al desplazar (el resumen de Nutrición) */
const rcTopSafe = (/** @type {HTMLElement} */ e) => {
  const app = $('#app');
  const sticky = app && app.contains(e) ? [...app.children].reduce((m, c) => {
    const s = getComputedStyle(c);
    return s.position == 'sticky' && !c.contains(e) ? Math.max(m, (parseFloat(s.top) || 0) + c.offsetHeight + 10) : m;
  }, 0) : 0;
  return Math.max(56, sticky);
};
/** Lleva lo iluminado a la vista, por encima de la tarjeta (abajo), desplazando suave lo que haga falta; lo que está fijo (la
    barra de pestañas, el botón +) no se mueve. */
const rcBring = (/** @type {HTMLElement[]} */ els) => {
  const e = els[0];
  const tip = $('#tour .rc-tip');
  if (!e || !tip || e.closest('nav') || getComputedStyle(e).position == 'fixed')
    return;
  const r = rcRect(els);
  const top = rcTopSafe(e);
  const free = innerHeight - tip.offsetHeight - 36;
  /* ya se ve entero encima de la tarjeta: no se toca */
  if (r.y >= top && r.y + r.h <= free)
    return;
  const want = r.h <= free - top ? Math.max(top, Math.min(r.y, free - r.h)) : top;
  const by = r.y - want;
  if (Math.abs(by) < 3)
    return;
  const sc = rcScroller(e);
  (sc || window).scrollBy({ top: by, behavior: rcReduced() ? 'instant' : 'smooth' });
};
/** La tarjeta, abajo o arriba (si lo iluminado queda abajo: la barra, el botón +); al cambiar, se desliza a su sitio. */
const rcDock = (/** @type {HTMLElement} */ tip, /** @type {string} */ side) => {
  if (tip.dataset.side == side)
    return;
  const y0 = tip.getBoundingClientRect().top;
  tip.dataset.side = side;
  if (rcReduced())
    return;
  const y1 = tip.getBoundingClientRect().top;
  tip.style.transition = 'none';
  tip.style.transform = `translateY(${y0 - y1}px)`;
  tip.getBoundingClientRect();
  tip.style.transition = '';
  tip.style.transform = '';
};
/** Un fotograma: el foco se acerca a lo iluminado (de golpe sin animaciones) y la tarjeta se pone donde no lo tape. Dice si
    aún se mueve. */
const rcFrame = () => {
  const spot = $('#tour .rc-spot');
  const tip = $('#tour .rc-tip');
  if (!rc || !spot || !tip || rc.i < 0 || rc.i >= rc.steps.length)
    return false;
  const r = rcRect(rcTargets(rc.steps[rc.i]));
  /* sin nada que iluminar, el foco se cierra en el centro y todo queda oscuro */
  const goal = r ? { x: r.x - RC_PAD, y: r.y - RC_PAD, w: r.w + 2 * RC_PAD, h: r.h + 2 * RC_PAD, rad: r.rad + RC_PAD } : { x: innerWidth / 2, y: innerHeight / 2, w: 0, h: 0, rad: 0 };
  const k = rcReduced() || !rc.cur ? 1 : RC_LERP;
  const c = rc.cur || goal;
  let left = 0;
  /** @type {any} */
  const n = {};
  for (const key of ['x', 'y', 'w', 'h', 'rad']) {
    n[key] = c[key] + (goal[key] - c[key]) * k;
    if (Math.abs(goal[key] - n[key]) < .4)
      n[key] = goal[key];
    left = Math.max(left, Math.abs(goal[key] - n[key]));
  }
  rc.cur = n;
  spot.style.transform = `translate(${n.x}px,${n.y}px)`;
  spot.style.width = n.w + 'px';
  spot.style.height = n.h + 'px';
  spot.style.borderRadius = n.rad + 'px';
  spot.classList.toggle('rc-none', !r);
  rcDock(tip, r && r.y + r.h / 2 > innerHeight * .58 ? 'top' : 'bottom');
  return left > 0;
};
/* el bucle que mueve el foco: corre mientras algo se mueve (el foco, la página) y se para tras unos fotogramas quietos */
const rcLoop = () => {
  if (!rc || rc.raf)
    return;
  const tick = () => {
    if (!rc)
      return;
    rc.raf = 0;
    rc.quiet = rcFrame() ? 0 : rc.quiet + 1;
    if (rc.quiet < 24)
      rc.raf = requestAnimationFrame(tick);
  };
  rc.raf = requestAnimationFrame(tick);
};
/* al desplazar la página (también la de una hoja), girar el móvil o cambiar su tamaño, el foco la sigue */
const rcWake = () => {
  if (rc) {
    rc.quiet = 0;
    rcLoop();
  }
};
/** Pone el texto del paso: dónde está («Nutrición · 3 de 6»), su título y su explicación, las marcas de los apartados y los
    botones («Atrás» no sale en el primero; en el último, «Terminar»). */
const rcFill = () => {
  const tip = $('#tour .rc-tip');
  const st = rc.steps[rc.i];
  const mine = rc.steps.filter((/** @type {any} */ x) => x.ch == st.ch);
  const k = mine.indexOf(st) + 1;
  tip.querySelector('.rc-where').textContent = say `${RC_CHAPTERS[st.ch].t} · ${k} de ${mine.length}`;
  tip.querySelector('.rc-title').textContent = tr(st.t);
  tip.querySelector('.rc-text').textContent = tr(typeof st.p == 'function' ? st.p() : st.p);
  tip.querySelectorAll('.rc-mark').forEach((/** @type {HTMLElement} */ m, /** @type {number} */ c) => {
    const has = rc.steps.some((/** @type {any} */ x) => x.ch == c);
    m.hidden = !has;
    m.classList.toggle('done', c < st.ch);
    m.classList.toggle('on', c == st.ch);
    m.style.setProperty('--f', c == st.ch ? Math.round(100 * k / mine.length) + '%' : c < st.ch ? '100%' : '0%');
    m.setAttribute('aria-label', say `Ir a ${RC_CHAPTERS[c].t}`);
    if (c == st.ch)
      m.setAttribute('aria-current', 'step');
    else
      m.removeAttribute('aria-current');
  });
  /** @type {HTMLElement} */ (tip.querySelector('.rc-back')).hidden = rc.i == 0;
  tip.querySelector('.rc-next').textContent = rc.i == rc.steps.length - 1 ? tr('Terminar') : tr('Siguiente');
};
/** Va al paso i: cierra la página del anterior si este no la usa, abre su pestaña o su página, cambia el texto con un fundido
    y lleva lo iluminado a la vista. Con i fuera de los pasos, «¡Listo!». */
const rcGo = (/** @type {number} */ i) => {
  if (!rc)
    return;
  if (i < 0)
    i = 0;
  if (i >= rc.steps.length) {
    rcFinale();
    return;
  }
  const back = i < rc.i;
  rc.i = i;
  const st = rc.steps[i];
  const tip = $('#tour .rc-tip');
  const body = tip.querySelector('.rc-body');
  const swap = () => {
    if (!rc || rc.i != i)
      return;
    if (rc.page && rc.page != st.page) {
      RC_PAGES[rc.page].close();
      rc.page = null;
    }
    if (st.tab >= 0 && S.tab != st.tab) {
      A.selectTab(st.tab);
      scrollTo({ top: 0, behavior: 'instant' });
    }
    if (st.page && rc.page != st.page) {
      RC_PAGES[st.page].open();
      rc.page = st.page;
    }
    $('nav').classList.toggle('tour-live', !!st.live);
    rcFill();
    body.classList.remove('rc-out', 'rc-left', 'rc-right');
    /* lo iluminado puede tardar un poco o estar moviéndose (la página que se abre deslizándose): se lleva a la vista cuando
       está y quieto */
    let tries = 0;
    let last = '';
    const bring = () => {
      if (!rc || rc.i != i)
        return;
      const els = rcTargets(st);
      const r = rcRect(els);
      const now = r ? [r.x, r.y, r.w, r.h].map(Math.round).join() : '';
      if ((!r || now != last) && ++tries < 45) {
        last = now;
        rcWake();
        requestAnimationFrame(bring);
        return;
      }
      rcBring(els);
      rcWake();
    };
    requestAnimationFrame(bring);
    /** @type {HTMLElement} */ (tip.querySelector('.rc-next')).focus({ preventScroll: true });
  };
  if (rcReduced() || !body.textContent.trim()) {
    swap();
    return;
  }
  body.classList.add('rc-out', back ? 'rc-right' : 'rc-left');
  setTimeout(swap, 150);
};
/** Cierra el recorrido (cerrando la página que haya abierto) y vuelve a la pestaña tab (-1: la que esté). */
const rcEnd = (/** @type {number} */ tab) => {
  if (!rc)
    return;
  if (rc.page)
    RC_PAGES[rc.page].close();
  cancelAnimationFrame(rc.raf);
  rc = null;
  window.removeEventListener('scroll', rcWake, true);
  window.removeEventListener('resize', rcWake);
  window.removeEventListener('keydown', rcKey);
  if (rcRepaint)
    rcRepaint.disconnect();
  $('nav').classList.remove('tour-live');
  const r = $('#tour');
  if (r) {
    r.id = '';
    if (rcReduced())
      r.remove();
    else {
      r.classList.add('rc-leave');
      setTimeout(() => r.remove(), 220);
    }
  }
  if (tab >= 0 && S.tab != tab)
    A.selectTab(tab);
};
/** Abre el recorrido: en la bienvenida (i = -1) o en el primer paso; again, si se ve desde Ajustes. */
const rcOpen = (/** @type {number} */ i, /** @type {number} */ again) => {
  rc = { i: -1, steps: rcSteps(), again, from: S.tab, page: null, cur: null, raf: 0, quiet: 0, x0: 0, y0: 0 };
  window.addEventListener('scroll', rcWake, { capture: true, passive: true });
  window.addEventListener('resize', rcWake);
  window.addEventListener('keydown', rcKey);
  if (rcRepaint && $('#app'))
    rcRepaint.observe($('#app'), { childList: true });
  const r = rcRoot();
  if (i < 0) {
    r.className = 'trs';
    const mins = Math.max(1, Math.round(rc.steps.length * 7 / 60));
    r.innerHTML = rcSheetHtml('tour', 'Te damos la bienvenida a StrataFit', html`
      ¿Te enseñamos la app? Son ${rc.steps.length} pasos en seis apartados, unos ${mins} minutos. Puedes omitirlo cuando quieras.
    `, html`<div class="rc-chips">${RC_CHAPTERS.map(c => html`<span>${icon(c.ic, 16)}${c.t}</span>`)}</div>`, html`
      <button class="primary" data-a="rcStart">Empezar el recorrido</button>
      <button data-a="rcSkip">Omitir</button>`);
    /** @type {HTMLElement} */ (r.querySelector('button.primary')).focus({ preventScroll: true });
    return;
  }
  rcMount();
  rcGo(i);
};
/* pinta la tarjeta de los pasos y el foco, que empieza en toda la pantalla y se cierra sobre lo primero que explica */
const rcMount = () => {
  const r = rcRoot();
  r.className = '';
  /* el botón + de Nutrición (nutrition/v5/fab) se queda debajo, para su paso */
  r.dataset.fab = '1';
  r.innerHTML = rcStepHtml();
  const tip = $('#tour .rc-tip');
  tip.addEventListener('pointerdown', rcSwipe);
  tip.addEventListener('pointerup', rcSwipe);
  rc.cur = { x: 0, y: 0, w: innerWidth, h: innerHeight, rad: 0 };
};
/* «¡Listo!»: con lo que se ha visto, y de vuelta a Workout (o a Programas, sin programa todavía) */
const rcFinale = () => {
  if (rc.page) {
    RC_PAGES[rc.page].close();
    rc.page = null;
  }
  $('nav').classList.remove('tour-live');
  rc.i = rc.steps.length;
  const r = rcRoot();
  r.className = 'trs';
  delete r.dataset.fab;
  r.innerHTML = rcSheetHtml('chk', '¡Listo!', rc.again ? 'Ya conoces StrataFit. Puedes volver a ver el recorrido cuando quieras, en Ajustes.' : 'Ya conoces StrataFit. Este recorrido no vuelve a salir; si quieres verlo otra vez, está en Ajustes.', '', S.noProgram ? html`<button class="primary" data-a="rcDone">Seleccionar programa</button>` : html`<button class="primary" data-a="rcDone">Empezar a entrenar</button>`);
  /** @type {HTMLElement} */ (r.querySelector('button.primary')).focus({ preventScroll: true });
};
/** Al arrancar (system/tour, tourCheck): si esta cuenta aún no lo ha visto, en cuanto la app está libre; en una cuenta nueva,
    antes, la bienvenida con sus datos (system/welcome), y después, directamente el primer paso. */
const rcCheck = () => {
  if (rc || S.tourSeen && !S.welcomePending || !signedIn())
    return;
  /* la app, ocupada (otra ventana, el entreno, el inicio de sesión…) o con la primera sincronización por hacer */
  if (appBusy() || syncBusy()) {
    if (++rcTries < 120)
      setTimeout(rcCheck, 1000);
    return;
  }
  setWeightView(0);
  setOverviewMode(0);
  if (S.welcomePending) {
    if (S.tab)
      A.selectTab(0);
    welcomeShow(() => {
      if (S.tourSeen)
        return;
      S.tourSeen = 1;
      saveState();
      rcOpen(0, 0);
    });
    return;
  }
  rcOpen(-1, 0);
};
/* el teclado: Escape omite, las flechas avanzan y retroceden */
const rcKey = (/** @type {KeyboardEvent} */ e) => {
  if (!rc || e.defaultPrevented)
    return;
  if (e.key == 'Escape') {
    e.preventDefault();
    A.rcSkip();
  }
  else if (rc.i >= 0 && rc.i < rc.steps.length && (e.key == 'ArrowRight' || e.key == 'ArrowLeft')) {
    e.preventDefault();
    rcGo(rc.i + (e.key == 'ArrowRight' ? 1 : -1));
  }
};
/* deslizar la tarjeta de lado: a la izquierda, el siguiente; a la derecha, el anterior (no si se empieza en un botón) */
const rcSwipe = (/** @type {PointerEvent} */ e) => {
  if (!rc)
    return;
  if (e.type == 'pointerdown') {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    rc.x0 = b ? NaN : e.clientX;
    rc.y0 = e.clientY;
    return;
  }
  const dx = e.clientX - rc.x0;
  const dy = e.clientY - rc.y0;
  if (Math.abs(dx) > 56 && Math.abs(dx) > 1.5 * Math.abs(dy))
    rcGo(rc.i + (dx < 0 ? 1 : -1));
};
/* — lo que le pasa system/tour (parches de pruebas/parches/12-recorrido.json) — */
rcHooks.tourCheck = rcCheck;
rcHooks.tourSkip = () => A.rcSkip();
/* Ajustes → Ver el recorrido: directo al primer paso */
rcHooks.tourReplay = () => {
  sheet();
  setWeightView(0);
  setOverviewMode(0);
  rcOpen(0, 1);
};
/* — manejadores de esta función (registros A / C / U) — */
/* «Empezar el recorrido» (contestar lo da por visto) */
A.rcStart = () => {
  if (!rc)
    return;
  S.tourSeen = 1;
  saveState();
  rcMount();
  rcGo(0);
};
A.rcNext = () => rc && rcGo(rc.i + 1);
A.rcBack = () => rc && rcGo(rc.i - 1);
/* la marca de un apartado: a su primer paso */
A.rcChapter = (/** @type {number} */ c) => {
  if (!rc)
    return;
  const i = rc.steps.findIndex((/** @type {any} */ x) => x.ch == c);
  if (i >= 0)
    rcGo(i);
};
/* «Omitir» (también «atrás» del sistema y Escape): se da por visto y se vuelve a donde se estaba */
A.rcSkip = () => {
  if (!rc)
    return;
  if (!rc.again) {
    S.tourSeen = 1;
    saveState();
  }
  rcEnd(rc.i < rc.steps.length ? rc.from : -1);
};
/* «Empezar a entrenar» o, sin programa todavía, «Seleccionar programa» */
A.rcDone = () => {
  rcEnd(0);
  if (S.noProgram)
    A.openPrograms();
};
