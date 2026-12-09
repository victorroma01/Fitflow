/* ═══ nutrition/v5/library ═══
   Nutrición V5 (solo en la versión de pruebas). La pestaña Librería de la hoja «Añadir alimento»: el buscador del catálogo de
   Supabase (api.js, API v2), sus 16 categorías reales (categories.js), los elegidos hace poco, la ficha de un producto (también
   la del escáner) y anotarlo en la comida de destino.
   · Buscar: al dejar de escribir (SEARCH_DELAY, 400 ms: el de la especificación del paso 9, que cuida el límite de 60 consultas
     por minuto) y con 3 caracteres o más, en todo el catálogo (también lo que no está clasificado) o, con una categoría
     abierta, dentro de ella (search_foods_v2). Una sola llamada por lista y sin más páginas: si llegan las 20 que caben (antes
     30), se dice que son las primeras. Lo que llega de una búsqueda de otro texto no se pinta (desde el 09-12-2026, tampoco
     mientras se espera a la siguiente) y la que está en marcha se cancela al salir otra o al cerrar la hoja. «Buscando…» se
     pinta una vez, no a cada letra.
   · Una categoría: sus productos en páginas de 20 (browse_category_v1), en el orden del servidor (primero los de España; no es
     alfabético), con «Ver más» mientras lleguen páginas completas. La página siguiente se pide con el cursor de la última fila
     tal como llegó, sin repetir filas y sin dos cargas a la vez; si falla, se dice y se reintenta sin perder lo cargado. Sus
     filas se añaden a las que hay, sin volver a pintarlas (desde el 09-12-2026: appendRows; el pie de la lista, en #n5more). Al
     escribir dentro, se busca en la categoría (y se ofrece buscar en toda la Librería: lo que no está clasificado no sale en
     ninguna); al borrar lo escrito, vuelve su lista.
   · Cada fila trae sus kcal y su Nutri-Score, sin pedir la ficha de cada una: las kcal van con «referencia pendiente de
     confirmar» mientras el servidor no confirme si son por 100 g o por 100 ml; sin dato, «—».
   · Abrir una fila de una lista pide su ficha con su código exacto (get_food_v1); el escáner y el código escrito, con
     lookup_food_v1 (un UPC-E, también por su UPC-A). Antes de anotar, la ficha se pide otra vez por el mismo camino, salvo si
     la enseñada llegó del servidor hace menos de FRESH_OK (2 minutos, desde el 05-12-2026: abrirla y anotarla seguido ya no
     son dos consultas) y desde entonces no ha llegado una versión del catálogo más nueva (07-12-2026); si ha cambiado, se
     enseña la nueva y no se anota. Una ficha en hold no llega (el servidor no la
     manda): se dice que está bloqueada (sus datos tienen problemas o no es un alimento) y crearlo a mano no copia nada de ella.
   · Anotar (anexo 9A, §5): la primera vez, el usuario confirma que los valores de la ficha son los de su etiqueta y dice si son
     por 100 g o por 100 ml (los indicios de la fuente solo se enseñan: no eligen nada); si no lo sabe o no coinciden, se le
     ofrece crearlo a mano. Lo confirmado se recuerda para ese código físico y esos datos (catalog.confirmedFor); review y un
     grupo con conflicto piden comprobarlo cada vez; hold no se anota nunca.
   Define: SEARCH_DELAY, FRESH_OK, searchTimer, searchCtl, searchId, browseCtl, browseId, attributionLine, ERRORS, errorText, retryable, errorBlock, detailCtl, apiLang, cardsHtml, categoryCards, historyOf, historyVia, freshening, freshTried, freshHistory, openLibFood, historyList, renderHistory, libraryTab, rowKcal, rowHtml, rowsHtml, countNote, staleLine, searchHtml, moreHtml, browseHtml, resultsHtml, renderResults, browseParts, renderMore, appendRows, runSearch, scheduleSearch, runBrowse, stopSearch, applyConfirmation, openFood, nutrientRows, detailBlock, qtyPreview, libraryDetail, libraryAbort, paintNote, scanText, libScanFound  · acciones/registros: 17
*/
import { LANG, dayKey } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { A, C, U } from '../../core/registry.js';
import { mealList, nutriDate, saveState } from '../../core/state.js';
import { signedIn } from '../../cloud/session.js';
import { mealsPart } from '../../core/parts.js';
import { R } from '../../core/render.js';
import { onSheetClose } from '../../core/ui.js';
import { isOffline } from '../../core/platform.js';
import { html } from '../../core/html.js';
import { MEDIA } from '../../data/media.js';
import { CATEGORIES, apiCategory, cardOf, categoryName } from './categories.js';
import { MINERALS, QTY_MAX, QTY_MIN, QUERY_MAX, QUERY_MIN, SEARCH_LIMIT, VITAMINS, checkNeeded, cleanCode, cleanQuery, confirmation, confirmedFor, foodLabel, foodName, hintUnit, listCode, nutrients, perAmount, registerBlock, screenText, snapshot, upcA, validQty } from './catalog.js';
import { BATCH_MAX, apiWaitLeft, browseCategory, catalogListeners, catalogVersion, getFood, lookupFood, lookupFoods, searchFoods } from './api.js';
import { nutriScoreBadge } from '../add.js';
import { bodyScroll, confirmationOf, fmtNum, fmtVal, ico, libData, mealLabel, noteAdd, nutriScale, rememberPick, st, ui } from './state.js';
/** Lo que se espera desde la última letra antes de buscar (ms). */
const SEARCH_DELAY = 400;
/** Una ficha que llegó del servidor hace menos que esto (ms) vale para anotar sin volver a pedirla. */
const FRESH_OK = 12e4;
/** @type {any} */
let searchTimer = 0;
/** @type {AbortController | null} */
let searchCtl = null;
let searchId = 0;
/* la carga de una página de la categoría abierta (una sola a la vez) */
/** @type {AbortController | null} */
let browseCtl = null;
let browseId = 0;
/** La atribución que piden la licencia de los datos (ODbL 1.0) y Open Food Facts donde se enseñan: al pie de la Librería, de
    cada lista y de cada ficha. Corta y discreta, con el texto que propone Open Food Facts y sus dos enlaces, el suyo y el de la
    licencia (decidido el 07-12-2026); la completa, con la copia de la base, está en el Aviso legal. Es igual en inglés. */
const attributionLine = () => html`
  <p class="n5-attr">
    © <a href="https://world.openfoodfacts.org/data" target="_blank" rel="noopener noreferrer">Open Food Facts contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/"
        target="_blank" rel="noopener noreferrer">ODbL</a>
  </p>`;
/** Qué decir de cada error de la API (api.js). */
const ERRORS = {
  offline: 'Sin conexión. La Librería necesita internet; tus alimentos de «Alimentos» funcionan sin ella.',
  timeout: 'La Librería tarda demasiado en responder. Inténtalo otra vez.',
  session: 'Tu sesión ha caducado: vuelve a entrar para usar la Librería. Tus alimentos de «Alimentos» siguen disponibles.',
  changed: 'La Librería se acaba de actualizar. Vuelve a intentarlo.',
  forbidden: 'La Librería no permite esta consulta.',
  schema: 'La Librería no está disponible ahora mismo.',
  params: 'La Librería no ha aceptado esta consulta.',
  server: 'La Librería tiene un problema ahora mismo. Inténtalo en un momento.',
  net: 'No se ha podido consultar la Librería. Comprueba la conexión.',
  bad: 'La Librería ha devuelto algo que no se puede usar. Inténtalo más tarde.',
  daily: 'Has llegado al límite de consultas de hoy de la Librería. Mañana vuelve a funcionar; tus alimentos de «Alimentos» siguen disponibles.',
  global: 'La Librería ha llegado hoy a su límite de consultas. Mañana vuelve a funcionar; tus alimentos de «Alimentos» siguen disponibles.',
  blocked: 'Esta cuenta no puede usar ahora la Librería. Tus alimentos de «Alimentos» siguen disponibles.'
};
/** El texto de un error de la API (los de límite, con lo que falta para poder seguir). @param {any} e */
const errorText = e => e == 'limit' || e == 'busy' ? say `Has hecho muchas consultas seguidas. Espera ${Math.max(1, apiWaitLeft())} s y vuelve a probar.`
  : e == 'ip' ? say `Hay muchas consultas desde esta conexión. Espera ${Math.max(1, apiWaitLeft())} s y vuelve a probar.` : tr(ERRORS[ /** @type {keyof ERRORS} */(e)] || ERRORS.net);
/** ¿Tiene sentido «Reintentar»? (no con la sesión, los permisos, el esquema, los cupos del día ni una cuenta bloqueada: repetir
    no lo arregla) @param {any} e */
const retryable = e => !['session', 'forbidden', 'schema', 'params', 'daily', 'global', 'blocked'].includes(e);
/** Un error, con «Reintentar» (la acción `act`) si tiene sentido, o «Volver a entrar» si la sesión ha caducado.
    @param {any} e @param {string} act */
const errorBlock = (e, act) => html`
  <p class="n5-msg n5-err" role="alert">${errorText(e)}</p>
  ${e == 'session' ? html`<button class="primary w-full" data-a="reloginShow">Volver a entrar</button>` : retryable(e) ? html`<button class="w-full" data-a="${act}">Reintentar</button>` : ''}`;
/** @type {AbortController | null} */
let detailCtl = null;
/** El idioma en el que se piden los nombres: el de la app. */
const apiLang = () => LANG == 'en' ? 'en' : 'es';
/* las 16 tarjetas, en dos columnas y en su orden. No cambian mientras la página está abierta (ni sus nombres, que van en el idioma
   de la app, ni sus iconos, que van dentro del HTML): se montan la primera vez y después se pone lo ya montado */
let cardsHtml = '';
const categoryCards = () => cardsHtml || (cardsHtml = html`
  <div class="n5-cats">
    ${CATEGORIES.map(c => html`
      <button class="n5-cat" data-a="n5Cat" data-v="${c[0]}">
        <img src="${( /** @type {any} */(MEDIA).nutri || {})[c[0]] || ''}" alt="" width="49" height="44" draggable="false">
        <span class="n5-cat-line" aria-hidden="true"></span>
        <b>${categoryName(c[1])}</b>
        ${ico('next', 13)}
      </button>`)}
  </div>`);
/** Los elegidos hace poco que se pueden abrir (S.foodLib.h: los 8 últimos). */
const historyOf = () => libData().h.filter(x => x && typeof x.c == 'string' && typeof x.n == 'string' && historyVia(x)).slice(0, 8);
/** Por dónde se vuelve a abrir uno: 'get' si se eligió de una lista (su código exacto), 'scan' si se leyó o se escribió (o es de
    antes de la v2, que los abría todos así); '' si su código no vale para ninguno. @param {any} x */
const historyVia = x => x.v == 'g' ? listCode(x.c) && 'get' : cleanCode(x.c) == x.c ? 'scan' : listCode(x.c) ? 'get' : '';
/* poniendo al día los elegidos hace poco (para no pedirlo dos veces a la vez) y cuándo se pidió por última vez sin saber la
   versión (si el servidor aún no la da, o no contesta, no se repite en cada repintado: una vez cada 10 minutos como mucho) */
let freshening = false;
let freshTried = 0;
/** Pone al día los elegidos hace poco (S.foodLib.h) cuando cambia el catálogo: si la versión con la que se pusieron al día por
    última vez (S.foodLib.r) no es `rev` (0: la primera vez, aún sin saber la de ahora), una llamada a lookup_foods_v1 con sus códigos
    (sin caché; trae la versión). Los que se pueden anotar, con el nombre y la marca de ahora; los que ahora están bloqueados, fuera
    de la lista (es solo un atajo: lo anotado no se toca); los que ya no están, como estaban. Sin sesión, sin conexión, sin nada
    que poner al día o con el límite encima, nada (se intentará con la próxima versión que llegue). @param {number} rev */
const freshHistory = async (rev) => {
  const d = libData();
  if (freshening || !signedIn() || isOffline() || rev && d.r === rev || !rev && (d.r || Date.now() - freshTried < 6e5))
    return;
  const codes = [...new Set(d.h.filter(x => x && listCode(x.c)).map(x => x.c))].slice(0, BATCH_MAX);
  if (!codes.length) {
    if (rev) {
      d.r = rev;
      saveState('core');
    }
    return;
  }
  if (!rev)
    freshTried = Date.now();
  freshening = true;
  let found;
  try {
    found = await lookupFoods(codes, { fresh: true });
  }
  catch (e) {
    return;
  }
  finally {
    freshening = false;
  }
  const now = catalogVersion() || rev;
  d.h = d.h.flatMap(x => {
    const v = x && found.get(x.c);
    if (!v)
      return [x];
    if (v.status == 'hold')
      return [];
    return v.status == 'pass' || v.status == 'review' ? [Object.assign({}, x, { n: foodLabel(v, LANG) })] : [x];
  });
  if (now)
    d.r = now;
  saveState('core');
  renderHistory();
};
catalogListeners.push(rev => {
  freshHistory(rev);
});
/** Abre la ficha de la Librería de un producto que llega de fuera (off.js: un resultado de Open Food Facts; reuse.js: lo de «Mis
    alimentos» con código) con su código tal cual, por el camino del escáner (lookup_food_v1, que resuelve sus variantes): el mismo
    con el que se acaba de comprobar, así que la ficha es la de esa comprobación, y con él se vuelve a pedir antes de anotarla. La
    hoja de V5 ya tiene que estar abierta en la pestaña Librería (off.js la abre). @param {string} code */
export const openLibFood = code => {
  openFood(code, 'off', 'scan');
};
/* los elegidos hace poco: abren su ficha, que se pide al servidor. Van en su hueco (#n5hist, en resultsHtml) */
const historyList = () => {
  freshHistory(0);
  const h = historyOf();
  return h.length ? html`
    <h3 class="n5-sub">Elegidos hace poco</h3>
    <div class="n5-list">
      ${h.map((x, i) => html`
        <button class="n5-row" data-a="n5History" data-i="${i}">
          <span class="n5-row-main"><b>${screenText(x.n, 90).t || x.c}</b><small>${fmtNum(x.g)} ${x.u == 'ml' ? 'ml' : 'g'}</small></span>
          ${ico('next', 16)}
        </button>`)}
    </div>` : '';
};
/** Pinta solo los elegidos hace poco, si se están viendo (al ponerlos al día: freshHistory). Lo demás de la hoja no se toca: ni lo
    escrito, ni por dónde va, ni el foco (antes se pintaba la hoja entera y volvía arriba). Si el foco estaba en uno de ellos, pasa
    al que ahora ocupa su sitio o, si ya no hay, a la hoja. */
const renderHistory = () => {
  const e = document.getElementById('n5hist');
  if (!e)
    return;
  const a = document.activeElement;
  const at = a instanceof HTMLElement && e.contains(a) ? a.dataset.i : null;
  e.innerHTML = historyList();
  if (at == null)
    return;
  const to = e.querySelector('.n5-row[data-i="' + CSS.escape(at) + '"]') || e.closest('.n5-sheet');
  if (to instanceof HTMLElement)
    to.focus({ preventScroll: true });
};
/** La pestaña Librería: el buscador y, sin búsqueda, las tarjetas; con una tarjeta abierta, su nombre, «volver» y su lista (o lo
    buscado dentro de ella). */
export const libraryTab = () => {
  const c = st.cat ? cardOf(st.cat) : null;
  const name = c ? categoryName(c[1]) : '';
  return html`
    <h2 class="n5-title">Librería</h2>
    <div class="n5-search">
      ${ico('search', 18)}
      <input id="n5q" type="search" enterkeyhint="search" autocomplete="off" maxlength="${QUERY_MAX}" value="${st.q}"
          placeholder="${c ? say `Buscar en ${name}…` : 'Buscar alimento, marca o producto…'}"
          aria-label="${c ? say `Buscar en la categoría ${name}` : 'Buscar en la Librería: alimento, marca o producto'}"
          data-u="n5LibSearch">
    </div>
    ${c ? html`
      <div class="n5-cat-head">
        <button class="n5-round" data-a="n5CatBack" aria-label="Volver a las categorías">${ico('back', 18)}</button>
        <b>${name}</b>
      </div>` : ''}
    <div id="n5res" aria-live="polite">${resultsHtml()}</div>`;
};
/** Las kcal de una fila, por 100 de su referencia: mientras el servidor no la confirme (basis 0), con «referencia pendiente de
    confirmar» junto al valor (no se rotula como si fuera por 100 g o por 100 ml); sin dato, «—». @param {any} x */
const rowKcal = x => html`
  <small class="n5-kcal">
    ${x.kcal == null ? '— kcal' : html`
      ${fmtVal(x.kcal, 'kcal')} · ${x.basis == 1 ? 'por 100 g' : x.basis == 2 ? 'por 100 ml' : 'referencia pendiente de confirmar'}`}
  </small>`;
/** Una fila de una lista (`from`: 'search' o 'browse'; `i`: su sitio en ella): nombre, marca, kcal, Nutri-Score y «Revisar» en
    review. @param {any} x @param {number} i @param {string} from */
const rowHtml = (x, i, from) => html`
  <button class="n5-row" data-a="n5Open" data-v="${from}" data-i="${i}">
    <span class="n5-row-main"><b>${x.name}</b>${x.brand ? html`<small>${x.brand}</small>` : ''}${rowKcal(x)}</span>
    ${nutriScoreBadge(x.ns)}
    ${x.q == 'review' ? html`<span class="n5-tag n5-tag-warn">Revisar</span>` : ''}
    ${ico('next', 16)}
  </button>`;
/** Las filas de una lista. @param {any[]} rows @param {string} from */
const rowsHtml = (rows, from) => html`<div class="n5-list">${rows.map((x, i) => rowHtml(x, i, from))}</div>`;
/** Cuántas son: todas las que hay o, si llegan las que caben (SEARCH_LIMIT, sin más páginas), que son las primeras. @param {any} r */
const countNote = r => {
  const n = r.rows.length;
  if (n >= SEARCH_LIMIT)
    return say `Las ${n} primeras coincidencias: si no está, afina la búsqueda o añade la marca.`;
  return n == 1 ? tr('Una coincidencia.') : say `${n} coincidencias.`;
};
/** El aviso de que lo que se ve es de antes (sin conexión). @param {any} r */
const staleLine = r => r.stale ? html`<p class="n5-msg n5-warn">Sin conexión: resultados guardados de antes.</p>` : '';
/** Lo buscado (st.res): «escribe más», buscando, el error, nada o las filas. Dentro de una categoría, se ofrece buscar lo mismo
    en toda la Librería. @param {any} r @param {any} attribution */
const searchHtml = (r, attribution) => {
  if (r.state == 'short')
    return html`<p class="n5-note">Escribe al menos 3 letras.</p>`;
  if (r.state == 'wait' || r.state == 'loading')
    return html`<p class="n5-note n5-loading">Buscando…</p>`;
  if (r.state == 'error')
    return errorBlock(r.err, 'n5Retry');
  const all = r.cat ? html`
    <button class="w-full n5-secondary" data-a="n5SearchAll">${say `Buscar «${r.q}» en toda la Librería`}</button>` : '';
  if (!r.rows.length)
    return html`
      <p class="n5-note">
        ${r.cat ? say `No hay nada para «${r.q}» en ${categoryName(r.cat)}. Lo que no está clasificado solo sale buscando en toda la Librería.` : say `No hay nada para «${r.q}» en la Librería. Prueba con otra palabra, con la marca o con el código de barras.`}
      </p>
      ${all}
      <button class="n5-link" data-a="n5OldSearch">Buscarlo en internet, en Open Food Facts</button>`;
  return html`${staleLine(r)}<p class="n5-note">${countNote(r)}</p>${rowsHtml(r.rows, 'search')}${all}${attribution}`;
};
/** El pie de la lista de una categoría: «Ver más» mientras lleguen páginas completas, la siguiente cargándose, su error (con
    «Reintentar») o que no hay más. @param {any} b */
const moreHtml = b => {
  if (b.state == 'more')
    return html`<p class="n5-note n5-loading">Cargando más…</p>`;
  if (b.moreErr)
    return errorBlock(b.moreErr, 'n5More');
  return b.end ? html`<p class="n5-note">No hay más productos en esta categoría.</p>` : html`<button class="w-full n5-secondary" data-a="n5More">Ver más</button>`;
};
/** La lista de la categoría abierta (st.br): cargando, el error, sus filas y su pie (moreHtml), que va en su hueco (#n5more): al
    pedir otra página cambia él y se añaden las filas nuevas, sin volver a pintar las que ya estaban (runBrowse).
    @param {any} b @param {any} attribution */
const browseHtml = (b, attribution) => {
  if (!b || b.state == 'loading')
    return html`<p class="n5-note n5-loading">Cargando la categoría…</p>`;
  if (b.state == 'error')
    return errorBlock(b.err, 'n5BrowseRetry');
  if (!b.rows.length && b.end)
    return html`<p class="n5-note">Esta categoría no tiene productos ahora mismo.</p>${attribution}`;
  return html`
    ${staleLine(b)}
    <p class="n5-note">Primero, los productos de España.</p>
    ${rowsHtml(b.rows, 'browse')}
    <div id="n5more">${moreHtml(b)}</div>
    ${attribution}`;
};
/** Lo de debajo del buscador: lo buscado; si no se busca nada, la lista de la categoría abierta; sin ella, las tarjetas y los
    elegidos hace poco. */
const resultsHtml = () => {
  const attribution = attributionLine();
  if (st.res)
    return searchHtml(st.res, attribution);
  if (st.cat)
    return browseHtml(st.br, attribution);
  return html`
    ${categoryCards()}
    <div id="n5hist">${historyList()}</div>
    <button class="n5-link" data-a="n5OldSearch">¿No está? Búscalo en internet, en Open Food Facts</button>
    ${attribution}`;
};
/** Vuelve a pintar solo los resultados (así no se pierde el foco del buscador). */
const renderResults = () => {
  const e = document.getElementById('n5res');
  if (e)
    e.innerHTML = resultsHtml();
};
ui.results = renderResults;
/** ¿Se está viendo la lista de la categoría abierta (y no lo buscado, ni otra cosa)? Entonces, su hueco del pie y su lista. */
const browseParts = () => {
  const more = st.res || !st.cat ? null : document.getElementById('n5more');
  const list = more && more.parentElement ? more.parentElement.querySelector('.n5-list') : null;
  return more && list ? { more, list } : null;
};
/** Pinta solo el pie de la lista de la categoría (st.br). Dice si ha podido (si no se está viendo esa lista, no). Mientras carga la
    página siguiente, el pie conserva el alto que tenía: «Cargando más…» mide menos que el botón y, con la lista al final, lo que se
    ve bajaría de golpe esa diferencia (y volvería a moverse al llegar las filas). */
const renderMore = () => {
  const p = browseParts();
  if (p) {
    p.more.style.minHeight = st.br.state == 'more' ? p.more.offsetHeight + 'px' : '';
    p.more.innerHTML = moreHtml(st.br);
  }
  return !!p;
};
/** Tras llegar una página más: añade sus filas (`add`) a la lista que ya está pintada, que tenía las de `before`, y pinta el pie.
    Dice si ha podido: si no se está viendo esa lista, si no tiene las filas que debería o si cambia el aviso de «sin conexión»,
    no, y se pinta todo. @param {any[]} add @param {any} before */
const appendRows = (add, before) => {
  const p = browseParts();
  if (!p || p.list.children.length != before.rows.length || !!st.br.stale != !!before.stale)
    return false;
  if (add.length)
    p.list.insertAdjacentHTML('beforeend', html`${add.map((x, k) => rowHtml(x, before.rows.length + k, 'browse'))}`);
  p.more.style.minHeight = '';
  p.more.innerHTML = moreHtml(st.br);
  return true;
};
/** Busca `q` ya, en la categoría abierta si la hay (si no, en todo el catálogo): cancela la anterior y descarta lo que llegue
    tarde. @param {string} q */
const runSearch = async (q) => {
  clearTimeout(searchTimer);
  const cat = apiCategory(st.cat);
  const prev = st.res;
  if (prev && prev.q == q && prev.cat == cat && (prev.state == 'loading' || prev.state == 'done'))
    return;
  if (searchCtl)
    searchCtl.abort();
  const ctl = searchCtl = new AbortController();
  const id = ++searchId;
  st.res = { q, cat, state: 'loading' };
  /* «Buscando…» ya está puesto desde que se empezó a escribir (scheduleSearch): no se pinta otra vez lo mismo */
  if (!prev || prev.state != 'wait' && prev.state != 'loading')
    renderResults();
  try {
    const r = await searchFoods(q, apiLang(), { signal: ctl.signal, category: cat });
    if (id != searchId)
      return;
    st.res = { q, cat, state: 'done', rows: r.rows, stale: r.stale };
  }
  catch (e) {
    if (id != searchId || e == 'aborted')
      return;
    st.res = { q, cat, state: 'error', err: e };
  }
  if (searchCtl === ctl)
    searchCtl = null;
  renderResults();
};
/** Lo que se escribe en el buscador: sin texto, las tarjetas (o la lista de la categoría abierta); con 1 o 2 caracteres, «escribe
    más»; con más, se busca al dejar de escribir. @param {string} v */
const scheduleSearch = v => {
  st.q = String(v || '').slice(0, QUERY_MAX);
  clearTimeout(searchTimer);
  const q = cleanQuery(st.q);
  const cat = apiCategory(st.cat);
  if (q.length < QUERY_MIN) {
    stopSearch();
    st.res = q ? { q, cat, state: 'short' } : null;
    if (!q && cat && (!st.br || st.br.cat != cat))
      runBrowse(false);
    renderResults();
    return;
  }
  const prev = st.res;
  if (!prev || prev.q != q || prev.cat != cat) {
    /* la búsqueda que esté en marcha es de otro texto: lo que llegue de ella ya no se pinta (antes se veía un momento, entre dos
       «Buscando…»). No se cancela hasta que salga la siguiente: si llega antes, queda guardada (api) por si se vuelve a ese texto */
    searchId++;
    st.res = { q, cat, state: 'wait' };
    /* «Buscando…» ya está puesto si se estaba esperando o buscando: no se vuelve a pintar (ni a leer en voz alta) a cada letra */
    if (!prev || prev.state != 'wait' && prev.state != 'loading')
      renderResults();
  }
  searchTimer = setTimeout(() => runSearch(q), SEARCH_DELAY);
};
/** La categoría abierta: su primera página o, con `more`, la siguiente, con el cursor de la última fila de la anterior (tal como
    llegó: api.browseCategory). Una sola carga a la vez: mientras una está en marcha, «Ver más» no pide otra. Las filas que ya
    estaban no se repiten. @param {boolean} more */
const runBrowse = async (more) => {
  const cat = apiCategory(st.cat);
  const lang = apiLang();
  const b = st.br;
  if (!cat || more && (!b || b.cat != cat || b.lang != lang || b.state != 'done' || b.end || !b.cursor))
    return;
  if (!more && b && b.cat == cat && b.lang == lang && b.state != 'error')
    return;
  if (browseCtl)
    browseCtl.abort();
  const ctl = browseCtl = new AbortController();
  const id = ++browseId;
  st.br = more ? { ...b, state: 'more', moreErr: '' } : { cat, lang, state: 'loading', rows: [], cursor: null, end: false };
  /* al pedir otra página solo cambia el pie de la lista */
  if (!more || !renderMore())
    renderResults();
  let first = -1;
  /** @type {any[]} */
  let add = [];
  try {
    const r = await browseCategory(cat, lang, { signal: ctl.signal, after: more ? b.cursor : null });
    if (id != browseId)
      return;
    /** @type {any[]} */
    const keep = more ? b.rows : [];
    const seen = new Set(keep.map(x => x.code));
    add = r.rows.filter((/** @type {any} */ x) => !seen.has(x.code) && !!seen.add(x.code));
    st.br = { cat, lang, state: 'done', rows: keep.concat(add), cursor: r.cursor, end: r.end || !r.cursor, stale: r.stale || more && b.stale };
    first = more && add.length ? keep.length : -1;
  }
  catch (e) {
    if (id != browseId || e == 'aborted')
      return;
    st.br = more ? { ...b, state: 'done', moreErr: e } : { cat, lang, state: 'error', err: e, rows: [], cursor: null, end: false };
  }
  if (browseCtl === ctl)
    browseCtl = null;
  /* la página siguiente (o su error) se añade a lo que hay; la primera, y lo que no se pueda añadir, se pinta de cero */
  if (!more || !appendRows(add, b))
    renderResults();
  /* tras «Ver más», el foco pasa a la primera fila nueva (el botón ya no está); si ha fallado y el foco se ha quedado sin sitio, a
     «Reintentar» */
  const row = /** @type {HTMLElement | null} */ (first >= 0 ? document.querySelector('#n5res .n5-row[data-v="browse"][data-i="' + first + '"]')
    : more && st.br.moreErr && document.activeElement == document.body ? document.querySelector('#n5more [data-a]') : null);
  if (row)
    row.focus({ preventScroll: true });
};
/** Para la búsqueda: la que está en marcha, la que iba a salir y lo que llegue tarde. */
const stopSearch = () => {
  clearTimeout(searchTimer);
  if (searchCtl)
    searchCtl.abort();
  searchCtl = null;
  searchId++;
};
/** Lo que confirmó el usuario de ese código para esta ficha (catalog.confirmedFor): la unidad, si la comprobación ya está hecha,
    la que confirmó la última vez (known) y si su confirmación ya no vale porque la ficha ha cambiado (reconfirm).
    @param {any} it @param {any} f */
const applyConfirmation = (it, f) => {
  const conf = confirmationOf(f.scanned);
  const c = confirmedFor(f, conf);
  it.u = c.u;
  it.checked = c.checked;
  it.known = c.u && conf && conf.u == c.u ? c.u : '';
  it.reconfirm = c.stale;
  it.unsure = false;
};
/** Abre la ficha del código `code` (de una lista, de los elegidos hace poco o del escáner: `from`), que se pide por `via`:
    'get' (get_food_v1, el código exacto de una fila) o 'scan' (lookup_food_v1, un código leído o escrito). Del servidor, o de la
    caché de las últimas 24 h solo para consultarla. Con `alt` (solo el escáner: el otro código de un UPC-E, libScanFound), si
    `code` no está, se prueba con `alt` y, si está, la ficha queda abierta con él (y con él se vuelve a pedir antes de anotar).
    `shown` es el código que se enseña si no está ninguno (el leído). @param {string} code @param {string} from @param {string} via
    @param {string} [alt] @param {string} [shown] */
const openFood = async (code, from, via, alt = '', shown = '') => {
  if (st.view == '')
    st.scroll = bodyScroll();
  if (detailCtl)
    detailCtl.abort();
  const ctl = detailCtl = new AbortController();
  const it = st.item = { code, alt, shown: shown || code, from, via, state: 'loading', r: null, err: '', u: '', checked: false, qty: '100', unsure: false, known: '', reconfirm: false, note: '' };
  st.view = 'detail';
  ui.paint();
  try {
    let r = await (via == 'scan' ? lookupFood(code, { signal: ctl.signal }) : getFood(code, { signal: ctl.signal }));
    if (st.item !== it || detailCtl !== ctl)
      return;
    if (r.status == 'not_found' && via == 'scan' && alt && alt != code) {
      const r2 = await lookupFood(alt, { signal: ctl.signal });
      if (st.item !== it || detailCtl !== ctl)
        return;
      if (r2.status != 'not_found') {
        r = r2;
        it.code = alt;
      }
    }
    it.r = r;
    it.state = 'done';
    if (r.food)
      applyConfirmation(it, r.food);
  }
  catch (e) {
    if (e == 'aborted' || st.item !== it)
      return;
    it.state = 'error';
    it.err = e;
  }
  ui.paint();
};
/** Las filas de la tabla de nutrientes por 100 (de la referencia). @param {Record<string, any>} n */
const nutrientRows = n => [['Energía', n.kcal, 'kcal', ''], ['Grasas', n.fat, 'g', ''], ['de las cuales saturadas', n.sat, 'g', 'n5-sub-row'], ['Hidratos de carbono', n.carbs, 'g', ''], ['de los cuales azúcares', n.sugar, 'g', 'n5-sub-row'], ['Fibra', n.fiber, 'g', ''], ['Proteínas', n.protein, 'g', ''], ['Sal', n.salt, 'g', '']];
/** La ficha de un producto que se puede anotar: nombre, marca, código, calidad, categoría, Nutri-Score, los nutrientes por 100,
    la referencia que hay que confirmar (con los indicios de la fuente, que no eligen nada), la comprobación de la etiqueta, la
    cantidad y «Añadir». @param {any} it */
const detailBlock = it => {
  const r = it.r;
  const f = r.food;
  const n = nutrients(f);
  const per = !it.u ? 'referencia pendiente de confirmar' : f.basis ? say `por 100 ${it.u}` : say `por 100 ${it.u}, según tu etiqueta`;
  /** las vitaminas y los minerales que tiene: [grupo ('vit' o 'min'), [campo, nombre, unidad]] @type {[string, string[]][]} */
  const micro = VITAMINS.map(v => /** @type {[string, string[]]} */ (['vit', v])).concat(MINERALS.map(v => /** @type {[string, string[]]} */ (['min', v]))).filter(([g, v]) => n[g][v[0]] != null);
  const unknown = VITAMINS.length + MINERALS.length - micro.length;
  const block = registerBlock(f, it.u, it.checked);
  const qty = validQty(it.qty);
  const offline = isOffline();
  const why = it.unsure ? '' : block == 'unit' ? 'Elige a qué se refieren los valores de tu etiqueta.' : block == 'check' ? 'Marca que has comprobado los valores con la etiqueta.' : block == 'mismatch' ? 'Esa no es la referencia de este producto.' : isNaN(qty) ? say `Escribe una cantidad entre ${fmtNum(QTY_MIN)} y ${fmtNum(QTY_MAX, 0)}.` : offline ? 'Sin conexión: para anotarlo hay que comprobar la ficha con el servidor.' : '';
  const hint = hintUnit(f);
  return html`
    <h2 class="n5-title n5-food-name">${foodName(f, LANG)}</h2>
    <p class="n5-food-meta">
      ${f.brand ? html`<span>${f.brand}</span>` : ''}
      <span>${f.scanned != f.code ? say `Código leído ${f.scanned} · ficha ${f.code}` : say `Código ${f.code}`}</span>
    </p>
    <div class="n5-tags">
      ${r.status == 'review' ? html`<span class="n5-tag n5-tag-warn">Revisar con la etiqueta</span>` : html`<span class="n5-tag">Sin alertas detectadas</span>`}
      ${f.cat ? html`<span class="n5-tag">${categoryName(f.cat)}</span>` : ''}
      ${f.es ? html`<span class="n5-tag">España</span>` : ''}
      ${r.stale ? html`<span class="n5-tag n5-tag-warn">Sin conexión: datos guardados</span>` : ''}
    </div>
    ${f.ns ? nutriScale(f.ns) : html`<p class="n5-note">Sin Nutri-Score en la Librería.</p>`}
    ${r.status == 'review' ? html`
      <p class="n5-msg n5-warn">Esta ficha tiene alguna alerta en sus datos: compara los valores con la etiqueta antes de anotarla.</p>` : ''}
    ${f.flag ? html`
      <p class="n5-msg n5-warn">
        Este producto comparte ficha con otros códigos que no coinciden del todo: compara los valores con tu envase.
      </p>` : ''}
    <div class="n5-card">
      <div class="n5-card-head"><b>Valores nutricionales</b><small>${per}</small></div>
      <table class="n5-table">
        <tbody>
          ${nutrientRows(n).map(x => html`<tr class="${x[3]}"><th scope="row">${tr(x[0])}</th><td>${fmtVal(x[1], x[2])}</td></tr>`)}
        </tbody>
      </table>
      ${micro.length ? html`
        <details class="n5-micro">
          <summary>${say `Vitaminas y minerales (${micro.length})`}</summary>
          <table class="n5-table">
            <tbody>${micro.map(([g, v]) => html`<tr><th scope="row">${tr(v[1])}</th><td>${fmtVal(n[g][v[0]], v[2])}</td></tr>`)}</tbody>
          </table>
        </details>` : ''}
      <small class="n5-legend">${say `«—» es sin dato (no es cero). Sin dato de ${unknown} de las 28 vitaminas y minerales.`}</small>
    </div>
    ${f.basis == 0 ? html`
      <div class="n5-card n5-basis">
        <b>Referencia nutricional pendiente de confirmar</b>
        <p class="n5-note">
          ${hint == 'g' ? 'Indicios de referencia en g; comprueba la etiqueta.' : hint == 'ml' ? 'Indicios de referencia en ml; comprueba la etiqueta.' : 'La Librería no sabe si estos valores son por 100 g o por 100 ml.'} Mira la etiqueta de tu envase: ¿a qué se refieren sus valores?
        </p>
        ${it.known ? html`
          <p class="n5-note">
            ${it.known == 'ml' ? 'La última vez confirmaste que los valores de tu etiqueta son por 100 ml.' : 'La última vez confirmaste que los valores de tu etiqueta son por 100 g.'}
          </p>` : ''}
        ${it.reconfirm ? html`
          <p class="n5-msg n5-warn">
            Los datos de esta ficha han cambiado desde tu última confirmación: vuelve a comprobarlos con tu etiqueta.
          </p>` : ''}
        <div class="n5-seg" role="group" aria-label="Referencia de los valores de la etiqueta">
          <button data-a="n5Unit" data-v="g" aria-pressed="${it.u == 'g' && !it.unsure ? 'true' : 'false'}">Por 100 g</button>
          <button data-a="n5Unit" data-v="ml" aria-pressed="${it.u == 'ml' && !it.unsure ? 'true' : 'false'}">Por 100 ml</button>
          <button data-a="n5Unit" data-v="?" aria-pressed="${it.unsure ? 'true' : 'false'}">No lo sé</button>
        </div>
        ${it.unsure ? html`
          <p class="n5-msg n5-warn">
            Sin la referencia no se puede calcular ni anotar desde la Librería. Puedes crear el alimento a mano con los valores de tu etiqueta.
          </p>
          <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>` : ''}
      </div>` : ''}
    ${it.unsure ? '' : html`
      ${checkNeeded(f) ? html`
        <label class="n5-check">
          <input type="checkbox" id="n5chk" data-c="n5Check"${it.checked ? ' checked' : ''}>
          <span>He comprobado en la etiqueta que estos valores coinciden</span>
        </label>
        <button class="n5-link" data-a="n5Manual">Los valores de mi etiqueta son distintos: crearlo a mano</button>` : ''}
      <label class="n5-field" for="n5qty">${it.u == 'ml' ? 'Cantidad (ml)' : it.u == 'g' ? 'Cantidad (g)' : 'Cantidad'}</label>
      <input id="n5qty" type="text" inputmode="decimal" autocomplete="off" value="${it.qty}" data-u="n5Qty"${it.u ? '' : ' disabled'}>
      <div id="n5pv" class="n5-card n5-preview" aria-live="polite">${qtyPreview(it)}</div>
      <button class="primary w-full" id="n5add" data-a="n5Add"${block || isNaN(qty) || offline ? ' disabled' : ''}>
        ${say `Añadir a ${mealLabel(st.meal)}`}
      </button>
      ${why ? html`<p class="n5-note" id="n5why">${why}</p>` : ''}`}
    ${it.note ? html`<p class="n5-msg n5-warn" id="n5note" role="alert">${it.note}</p>` : ''}
    ${attributionLine()}
    <p class="n5-note">La Librería revisa sus datos con reglas automáticas, no etiqueta a etiqueta.</p>`;
};
/** Lo que lleva la cantidad escrita: kcal, hidratos, proteínas y grasas (y fibra y sal), con «—» si no hay dato. @param {any} it */
const qtyPreview = it => {
  if (!it.r || !it.r.food || !it.u)
    return html`<p class="n5-note">Elige la referencia para calcular la cantidad.</p>`;
  const qty = validQty(it.qty);
  if (isNaN(qty))
    return html`<p class="n5-note">${say `Escribe una cantidad entre ${fmtNum(QTY_MIN)} y ${fmtNum(QTY_MAX, 0)}.`}</p>`;
  const n = nutrients(it.r.food);
  const v = k => perAmount(n[k], qty);
  const missing = ['kcal', 'carbs', 'protein', 'fat'].filter(k => n[k] == null);
  return html`
    <div class="n5-pv-kcal">${fmtVal(v('kcal'), 'kcal')}</div>
    <div class="n5-pv-macros">
      <span class="c-ctx">${say `Hidratos ${fmtVal(v('carbs'), 'g')}`}</span>
      <span class="c-ptx">${say `Proteínas ${fmtVal(v('protein'), 'g')}`}</span>
      <span class="c-gtx">${say `Grasas ${fmtVal(v('fat'), 'g')}`}</span>
    </div>
    <small class="n5-note">${say `Fibra ${fmtVal(v('fiber'), 'g')} · Sal ${fmtVal(v('salt'), 'g')}`}</small>
    ${missing.length ? html`<p class="n5-msg n5-warn">Faltan datos de este producto: los totales del día quedarán incompletos.</p>` : ''}`;
};
/** La ficha abierta (st.item): cargando, error, no está, hold o el producto. Su «Volver» (o «Escanear otro») va en la cabecera
    fija de la hoja (sheet.js). */
export const libraryDetail = () => {
  const it = st.item;
  if (!it)
    return '';
  if (it.state == 'loading')
    return html`<p class="n5-note n5-loading">Abriendo la ficha…</p>`;
  if (it.state == 'error')
    return errorBlock(it.err, 'n5DetailRetry');
  const r = it.r;
  if (r.status == 'not_found')
    return html`
      <h2 class="n5-title">No está en la Librería</h2>
      <p class="n5-note">
        ${say `El código ${it.shown || it.code} no está en el catálogo. Puedes crear el alimento a mano con los valores de su etiqueta.`}
      </p>
      <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>`;
  /* hold: sin la ficha (el servidor no la manda) y sin nada que la desbloquee; crearlo a mano no copia nada de ella */
  if (r.status == 'hold')
    return html`
      <h2 class="n5-title">No se puede anotar desde la Librería</h2>
      <p class="n5-msg n5-err">
        ${say `La ficha del código ${r.scanned} está bloqueada: sus datos tienen problemas o el producto no es un alimento.`}
      </p>
      <p class="n5-note">Si es un alimento y tienes el envase, puedes crearlo a mano con los valores de su etiqueta.</p>
      <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>`;
  return detailBlock(it);
};
/** Cancela lo que esté en marcha (al cerrar la hoja o salir de una categoría). */
export const libraryAbort = () => {
  stopSearch();
  if (browseCtl)
    browseCtl.abort();
  if (detailCtl)
    detailCtl.abort();
  browseCtl = detailCtl = null;
  browseId++;
};
onSheetClose.push(libraryAbort);
/* — manejadores (registros A / C / U) — */
U.n5LibSearch = scheduleSearch;
A.n5More = () => runBrowse(true);
A.n5BrowseRetry = () => {
  st.br = null;
  runBrowse(false);
};
A.n5Retry = () => {
  const q = st.res && st.res.q;
  if (q) {
    st.res = null;
    runSearch(q);
  }
};
A.n5Cat = (i, b) => {
  stopSearch();
  st.cat = cardOf(b.dataset.v) ? b.dataset.v : '';
  st.q = '';
  st.res = null;
  st.br = null;
  ui.paint();
  runBrowse(false);
};
A.n5CatBack = () => {
  libraryAbort();
  st.cat = '';
  st.q = '';
  st.res = null;
  st.br = null;
  ui.paint();
};
/* lo buscado en una categoría, otra vez en toda la Librería (también lo que no está clasificado) */
A.n5SearchAll = () => {
  const q = st.res && st.res.q;
  if (!q)
    return;
  libraryAbort();
  st.cat = '';
  st.br = null;
  st.res = null;
  st.q = q;
  ui.paint();
  runSearch(q);
};
A.n5Open = (i, b) => {
  const from = b.dataset.v == 'browse' ? 'browse' : 'search';
  const list = from == 'browse' ? st.br && st.br.rows : st.res && st.res.rows;
  const x = list && list[i];
  if (x)
    openFood(x.code, from, 'get');
};
A.n5History = i => {
  const x = historyOf()[i];
  if (x)
    openFood(x.c, 'history', historyVia(x));
};
A.n5Back = () => {
  const from = st.item && st.item.from;
  if (detailCtl)
    detailCtl.abort();
  st.item = null;
  if (from == 'scan') {
    A.n5Scan();
    return;
  }
  st.view = '';
  ui.paint();
  bodyScroll(st.scroll);
};
A.n5DetailRetry = () => {
  const it = st.item;
  if (it)
    openFood(it.code, it.from, it.via, it.alt, it.shown);
};
A.n5Unit = (i, b) => {
  const it = st.item;
  if (!it || !it.r || !it.r.food)
    return;
  const v = b.dataset.v;
  it.unsure = v == '?';
  it.u = v == 'g' || v == 'ml' ? v : '';
  it.checked = false;
  it.note = '';
  ui.paint(true);
};
C.n5Check = e => {
  if (st.item) {
    st.item.checked = !!e.checked;
    ui.paint(true);
  }
};
U.n5Qty = v => {
  const it = st.item;
  if (!it)
    return;
  it.qty = String(v).slice(0, 12);
  const pv = document.getElementById('n5pv');
  if (pv)
    pv.innerHTML = qtyPreview(it);
  const btn = /** @type {HTMLButtonElement | null} */ (document.getElementById('n5add'));
  if (btn && it.r && it.r.food)
    btn.disabled = !!registerBlock(it.r.food, it.u, it.checked) || isNaN(validQty(it.qty)) || isOffline();
};
A.n5Manual = () => {
  if (detailCtl)
    detailCtl.abort();
  st.item = null;
  st.view = '';
  st.tab = 'new';
  ui.paint();
};
A.n5OldSearch = () => A.openFoodSearch(st.meal);
/** Pinta la ficha con su aviso de «Añadir» (it.note, que va debajo del botón): se queda donde estaba (antes volvía arriba y el
    aviso quedaba fuera de la vista) y, si aun así el aviso no se ve entero (la ficha nueva puede medir más), se lleva a la vista. */
const paintNote = () => {
  ui.paint(true);
  const n = document.getElementById('n5note');
  if (n)
    n.scrollIntoView({ block: 'nearest' });
};
/* anotar: comprobado todo, con la ficha recién pedida al servidor por el mismo camino por el que se abrió (get_food_v1 o
   lookup_food_v1), una sola vez aunque se toque dos */
A.n5Add = async () => {
  const it = st.item;
  if (!it || !it.r || !it.r.food || st.busy)
    return;
  const qty = validQty(it.qty);
  if (registerBlock(it.r.food, it.u, it.checked) || isNaN(qty))
    return;
  st.busy = true;
  const btn = /** @type {HTMLButtonElement | null} */ (document.getElementById('n5add'));
  if (btn)
    btn.disabled = true;
  try {
    /* antes de anotar, la ficha otra vez del servidor (no de la caché), salvo si la enseñada llegó de él hace menos de FRESH_OK
       y desde entonces no ha llegado una versión del catálogo más nueva: si ha cambiado (sus datos, su calidad o su referencia),
       se enseña la nueva, la confirmación ya no vale y no se anota */
    const recent = !it.r.stale && Date.now() - (it.r.at || 0) < FRESH_OK && (it.r.rev || 0) >= catalogVersion();
    const r = recent ? it.r : await (it.via == 'scan' ? lookupFood(it.code, { fresh: true }) : getFood(it.code, { fresh: true }));
    if (st.item !== it)
      return;
    if (!r.food || r.food.fp != it.r.food.fp || r.food.code != it.r.food.code) {
      it.r = r;
      it.note = 'La ficha ha cambiado en el servidor: revísala antes de anotarla.';
      if (r.food)
        applyConfirmation(it, r.food);
      paintNote();
      return;
    }
    const f = r.food;
    const now = Date.now();
    const item = snapshot(f, it.u, qty, LANG, now);
    const k = dayKey(nutriDate());
    mealList(k, st.meal).push(/** @type {FoodItem} */ ( /** @type {any} */(item)));
    rememberPick(f.scanned, confirmation(it.u, it.checked, f.fp, now), { n: item.n, u: it.u, g: qty, v: it.via == 'scan' ? 's' : 'g' });
    noteAdd(st.meal);
    saveState(mealsPart(k), 'core');
    R();
    toast(say `Añadido a ${mealLabel(st.meal)}: ${item.n}`);
    const from = it.from;
    st.item = null;
    if (from == 'scan') {
      A.n5Scan();
      return;
    }
    st.view = '';
    ui.paint();
    bodyScroll(st.scroll);
  }
  catch (e) {
    if (st.item === it) {
      it.note = errorText(e);
      paintNote();
    }
  }
  finally {
    st.busy = false;
  }
};
/** Lo que dice el escáner al leer algo que no se busca. @param {string} t */
const scanText = t => {
  const e = document.getElementById('f2sm');
  if (e)
    e.textContent = tr(t);
};
/** El código que lee la cámara (o se escribe): si vale, su ficha. Un UPC-E (la cámara dice su formato) se busca por su UPC-A y,
    si no está, por sus 8 cifras: así no se confunde con un EAN-8 de otro producto con las mismas cifras. Unas 8 cifras escritas
    (o leídas sin formato) se buscan como están y, si no están y son un UPC-E válido, por su UPC-A (catalog.upcA).
    @param {string} code @param {string} [format] */
export const libScanFound = (code, format) => {
  if (format == 'upc_e') {
    const raw = String(code == null ? '' : code);
    const a = upcA(raw);
    if (!a) {
      scanText('Ese código UPC-E no se ha leído bien. Prueba otra vez o escríbelo.');
      return;
    }
    openFood(a, 'scan', 'scan', raw, raw);
    return;
  }
  const c = cleanCode(code);
  if (!c) {
    scanText('El código debe tener 8, 12, 13 o 14 cifras.');
    return;
  }
  openFood(c, 'scan', 'scan', c.length == 8 ? upcA(c) : '');
};
