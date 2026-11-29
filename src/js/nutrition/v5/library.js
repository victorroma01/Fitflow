/* ═══ nutrition/v5/library ═══
   Nutrición V5 (solo en la versión de pruebas). La pestaña Librería de la hoja «Añadir alimento»: el buscador del catálogo de
   Supabase (api.js), sus 16 tarjetas (categories.js), los elegidos hace poco, la ficha de un producto (también la del escáner) y
   anotarlo en la comida de destino.
   · Se busca al dejar de escribir (SEARCH_DELAY, 400 ms: el de la especificación del paso 9, que cuida el límite de 60
     consultas por minuto) y con 3 caracteres o más; lo que llega de una búsqueda anterior se descarta y la que está en marcha
     se cancela al escribir otra o al cerrar la hoja. Con la v1 no hay más páginas: si llegan las 30 que caben, se dice que son
     las primeras y que se afine la búsqueda.
   · Lo que depende de la API está en api.js (LIBRARY_API): con una tarjeta abierta se busca en su categoría si la API filtra
     por categorías (hoy no: se dice y se busca en todo el catálogo), cada fila enseña sus kcal y su Nutri-Score si la API los
     da (la v1 no: salen al abrir el producto; no se pide la ficha de cada fila) y «Ver más» sale si hay más páginas.
   · Anotar (especificación del paso 9, §3): la referencia (100 g o 100 ml) la dice el usuario, que mira su etiqueta; review y un
     grupo con conflicto piden comprobar los valores; hold no se anota nunca. Antes de anotar, la ficha se pide otra vez al
     servidor: si ha cambiado, se enseña la nueva y no se anota.
   Define: SEARCH_DELAY, searchTimer, searchCtl, searchId, attributionLine, ERRORS, errorText, retryable, detailCtl, HINTS, categoryCards, historyList, scope, libraryTab, rowKcal, countNote, resultsHtml, renderResults, runSearch, scheduleSearch, openFood, nutrientRows, detailBlock, qtyPreview, sameFood, libraryDetail, libraryAbort, scanText, libScanFound  · acciones/registros: 16
*/
import { LANG, dayKey } from '../../core/util.js';
import { say, tr } from '../../core/i18n.js';
import { toast } from '../../core/toast.js';
import { A, C, U } from '../../core/registry.js';
import { mealList, nutriDate, saveState } from '../../core/state.js';
import { mealsPart } from '../../core/parts.js';
import { R } from '../../core/render.js';
import { onSheetClose } from '../../core/ui.js';
import { isOffline } from '../../core/platform.js';
import { html } from '../../core/html.js';
import { MEDIA } from '../../data/media.js';
import { CATEGORIES, apiCategory, cardOf } from './categories.js';
import { MINERALS, QTY_MAX, QTY_MIN, QUERY_MAX, QUERY_MIN, SEARCH_LIMIT, VITAMINS, checkNeeded, cleanCode, cleanQuery, confirmation, foodName, nutrients, perAmount, registerBlock, snapshot, unitFor, validQty } from './catalog.js';
import { LIBRARY_API, lookupFood, searchFoods, apiWaitLeft } from './api.js';
import { nutriScoreBadge } from '../add.js';
import { bodyScroll, confirmationOf, fmtNum, fmtVal, ico, libData, mealLabel, noteAdd, nutriScale, rememberPick, st, ui } from './state.js';
/** Lo que se espera desde la última letra antes de buscar (ms). */
const SEARCH_DELAY = 400;
/** @type {any} */
let searchTimer = 0;
/** @type {AbortController | null} */
let searchCtl = null;
let searchId = 0;
/** La atribución que pide la licencia de los datos (ODbL 1.0) donde se enseñan: el buscador y cada ficha. */
const attributionLine = () => html`
  <p class="n5-attr">
    Datos de alimentos: <a href="https://world.openfoodfacts.org/data" target="_blank" rel="noopener noreferrer">Open Food Facts</a> — <a href="https://opendatacommons.org/licenses/odbl/1-0/"
        target="_blank" rel="noopener noreferrer">ODbL 1.0</a>
  </p>`;
/** Qué decir de cada error de la API (api.js). */
const ERRORS = {
  offline: 'Sin conexión. La Librería necesita internet; tus alimentos de «Alimentos» funcionan sin ella.',
  timeout: 'La Librería tarda demasiado en responder. Inténtalo otra vez.',
  session: 'Tu sesión no vale para la Librería. Cierra la sesión y vuelve a entrar.',
  forbidden: 'La Librería no permite esta consulta.',
  schema: 'La Librería no está disponible ahora mismo.',
  params: 'Esa búsqueda no vale: escribe de 3 a 120 caracteres.',
  server: 'La Librería tiene un problema ahora mismo. Inténtalo en un momento.',
  net: 'No se ha podido consultar la Librería. Comprueba la conexión.',
  bad: 'La Librería ha devuelto algo que no se puede usar. Inténtalo más tarde.'
};
/** El texto de un error de la API (los de límite, con lo que falta para poder seguir). @param {any} e */
const errorText = e => e == 'limit' || e == 'busy' ? say `Has hecho muchas consultas seguidas. Espera ${Math.max(1, apiWaitLeft())} s y vuelve a probar.` : tr(ERRORS[ /** @type {keyof ERRORS} */(e)] || ERRORS.net);
/** ¿Tiene sentido «Reintentar»? (no con la sesión, los permisos o el esquema: repetir no lo arregla) @param {any} e */
const retryable = e => !['session', 'forbidden', 'schema', 'params'].includes(e);
/** @type {AbortController | null} */
let detailCtl = null;
/** Lo que dice la fuente de la referencia (basis_hint), sin confirmar: solo se enseña, no elige nada. */
const HINTS = { 11: 'La fuente apunta a 100 g, sin confirmar.', 12: 'La fuente apunta a 100 ml, sin confirmar.', 21: 'La fuente apunta a 100 g, sin confirmar.', 22: 'La fuente apunta a 100 ml, sin confirmar.', 31: 'La fuente da los valores por ración, sin confirmar.', 32: 'La fuente da los valores por ración, sin confirmar.', 40: 'La fuente se contradice sobre la referencia.', 50: 'La fuente no dice la referencia.', 60: 'La fuente tiene varias filas para este producto.' };
/* las 16 tarjetas, en dos columnas y en su orden */
const categoryCards = () => html`
  <div class="n5-cats">
    ${CATEGORIES.map(c => html`
      <button class="n5-cat" data-a="n5Cat" data-v="${c[0]}">
        <img src="${( /** @type {any} */(MEDIA).nutri || {})[c[0]] || ''}" alt="" width="49" height="44" draggable="false">
        <span class="n5-cat-line" aria-hidden="true"></span>
        <b>${tr(c[1])}</b>
        ${ico('next', 13)}
      </button>`)}
  </div>`;
/* los elegidos hace poco (S.foodLib.h): abren su ficha, que se pide al servidor */
const historyList = () => {
  const h = libData().h.filter(x => x && typeof x.c == 'string' && typeof x.n == 'string').slice(0, 8);
  return h.length ? html`
    <h3 class="n5-sub">Elegidos hace poco</h3>
    <div class="n5-list">
      ${h.map((x, i) => html`
        <button class="n5-row" data-a="n5History" data-i="${i}">
          <span class="n5-row-main"><b>${x.n}</b><small>${fmtNum(x.g)} ${x.u == 'ml' ? 'ml' : 'g'}</small></span>
          ${ico('next', 16)}
        </button>`)}
    </div>` : '';
};
/** La categoría real por la que se filtra la búsqueda: la de la tarjeta abierta, si la API filtra por categorías
    (LIBRARY_API.category y su código en categories.js); si no, '' y se busca en todo el catálogo (hoy, siempre). */
const scope = () => LIBRARY_API.category && st.cat ? apiCategory(st.cat) : '';
/** La pestaña Librería: el buscador y, sin búsqueda, las tarjetas; con una tarjeta abierta, su nombre, «volver» y sus búsquedas
    sugeridas. Mientras la API no filtre por categorías, lo dice: lo sugerido y lo escrito buscan en todo el catálogo. Cuando
    filtre, la misma vista busca dentro de la categoría (scope), sin cambiar nada más. */
export const libraryTab = () => {
  const c = st.cat ? cardOf(st.cat) : null;
  const inCat = !!(c && scope());
  return html`
    <h2 class="n5-title">Librería</h2>
    <div class="n5-search">
      ${ico('search', 18)}
      <input id="n5q" type="search" enterkeyhint="search" autocomplete="off" maxlength="${QUERY_MAX}" value="${st.q}"
          placeholder="${inCat ? say `Buscar en ${tr(c[1])}…` : 'Buscar alimento, marca o producto…'}"
          aria-label="${inCat ? say `Buscar en la categoría ${tr(c[1])}` : 'Buscar en la Librería: alimento, marca o producto'}"
          data-u="n5LibSearch">
    </div>
    ${c ? html`
      <div class="n5-cat-head">
        <button class="n5-round" data-a="n5CatBack" aria-label="Volver a las categorías">${ico('back', 18)}</button>
        <b>${tr(c[1])}</b>
      </div>
      ${inCat ? '' : html`
        <p class="n5-note">
          Las categorías aún no filtran la Librería: estas búsquedas sugeridas, y lo que escribas, buscan en todo el catálogo.
        </p>`}
      <div class="n5-chips" role="group" aria-label="Búsquedas sugeridas">
        ${c[2].map(q => html`<button class="chip" data-a="n5Suggest" data-v="${tr(q)}">${tr(q)}</button>`)}
      </div>` : ''}
    <div id="n5res" aria-live="polite">${resultsHtml()}</div>`;
};
/** Las kcal de una fila (por 100 de su referencia, que sin confirmar se dice así), si la API las da: la v1 no. @param {any} x */
const rowKcal = x => x.kcal == null ? '' : html`
  <span class="n5-kcal">
    ${fmtVal(x.kcal, 'kcal')}
    <small>${x.basis == 1 ? '/100 g' : x.basis == 2 ? '/100 ml' : tr('/100 g o ml')}</small>
  </span>`;
/** Cuántas son: todas las que hay o, si llegan las que caben (30, la v1 sin más páginas), que son las primeras. @param {any} r */
const countNote = r => {
  const n = r.rows.length;
  if (n >= SEARCH_LIMIT && !LIBRARY_API.pages)
    return say `Las ${n} primeras coincidencias: si no está, afina la búsqueda o añade la marca.`;
  return n == 1 ? tr('Una coincidencia.') : say `${n} coincidencias.`;
};
/** Lo de debajo del buscador: las tarjetas (o nada, con una abierta), «escribe más», buscando, los resultados o el error. */
const resultsHtml = () => {
  const r = st.res;
  const attribution = attributionLine();
  if (!r)
    return st.cat ? attribution : html`
      ${categoryCards()}
      ${historyList()}
      <button class="n5-link" data-a="n5OldSearch">¿No está? Búscalo en internet con el buscador de antes (Open Food Facts)</button>
      ${attribution}`;
  if (r.state == 'short')
    return html`<p class="n5-note">Escribe al menos 3 letras.</p>`;
  if (r.state == 'wait' || r.state == 'loading' || r.state == 'more' && !r.rows)
    return html`<p class="n5-note n5-loading">Buscando…</p>`;
  if (r.state == 'error')
    return html`
      <p class="n5-msg n5-err" role="alert">${errorText(r.err)}</p>
      ${retryable(r.err) ? html`<button class="w-full" data-a="n5Retry">Reintentar</button>` : ''}`;
  if (!r.rows.length)
    return html`
      <p class="n5-note">
        ${say `No hay nada para «${r.q}» en la Librería. Prueba con otra palabra, con la marca o con el código de barras.`}
      </p>
      <button class="n5-link" data-a="n5OldSearch">Buscarlo en internet con el buscador de antes (Open Food Facts)</button>`;
  return html`
    ${r.stale ? html`<p class="n5-msg n5-warn">Sin conexión: resultados guardados de antes.</p>` : ''}
    <p class="n5-note">${countNote(r)}</p>
    <div class="n5-list">
      ${r.rows.map((/** @type {any} */ x, /** @type {number} */ i) => html`
        <button class="n5-row" data-a="n5Open" data-i="${i}">
          <span class="n5-row-main"><b>${x.name}</b>${x.brand ? html`<small>${x.brand}</small>` : ''}</span>
          ${rowKcal(x)}
          ${nutriScoreBadge(x.ns)}
          ${x.q == 'review' ? html`<span class="n5-tag n5-tag-warn">Revisar</span>` : ''}
          ${ico('next', 16)}
        </button>`)}
    </div>
    ${r.state == 'more' ? html`<p class="n5-note n5-loading">Cargando más…</p>` : r.moreErr ? html`<p class="n5-msg n5-err" role="alert">${errorText(r.moreErr)}</p>` : ''}
    ${r.more && r.state != 'more' ? html`<button class="w-full n5-secondary" data-a="n5More">Ver más resultados</button>` : ''}
    ${attribution}`;
};
/** Vuelve a pintar solo los resultados (así no se pierde el foco del buscador). */
const renderResults = () => {
  const e = document.getElementById('n5res');
  if (e)
    e.innerHTML = resultsHtml();
};
ui.results = renderResults;
/** Busca `q` ya (en la categoría de scope, si la hay): cancela la anterior y descarta lo que llegue tarde. Con `page` (solo si la
    API tiene más páginas), la página siguiente de la misma búsqueda, que se añade a lo que ya se ve.
    @param {string} q @param {number} [page] */
const runSearch = async (q, page = 0) => {
  clearTimeout(searchTimer);
  const cat = scope();
  const prev = st.res;
  const same = !!prev && prev.q == q && prev.cat == cat;
  if (!page && same && (prev.state == 'loading' || prev.state == 'done'))
    return;
  if (searchCtl)
    searchCtl.abort();
  const ctl = searchCtl = new AbortController();
  const id = ++searchId;
  /** @type {any[]} */
  const keep = page && same && Array.isArray(prev.rows) ? prev.rows : [];
  st.res = page && same ? { ...prev, state: 'more', moreErr: '' } : { q, cat, state: 'loading' };
  renderResults();
  try {
    const r = await searchFoods(q, LANG == 'en' ? 'en' : 'es', { signal: ctl.signal, category: cat, page });
    if (id != searchId)
      return;
    const seen = new Set(keep.map(x => x.code));
    st.res = { q, cat, state: 'done', rows: keep.concat(r.rows.filter((/** @type {any} */ x) => !seen.has(x.code))), more: !!r.more, page, stale: r.stale };
  }
  catch (e) {
    if (id != searchId || e == 'aborted')
      return;
    st.res = page && same ? { ...prev, state: 'done', moreErr: e } : { q, cat, state: 'error', err: e };
  }
  if (searchCtl === ctl)
    searchCtl = null;
  renderResults();
};
/** Lo que se escribe en el buscador: sin texto, las tarjetas; con 1 o 2 caracteres, «escribe más»; con más, se busca al dejar
    de escribir. @param {string} v */
const scheduleSearch = v => {
  st.q = String(v || '').slice(0, QUERY_MAX);
  clearTimeout(searchTimer);
  const q = cleanQuery(st.q);
  if (q.length < QUERY_MIN) {
    if (searchCtl)
      searchCtl.abort();
    searchCtl = null;
    searchId++;
    st.res = q ? { q, state: 'short' } : null;
    renderResults();
    return;
  }
  if (!st.res || st.res.q != q || st.res.cat != scope())
    st.res = { q, cat: scope(), state: 'wait' };
  renderResults();
  searchTimer = setTimeout(() => runSearch(q), SEARCH_DELAY);
};
/** Abre la ficha del código `code` (de una búsqueda, de los elegidos hace poco o del escáner: `from`). Se pide al servidor (o
    sale de la caché de las últimas 24 h, solo para consultarla). @param {string} code @param {string} from */
const openFood = async (code, from) => {
  if (st.view == '')
    st.scroll = bodyScroll();
  if (detailCtl)
    detailCtl.abort();
  const ctl = detailCtl = new AbortController();
  st.item = { code, from, state: 'loading', r: null, err: '', u: '', checked: false, qty: '100', unsure: false, note: '' };
  st.view = 'detail';
  ui.paint();
  try {
    const r = await lookupFood(code, { signal: ctl.signal });
    if (!st.item || st.item.code != code || detailCtl !== ctl)
      return;
    st.item.r = r;
    st.item.state = 'done';
    if (r.food) {
      const conf = confirmationOf(r.food.scanned);
      st.item.u = unitFor(r.food, conf);
      st.item.checked = !!(st.item.u && conf && conf.ok && conf.u == st.item.u);
    }
  }
  catch (e) {
    if (e == 'aborted' || !st.item || st.item.code != code)
      return;
    st.item.state = 'error';
    st.item.err = e;
  }
  ui.paint();
};
/** Las filas de la tabla de nutrientes por 100 (de la referencia). @param {Record<string, any>} n */
const nutrientRows = n => [['Energía', n.kcal, 'kcal', ''], ['Grasas', n.fat, 'g', ''], ['de las cuales saturadas', n.sat, 'g', 'n5-sub-row'], ['Hidratos de carbono', n.carbs, 'g', ''], ['de los cuales azúcares', n.sugar, 'g', 'n5-sub-row'], ['Fibra', n.fiber, 'g', ''], ['Proteínas', n.protein, 'g', ''], ['Sal', n.salt, 'g', '']];
/** La ficha de un producto que se puede anotar: nombre, marca, códigos, calidad, Nutri-Score, la referencia que hay que
    confirmar, los nutrientes por 100, la comprobación de la etiqueta, la cantidad y «Añadir». @param {any} it */
const detailBlock = it => {
  const r = it.r;
  const f = r.food;
  const n = nutrients(f);
  const per = it.u ? say `por 100 ${it.u}` : 'por 100 g o 100 ml, según tu etiqueta';
  /** las vitaminas y los minerales que tiene: [grupo ('vit' o 'min'), [campo, nombre, unidad]] @type {[string, string[]][]} */
  const micro = VITAMINS.map(v => /** @type {[string, string[]]} */ (['vit', v])).concat(MINERALS.map(v => /** @type {[string, string[]]} */ (['min', v]))).filter(([g, v]) => n[g][v[0]] != null);
  const unknown = VITAMINS.length + MINERALS.length - micro.length;
  const block = registerBlock(f, it.u, it.checked);
  const qty = validQty(it.qty);
  const offline = isOffline();
  const why = it.unsure ? '' : block == 'unit' ? 'Elige a qué se refieren los valores de tu etiqueta.' : block == 'check' ? 'Marca que has comprobado los valores con la etiqueta.' : block == 'mismatch' ? 'Esa no es la referencia de este producto.' : isNaN(qty) ? say `Escribe una cantidad entre ${fmtNum(QTY_MIN)} y ${fmtNum(QTY_MAX, 0)}.` : offline ? 'Sin conexión: para anotarlo hay que comprobar la ficha con el servidor.' : '';
  return html`
    <h2 class="n5-title n5-food-name">${foodName(f, LANG)}</h2>
    <p class="n5-food-meta">
      ${f.brand ? html`<span>${f.brand}</span>` : ''}
      <span>${f.scanned != f.code ? say `Código leído ${f.scanned} · ficha ${f.code}` : say `Código ${f.code}`}</span>
    </p>
    <div class="n5-tags">
      ${r.status == 'review' ? html`<span class="n5-tag n5-tag-warn">Revisar con la etiqueta</span>` : html`<span class="n5-tag">Sin alertas detectadas</span>`}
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
          ${HINTS[ /** @type {keyof HINTS} */(f.scannedHint || f.hint)] ? tr(HINTS[ /** @type {keyof HINTS} */(f.scannedHint || f.hint)]) : 'La fuente no confirma si los valores son por 100 g o por 100 ml.'} Mira la etiqueta de tu envase: ¿a qué se refieren sus valores?
        </p>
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
    ${checkNeeded(f) && !it.unsure ? html`
      <label class="n5-check">
        <input type="checkbox" data-c="n5Check"${it.checked ? ' checked' : ''}>
        <span>He comprobado en la etiqueta que estos valores coinciden</span>
      </label>` : ''}
    ${it.unsure ? '' : html`
      <label class="n5-field" for="n5qty">${it.u == 'ml' ? 'Cantidad (ml)' : it.u == 'g' ? 'Cantidad (g)' : 'Cantidad'}</label>
      <input id="n5qty" type="text" inputmode="decimal" autocomplete="off" value="${it.qty}" data-u="n5Qty"${it.u ? '' : ' disabled'}>
      <div id="n5pv" class="n5-card n5-preview" aria-live="polite">${qtyPreview(it)}</div>
      <button class="primary w-full" id="n5add" data-a="n5Add"${block || isNaN(qty) || offline ? ' disabled' : ''}>
        ${say `Añadir a ${mealLabel(st.meal)}`}
      </button>
      ${why ? html`<p class="n5-note" id="n5why">${why}</p>` : ''}`}
    ${it.note ? html`<p class="n5-msg n5-warn" role="alert">${it.note}</p>` : ''}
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
/** ¿Dice lo mismo la ficha de ahora que la enseñada? (estado, referencia y todos sus valores) @param {any} a @param {any} b */
const sameFood = (a, b) => JSON.stringify([a.status, a.basis, a.code, nutrients(a)]) == JSON.stringify([b.status, b.basis, b.code, nutrients(b)]);
/** La ficha abierta (st.item): cargando, error, no está, hold o el producto. Su «Volver» (o «Escanear otro») va en la cabecera
    fija de la hoja (sheet.js). */
export const libraryDetail = () => {
  const it = st.item;
  if (!it)
    return '';
  if (it.state == 'loading')
    return html`<p class="n5-note n5-loading">Abriendo la ficha…</p>`;
  if (it.state == 'error')
    return html`
      <p class="n5-msg n5-err" role="alert">${errorText(it.err)}</p>
      ${retryable(it.err) ? html`<button class="w-full" data-a="n5DetailRetry">Reintentar</button>` : ''}`;
  const r = it.r;
  if (r.status == 'not_found')
    return html`
      <h2 class="n5-title">No está en la Librería</h2>
      <p class="n5-note">
        ${say `El código ${it.code} no está en el catálogo. Puedes crear el alimento a mano con los valores de su etiqueta.`}
      </p>
      <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>`;
  if (r.status == 'hold')
    return html`
      <h2 class="n5-title">No se puede anotar desde la Librería</h2>
      <p class="n5-msg n5-err">${say `La ficha del código ${r.scanned} tiene problemas detectados en sus datos y está bloqueada.`}</p>
      <p class="n5-note">Si tienes el envase, puedes crear el alimento a mano con los valores de su etiqueta.</p>
      <button class="w-full" data-a="n5Manual">Crear a mano en «Nuevo»</button>`;
  return detailBlock(it);
};
/** Cancela lo que esté en marcha (al cerrar la hoja). */
export const libraryAbort = () => {
  clearTimeout(searchTimer);
  if (searchCtl)
    searchCtl.abort();
  if (detailCtl)
    detailCtl.abort();
  searchCtl = detailCtl = null;
  searchId++;
};
onSheetClose.push(libraryAbort);
/* — manejadores (registros A / C / U) — */
U.n5LibSearch = scheduleSearch;
A.n5More = () => {
  const r = st.res;
  if (r && r.more && r.state == 'done')
    runSearch(r.q, (r.page || 0) + 1);
};
A.n5Retry = () => {
  const q = st.res && st.res.q;
  if (q) {
    st.res = null;
    runSearch(q);
  }
};
A.n5Cat = (i, b) => {
  st.cat = b.dataset.v;
  st.q = '';
  st.res = null;
  ui.paint();
};
A.n5CatBack = () => {
  st.cat = '';
  st.q = '';
  st.res = null;
  libraryAbort();
  ui.paint();
};
A.n5Suggest = (i, b) => {
  const q = String(b.dataset.v || '').slice(0, QUERY_MAX);
  const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('n5q'));
  if (inp)
    inp.value = q;
  scheduleSearch(q);
  if (cleanQuery(q).length >= QUERY_MIN)
    runSearch(cleanQuery(q));
};
A.n5Open = i => {
  const x = st.res && st.res.rows && st.res.rows[i];
  if (x)
    openFood(x.code, 'search');
};
A.n5History = i => {
  const x = libData().h[i];
  if (x && cleanCode(x.c))
    openFood(x.c, 'history');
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
  if (st.item)
    openFood(st.item.code, st.item.from);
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
  ui.paint();
};
C.n5Check = e => {
  if (st.item) {
    st.item.checked = !!e.checked;
    ui.paint();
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
/* anotar: comprobado todo, con la ficha recién pedida al servidor, una sola vez aunque se toque dos */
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
    /* antes de anotar, la ficha otra vez del servidor (no de la caché): si ha cambiado, se enseña la nueva y no se anota */
    const r = await lookupFood(it.code, { fresh: true });
    if (st.item !== it)
      return;
    if (!r.food || !sameFood(r.food, it.r.food)) {
      it.r = r;
      it.note = 'La ficha ha cambiado en el servidor: revísala antes de anotarla.';
      if (r.food) {
        it.u = unitFor(r.food, confirmationOf(r.food.scanned));
        it.checked = false;
      }
      ui.paint();
      return;
    }
    const f = r.food;
    const now = Date.now();
    const item = snapshot(f, it.u, qty, LANG, now);
    const k = dayKey(nutriDate());
    mealList(k, st.meal).push(/** @type {FoodItem} */ ( /** @type {any} */(item)));
    rememberPick(f.scanned, confirmation(it.u, it.checked, now), { n: item.n, u: it.u, g: qty });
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
      ui.paint();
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
/** El código que lee la cámara (o se escribe): si vale, su ficha; un UPC-E no se convierte (aún no hay una regla comprobada).
    @param {string} code @param {string} [format] */
export const libScanFound = (code, format) => {
  if (format == 'upc_e') {
    scanText('Ese código es UPC-E y la Librería aún no lo admite. Escribe el código EAN del envase, si lo tiene.');
    return;
  }
  const c = cleanCode(code);
  if (!c) {
    scanText('El código debe tener 8, 12, 13 o 14 cifras.');
    return;
  }
  openFood(c, 'scan');
};
