/* ═══ nutrition/v5/library ═══
   Nutrición V5 (solo en la versión de pruebas). La pestaña Librería de la hoja «Añadir alimento»: el buscador del catálogo de
   Supabase (api.js, API v2), sus 16 categorías reales (categories.js) y los elegidos hace poco (recent.js). La ficha de un
   producto y anotarlo, en detail.js; los errores y la atribución, en messages.js.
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
   Define: SEARCH_DELAY, searchTimer, searchCtl, searchId, browseCtl, browseId, apiLang, cardsHtml, categoryCards, libraryTab, rowNow, rowKcal, rowHtml, rowsHtml, countNote, staleLine, searchHtml, moreHtml, browseHtml, resultsHtml, renderResults, browseParts, renderMore, appendRows, runSearch, scheduleSearch, runBrowse, stopSearch, libraryAbort  · acciones/registros: 9
*/
import { LANG } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { A, U } from '../../core/registry.js';
import { onSheetClose } from '../../core/ui.js';
import { html } from '../../core/html.js';
import { MEDIA } from '../../data/media.js';
import { nutriScoreBadge } from '../add.js';
import { CATEGORIES, apiCategory, cardOf, categoryName } from './categories.js';
import { QUERY_MAX, QUERY_MIN, SEARCH_LIMIT, cleanQuery } from './catalog.js';
import { browseCategory, searchFoods } from './api.js';
import { detailAbort, openFood } from './detail.js';
import { attributionLine, errorBlock } from './messages.js';
import { historyList } from './recent.js';
import { verifiedOf } from '../verificar/verificados.js';
import { fmtVal, ico, kcalNow, st, ui } from './state.js';
/** Lo que se espera desde la última letra antes de buscar (ms). */
const SEARCH_DELAY = 400;
/** @type {any} */
let searchTimer = 0;
/** @type {AbortController | null} */
let searchCtl = null;
let searchId = 0;
/* la carga de una página de la categoría abierta (una sola a la vez) */
/** @type {AbortController | null} */
let browseCtl = null;
let browseId = 0;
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
/** Una fila con lo que vale ahora: sus kcal (./state, kcalNow) y, si el producto está verificado (nutrition/verificar), su referencia y sin alertas.
    @param {any} x */
const rowNow = x => {
  const r = verifiedOf(x.code);
  return { ...x, kcal: kcalNow(x), ...r ? { basis: r[8], q: 'ver' } : {} };
};
/** Las kcal de una fila (rowNow), por 100 de su referencia: mientras el servidor no la confirme (basis 0), con
    «referencia pendiente de confirmar» junto al valor (no se rotula como si fuera por 100 g o por 100 ml); sin dato, «—». @param {any} x */
const rowKcal = x => html`
  <small class="n5-kcal">
    ${x.kcal == null ? '— kcal' : html`
      ${fmtVal(x.kcal, 'kcal')} · ${x.basis == 1 ? 'por 100 g' : x.basis == 2 ? 'por 100 ml' : 'referencia pendiente de confirmar'}`}
  </small>`;
/** Una fila de una lista (`from`: 'search' o 'browse'; `i`: su sitio en ella): nombre, marca, kcal, Nutri-Score y «Revisar» en
    review o «Verificado». @param {any} x  rowNow @param {number} i @param {string} from */
const rowHtml = (x, i, from) => html`
  <button class="n5-row" data-a="n5Open" data-v="${from}" data-i="${i}">
    <span class="n5-row-main"><b>${x.name}</b>${x.brand ? html`<small>${x.brand}</small>` : ''}${rowKcal(x)}</span>
    ${nutriScoreBadge(x.ns)}
    ${x.q == 'review' ? html`<span class="n5-tag n5-tag-warn">Revisar</span>` : x.q == 'ver' ? html`<span class="n5-tag n5-tag-ok">Verificado</span>` : ''}
    ${ico('next', 16)}
  </button>`;
/** Las filas de una lista. @param {any[]} rows @param {string} from */
const rowsHtml = (rows, from) => html`<div class="n5-list">${rows.map((x, i) => rowHtml(rowNow(x), i, from))}</div>`;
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
    «Reintentar») o que no hay más. Mientras carga, es el mismo botón, apagado y sin acción: mide lo mismo que «Ver más», así que
    lo que se ve no se mueve (una nota suelta mide menos y, con la lista al final, todo bajaba esa diferencia y, en Safari y
    Firefox, se quedaba movido). @param {any} b */
const moreHtml = b => {
  if (b.state == 'more')
    return html`<button class="w-full n5-secondary n5-more-wait" disabled aria-busy="true">Cargando más…</button>`;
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
/** Pinta solo el pie de la lista de la categoría (st.br). Dice si ha podido (si no se está viendo esa lista, no). */
const renderMore = () => {
  const p = browseParts();
  if (p)
    p.more.innerHTML = moreHtml(st.br);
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
    p.list.insertAdjacentHTML('beforeend', html`${add.map((x, k) => rowHtml(rowNow(x), before.rows.length + k, 'browse'))}`);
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
/** Cancela lo que esté en marcha (al cerrar la hoja o salir de una categoría). */
export const libraryAbort = () => {
  stopSearch();
  detailAbort();
  if (browseCtl)
    browseCtl.abort();
  browseCtl = null;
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
A.n5OldSearch = () => A.openFoodSearch(st.meal);
