/* ═══ nutrition/v5/api ═══
   Nutrición V5 (solo en la versión de pruebas: src/js/nutrition/v5/README.md). La Librería en Supabase: search_foods_v1 y
   lookup_food_v1 (stratafit_api), por POST, con la sesión de Firebase de la app (cloud/auth: idToken, que la renueva si le
   quedan menos de 5 minutos). Nada más: la dirección, el esquema y las dos funciones son fijos.
   · Qué permite la API va en un solo sitio, LIBRARY_API (hoy, la v1: buscar por texto, hasta 30 filas sin más páginas y sin
     kcal ni Nutri-Score en las filas, y la ficha de un código). La interfaz (library.js) ya pide la búsqueda con la categoría
     de la tarjeta abierta y la página, y enseña en cada fila las kcal y el Nutri-Score si llegan: con search_foods_v2 (las 16
     categorías reales, y kcal y Nutri-Score en las filas) se cambian LIBRARY_API, searchBody y catalog.parseSearch según su
     contrato, y la tabla de categories.js; la interfaz no cambia.
   · Cabeceras: apikey (la clave publicable, que no es secreta), Authorization (Bearer y el token), Content-Type y
     Content-Profile. Sin cookies (credentials: omit), sin seguir redirecciones y sin caché del navegador. El token solo va en
     esa cabecera: no se guarda, no se enseña y no sale en ningún registro ni en ningún error.
   · Errores, cada uno con su nombre (los textos, en library.js): 'session' (sin sesión, o la API no la acepta), 'forbidden'
     (403), 'schema' (404 o 406), 'params' (400), 'limit' (429 del servidor: se espera a lo que diga Retry-After o al minuto
     siguiente), 'busy' (el límite propio: LOCAL_MAX por minuto, búsqueda y escáner juntos), 'server' (5xx), 'timeout',
     'offline', 'net', 'bad' (una respuesta que no cuadra) y 'aborted' (cancelada, o de otra cuenta).
   · Un 401 de token caducado se reintenta una vez con uno nuevo; un permiso denegado (42501) no se reintenta. Nada se reintenta
     en bucle ni se precarga.
   · Caché en memoria (nada en el móvil ni en el service worker, que no toca otros orígenes): búsquedas (10 min) y fichas (24 h,
     solo para consultar: antes de anotar se vuelve a pedir), las menos usadas fuera primero, con un tope de ~5 MB. Las claves
     llevan la versión de la API y de los datos; al cambiar de cuenta se vacía, y sin conexión se enseña lo guardado, avisando.
   Define: BASE, KEY, SCHEMA, LIBRARY_API, RPC, WAIT, LOCAL_MAX, SEARCH_TTL, LOOKUP_TTL, SEARCH_KEEP, LOOKUP_KEEP, CACHE_CHARS, sent, blockedUntil, owner, searches, lookups, chars, inflight, clearLibrary, apiWaitLeft, ownerNow, checkOwner, cacheDrop, prune, cacheGet, cachePut, errorOf, post, shared, searchBody, searchFoods, lookupFood
*/
import { idToken } from '../../cloud/auth.js';
import { account, signedIn } from '../../cloud/session.js';
import { isOffline } from '../../core/platform.js';
import { API_VERSION, DATA_REV, SEARCH_LIMIT, cleanQuery, code14, parseLookup, parseSearch } from './catalog.js';
const BASE = 'https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/';
const KEY = 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD';
const SCHEMA = 'stratafit_api';
/** La API de la Librería que se usa y lo que permite (lo que se enseña depende de esto, nunca de lo que se suponga):
    category, filtrar por la categoría real de una tarjeta; rowKcal y rowNutri, kcal y Nutri-Score en cada fila; pages, pedir
    más filas de la misma búsqueda. La v1 no permite ninguna de las cuatro.
    @type {{ version: string, search: string, lookup: string, category: boolean, rowKcal: boolean, rowNutri: boolean, pages: boolean }} */
export const LIBRARY_API = Object.freeze({ version: API_VERSION, search: 'search_foods_v1', lookup: 'lookup_food_v1', category: false, rowKcal: false, rowNutri: false, pages: false });
/** Las únicas funciones a las que se llama. */
const RPC = [LIBRARY_API.search, LIBRARY_API.lookup];
/** Lo que se espera a una respuesta (ms). */
const WAIT = 15e3;
/** Peticiones por minuto que se permite la app (el servidor deja 60 por cuenta): búsqueda y escáner juntos, en esta pestaña. */
const LOCAL_MAX = 45;
const SEARCH_TTL = 6e5;
const LOOKUP_TTL = 864e5;
const SEARCH_KEEP = 150;
const LOOKUP_KEEP = 300;
/** El tope de las dos cachés juntas, en caracteres de su JSON (~5 MB). */
const CACHE_CHARS = 25e5;
/** Cuándo salió cada petición del último minuto (el límite propio). @type {number[]} */
let sent = [];
/** Hasta cuándo no se pide nada tras un 429. */
let blockedUntil = 0;
/** De qué cuenta son las cachés (su uid). */
let owner = '';
/** @type {Map<string, { v: any, t: number, sz: number }>} */
const searches = new Map();
/** @type {Map<string, { v: any, t: number, sz: number }>} */
const lookups = new Map();
let chars = 0;
/** Peticiones iguales en marcha: la segunda espera a la primera (si la primera no se ha cancelado).
    @type {Map<string, { p: Promise<any>, signal?: AbortSignal }>} */
const inflight = new Map();
/** Vacía las cachés y olvida los límites (al cambiar de cuenta). */
const clearLibrary = () => {
  searches.clear();
  lookups.clear();
  inflight.clear();
  chars = 0;
  sent = [];
  blockedUntil = 0;
};
/** Segundos que faltan para poder pedir algo (0 si ya se puede). */
export const apiWaitLeft = () => {
  const now = Date.now();
  const local = sent.length >= LOCAL_MAX ? sent[sent.length - LOCAL_MAX] + 6e4 - now : 0;
  return Math.max(0, Math.ceil(Math.max(blockedUntil - now, local) / 1e3));
};
const ownerNow = () => account && account.uid || '';
/* si la cuenta ya no es la de las cachés, se vacían */
const checkOwner = () => {
  const o = ownerNow();
  if (o != owner) {
    clearLibrary();
    owner = o;
  }
};
/** @param {Map<string, { v: any, t: number, sz: number }>} map */
const cacheDrop = map => {
  const k = map.keys().next().value;
  if (k === undefined)
    return;
  chars -= /** @type {any} */ (map.get(k)).sz;
  map.delete(k);
};
/* fuera lo caducado (lo de búsquedas, a los 10 min; lo de fichas, a las 24 h) */
const prune = () => {
  const now = Date.now();
  for (const [map, ttl] of /** @type {[Map<string, any>, number][]} */ ([[searches, SEARCH_TTL], [lookups, LOOKUP_TTL]]))
    for (const [k, e] of [...map])
      if (now - e.t > ttl) {
        chars -= e.sz;
        map.delete(k);
      }
};
/** Lo guardado con esa clave, si no ha caducado (o aunque lo haya, con `stale`); pasa a ser lo último usado.
    @param {Map<string, { v: any, t: number, sz: number }>} map @param {string} key @param {number} ttl @param {boolean} [stale] */
const cacheGet = (map, key, ttl, stale) => {
  const e = map.get(key);
  if (!e || !stale && Date.now() - e.t > ttl)
    return null;
  map.delete(key);
  map.set(key, e);
  return e;
};
/** @param {Map<string, { v: any, t: number, sz: number }>} map @param {string} key @param {any} v @param {number} max */
const cachePut = (map, key, v, max) => {
  const sz = JSON.stringify(v).length;
  const old = map.get(key);
  if (old) {
    chars -= old.sz;
    map.delete(key);
  }
  map.set(key, { v, t: Date.now(), sz });
  chars += sz;
  prune();
  while (map.size > max)
    cacheDrop(map);
  while (chars > CACHE_CHARS && searches.size + lookups.size > 1)
    cacheDrop(searches.size >= lookups.size ? searches : lookups);
};
/** El nombre del error de una respuesta que no es 2xx. @param {number} st @param {any} j */
const errorOf = (st, j) => st == 401 ? 'session' : st == 403 ? 'forbidden' : st == 404 || st == 406 ? 'schema' : st == 400 || st == 422 ? 'params' : st == 429 ? 'limit' : st >= 500 ? 'server' : 'net';
/** Una llamada a la API: el JSON de la respuesta o el nombre de su error.
    @param {string} fn @param {Record<string, any>} body @param {AbortSignal} [signal] */
const post = async (fn, body, signal) => {
  if (!RPC.includes(fn))
    throw 'bad';
  if (!signedIn())
    throw 'session';
  if (isOffline())
    throw 'offline';
  if (signal && signal.aborted)
    throw 'aborted';
  const who = ownerNow();
  /** @type {string} */
  let tok;
  try {
    tok = await idToken();
  }
  catch (e) {
    throw isOffline() ? 'offline' : 'session';
  }
  for (let round = 0;; round++) {
    const now = Date.now();
    if (now < blockedUntil)
      throw 'limit';
    sent = sent.filter(t => now - t < 6e4);
    if (sent.length >= LOCAL_MAX)
      throw 'busy';
    sent.push(now);
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), WAIT);
    const stop = () => ctl.abort();
    if (signal)
      signal.addEventListener('abort', stop, { once: true });
    /** @type {Response} */
    let res;
    /** @type {any} */
    let j = null;
    let text = '';
    try {
      res = await fetch(BASE + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'Content-Profile': SCHEMA }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', redirect: 'error', signal: ctl.signal });
      text = await res.text();
    }
    catch (e) {
      throw signal && signal.aborted ? 'aborted' : ctl.signal.aborted ? 'timeout' : isOffline() ? 'offline' : 'net';
    }
    finally {
      clearTimeout(tm);
      if (signal)
        signal.removeEventListener('abort', stop);
    }
    /* lo que llega de otra cuenta (se cerró la sesión o se entró con otra mientras tanto) no vale */
    if (ownerNow() != who)
      throw 'aborted';
    try {
      j = text ? JSON.parse(text) : null;
    }
    catch (e) {
      j = undefined;
    }
    if (res.ok) {
      if (j === undefined)
        throw 'bad';
      return j;
    }
    if (res.status == 429) {
      const ra = parseInt(res.headers.get('Retry-After') || '', 10);
      const next = Math.ceil((Date.now() + 1) / 6e4) * 6e4 + 2e3;
      blockedUntil = ra > 0 && ra < 3600 ? Date.now() + ra * 1e3 : next;
      throw 'limit';
    }
    /* un token caducado: uno nuevo y otra vez, una sola. Un permiso denegado (42501) no es eso: no se reintenta */
    const code = j && typeof j == 'object' && typeof j.code == 'string' ? j.code : '';
    const msg = j && typeof j == 'object' ? String(j.message || j.msg || '') : '';
    if (res.status == 401 && !round && code != '42501' && (/^PGRST30/.test(code) || /jwt|expired/i.test(msg)) && signedIn()) {
      try {
        tok = await idToken(true);
      }
      catch (e) {
        throw isOffline() ? 'offline' : 'session';
      }
      continue;
    }
    throw errorOf(res.status, j);
  }
};
/** La misma petición en marcha se comparte: no salen dos iguales a la vez. Una que ya se ha cancelado no se comparte (daría
    «cancelada» a quien la pide de nuevo). @param {string} key @param {() => Promise<any>} run @param {AbortSignal} [signal] */
const shared = (key, run, signal) => {
  const e = inflight.get(key);
  if (e && !(e.signal && e.signal.aborted))
    return e.p;
  const p = run();
  const entry = { p, signal };
  inflight.set(key, entry);
  const done = () => {
    if (inflight.get(key) === entry)
      inflight.delete(key);
  };
  p.then(done, done);
  return p;
};
/** El cuerpo de la búsqueda. v1: el texto, el idioma y el límite; la categoría y la página no se envían (la v1 no las admite:
    library.js no las pide mientras LIBRARY_API no las permita). Con la v2, aquí van sus parámetros.
    @param {string} query @param {string} lang @param {string} category @param {number} page */
const searchBody = (query, lang, category, page) => category || page ? null : { p_query: query, p_lang: lang, p_limit: SEARCH_LIMIT };
/** Busca en la Librería: { rows, more, cached, stale } (more: hay más páginas; stale: sin conexión, lo guardado de antes). `q`
    ya tiene que valer (3 a 120 caracteres) y `lang` es 'es' o 'en'. En `o`: signal, para cancelarla; category, la categoría
    real de la tarjeta abierta (solo si LIBRARY_API.category), y page, la página (desde 0; solo si LIBRARY_API.pages). Pedir
    lo que la API no permite lanza 'params', sin llamar.
    @param {string} q @param {string} lang @param {{ signal?: AbortSignal, category?: string, page?: number }} [o] */
export const searchFoods = async (q, lang, o = {}) => {
  checkOwner();
  const query = cleanQuery(q);
  const category = o.category || '';
  const page = Math.max(0, Math.floor(+(o.page || 0)));
  if (category && !LIBRARY_API.category || page && !LIBRARY_API.pages)
    throw 'params';
  const body = searchBody(query, lang, category, page);
  if (!body)
    throw 'params';
  const key = [LIBRARY_API.version, DATA_REV, lang, SEARCH_LIMIT, category, page, query.toLowerCase()].join('|');
  const hit = cacheGet(searches, key, SEARCH_TTL);
  if (hit)
    return { ...hit.v, cached: true, stale: false };
  try {
    const rows = await shared('s|' + key, () => post(LIBRARY_API.search, body, o.signal).then(j => parseSearch(j, { kcal: LIBRARY_API.rowKcal, ns: LIBRARY_API.rowNutri })), o.signal);
    const v = { rows, more: false };
    cachePut(searches, key, v, SEARCH_KEEP);
    return { ...v, cached: false, stale: false };
  }
  catch (e) {
    const old = e == 'offline' && cacheGet(searches, key, SEARCH_TTL, true);
    if (old)
      return { ...old.v, cached: true, stale: true };
    throw e;
  }
};
/** La ficha de un código (de 8, 12, 13 o 14 cifras, ya comprobado): lo de parseLookup y { cached, stale, at } (cuándo se pidió).
    Con `fresh`, sin caché: lo que se va a anotar se comprueba antes con el servidor.
    @param {string} code @param {{ fresh?: boolean, signal?: AbortSignal }} [o] */
export const lookupFood = async (code, o = {}) => {
  checkOwner();
  const key = [LIBRARY_API.version, DATA_REV, code14(code)].join('|');
  const hit = !o.fresh && cacheGet(lookups, key, LOOKUP_TTL);
  if (hit)
    return { ...hit.v, cached: true, stale: false, at: hit.t };
  try {
    const r = await shared((o.fresh ? 'f|' : 'l|') + key, () => post(LIBRARY_API.lookup, { p_code: code }, o.signal).then(parseLookup), o.signal);
    cachePut(lookups, key, r, LOOKUP_KEEP);
    return { ...r, cached: false, stale: false, at: Date.now() };
  }
  catch (e) {
    const old = e == 'offline' && !o.fresh && cacheGet(lookups, key, LOOKUP_TTL, true);
    if (old)
      return { ...old.v, cached: true, stale: true, at: old.t };
    throw e;
  }
};
