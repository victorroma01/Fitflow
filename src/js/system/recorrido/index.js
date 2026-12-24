/* ═══ system/recorrido ═══
   Versión de pruebas (pedido el 17-12-2026): el recorrido de la app, más largo y detallado, con lo nuevo de la versión de
   pruebas, fluido y con «Omitir» siempre a mano. Lo cuenta su README.md.
   - Sustituye al de system/tour, que le pasa el arranque, «atrás» y «Ver el recorrido» (cuatro parches: ffPruebas,
     tourCheck, A.tourSkip y A.tourReplay). Como aquel: sale una vez por cuenta, cuando la app está libre (en una cuenta nueva, tras la bienvenida con
     sus datos), lo da por visto al contestar (S.tourSeen, en las preferencias de la cuenta) y se vuelve a ver en Ajustes.
   - Seis apartados y sus pasos (pasos.js): cada paso ilumina una parte de la app y la explica, abriendo la pestaña o la página
     que haga falta (Overview, Programas o Ajustes) y cerrándola después.
   - Fluido (22-12-2026): en cada paso, la pantalla, el texto, la página y el foco cambian a la vez y en el mismo tiempo (RC_MOVE).
     Nada más tocar se pone la pantalla nueva (con un fundido: core/pantallas) y se mide dónde quedará lo que explica, y el foco
     va derecho allí mientras la página se desplaza a la par. El tiempo es siempre el mismo, también si el móvil va a 30
     fotogramas por segundo (modo de bajo consumo). Sin animaciones si el usuario las ha quitado (Reducir animaciones) o lo pide
     su sistema.
   - Siempre se puede salir: «Omitir» arriba de la tarjeta en cada paso, «atrás» del sistema y Escape. Se avanza y retrocede con
     «Siguiente» y «Atrás», deslizando la tarjeta de lado o con las flechas del teclado, y se salta a otro apartado con su marca.
   Define: rcHooks, rc, rcTries, rcRepaint, RC_MOVE, RC_OPEN, RC_PAD, RC_EASE, rcReduced, rcSteps, rcRoot, rcSheetHtml, rcStepHtml, rcTargets, rcRect, rcScroller, rcScrollY, rcScrollTo, rcTopSafe, rcGoal, rcDraw, rcPlace, rcTick, rcMove, rcWake, rcScrolled, rcResized, rcSide, rcWords, rcFill, rcSeek, rcScreen, rcGo, rcEnd, rcOpen, rcAhead, rcMount, rcFinale, rcCheck, rcKey, rcSwipe  · acciones/registros: 6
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
import { PROGRAM_NAMES } from '../../data/library.js';
import { programCoverStyle } from '../../workout/images.js';
import { RC_CHAPTERS, RC_PAGES, RC_STEPS } from './pasos.js';
import '../../i18n/en-recorrido.js';
const rcHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** El recorrido abierto: i, el paso (-1, la bienvenida; steps.length, «¡Listo!»); steps, los que valen hoy; again, visto desde
    Ajustes; from, la pestaña de antes; page, la página que ha abierto; cur, dónde está el foco; go, el movimiento en curso (de
    dónde a dónde, y el desplazamiento de la página que va con él); raf, su fotograma; fixes, las veces que se ha recolocado en
    este paso; hush, hasta cuándo no se miran los desplazamientos, que son suyos; W y H, el tamaño de la capa oscura; x0 y y0, dónde
    empezó a deslizarse la tarjeta.
    @type {any} */
let rc = null;
/* intentos de sacarlo al arrancar, esperando a que la app esté libre (uno por segundo) */
let rcTries = 0;
/* si la app se vuelve a pintar debajo (llega una sincronización), el foco sigue a lo que ilumina */
const rcRepaint = typeof MutationObserver != 'undefined' ? new MutationObserver(() => rcWake()) : null;
/* lo que tarda en cambiarse de paso (ms); en abrirse, con el foco cerrándose desde toda la pantalla; y el margen alrededor de lo
   iluminado */
const RC_MOVE = 380;
const RC_OPEN = 560;
const RC_PAD = 7;
/* la curva de lo que cambia con el foco (la tarjeta y su texto) */
const RC_EASE = 'cubic-bezier(.32,.72,0,1)';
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
  <div class="rc-dim" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="rc-spot" aria-hidden="true"></div>
  <div class="rc-tip" role="dialog" aria-modal="true" aria-labelledby="rch" aria-describedby="rcp" data-side="bottom">
    <div class="rc-head"><span class="rc-where"></span><button class="rc-skip" data-a="rcSkip">Omitir</button></div>
    <div class="rc-body">
      <div class="rc-words" aria-live="polite"><b id="rch" class="rc-title"></b><p id="rcp" class="rc-text"></p></div>
    </div>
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
/* dónde está esa página (null, la ventana) y llevarla a otro sitio, de golpe */
const rcScrollY = (/** @type {HTMLElement | null} */ sc) => sc ? sc.scrollTop : scrollY;
const rcScrollTo = (/** @type {HTMLElement | null} */ sc, /** @type {number} */ y) => (sc || window).scrollTo({ top: y, behavior: 'instant' });
/* arriba, lo que tapa: la banda del iPhone y lo que se queda pegado al desplazar (el resumen de Nutrición) */
const rcTopSafe = (/** @type {HTMLElement} */ e) => {
  const app = $('#app');
  const sticky = app && app.contains(e) ? [...app.children].reduce((m, c) => {
    const s = getComputedStyle(c);
    return s.position == 'sticky' && !c.contains(e) ? Math.max(m, (parseFloat(s.top) || 0) + /** @type {HTMLElement} */ (c).offsetHeight + 10) : m;
  }, 0) : 0;
  return Math.max(56, sticky);
};
/** Dónde tiene que quedar el foco en el paso de ahora: sobre lo que ilumina, con la página desplazada (de y0 a y1) lo justo para
    que se vea entero por encima de la tarjeta; lo que está fijo (la barra de pestañas, el botón +) no se mueve. Para saberlo, la
    página se lleva allí, se mide y se devuelve, todo antes de que se pinte nada. side, dónde va la tarjeta: arriba si lo
    iluminado queda abajo. Sin nada que iluminar (none), el foco se cierra en el centro y todo queda oscuro. */
const rcGoal = () => {
  const els = rcTargets(rc.steps[rc.i]);
  let r = rcRect(els);
  if (!r)
    return { to: { x: innerWidth / 2, y: innerHeight / 2, w: 0, h: 0 }, rad: 0, none: true, side: 'bottom', sc: null, y0: 0, y1: 0 };
  const e = els[0];
  const sc = rcScroller(e);
  const y0 = rcScrollY(sc);
  let y1 = y0;
  if (!e.closest('nav') && getComputedStyle(e).position != 'fixed') {
    const top = rcTopSafe(e);
    const free = innerHeight - $('#tour .rc-tip').offsetHeight - 36;
    const want = r.y >= top && r.y + r.h <= free ? r.y : r.h <= free - top ? Math.max(top, Math.min(r.y, free - r.h)) : top;
    if (Math.abs(r.y - want) >= 3) {
      rc.hush = performance.now() + 100;
      /* lo que se queda pegado arriba (el resumen de Nutrición) solo se despega con la página arriba del todo */
      rcScrollTo(sc, getComputedStyle(e).position == 'sticky' ? 0 : y0 + r.y - want);
      y1 = rcScrollY(sc);
      r = rcRect(els);
      rcScrollTo(sc, y0);
    }
  }
  const to = { x: r.x - RC_PAD, y: r.y - RC_PAD, w: r.w + 2 * RC_PAD, h: r.h + 2 * RC_PAD };
  return { to, rad: Math.min(r.rad + RC_PAD, to.w / 2, to.h / 2), none: false, side: r.y + r.h / 2 > innerHeight * .58 ? 'top' : 'bottom', sc, y0, y1 };
};
/** Pone el foco en `n` y, alrededor, las cuatro partes de la capa oscura (arriba, abajo, a la izquierda y a la derecha): solo se
    mueven, no se vuelven a pintar. En píxeles enteros de la pantalla, para que no se vea la junta entre ellas. */
const rcDraw = (/** @type {{ x: number, y: number, w: number, h: number }} */ n) => {
  rc.cur = n;
  const d = devicePixelRatio || 1;
  const px = (/** @type {number} */ v) => Math.round(v * d) / d;
  const [x0, y0, x1, y1] = [px(n.x), px(n.y), px(n.x + n.w), px(n.y + n.h)];
  const spot = /** @type {HTMLElement} */ ($('#tour .rc-spot'));
  const [a, b, l, r] = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('#tour .rc-dim i')]);
  const tall = (y1 - y0) / rc.H;
  a.style.transform = `translate(0,${y0 - rc.H}px)`;
  b.style.transform = `translate(0,${y1}px)`;
  l.style.transform = `translate(${x0 - rc.W}px,${y0}px) scaleY(${tall})`;
  r.style.transform = `translate(${x1}px,${y0}px) scaleY(${tall})`;
  spot.style.transform = `translate(${x0}px,${y0}px)`;
  spot.style.width = x1 - x0 + 'px';
  spot.style.height = y1 - y0 + 'px';
};
/* el movimiento en curso, en su punto k (de 0 a 1): el foco y la página, a la vez */
const rcPlace = (/** @type {number} */ k) => {
  const { at, to, sc, y0, y1 } = rc.go;
  if (y1 != y0) {
    rc.hush = performance.now() + 100;
    rcScrollTo(sc, y0 + (y1 - y0) * k);
  }
  rcDraw({ x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k, w: at.w + (to.w - at.w) * k, h: at.h + (to.h - at.h) * k });
};
/* un fotograma: dónde toca estar por el tiempo que ha pasado (y no por los fotogramas que haya habido), frenando al final */
const rcTick = (/** @type {number} */ now) => {
  if (!rc || !rc.go)
    return;
  rc.go.t0 = rc.go.t0 || now - 8;
  const x = Math.min(1, (now - rc.go.t0) / rc.go.ms);
  rcPlace(1 - (1 - x) ** 3);
  if (x < 1) {
    rc.raf = requestAnimationFrame(rcTick);
    return;
  }
  rc.go = null;
  rcWake();
};
/** Lleva el foco (y la página) a lo que ilumina el paso, en `ms`; la tarjeta, al lado que le toca. was, la tarjeta de antes de
    cambiar el texto, si se cambia ahora; back, si se va hacia atrás.
    @param {number} ms @param {HTMLElement | null} [was] @param {boolean} [back] */
const rcMove = (ms, was, back) => {
  cancelAnimationFrame(rc.raf);
  const goal = rcGoal();
  const spot = /** @type {HTMLElement} */ ($('#tour .rc-spot'));
  spot.classList.toggle('rc-none', goal.none);
  spot.style.setProperty('--r', goal.rad + 'px');
  if (!rcSide(goal.side, was || null) && was)
    rcWords(was, !!back);
  rc.go = { ...goal, at: rc.cur, ms, t0: 0 };
  if (rcReduced() || !ms) {
    rcPlace(1);
    rc.go = null;
  }
  else
    rc.raf = requestAnimationFrame(rcTick);
};
/* si lo iluminado se ha movido (se gira el móvil, la app se repinta debajo o llega una foto), el foco lo sigue */
const rcWake = () => {
  if (!rc || rc.go || rc.i < 0 || rc.i >= rc.steps.length || rc.fixes >= 8)
    return;
  const { to } = rcGoal();
  if (Math.max(...['x', 'y', 'w', 'h'].map(k => Math.abs(to[k] - rc.cur[k]))) < 1)
    return;
  rc.fixes++;
  rcMove(RC_MOVE / 2);
};
/* la página (o la de una hoja) se ha desplazado, y no por el recorrido */
const rcScrolled = () => {
  if (rc && performance.now() > rc.hush)
    rcWake();
};
/* el tamaño de la capa oscura, al abrirse y si cambia el de la ventana: sus cuatro partes se colocan con él */
const rcResized = () => {
  const dim = $('#tour .rc-dim');
  if (!rc || !dim)
    return;
  rc.W = dim.clientWidth;
  rc.H = dim.clientHeight;
  rcDraw(rc.cur || { x: 0, y: 0, w: rc.W, h: rc.H });
  rcWake();
};
/** La tarjeta, arriba o abajo. Al cambiar de lado no cruza la pantalla: se apaga donde estaba (was, con el texto de antes) y sale en
    su sitio nuevo. Dice si ha cambiado. @param {string} side @param {HTMLElement | null} was */
const rcSide = (side, was) => {
  const tip = $('#tour .rc-tip');
  if (tip.dataset.side == side)
    return false;
  const old = was || tip.cloneNode(true);
  tip.dataset.side = side;
  if (!rcReduced()) {
    old.querySelectorAll('[id]').forEach((/** @type {Element} */ e) => e.removeAttribute('id'));
    old.classList.add('rc-past');
    old.inert = true;
    old.setAttribute('aria-hidden', 'true');
    tip.after(old);
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
    tip.animate([{ opacity: 0, transform: `translateY(${side == 'top' ? -18 : 18}px)` }, { opacity: 1, transform: 'none' }], { duration: RC_MOVE - 80, delay: 80, easing: RC_EASE, fill: 'backwards' });
  }
  return true;
};
/** El texto de antes (el de was) se apaga mientras sale el nuevo, los dos un poco hacia donde se va; y la tarjeta crece o mengua
    lo que cambie, sin saltos. @param {HTMLElement} was @param {boolean} back */
const rcWords = (was, back) => {
  const body = $('#tour .rc-body');
  const now = body.querySelector('.rc-words');
  const old = /** @type {HTMLElement} */ (was.querySelector('.rc-words'));
  body.querySelectorAll('.rc-past').forEach((/** @type {Element} */ e) => e.remove());
  old.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  old.classList.add('rc-past');
  old.removeAttribute('aria-live');
  old.setAttribute('aria-hidden', 'true');
  body.append(old);
  const h0 = old.offsetHeight;
  const h1 = now.offsetHeight;
  const x = back ? 14 : -14;
  old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${x}px)` }], { duration: 110, easing: 'ease-in', fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
  now.animate([{ opacity: 0, transform: `translateX(${-x}px)` }, { opacity: 1, transform: 'none' }], { duration: RC_MOVE - 100, delay: 70, easing: RC_EASE, fill: 'backwards' });
  if (h0 != h1)
    body.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: RC_MOVE - 100, easing: RC_EASE });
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
    m.style.setProperty('--f', String(c == st.ch ? k / mine.length : +(c < st.ch)));
    m.setAttribute('aria-label', say `Ir a ${RC_CHAPTERS[c].t}`);
    if (c == st.ch)
      m.setAttribute('aria-current', 'step');
    else
      m.removeAttribute('aria-current');
  });
  /** @type {HTMLElement} */ (tip.querySelector('.rc-back')).hidden = rc.i == 0;
  tip.querySelector('.rc-next').textContent = rc.i == rc.steps.length - 1 ? tr('Terminar') : tr('Siguiente');
};
/* lleva el foco a lo que explica el paso i; si aún no está (la app lo pone un momento después), en cuanto esté */
const rcSeek = (/** @type {number} */ i, /** @type {number} */ ms, /** @type {number} */ tries) => {
  if (!rc || rc.i != i)
    return;
  if (tries && !rcTargets(rc.steps[i]).length)
    requestAnimationFrame(() => rcSeek(i, ms, tries - 1));
  else
    rcMove(ms);
};
/* la pantalla del paso: cierra la página del anterior si este no la usa y abre su pestaña o la suya */
const rcScreen = (/** @type {any} */ st) => {
  if (rc.page && rc.page != st.page) {
    RC_PAGES[rc.page].close();
    rc.page = null;
  }
  if (st.tab >= 0 && S.tab != st.tab) {
    A.selectTab(st.tab);
    rcScrollTo(null, 0);
  }
  if (st.page && rc.page != st.page) {
    RC_PAGES[st.page].open();
    rc.page = st.page;
  }
  $('nav').classList.toggle('tour-live', !!st.live);
};
/** Va al paso i: pone su pantalla y su texto y, a la vez, lleva allí el foco. Con i fuera de los pasos, «¡Listo!». */
const rcGo = (/** @type {number} */ i) => {
  if (!rc)
    return;
  if (i < 0)
    i = 0;
  if (i >= rc.steps.length) {
    rcFinale();
    return;
  }
  const first = rc.i < 0;
  const back = i < rc.i;
  const tip = $('#tour .rc-tip');
  /* la tarjeta con el texto de antes, para el fundido */
  const was = first || rcReduced() ? null : tip.cloneNode(true);
  rc.i = i;
  rc.fixes = 0;
  const st = rc.steps[i];
  rcScreen(st);
  rcFill();
  const ms = first ? RC_OPEN : RC_MOVE;
  if (rcTargets(st).length)
    rcMove(ms, was, back);
  else {
    if (was)
      rcWords(was, back);
    rcSeek(i, ms, 45);
  }
  /** @type {HTMLElement} */ (tip.querySelector('.rc-next')).focus({ preventScroll: true });
};
/** Cierra el recorrido (cerrando la página que haya abierto) y vuelve a la pestaña tab (-1: la que esté). */
const rcEnd = (/** @type {number} */ tab) => {
  if (!rc)
    return;
  if (rc.page)
    RC_PAGES[rc.page].close();
  cancelAnimationFrame(rc.raf);
  rc = null;
  window.removeEventListener('scroll', rcScrolled, true);
  window.removeEventListener('resize', rcResized);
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
  rc = { i: -1, steps: rcSteps(), again, from: S.tab, page: null, cur: null, go: null, raf: 0, fixes: 0, hush: 0, W: 0, H: 0, x0: 0, y0: 0 };
  window.addEventListener('scroll', rcScrolled, { capture: true, passive: true });
  window.addEventListener('resize', rcResized);
  window.addEventListener('keydown', rcKey);
  if (rcRepaint && $('#app'))
    rcRepaint.observe($('#app'), { childList: true });
  const r = rcRoot();
  if (i < 0) {
    r.className = 'trs';
    const mins = Math.max(1, Math.round(rc.steps.length * 7 / 60));
    r.innerHTML = rcSheetHtml('tour', 'Te damos la bienvenida a STRATAFIT Training & Nutrition', html`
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
/* las fotos de Programas, que se ven a mitad del recorrido, se piden al empezarlo: así ya están */
const rcAhead = () => PROGRAM_NAMES.forEach((/** @type {string} */ n, /** @type {number} */ i) => {
  const m = /url\(["']?([^"')]+)/.exec(programCoverStyle(i));
  if (m && !m[1].startsWith('data:'))
    new Image().src = m[1];
});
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
  rcResized();
  setTimeout(rcAhead, 1200);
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
  r.innerHTML = rcSheetHtml('chk', '¡Listo!', rc.again ? 'Ya conoces STRATAFIT Training & Nutrition. Puedes volver a ver el recorrido cuando quieras, en Ajustes.' : 'Ya conoces STRATAFIT Training & Nutrition. Este recorrido no vuelve a salir; si quieres verlo otra vez, está en Ajustes.', '', S.noProgram ? html`<button class="primary" data-a="rcDone">Seleccionar programa</button>` : html`<button class="primary" data-a="rcDone">Empezar a entrenar</button>`);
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
