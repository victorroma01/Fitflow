/* ═══ nutrition/v5/api ═══
   Nutrición V5 (solo en la versión de pruebas: src/js/nutrition/v5/README.md). Lo que se le puede preguntar a la Librería, en
   Supabase: buscar por texto, en todo el catálogo o en una categoría (searchFoods), las páginas de una categoría
   (browseCategory), la ficha de una fila de cualquier lista, con su código tal cual (getFood), la del escáner y del código
   escrito, que resuelve los códigos alternativos (lookupFood), y varios códigos a la vez (lookupFoods). Cómo se llama, los límites
   y los errores, en request.js; lo guardado y la versión del catálogo, en cache.js; la forma de cada respuesta, en catalog.js.
   · Nada se precarga y no se pide la ficha de cada fila: las kcal y el Nutri-Score llegan en las listas.
   · Listas más ligeras (desde el 05-12-2026): 20 filas (SEARCH_LIMIT) y solo las columnas que se usan (LIST_COLS, con el
     parámetro select de PostgREST: sin original_name, que la búsqueda da igual que display_name, ni auto_registration_allowed,
     que siempre es false). Las fichas llegan del servidor sin sus campos vacíos: lo que no está vale como null.
   · Las claves de lo guardado llevan la versión de la API y de los datos. Sin conexión se enseña lo guardado aunque haya caducado
     (stale), avisando; una ficha guardada vale para consultarla, pero antes de anotarla se vuelve a pedir (`fresh`), salvo la que
     se pidió al servidor hace menos de 2 minutos (detail.js).
   · Lo que no vale (un texto corto, un código que no lo es, medio cursor…) no sale: 'params'.
   Define: BATCH_MAX, BATCH_PER_HIT, LIST_COLS, BROWSE_COLS, listed, searchFoods, browseCategory, record, getFood, lookupFood, lookupFoods
*/
import { DATA_REV, QUERY_MAX, QUERY_MIN, SEARCH_LIMIT, cleanQuery, code14, listCode, offCode, parseBrowse, parseGet, parseLookup, parseLookups, parseSearch } from './catalog.js';
import { LISTS, RECORDS, cacheGet, cachePut, checkGet, checkPut } from './cache.js';
import { LIBRARY_API, askLibrary, checkOwner, shared } from './request.js';
/** Varios códigos en una llamada (lookup_foods_v1): cuántos como mucho y cuántos cuentan como una consulta en los límites (los
    del servidor y el propio: un lote de 30 son 3). */
export const BATCH_MAX = 30;
const BATCH_PER_HIT = 10;
/** Las columnas que se piden de cada fila de una búsqueda y de una página de categoría (esta, con su cursor). */
const LIST_COLS = 'code,display_name,brand,in_spain,quality_status,basis,basis_hint,basis_group_flag,kcal_x10,nutriscore,category_id';
const BROWSE_COLS = LIST_COLS + ',cursor_bucket,cursor_pos';
/** Una lista (búsqueda o página de una categoría): la guardada si vale; si no, del servidor, y se guarda. Sin conexión, la
    guardada de antes aunque haya caducado (stale). @param {string} key @param {string} fn @param {Record<string, any>} body
    @param {(j: any) => any} parse @param {string} sel @param {AbortSignal} [signal] */
const listed = async (key, fn, body, parse, sel, signal) => {
  const hit = cacheGet(LISTS, key);
  if (hit)
    return { ...hit.v, cached: true, stale: false };
  try {
    const { v, r } = await shared(key, () => askLibrary(fn, body, parse, { signal, sel }), signal);
    cachePut(LISTS, key, v, r);
    return { ...v, cached: false, stale: false };
  }
  catch (e) {
    const old = e == 'offline' && cacheGet(LISTS, key, true);
    if (old)
      return { ...old.v, cached: true, stale: true };
    throw e;
  }
};
/** Busca en la Librería (search_foods_v2): { rows, cached, stale } (stale: sin conexión, lo guardado de antes). `q` tiene que
    valer (de 3 a 120 caracteres; si no, 'params' sin llamar) y `lang` es 'es' o 'en'. En `o`: signal, para cancelarla, y
    category, la categoría (1–16) en la que se busca; sin ella, en todo el catálogo (p_category_id null: también lo que no
    está clasificado). Sin más páginas: una sola llamada por lista.
    @param {string} q @param {string} lang @param {{ signal?: AbortSignal, category?: number }} [o] */
export const searchFoods = (q, lang, o = {}) => {
  checkOwner();
  const query = cleanQuery(q);
  const category = o.category || 0;
  if (query.length < QUERY_MIN || query.length > QUERY_MAX || !Number.isInteger(category) || category < 0 || category > 16)
    return Promise.reject('params');
  const key = ['s', LIBRARY_API.version, DATA_REV, lang, SEARCH_LIMIT, category, query.toLowerCase()].join('|');
  return listed(key, LIBRARY_API.search, { p_query: query, p_lang: lang, p_limit: SEARCH_LIMIT, p_category_id: category || null }, j => ({ rows: parseSearch(j) }), LIST_COLS, o.signal);
};
/** Una página de la categoría `cat` (browse_category_v1, 1–16): { rows, n, cursor, end, cached, stale } (parseBrowse; end: es
    la última, porque llegaron menos filas de las pedidas). Sin `o.after`, la primera; con él (el cursor de la página anterior,
    tal como lo dio parseBrowse), la siguiente: sus tres campos juntos, nunca uno suelto ni inventado.
    @param {number} cat @param {string} lang @param {{ signal?: AbortSignal, after?: { spain: boolean, bucket: number, pos: number } | null }} [o] */
export const browseCategory = async (cat, lang, o = {}) => {
  checkOwner();
  const a = o.after || null;
  if (!Number.isInteger(cat) || cat < 1 || cat > 16 || a && (typeof a.spain != 'boolean' || !Number.isInteger(a.bucket) || !Number.isInteger(a.pos)))
    throw 'params';
  /** @type {Record<string, any>} */
  const body = { p_category_id: cat, p_lang: lang, p_limit: SEARCH_LIMIT };
  if (a) {
    body.p_after_spain = a.spain;
    body.p_after_bucket = a.bucket;
    body.p_after_pos = a.pos;
  }
  const key = ['b', LIBRARY_API.version, DATA_REV, lang, SEARCH_LIMIT, cat, a ? [a.spain, a.bucket, a.pos].join('/') : ''].join('|');
  const r = await listed(key, LIBRARY_API.browse, body, j => parseBrowse(j, cat), BROWSE_COLS, o.signal);
  return { ...r, end: r.n < SEARCH_LIMIT };
};
/** Una ficha (get_food_v1 o lookup_food_v1): la guardada de las últimas 24 h si vale (solo para consultar); con `fresh`, del
    servidor siempre (lo que se va a anotar se comprueba antes). Lo de `parse` y { cached, stale, at, rev } (cuándo se pidió y
    con qué versión del catálogo llegó: detail.js no la usa para anotar si ya se ha visto una más nueva).
    @param {string} key @param {string} fn @param {string} code @param {(j: any) => any} parse @param {{ fresh?: boolean, signal?: AbortSignal }} o */
const record = async (key, fn, code, parse, o) => {
  const hit = !o.fresh && cacheGet(RECORDS, key);
  if (hit)
    return { ...hit.v, cached: true, stale: false, at: hit.t, rev: hit.r };
  try {
    const { v, r } = await shared((o.fresh ? 'f|' : '') + key, () => askLibrary(fn, { p_code: code }, parse, { signal: o.signal }), o.signal);
    cachePut(RECORDS, key, v, r);
    return { ...v, cached: false, stale: false, at: Date.now(), rev: r };
  }
  catch (e) {
    const old = e == 'offline' && !o.fresh && cacheGet(RECORDS, key, true);
    if (old)
      return { ...old.v, cached: true, stale: true, at: old.t, rev: old.r };
    throw e;
  }
};
/** La ficha de una fila de cualquier lista (get_food_v1), con su código exacto: el texto de la fila tal cual (de 1 a 64 cifras;
    si no, 'params' sin llamar). Lo de parseGet. @param {string} code @param {{ fresh?: boolean, signal?: AbortSignal }} [o] */
export const getFood = (code, o = {}) => {
  checkOwner();
  if (!listCode(code))
    return Promise.reject('params');
  return record(['g', LIBRARY_API.version, DATA_REV, code].join('|'), LIBRARY_API.get, code, j => parseGet(j, code), o);
};
/** La ficha de un código leído, escrito o que llega de fuera (lookup_food_v1: de 1 a 64 cifras, tal cual, con sus ceros; si no,
    'params' sin llamar), con sus variantes y los códigos alternativos resueltos por el servidor (si alguna variante está
    bloqueada, contesta hold). Lo de parseLookup. Los códigos de las listas van por getFood. La clave de lo guardado es el código
    con 14 cifras: el servidor contesta lo mismo a todas las formas de un número con más o menos ceros delante.
    @param {string} code @param {{ fresh?: boolean, signal?: AbortSignal }} [o] */
export const lookupFood = (code, o = {}) => {
  checkOwner();
  if (!code || offCode(code) !== code)
    return Promise.reject('params');
  return record(['l', LIBRARY_API.version, DATA_REV, code14(code)].join('|'), LIBRARY_API.lookup, code, parseLookup, o);
};
/** Varios códigos en una llamada (lookup_foods_v1, hasta BATCH_MAX de 1 a 64 cifras, sin repetir; si no, 'params' sin llamar),
    resueltos como en lookupFood: un Map de cada código a lo que es en la Librería (parseLookups). Para enseñar (el buscador de
    Open Food Facts), lo comprobado hace menos de 10 minutos no se vuelve a pedir (cache.js: checkGet); con `fresh` (antes de copiar
    o de anotar), todo del servidor. Cuenta una consulta por cada 10 códigos. @param {string[]} codes
    @param {{ fresh?: boolean, signal?: AbortSignal }} [o] */
export const lookupFoods = async (codes, o = {}) => {
  checkOwner();
  const list = [...new Set(codes)];
  if (!list.length || list.length > BATCH_MAX || !list.every(c => !!c && offCode(c) === c))
    throw 'params';
  /** @type {Map<string, any>} */
  const out = new Map();
  if (!o.fresh)
    for (const c of list) {
      const v = checkGet(c);
      if (v)
        out.set(c, v);
    }
  const ask = list.filter(c => !out.has(c));
  if (ask.length) {
    const key = 'm|' + (o.fresh ? 'f|' : '') + ask.join(',');
    const weight = Math.ceil(ask.length / BATCH_PER_HIT);
    const { v, r } = await shared(key, () => askLibrary(LIBRARY_API.lookups, { p_codes: ask }, j => parseLookups(j, ask), { signal: o.signal, weight }), o.signal);
    for (const c of ask) {
      out.set(c, v.items.get(c));
      checkPut(c, v.items.get(c), r);
    }
  }
  return out;
};
