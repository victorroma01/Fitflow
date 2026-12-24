/* ═══ core/pantallas ═══
   Solo en la versión de pruebas (pruebas/pantallas.js; README.md), pedido por el propietario el 22-12-2026: pasar de una pantalla
   a otra, con fluidez. Antes, casi todo cambiaba de golpe: las pestañas, Overview y volver o cerrar cualquier página.
   - Las pestañas cambian al momento, como en las apps del iPhone, y cada una se queda donde se dejó: lo que se mueve es la marca de la
     barra. (Hasta el 24-12-2026 se fundían: en el simulador del iPhone, cada cambio perdía un tercio de segundo de fotogramas.)
   - Overview y Evolución del peso, las páginas y sus subpáginas entran por la derecha y, al volver, se van por donde vinieron,
     con la pantalla de debajo ya puesta. Las ventanas de abajo bajan al cerrarse. Empezar y acabar un entreno, un velo que se aclara.
   - El menú ☰ se queda debajo de la página que abre hasta que ella llega, y un aviso contestado se apaga en lugar de desaparecer.
   - Lo que se mueve son capas ya pintadas (transform y opacity): no se vuelve a colocar ni a pintar nada en cada fotograma, y
     sin desenfoques mientras tanto.
   La pantalla nueva está puesta en el acto, como siempre (nada espera a la animación): lo que se mueve por encima o por debajo es la
   que se va, en una capa que no se puede tocar y que se quita al acabar. Con otro toque a medias, el cambio en curso acaba al momento.
   En una pantalla más ancha que la app, que va en el centro (un iPad, un ordenador, el móvil tumbado), se aclaran en lugar de deslizarse.
   Sin animaciones, si se han quitado (Reducir animaciones) o lo pide el sistema: todo como antes.
   Lo llaman los parches (pruebas/parches/15-pantallas.json) de core/render (paintScreen), core/ui (sheetWill, pageOpen, pageWill, pageNew,
   pageReady, pageAtTop, pageIn, pageBack, pageStep) y core/swipe (settle, screenGrab, byFinger). El menú y los avisos, sin parches: aquí se
   amplían A.menuItem y A.dialogAnswer, que son de core/ui.
   Define: ptHooks, ptRoot, PT_EASE, PT_PAGE, PT_BACK, PT_FADE, PT_MENU, PT_ASK, RIGHT, LEFT, HERE, ptNow, ptFinger, ptTour, ptWide, ptStill, ptSettle, ptRun, ptLayer, ptStage, ptShow, AWAY, offStage, listRows, rowSizes, keepRows, dropUnseen, screenLayer, ptTab, ptHow, seenAt, barAt, scrollNow, pinFixed, screenMoves, screenVeil, pageBtns, PAGE_Z, PAGE_Z_TOP, pageZ, setZ, ptOld, ptFresh, ptWas, pageRows, hasStep, STEP_HTML, dropPage, pageApart, oldPage, ptSlideIn, ptSlideOut, ptCopy, ptWrap
*/
import { $ } from '../util.js';
import { A } from '../registry.js';
import { applyStyles } from '../dynstyle.js';
import { tabbarCopy } from '../tabbar.js';
const ptHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
const ptRoot = document.documentElement;
/* la curva (la de las páginas del iPhone: arranca sin tirón y frena despacio) y lo que dura cada cambio (ms): entrar en una página,
   volver y un fundido */
const PT_EASE = 'cubic-bezier(.32,.72,0,1)';
const PT_PAGE = 380;
const PT_BACK = 340;
const PT_FADE = 200;
/* lo que tarda en cerrarse el menú ☰ (como con su ✕: core/ui, A.closeMenu) y en apagarse un aviso */
const PT_MENU = 240;
const PT_ASK = 160;
/* los sitios de una página que se desliza: fuera, a la derecha; la de debajo, un poco a la izquierda; y en su sitio, que se dice también con
   un desplazamiento, y no con `none` (css/pruebas/pantallas: así no se pinta otra vez al empezar y al llegar) */
const RIGHT = { transform: 'translateX(100vw)' };
const LEFT = { transform: 'translateX(-24vw)' };
const HERE = { transform: 'translateX(0)' };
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
/* donde se ve lo que se va (una página o una ventana que se cierra) y el velo: una capa que está siempre, ocupa la pantalla y no pinta nada suyo
   (css/pruebas/pantallas). Cuando una capa se quita, el iPhone pinta otra vez lo que hay justo debajo: así es esta, vacía, y no la pestaña */
const ptStage = ptLayer('pt-stage');
document.body.append(ptStage);
/** Pone `u` en ella, en el nivel `z` (z-index). @param {HTMLElement} u @param {number} z */
const ptShow = (u, z) => {
  ptStage.style.zIndex = String(z);
  ptStage.append(u);
};
/* fuera de la pantalla, para que el navegador coloque ahí lo que se acaba de poner en otro sitio (offStage): al hacerlo, el iPhone pinta otra vez
   lo que hay debajo, sea lo que sea, y así no hay nada */
const AWAY = 'translateX(200vw)';
/** Coloca `el`, recién puesto, fuera de la pantalla, deja `p` (la página o la ventana que lleva, o él mismo) en su punto, `y`, y lo devuelve a su
    sitio, donde aún no se ha visto. @param {HTMLElement} el @param {HTMLElement} p @param {number} y */
const offStage = (el, p, y) => {
  el.style.transform = AWAY;
  p.scrollTop = y;
  el.style.transform = '';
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
/** Los dibujos (svg) de lo que se cierra que quedan fuera de la pantalla se vacían antes de pasarlo a su capa: al cambiar de sitio, el navegador
    tiene que colocar otra vez cada trazo, y en la página de los logros son más de mil. Lo que ocupa cada dibujo no cambia. (No se miran los de las
    listas largas, que están sin colocar, y se dejan los que no ocupan nada, que guardan colores para otros.) @param {Element} p */
const dropUnseen = p => {
  const all = [...p.querySelectorAll('svg')].filter(e => !e.closest('.item-split')).map(e => ({ e, r: e.getBoundingClientRect() }));
  all.forEach(({ e, r }) => {
    if (r.height && (r.bottom < 0 || r.top > innerHeight))
      e.replaceChildren();
  });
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
  if (cls)
    ptShow(u, 6);
  else
    document.body.append(u);
  if (y)
    view.scrollTop = y;
  return u;
};
/* ── las pestañas y lo que va en su lugar (core/render, R) ───────────────────────────── */
/* la pestaña de una pantalla de R() («pestaña 2»; «peso», la de Dashboard), o -1 */
const ptTab = (/** @type {string} */ s) => s == 'peso' ? 2 : s.startsWith('pestaña ') ? +s.slice(8) : -1;
/** Cómo se pasa de una pantalla a otra: 'in', entra una página por la derecha; 'out', se vuelve de ella; 'veil', la nueva sale de lo
    oscuro (el entreno; y, con el recorrido abierto o en una pantalla ancha, también las páginas); '', de golpe (de pestaña a pestaña, al
    arrancar o al entrar en la cuenta).
    @param {string} from @param {string} to */
const ptHow = (from, to) => {
  if (!from || from == 'login')
    return '';
  const slide = to == 'overview' || to == 'peso' && from == 'pestaña 2' ? 'in' : from == 'overview' && to == 'pestaña 0' || from == 'peso' && to == 'pestaña 2' ? 'out' : '';
  if (slide)
    return ptTour() || ptWide() ? 'veil' : slide;
  return ptTab(from) >= 0 && ptTab(to) >= 0 ? '' : 'veil';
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
/* el botón fijo de abajo (Overview) va dentro de #app: mientras #app se mueve, se queda en su sitio dentro de ella y va con ella. El fundido de
   detrás del botón, que es un ::after fijo, lo hace mientras tanto un elemento puesto donde acaba la pantalla (.pt-fade: css/pruebas/pantallas).
   Devuelve lo que lo deja como estaba */
const pinFixed = (/** @type {HTMLElement} */ app) => {
  const btns = [... /** @type {NodeListOf<HTMLElement>} */(app.querySelectorAll('.sticky-btn'))];
  if (!btns.length)
    return () => null;
  const o = app.getBoundingClientRect();
  const all = btns.map(e => ({ e, r: e.getBoundingClientRect() }));
  const fade = document.createElement('i');
  fade.className = 'pt-fade';
  fade.style.top = innerHeight - o.top + 'px';
  app.append(fade);
  all.forEach(({ e, r }) => Object.assign(e.style, { position: 'absolute', left: r.left - o.left + 'px', top: r.top - o.top + 'px', width: r.width + 'px', right: 'auto', bottom: 'auto', margin: '0' }));
  return () => {
    fade.remove();
    all.forEach(({ e }) => ['position', 'left', 'top', 'width', 'right', 'bottom', 'margin'].forEach(k => e.style.removeProperty(k)));
  };
};
/** Lo que se mueve al pasar de una pantalla a otra que entra o se va por la derecha. `old`: la que se va, en su capa. Al volver, la pestaña
    está quieta debajo, como al volver con el dedo (core/swipe): si se moviera, habría que pintarla en una capa y otra vez al acabar.
    @param {string} how @param {HTMLElement} app @param {HTMLElement} old */
const screenMoves = (how, app, old) => {
  const unpin = how == 'in' ? pinFixed(app) : () => null;
  ptRun(how == 'in' ? [[app, [RIGHT, HERE], PT_PAGE], [old, [HERE, LEFT], PT_PAGE]] : [[old, [HERE, RIGHT], PT_BACK]], () => {
    old.remove();
    ptRoot.classList.remove('pt-side', 'pt-in');
    unpin();
  });
};
/** La pantalla nueva sale de lo oscuro: un velo del color del fondo, por encima de ella y de su barra, que se aclara. Fundir una pantalla con
    otra obligaba a pintar las dos en capas suyas y la nueva otra vez al acabar; el velo es un color liso, que no se pinta. */
const screenVeil = () => {
  const v = ptLayer('pt-veil');
  ptShow(v, 8);
  ptRun([[v, [{ opacity: 1 }, { opacity: 0 }], PT_FADE, 'ease-out']], () => v.remove());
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
  const slides = how == 'in' || how == 'out';
  const y = scrollY;
  const leaves = ptTab(from) >= 0;
  const comes = ptTab(to) >= 0;
  if (leaves)
    seenAt.set(from, y);
  const old = slides && screenLayer(app, y, how == 'out' ? 'pt-over' : '', leaves && !comes);
  /* lo que se mueve va sin desenfoques (css/pruebas/pantallas). Se dice antes de pintar la nueva: así sus estilos se calculan una sola vez */
  if (slides)
    ptRoot.classList.add(how == 'in' ? 'pt-in' : 'pt-side');
  app.innerHTML = h;
  applyStyles(app);
  const at = leaves && comes ? performance.now() - barAt < 500 && seenAt.get(to) || 0 : how && to == 'overview' ? 0 : y;
  if (at != y)
    scrollNow(at);
  if (old)
    screenMoves(how, app, old);
  else if (how)
    screenVeil();
};
/* ── las hojas y las páginas (core/ui) ───────────────────────────────────────────────── */
/* los botones fijos de abajo de la página abierta: core/ui (sheetBarFix) los pone en #sh, fuera de ella, y aquí van con ella */
const pageBtns = () => /** @type {HTMLElement[]} */ ([...document.querySelectorAll('#sh > .sticky-btn')]);
/* los niveles de las páginas (z-index): el de la que se abre desde una pestaña (css/10-components) y el más alto. Una página suya va uno por
   encima de ella, y al volver, la de antes, uno por debajo */
const PAGE_Z = 9;
const PAGE_Z_TOP = 11;
const pageZ = (/** @type {HTMLElement} */ p) => +p.style.zIndex || PAGE_Z;
const setZ = (/** @type {HTMLElement} */ p, /** @type {number} */ z) => {
  p.style.zIndex = z == PAGE_Z ? '' : String(z);
};
/** La página que deja su sitio a otra, mientras se ve: su elemento, que sigue en #sh, en su capa ya pintada y en su punto, con sus botones y
    lo que miden sus filas, y dónde la guarda después core/ui (`nodes`: su rastro de páginas; null, si no hace falta). Nada de su aspecto
    cambia: con otro nivel, otra sombra o `inert`, el iPhone la pintaría otra vez entera justo al empezar a moverse. used: ya la mueve
    algún cambio.
    @typedef {{ el: HTMLElement, btns: HTMLElement[], sizes: number[], nodes: DocumentFragment | null, used?: boolean }} PageOld */
/** @type {PageOld | null} */
let ptOld = null;
/* la página que se acaba de poner en un elemento nuevo, hasta que acabe lo que la está pintando */
/** @type {HTMLElement | null} */
let ptFresh = null;
/* sus botones y sus filas se miran antes de cambiar nada (pageWill) */
/** @type {{ btns: HTMLElement[], sizes: number[] }} */
let ptWas = { btns: [], sizes: [] };
/* lo que medían las filas de cada página al salir de ella hacia una suya, por su clave (data-pg: core/ui), para cuando se vuelva */
const pageRows = new Map();
/* con un paso atrás dentro (un grupo de la Librería: «‹ Grupos»): una página ya puesta, o la que viene (su HTML) */
const hasStep = (/** @type {HTMLElement} */ p) => !!p.querySelector('[data-back]');
const STEP_HTML = /\sdata-back[\s=>]/;
/** La página que se deja ya no se ve: se guarda, con sus filas como medían, y se quita. @param {PageOld} o */
const dropPage = o => {
  if (ptOld == o)
    ptOld = null;
  if (o.nodes) {
    keepRows(o.el, o.sizes);
    o.nodes.append(...o.el.childNodes);
  }
  o.el.remove();
};
/** La página nueva se pinta en otro elemento, igual que el de la abierta (`p`) y delante de él, para que sea el que encuentra quien busque la
    página. Devuelve ese elemento. Lo de antes no cambia de sitio: moverlo obligaría a pintarlo otra vez.
    @param {HTMLElement} p @param {DocumentFragment | null} nodes */
const pageApart = (p, nodes) => {
  const q = /** @type {HTMLElement} */ (p.cloneNode(false));
  q.className = 'sheet';
  p.before(q);
  p.setAttribute('aria-hidden', 'true');
  /** @type {PageOld} */
  const o = { el: p, nodes, ...ptWas };
  ptOld = o;
  ptFresh = q;
  /* si al acabar de pintarla nadie la mueve (otra página del mismo nivel), se quita ya */
  queueMicrotask(() => {
    ptFresh = null;
    if (!o.used)
      dropPage(o);
  });
  return q;
};
/** La página que se deja, para moverla (`over`) o para que la tape la nueva, `p`, que se pone en su nivel. Encima de ella, y con ella, va una capa
    con sus botones, que además se lleva los toques: si se le quitaran a la página (`pointer-events`), que lo hereda todo lo que lleva, habría que
    calcular otra vez los estilos de cada cosa, y el iPhone pintaría otra vez las que tienen una foto de fondo. Devuelve lo que hay que mover y lo
    que lo quita, o null si no hay ninguna. @param {HTMLElement} p @param {boolean} over */
const oldPage = (p, over) => {
  const o = ptOld;
  if (!o)
    return null;
  o.used = true;
  o.el.classList.add(over ? 'pt-over' : 'pt-below');
  /* (sin sitio para la nueva por ese lado, cambia de nivel la de antes: solo tras tres páginas, una dentro de otra, o al salir de un paso con
     el que se abrió la página) */
  if (over ? pageZ(o.el) == PAGE_Z : pageZ(o.el) == PAGE_Z_TOP)
    setZ(o.el, PAGE_Z + 1);
  const z = pageZ(o.el);
  setZ(p, over ? z - 1 : z + 1);
  const u = ptLayer('pt-gone full ' + (over ? 'pt-over' : 'pt-below'));
  u.inert = false;
  o.btns.forEach(e => e.inert = true);
  u.style.zIndex = String(z);
  u.append(...o.btns);
  p.parentElement.append(u);
  const all = [o.el, u];
  return { all, off: () => {
      dropPage(o);
      all.forEach(e => e.remove());
    } };
};
/** La página `p` entra por la derecha, con sus botones y por encima de lo que haya; `done`, al llegar.
    @param {HTMLElement} p @param {() => void} done */
const ptSlideIn = (p, done) => {
  const all = [p, ...pageBtns()];
  if (ptTour() || ptWide()) {
    ptRun(all.map(e => [e, [{ opacity: 0 }, { opacity: 1 }], PT_FADE]), done);
    return;
  }
  p.classList.add('pt-moves');
  ptRun(all.map(e => [e, [RIGHT, HERE], PT_PAGE]), () => {
    done();
    p.classList.remove('pt-moves');
  });
};
/** La página que se deja, con sus botones, se va por la derecha y descubre la de antes, `p`, que ya está puesta. @param {HTMLElement} p */
const ptSlideOut = p => {
  const o = oldPage(p, true);
  if (!o)
    return;
  /* los botones de la nueva, a su nivel mientras tanto: por debajo de la que se va */
  const btns = pageBtns();
  btns.forEach(e => e.style.zIndex = String(pageZ(p)));
  const done = () => {
    o.off();
    btns.forEach(e => e.style.zIndex = '');
  };
  if (ptWide()) {
    ptRun(o.all.map(e => [e, [{ opacity: 1 }, { opacity: 0 }], PT_FADE, 'linear']), done);
    return;
  }
  p.classList.add('pt-moves');
  ptRun([...o.all.map(e => /** @type {[Element, Keyframe[], number]} */ ([e, [HERE, RIGHT], PT_BACK])),
    ...[p, ...btns].map(e => /** @type {[Element, Keyframe[], number]} */ ([e, [LEFT, HERE], PT_BACK]))], () => {
    done();
    p.classList.remove('pt-moves');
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
  /* (primero se mira todo y después se cambia: al revés, habría que colocar la página otra vez para mirarla) */
  const sizes = rowSizes(p);
  dropUnseen(p);
  keepRows(p, sizes);
  u.append(...s.childNodes);
  /* (una página, por encima de la barra y por debajo de la banda de arriba, #edge; una ventana, por encima de todo) */
  ptShow(u, full ? 6 : 9);
  offStage(u, p, y);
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
/** Antes de cambiar lo que lleva la página abierta, `p`, por `h`. `same`: por ella misma, pintada de nuevo. Devuelve dónde se pinta: en ella,
    o en otro elemento si con eso entra en un paso suyo o vuelve de él. (Lo que mide se mira antes de tocarla: si no, habría que colocarla otra
    vez solo para eso. Y a la que se deja no se le quita `still`, que cambiaría todo lo que lleva.)
    @param {HTMLElement} p @param {boolean} same @param {string} h */
ptHooks.pageWill = (p, same, h) => {
  const step = same && hasStep(p) != STEP_HTML.test(h) && !ptStill();
  if (step || !same)
    ptSettle();
  ptWas = { btns: pageBtns(), sizes: same && !step ? [] : rowSizes(p) };
  if (!same)
    pageRows.set(p.dataset.pg, ptWas.sizes);
  else if (!step)
    p.classList.remove('still');
  return step ? pageApart(p, null) : p;
};
/** ¿Ya está arriba del todo `p`, sin mirarlo? Una página recién puesta en un elemento nuevo, sí; preguntarlo o pedirlo obligaría a colocarla en ese
    momento y otra vez después. @param {HTMLElement} p */
ptHooks.pageAtTop = p => p == ptFresh;
/** Otra página en lugar de la abierta, `p`: devuelve dónde se pinta. Lo que llevaba la de antes acaba en `nodes` (core/ui, su rastro).
    @param {HTMLElement} p @param {DocumentFragment} nodes */
ptHooks.pageNew = (p, nodes) => {
  if (!ptStill())
    return pageApart(p, nodes);
  nodes.append(...p.childNodes);
  p.classList.remove('still');
  setZ(p, PAGE_Z);
  return p;
};
/** De una página a otra suya: entra por encima de la de antes, que se queda debajo tal como estaba, con sus botones. @param {HTMLElement} p */
ptHooks.pageIn = p => {
  const o = oldPage(p, false);
  if (o)
    ptSlideIn(p, o.off);
};
/** La página `p` ya tiene lo suyo y aún no se ha calculado nada de ella (ni ha recibido el foco). Si es la de antes, que se ve otra vez (`back`),
    sale tal cual: sin las animaciones de entrada y con sus filas como medían. @param {HTMLElement} p @param {boolean} back */
ptHooks.pageReady = (p, back) => {
  if (!back)
    return;
  p.classList.add('still');
  keepRows(p, pageRows.get(p.dataset.pg) || []);
};
/** De vuelta a la página de antes, que ya está puesta: queda en el punto en que estaba, `y`, y la que se deja se va.
    @param {HTMLElement} p @param {number} y */
ptHooks.pageBack = (p, y) => {
  offStage(p, p, y);
  if (!ptTour())
    ptSlideOut(p);
};
/** La misma página, pintada de nuevo. Si con eso entra en un paso suyo (data-back: un grupo de la Librería) o vuelve de él, se pasa de uno
    a otro como entre dos páginas; si no, cambia y ya está. @param {HTMLElement} p */
ptHooks.pageStep = p => {
  if (!ptOld || ptOld.used)
    return;
  if (hasStep(p))
    ptHooks.pageIn(p);
  else {
    offStage(p, p, 0);
    ptSlideOut(p);
  }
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
/** El dedo coge Overview o Evolución del peso (`app`, #app), con la pestaña ya puesta debajo (`off`, lo que la quita, o null). Aquí se mueve con
    `transform`, como las páginas, y con su botón dentro. En la app publicada se le cambia `left`, para que el botón siga fijo, y eso obliga a
    colocarla y a pintarla en cada movimiento del dedo. Devuelve lo que la deja como estaba.
    @param {HTMLElement} app @param {(() => void) | null} off */
ptHooks.screenGrab = (app, off) => {
  const unpin = pinFixed(app);
  return () => {
    if (off)
      off();
    unpin();
  };
};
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
