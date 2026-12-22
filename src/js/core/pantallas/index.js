/* ═══ core/pantallas ═══
   Solo en la versión de pruebas (pruebas/pantallas.js; README.md), pedido por el propietario el 22-12-2026: pasar de una pantalla
   a otra, con fluidez. Antes, casi todo cambiaba de golpe: las pestañas, Overview y volver o cerrar cualquier página.
   - Las pestañas se funden, un poco hacia el lado de la que se toca, y cada una se queda donde se dejó.
   - Overview y Evolución del peso, las páginas y sus subpáginas entran por la derecha y, al volver, se van por donde vinieron,
     con la pantalla de debajo ya puesta. Las ventanas de abajo bajan al cerrarse. Empezar y acabar un entreno, un fundido.
   - El menú ☰ se queda debajo de la página que abre hasta que ella llega, y un aviso contestado se apaga en lugar de desaparecer.
   - Lo que se mueve son capas ya pintadas (transform y opacity): no se vuelve a colocar ni a pintar nada en cada fotograma, y
     sin desenfoques mientras tanto.
   La pantalla nueva está puesta en el acto, como siempre (nada espera a la animación): lo que se mueve por encima o por debajo es la
   que se va, en una capa que no se puede tocar y que se quita al acabar. Con otro toque a medias, el cambio en curso acaba al momento.
   En una pantalla más ancha que la app, que va en el centro (un iPad, un ordenador, el móvil tumbado), se funden en lugar de deslizarse.
   Sin animaciones, si se han quitado (Reducir animaciones) o lo pide el sistema: todo como antes.
   Lo llaman los parches (pruebas/parches/15-pantallas.json) de core/render (paintScreen), core/ui (sheetWill, pageOpen, pageWill,
   pageIn, pageBack, pageStep) y core/swipe (settle, byFinger). El menú y los avisos, sin parches: aquí se amplían A.menuItem y
   A.dialogAnswer, que son de core/ui.
   Define: ptHooks, ptRoot, PT_EASE, PT_PAGE, PT_BACK, PT_TAB, PT_FADE, PT_MENU, PT_ASK, RIGHT, LEFT, HERE, ptNow, ptFinger, ptTour, ptWide, ptStill, ptSettle, ptRun, ptLayer, listRows, rowSizes, keepRows, screenLayer, pageLayer, ptTab, ptHow, seenAt, barAt, scrollNow, pinFixed, screenMoves, pageBtns, ptWas, pageRows, hasStep, ptSlideIn, ptSlideOut, ptCopy, ptWrap
*/
import { $ } from '../util.js';
import { A } from '../registry.js';
import { applyStyles } from '../dynstyle.js';
import { showPageBelow } from '../ui.js';
import { tabbarCopy } from '../tabbar.js';
const ptHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
const ptRoot = document.documentElement;
/* la curva (la de las páginas del iPhone: arranca sin tirón y frena despacio) y lo que dura cada cambio (ms): entrar en una página,
   volver, cambiar de pestaña y un fundido */
const PT_EASE = 'cubic-bezier(.32,.72,0,1)';
const PT_PAGE = 380;
const PT_BACK = 340;
const PT_TAB = 260;
const PT_FADE = 200;
/* lo que tarda en cerrarse el menú ☰ (como con su ✕: core/ui, A.closeMenu) y en apagarse un aviso */
const PT_MENU = 240;
const PT_ASK = 160;
/* los sitios de una página que se desliza: fuera, a la derecha; la de debajo, un poco a la izquierda; y en su sitio */
const RIGHT = { transform: 'translateX(100vw)' };
const LEFT = { transform: 'translateX(-24vw)' };
const HERE = { transform: 'none' };
/** El cambio en curso: end() lo acaba ya; fresh, hasta que se pinta su primer fotograma; whole, si lo que se va tapa la pantalla;
    after, lo que además hay que hacer al acabar.
    @type {{ end: () => void, fresh: boolean, whole: boolean, after: (() => void)[] } | null} */
let ptNow = null;
/* mientras corre lo que hace un gesto al soltarlo: la página ya la ha movido el dedo (core/swipe) */
let ptFinger = false;
/* con el recorrido abierto (system/recorrido), todo cambia con un fundido corto y sin moverse: él ilumina cada cosa en su sitio */
const ptTour = () => !!$('#tour .rc-tip');
/* en una pantalla más ancha que la app (560 px, en el centro), lo que entrara por la derecha empezaría ya a la vista, y lo de debajo
   asomaría por los lados: las páginas se funden */
const ptWide = () => innerWidth > 600;
/** ¿Sin animar? El dedo ya la ha movido, la app no se ve, el navegador no sabe o el usuario no quiere animaciones. */
const ptStill = () => ptFinger || document.visibilityState == 'hidden' || !ptRoot.animate || ptRoot.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Acaba ya el cambio en curso, si lo hay. */
const ptSettle = () => ptNow && ptNow.end();
/** Mueve a la vez varias cosas, cada una [elemento, de dónde a dónde, ms, curva], y al acabar llama a `done`. whole: lo que se va tapa
    toda la pantalla.
    @param {[Element, Keyframe[], number, string?][]} moves @param {() => void} done @param {boolean} [whole] */
const ptRun = (moves, done, whole = false) => {
  const all = moves.map(([el, frames, ms, ease]) => el.animate(frames, { duration: ms, easing: ease || PT_EASE, fill: 'both' }));
  let over = false;
  /** @type {(() => void)[]} */
  const after = [];
  const me = { fresh: true, whole, after, end: () => {
      if (over)
        return;
      over = true;
      clearTimeout(timer);
      if (ptNow == me)
        ptNow = null;
      done();
      after.forEach(f => f());
      all.forEach(a => a.cancel());
    } };
  /* por si el navegador no avisa del final (la app pasa a segundo plano a medias) */
  const timer = setTimeout(me.end, Math.max(...moves.map(m => m[2])) + 200);
  Promise.all(all.map(a => a.finished)).then(me.end, () => null);
  requestAnimationFrame(() => me.fresh = false);
  ptNow = me;
};
/* una capa que solo se ve: no se toca, no recibe el foco y no la leen los lectores de pantalla */
const ptLayer = (/** @type {string} */ cls) => {
  const u = document.createElement('div');
  u.className = cls;
  u.inert = true;
  u.setAttribute('aria-hidden', 'true');
  return u;
};
/* las filas de las listas largas que no se ven no se colocan: cuentan con un alto aproximado hasta que se ven (.item-split,
   content-visibility: css/61-anatomy-folds). Al mover una página de sitio o pintarla otra vez, el navegador olvida lo que medían y la
   lista saltaría: se apunta antes (rowSizes) y se les pone después (keepRows, con css/pruebas/pantallas) */
const listRows = (/** @type {Element} */ p) => /** @type {HTMLElement[]} */ ([...p.querySelectorAll('.item-split')]);
const rowSizes = (/** @type {Element} */ p) => listRows(p).map(e => e.getBoundingClientRect().height);
const keepRows = (/** @type {Element} */ p, /** @type {number[]} */ sizes) => {
  const rows = listRows(p);
  if (rows.length == sizes.length)
    rows.forEach((e, i) => e.style.minHeight = sizes[i] + 'px');
};
/** Lo que hay en #app pasa a una capa fija, colocado igual y en el mismo punto, `y` (como la de core/swipe, showScreenBelow), con la
    barra de pestañas si se veía y la pantalla nueva no la lleva. Lo que iba fijo (el botón de Overview, los mandos del entreno) sale de
    lo que se desplaza, que en una capa que se mueve lo arrastraría.
    @param {HTMLElement} app @param {number} y @param {string} cls @param {boolean} nav */
const screenLayer = (app, y, cls, nav) => {
  const u = ptLayer('screen-under pt-screen ' + cls);
  const sizes = rowSizes(app);
  const view = document.createElement('div');
  const page = document.createElement('div');
  view.className = 'pt-view';
  page.className = 'screen-under-page';
  page.append(...app.childNodes);
  view.append(page);
  u.append(view, ...page.querySelectorAll('.sticky-btn,.player-bar'));
  if (nav)
    u.append(tabbarCopy());
  keepRows(page, sizes);
  document.body.append(u);
  if (y)
    view.scrollTop = y;
  return u;
};
/** Una página (o el paso de una) que ya no está, con sus nodos y lo que se apuntó de ella (ptWas), en una capa y en el punto en que
    estaba: por encima de la abierta (pt-over) o por debajo (pt-below). @param {Node} nodes @param {PageWas} was @param {string} cls */
const pageLayer = (nodes, { y, btns, sizes }, cls) => {
  const u = ptLayer('pt-gone full ' + cls);
  const p = document.createElement('div');
  p.className = 'sheet';
  p.append(nodes);
  keepRows(p, sizes);
  u.append(p, ...btns);
  document.body.append(u);
  if (y)
    p.scrollTop = y;
  return u;
};
/* ── las pestañas y lo que va en su lugar (core/render, R) ───────────────────────────── */
/* la pestaña de una pantalla de R() («pestaña 2»; «peso», la de Dashboard), o -1 */
const ptTab = (/** @type {string} */ s) => s == 'peso' ? 2 : s.startsWith('pestaña ') ? +s.slice(8) : -1;
/** Cómo se pasa de una pantalla a otra: 'in', entra una página por la derecha; 'out', se vuelve de ella; 'next' y 'prev', un fundido un
    poco hacia un lado (de pestaña a pestaña); 'fade', un fundido (el entreno); '', de golpe (al arrancar o entrar en la cuenta).
    @param {string} from @param {string} to */
const ptHow = (from, to) => {
  if (!from || from == 'login')
    return '';
  if (ptTour())
    return 'fade';
  if (to == 'overview' || to == 'peso' && from == 'pestaña 2')
    return ptWide() ? 'next' : 'in';
  if (from == 'overview' && to == 'pestaña 0' || from == 'peso' && to == 'pestaña 2')
    return ptWide() ? 'prev' : 'out';
  const [a, b] = [ptTab(from), ptTab(to)];
  return a < 0 || b < 0 ? 'fade' : b > a ? 'next' : 'prev';
};
/* dónde se dejó cada pestaña (su desplazamiento): al volver a ella con la barra, sigue ahí; la que se abre por primera vez o desde otro
   sitio (una tarjeta del Dashboard, el recorrido, «atrás»), arriba. barAt: cuándo se tocó la barra por última vez */
const seenAt = new Map();
let barAt = -1e9;
for (const type of ['pointerup', 'click'])
  document.addEventListener(type, e => {
    if (e.target instanceof Element && e.target.closest('nav'))
      barAt = performance.now();
  }, true);
/* sin el desplazamiento suave de la página (css/20-visual-refresh) */
const scrollNow = (/** @type {number} */ y) => scrollTo({ top: y, behavior: 'instant' });
/* el botón fijo de abajo (Overview) va dentro de #app: mientras #app se mueve, se queda en su sitio dentro de ella y va con ella.
   Devuelve lo que lo deja como estaba */
const pinFixed = (/** @type {HTMLElement} */ app) => {
  const btns = [... /** @type {NodeListOf<HTMLElement>} */(app.querySelectorAll('.sticky-btn'))];
  if (!btns.length)
    return () => null;
  const o = app.getBoundingClientRect();
  const all = btns.map(e => ({ e, r: e.getBoundingClientRect() }));
  all.forEach(({ e, r }) => Object.assign(e.style, { position: 'absolute', left: r.left - o.left + 'px', top: r.top - o.top + 'px', width: r.width + 'px', right: 'auto', bottom: 'auto', margin: '0' }));
  return () => all.forEach(({ e }) => ['position', 'left', 'top', 'width', 'right', 'bottom', 'margin'].forEach(k => e.style.removeProperty(k)));
};
/** Lo que se mueve al pasar de una pantalla a otra. `old`: la que se va, en su capa. @param {string} how @param {HTMLElement} app
    @param {HTMLElement} old @param {string} from @param {string} to */
const screenMoves = (how, app, old, from, to) => {
  const unpin = how == 'in' || how == 'next' ? pinFixed(app) : () => null;
  const done = () => {
    old.remove();
    ptRoot.classList.remove('pt-side', 'pt-in');
    unpin();
  };
  if (how == 'in') {
    ptRun([[app, [RIGHT, HERE], PT_PAGE], [old, [HERE, LEFT], PT_PAGE]], done);
    return;
  }
  if (how == 'out') {
    ptRun([[old, [HERE, RIGHT], PT_BACK], [app, [LEFT, HERE], PT_BACK]], done);
    return;
  }
  /* (sin transform en un fundido: con él, lo que va fijo dentro de #app dejaría de estarlo) */
  const come = how == 'fade' ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${how == 'next' ? 22 : -22}px)` }, { opacity: 1, transform: 'none' }];
  /** @type {[Element, Keyframe[], number, string?][]} */
  const moves = [[old, [{ opacity: 1 }, { opacity: 0 }], PT_FADE / 2, 'linear'], [app, come, how == 'fade' ? PT_FADE : PT_TAB]];
  /* la barra, que en el entreno y en Overview no está, vuelve con la pestaña */
  if (ptTab(from) < 0)
    moves.push([$('nav'), [{ opacity: 0 }, { opacity: 1 }], PT_FADE]);
  ptRun(moves, done);
};
/** R() pinta otra pantalla (`h`, su HTML): la pone y pasa a ella desde la de antes. @param {string} h @param {string} from
    @param {string} to */
ptHooks.paintScreen = (h, from, to) => {
  const app = $('#app');
  /* con una página que se está yendo desde este mismo toque (el recorrido la cierra y cambia de pestaña), basta con ella */
  const covered = ptNow && ptNow.fresh && ptNow.whole;
  if (!covered)
    ptSettle();
  const how = covered || ptStill() ? '' : ptHow(from, to);
  const y = scrollY;
  const leaves = ptTab(from) >= 0;
  const comes = ptTab(to) >= 0;
  if (leaves)
    seenAt.set(from, y);
  const old = how && screenLayer(app, y, how == 'out' ? 'pt-over' : '', leaves && !comes);
  /* lo que se mueve va sin desenfoques (css/pruebas/pantallas); un fundido no se mueve. Se dice antes de pintar la nueva: así sus
     estilos se calculan una sola vez */
  if (how && how != 'fade')
    ptRoot.classList.add(how == 'in' ? 'pt-in' : 'pt-side');
  app.innerHTML = h;
  applyStyles(app);
  const at = leaves && comes ? performance.now() - barAt < 500 && seenAt.get(to) || 0 : how && to == 'overview' ? 0 : y;
  if (at != y)
    scrollNow(at);
  if (old)
    screenMoves(how, app, old, from, to);
};
/* ── las hojas y las páginas (core/ui) ───────────────────────────────────────────────── */
/* los botones fijos de abajo de la página abierta: core/ui (sheetBarFix) los pone en #sh, fuera de ella, y aquí van con ella */
const pageBtns = () => /** @type {HTMLElement[]} */ ([...document.querySelectorAll('#sh > .sticky-btn')]);
/** La página abierta justo antes de cambiar (pageWill): su punto, sus botones y lo que medían sus filas y, si la que viene es ella
    misma, lo que llevaba (`nodes`) y si estaba en un paso suyo.
    @typedef {{ y: number, btns: HTMLElement[], sizes: number[], step?: boolean, nodes?: DocumentFragment }} PageWas */
/** @type {PageWas} */
let ptWas = { y: 0, btns: [], sizes: [] };
/* lo que medían las filas de cada página al salir de ella hacia una suya, por su clave (data-pg: core/ui), para cuando se vuelva */
const pageRows = new Map();
/* con un paso atrás dentro (un grupo de la Librería: «‹ Grupos») */
const hasStep = (/** @type {HTMLElement} */ p) => !!p.querySelector('[data-back]');
/** La página `p` entra por la derecha, con sus botones y por encima de lo que haya; `done`, al llegar.
    @param {HTMLElement} p @param {() => void} done */
const ptSlideIn = (p, done) => {
  const all = [p, ...pageBtns()];
  if (ptTour() || ptWide()) {
    ptRun(all.map(e => [e, [{ opacity: 0 }, { opacity: 1 }], PT_FADE]), done);
    return;
  }
  ptRoot.classList.add('sliding');
  ptRun(all.map(e => [e, [RIGHT, HERE], PT_PAGE]), () => {
    done();
    ptRoot.classList.remove('sliding');
  });
};
/** La página que se deja, en su capa (`u`), se va por la derecha y descubre la de antes, `p`, que ya está puesta.
    @param {HTMLElement} u @param {HTMLElement} p */
const ptSlideOut = (u, p) => {
  if (ptWide()) {
    ptRun([[u, [{ opacity: 1 }, { opacity: 0 }], PT_FADE, 'linear']], () => u.remove());
    return;
  }
  ptRoot.classList.add('sliding');
  ptRun([[u, [HERE, RIGHT], PT_BACK], ...[p, ...pageBtns()].map(e => /** @type {[Element, Keyframe[], number]} */ ([e, [LEFT, HERE], PT_BACK]))], () => {
    u.remove();
    ptRoot.classList.remove('sliding');
  });
};
/** Antes de abrir, cambiar o cerrar una hoja (`s`, #sh; `p`, la abierta; `h`, lo que va a llevar o ''). Al cerrarla, lo que había se va
    en una capa: una página, por la derecha; una ventana de abajo, bajando. Una ventana que cambia lo de dentro no vuelve a subir.
    @param {HTMLElement} s @param {HTMLElement | null} p @param {string} h */
ptHooks.sheetWill = (s, p, h) => {
  ptSettle();
  ptRoot.classList.toggle('pt-same', !!(h && p));
  if (h || !p || ptStill())
    return;
  const full = s.className == 'full';
  const y = p.scrollTop;
  const u = ptLayer('pt-gone' + (full ? ' full' : ''));
  keepRows(p, rowSizes(p));
  u.append(...s.childNodes);
  document.body.append(u);
  p.scrollTop = y;
  const done = () => u.remove();
  if (ptTour() || full && ptWide()) {
    ptRun([[u, [{ opacity: 1 }, { opacity: 0 }], PT_FADE, 'linear']], done, full);
    return;
  }
  if (full) {
    ptRun([[u, [HERE, RIGHT], PT_BACK]], done, true);
    return;
  }
  const down = [HERE, { transform: `translateY(${p.offsetHeight + 24}px)` }];
  ptRun([...u.children].map(e => e.classList.contains('backdrop') ? [e, [{ opacity: 1 }, { opacity: 0 }], PT_BACK, 'linear'] : [e, down, PT_BACK]), done);
};
/** Una página recién abierta desde una pestaña. @param {HTMLElement} s */
ptHooks.pageOpen = s => {
  const p = /** @type {HTMLElement} */ (s.querySelector('.sheet'));
  if (p && !ptStill())
    ptSlideIn(p, () => null);
};
/** Antes de cambiar lo que lleva la página abierta. `same`: por ella misma, pintada de nuevo; lo de antes se guarda, por si con eso se
    entra en un paso suyo o se vuelve de él. @param {HTMLElement} p @param {boolean} same */
ptHooks.pageWill = (p, same) => {
  ptWas = { y: p.scrollTop, btns: pageBtns(), sizes: rowSizes(p) };
  if (same) {
    Object.assign(ptWas, { step: hasStep(p), nodes: document.createDocumentFragment() });
    ptWas.nodes.append(...p.childNodes);
  }
  else
    pageRows.set(p.dataset.pg, ptWas.sizes);
};
/** De una página a otra suya: entra por encima de la de antes, que se queda debajo tal como estaba (core/ui, showPageBelow), con sus
    botones. @param {HTMLElement} p */
ptHooks.pageIn = p => {
  ptSettle();
  const off = ptStill() ? null : showPageBelow();
  if (!off)
    return;
  const below = $('#sh .sheet-under');
  keepRows(below, ptWas.sizes);
  below.scrollTop = ptWas.y;
  const u = ptLayer('pt-gone pt-below');
  u.append(...ptWas.btns);
  document.body.append(u);
  ptSlideIn(p, () => {
    off();
    u.remove();
  });
};
/** De vuelta a la página de antes, que ya está puesta: la que se deja (`from`: sus nodos y su punto) se va. La que se ve otra vez sale
    tal cual, sin las animaciones de entrada, con sus filas como medían y en el punto en que estaba, `y`.
    @param {HTMLElement} p @param {{ nodes: DocumentFragment, y: number }} from @param {number} y */
ptHooks.pageBack = (p, from, y) => {
  ptSettle();
  p.classList.add('still');
  keepRows(p, pageRows.get(p.dataset.pg) || []);
  p.scrollTop = y;
  if (!ptStill() && !ptTour())
    ptSlideOut(pageLayer(from.nodes, ptWas, 'pt-over'), p);
};
/** La misma página, pintada de nuevo. Si con eso entra en un paso suyo (data-back: un grupo de la Librería) o vuelve de él, se pasa de uno
    a otro como entre dos páginas; si no, cambia y ya está. @param {HTMLElement} p */
ptHooks.pageStep = p => {
  const was = ptWas;
  ptWas = { y: 0, btns: [], sizes: [] };
  const is = hasStep(p);
  if (was.step == is || ptStill())
    return;
  ptSettle();
  if (is) {
    const u = pageLayer(was.nodes, was, 'pt-below');
    ptSlideIn(p, () => u.remove());
  }
  else
    ptSlideOut(pageLayer(was.nodes, was, 'pt-over'), p);
};
/* ── el menú ☰ y los avisos (core/ui) ────────────────────────────────────────────────── */
/* una copia de lo que lleva #mn o #dg, para después de que se vacíe (core/ui, closeLayer). Una copia, y no lo mismo: core/boot vigila
   que un aviso suyo se quite de la página */
const ptCopy = (/** @type {string} */ id, /** @type {string} */ cls) => {
  const u = ptLayer(cls);
  if (!ptStill())
    u.append(...[...$(id).children].map(e => e.cloneNode(true)));
  return u;
};
/** Amplía la acción `name`: `f` recibe la de siempre y sus argumentos. @param {string} name @param {(o: Function, ...a: any[]) => void} f */
const ptWrap = (name, f) => {
  const o = A[name];
  A[name] = (/** @type {any[]} */ ...a) => f(o, ...a);
};
/* al elegir algo del menú: si abre una página, el menú se queda debajo hasta que ella llega; si no, se cierra como con su ✕ */
ptWrap('menuItem', (o, ...a) => {
  const u = ptCopy('#mn', 'pt-menu');
  o(...a);
  const p = u.querySelector('.menu-panel');
  if (!p)
    return;
  document.body.append(u);
  if (ptNow) {
    ptNow.after.push(() => u.remove());
    return;
  }
  p.classList.add('out');
  setTimeout(() => u.remove(), PT_MENU);
});
/* al contestar un aviso, se apaga donde estaba mientras empieza lo que se haya elegido */
ptWrap('dialogAnswer', (o, ...a) => {
  const u = ptCopy('#dg', 'pt-dialog');
  o(...a);
  const e = u.firstElementChild;
  if (!e)
    return;
  document.body.append(u);
  const off = () => u.remove();
  e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: PT_ASK, fill: 'forwards' }).finished.then(off, off);
});
/* ── deslizar para volver (core/swipe) ───────────────────────────────────────────────── */
/** Un gesto empieza a mover una página: lo que se estuviera moviendo solo, acaba. */
ptHooks.settle = ptSettle;
/** Lo que hace el gesto al soltarlo (`go`): la página ya ha salido con el dedo. @param {() => void} go */
ptHooks.byFinger = go => {
  ptFinger = true;
  try {
    go();
  }
  finally {
    ptFinger = false;
  }
};
