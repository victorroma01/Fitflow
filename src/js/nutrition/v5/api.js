/* ═══ nutrition/v5/api ═══
   Nutrición V5 (solo en la versión de pruebas: src/js/nutrition/v5/README.md). La Librería en Supabase, API v2 (stratafit_api,
   anexo 9A.8–9A.12 de la especificación): search_foods_v2 (buscar por texto, en todo el catálogo o en una categoría),
   browse_category_v1 (las páginas de una categoría), get_food_v1 (la ficha de una fila de cualquier lista, con su código tal
   cual) y lookup_food_v1 (la del escáner y del código escrito, que resuelve los códigos alternativos). Por POST, con la sesión
   de Firebase de la app (cloud/auth: idToken, que la renueva si le quedan menos de 5 minutos). Nada más: la dirección, el
   esquema y las cuatro funciones son fijos.
   · Cabeceras: apikey (la clave publicable, que no es secreta), Authorization (Bearer y el token), Content-Type y
     Content-Profile. Sin cookies (credentials: omit), sin seguir redirecciones y sin caché del navegador. El token solo va en
     esa cabecera: no se guarda, no se enseña y no sale en ningún registro ni en ningún error.
   · Errores, cada uno con su nombre (los textos, en library.js): 'session' (sin sesión, o la API no la acepta), 'forbidden'
     (403), 'schema' (404 o 406; y 402, con el que Supabase contesta a todo si restringe el proyecto por pasarse de su cuota),
     'params' (400: lo que la API no admite, como un cursor incompleto), 'limit' (429 del
     servidor: se espera a lo que diga Retry-After o al minuto siguiente), 'daily' (429 con el detalle «daily»: el cupo del día de
     la cuenta en el servidor, desde el 04-12-2026 600 consultas, o 3.000 la de admin, por día de Madrid; no se pide nada hasta
     las 00:00 de Madrid, madridMidnight), 'global' (429 con el detalle «global», desde el 05-12-2026: el tope del día de todas
     las cuentas juntas; también hasta las 00:00 de Madrid), 'ip' (429 con el detalle «ip», desde el 05-12-2026: demasiadas
     consultas desde la misma conexión, sumando todas sus cuentas; se espera al minuto siguiente), 'blocked' (403 con el
     detalle «blocked», desde el 05-12-2026: la cuenta está en la lista de bloqueadas; no se pide nada en BLOCKED_WAIT), 'busy'
     (el límite propio: LOCAL_MAX por minuto, las
     cuatro funciones juntas, porque el de Supabase, 60 por minuto y cuenta, también es de todas juntas), 'server' (5xx),
     'timeout', 'offline', 'net', 'bad' (una respuesta que no cuadra), 'changed' (dos veces seguidas de una versión del catálogo
     más vieja que la ya vista) y 'aborted' (cancelada, o de otra cuenta).
   · Un 401 de token caducado se reintenta una vez con uno nuevo; un permiso denegado (42501) no se reintenta. Un 429 por
     tener demasiadas consultas en curso a la vez (desde el 03-12-2026 el servidor deja 6 por cuenta y a la séptima contesta
     con el detalle «concurrent») no es el límite del minuto: se espera un momento y se repite sola, CROWD_TRIES veces como
     mucho; si sigue igual, 'limit' con una espera corta (CROWD_BLOCK). Nada más se reintenta, nada en bucle y nada se
     precarga, y no se pide la ficha de cada fila: las kcal y el Nutri-Score llegan en las listas.
   · Despertar (warmLibrary, desde el 04-12-2026): tras un rato sin consultas, la primera tarda de 1 a 1,3 s más, porque la API
     abre su conexión con la base de datos y prepara la búsqueda (las pruebas con dispositivos del 02-12 al 04-12-2026). Al
     enseñarse la Librería o el escáner, si esta página lleva WARM_GAP sin consultar, sale una búsqueda mínima (WARM_BODY: una
     fila de una palabra que no da resultados) para que ese coste lo pague ella; la primera consulta de verdad que salga mientras
     tanto la espera, WARM_HOLD como mucho, y así usa la conexión ya abierta. Cuenta como una consulta más (en el límite propio y
     en el del servidor), no enseña ni guarda nada, y si falla no se dice. Sin sesión, sin conexión o con el límite encima, no
     sale.
   · Listas más ligeras (desde el 05-12-2026): 20 filas (SEARCH_LIMIT) y solo las columnas que se usan (LIST_COLS, con el
     parámetro select de PostgREST: sin original_name, que la búsqueda da igual que display_name, ni auto_registration_allowed,
     que siempre es false). Si el servidor no acepta el select (400 de PostgREST), se repite una vez sin él y ya no se manda en
     esta página (noSelect). Las fichas llegan del servidor sin sus campos vacíos: lo que no está vale como null.
   · Caché en memoria (nada en el móvil ni en el service worker, que no toca otros orígenes): listas (30 min, antes 10) y fichas
     (24 h, solo para consultar: antes de anotar se vuelve a pedir, salvo la que se pidió al servidor hace menos de 2 minutos:
     library.js), las menos usadas fuera primero, con un tope de ~5 MB. Las claves llevan la versión de la API y de los datos;
     al cambiar de cuenta se vacía, y sin conexión se enseña lo guardado, avisando.
   · La versión del catálogo (catalog_rev, desde el 07-12-2026): nunca baja en la página. Una respuesta de una versión más vieja
     que la ya vista (o una lista, que no trae la suya, que salió antes de que llegara una más nueva) no se guarda, no se enseña y
     no sirve para anotar: se pide otra vez, una sola, y si vuelve a pasar, 'changed'. Cada cosa guardada lleva la versión con
     la que llegó y no se usa si ya se ha visto una más nueva; la ventana de 2 minutos de library.js, tampoco.
   · Sin sesión, o con la sesión caducada (sessionOk: account.x, hay que volver a entrar), no sale nada: 'session'.
   Define: BASE, KEY, SCHEMA, LIBRARY_API, RPC, BATCH_MAX, BATCH_PER_HIT, WAIT, LOCAL_MAX, CROWD_TRIES, CROWD_WAIT, CROWD_BLOCK, WARM_GAP, WARM_HOLD, WARM_BODY, SEARCH_TTL, LOOKUP_TTL, CHECK_TTL, CHECK_KEEP, LIST_COLS, BROWSE_COLS, BLOCKED_WAIT, SEARCH_KEEP, LOOKUP_KEEP, CACHE_CHARS, sent, blockedUntil, blockedWhy, noSelect, owner, searches, lookups, checks, chars, catalogSeen, catalogListeners, lastCall, warming, inflight, revAt, fetched, clearLibrary, noteCatalog, catalogVersion, apiWaitLeft, madridMidnight, ownerNow, sessionOk, checkOwner, cacheDrop, prune, cacheGet, cachePut, libPause, errorOf, post, warmLibrary, shared, listed, searchFoods, browseCategory, record, getFood, lookupFood, lookupFoods
*/
import { idToken } from '../../cloud/auth.js';
import { account, signedIn } from '../../cloud/session.js';
import { isOffline } from '../../core/platform.js';
import { API_VERSION, DATA_REV, QUERY_MAX, QUERY_MIN, SEARCH_LIMIT, catalogRev, cleanQuery, code14, listCode, offCode, parseBrowse, parseGet, parseLookup, parseLookups, parseSearch } from './catalog.js';
const BASE = 'https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/';
const KEY = 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD';
const SCHEMA = 'stratafit_api';
/** Las funciones de la API v2 de la Librería: buscar, navegar por una categoría, la ficha de una fila y la del escáner. */
const LIBRARY_API = Object.freeze({ version: API_VERSION, search: 'search_foods_v2', browse: 'browse_category_v1', get: 'get_food_v1', lookup: 'lookup_food_v1', lookups: 'lookup_foods_v1' });
/** Las únicas funciones a las que se llama. @type {string[]} */
const RPC = [LIBRARY_API.search, LIBRARY_API.browse, LIBRARY_API.get, LIBRARY_API.lookup, LIBRARY_API.lookups];
/** Varios códigos en una llamada (lookup_foods_v1): cuántos como mucho y cuántos cuentan como una consulta en los límites (los
    del servidor y el propio: un lote de 30 son 3). */
export const BATCH_MAX = 30;
const BATCH_PER_HIT = 10;
/** Lo que se espera a una respuesta (ms). */
const WAIT = 15e3;
/** Peticiones por minuto que se permite la app (el servidor deja 60 por cuenta, las cuatro funciones juntas): todo junto, en esta
    pestaña. */
const LOCAL_MAX = 45;
/** Un 429 por demasiadas consultas a la vez (detalle «concurrent»): cuántas veces se repite sola, lo que espera antes de la
    primera (antes de la segunda, el doble) y, si sigue igual, lo que se espera antes de dejar pedir otra (ms). */
const CROWD_TRIES = 2;
const CROWD_WAIT = 400;
const CROWD_BLOCK = 2e3;
/** El despertar (warmLibrary): cuánto tiempo sin consultar lo pide, cuánto le espera como mucho la primera consulta de verdad
    (ms) y lo que manda: una búsqueda de una fila con una palabra que no da resultados, que recorre el mismo camino que una de
    verdad en el servidor y casi no cuesta. */
const WARM_GAP = 3e5;
const WARM_HOLD = 1500;
const WARM_BODY = Object.freeze({ p_query: 'zzqx', p_lang: 'es', p_limit: 1, p_category_id: null });
const SEARCH_TTL = 18e5;
const LOOKUP_TTL = 864e5;
/** Lo comprobado por lotes para enseñarlo (el buscador de Open Food Facts): 10 minutos. Antes de anotar se comprueba otra vez,
    sin caché. */
const CHECK_TTL = 6e5;
const CHECK_KEEP = 500;
/** Las columnas que se piden de cada fila de una búsqueda y de una página de categoría (esta, con su cursor). */
const LIST_COLS = 'code,display_name,brand,in_spain,quality_status,basis,basis_hint,basis_group_flag,kcal_x10,nutriscore,category_id';
const BROWSE_COLS = LIST_COLS + ',cursor_bucket,cursor_pos';
/** Lo que se espera sin pedir nada si la cuenta está bloqueada (ms). */
const BLOCKED_WAIT = 6e5;
const SEARCH_KEEP = 150;
const LOOKUP_KEEP = 300;
/** El tope de las dos cachés juntas, en caracteres de su JSON (~5 MB). */
const CACHE_CHARS = 25e5;
/** Cuándo salió cada petición del último minuto (el límite propio). @type {number[]} */
let sent = [];
/** Hasta cuándo no se pide nada tras un 429 (o un 403 de cuenta bloqueada), y por qué ('limit': el del minuto o el de ir a la
    vez; 'daily': el cupo del día de la cuenta; 'global': el de todas las cuentas; 'ip': el de la conexión; 'blocked'). */
let blockedUntil = 0;
let blockedWhy = 'limit';
/** El servidor no ha aceptado el parámetro select: las listas se piden enteras en esta página. */
let noSelect = false;
/** De qué cuenta son las cachés (su uid). */
let owner = '';
/** Lo guardado: lo que se dio (v), cuándo (t), su tamaño (sz) y la versión del catálogo con la que llegó (r: 0 si aún no se
    conocía ninguna). @type {Map<string, { v: any, t: number, sz: number, r: number }>} */
const searches = new Map();
/** @type {Map<string, { v: any, t: number, sz: number, r: number }>} */
const lookups = new Map();
/** Lo comprobado por lotes (lookupFoods), por código, con la versión del catálogo con la que llegó. @type {Map<string, { v: any, t: number, r: number }>} */
const checks = new Map();
let chars = 0;
/** La versión del catálogo que han traído las respuestas de esta página (catalog_rev; 0 si aún ninguna). */
let catalogSeen = 0;
/** A quién se avisa cuando llega una versión del catálogo (library.js: los elegidos hace poco), con ella y la de antes.
    @type {((rev: number, before: number) => void)[]} */
export const catalogListeners = [];
/* cuándo salió la última consulta (Date.now(); el despertar la mira) y el despertar en marcha (nunca falla: se calla) */
let lastCall = 0;
/** @type {Promise<void> | null} */
let warming = null;
/** Peticiones iguales en marcha: la segunda espera a la primera (si la primera no se ha cancelado).
    @type {Map<string, { p: Promise<any>, signal?: AbortSignal }>} */
const inflight = new Map();
/** La versión del catálogo con la que se aceptó cada respuesta (post), para guardarla con ella. @type {WeakMap<object, number>} */
const revAt = new WeakMap();
/** Del servidor (post), comprobado (parse), con la versión del catálogo con la que llegó: { v, r }. @param {string} fn
    @param {Record<string, any>} body @param {(j: any) => any} parse @param {AbortSignal} [signal] @param {string} [sel]
    @param {number} [weight] */
const fetched = (fn, body, parse, signal, sel, weight) => post(fn, body, signal, sel, weight).then(j => ({ v: parse(j), r: revAt.get(j) || 0 }));
/** Vacía las cachés y olvida los límites (al cambiar de cuenta). */
const clearLibrary = () => {
  searches.clear();
  lookups.clear();
  checks.clear();
  inflight.clear();
  chars = 0;
  sent = [];
  blockedUntil = 0;
  blockedWhy = 'limit';
};
/** Lo que trae una respuesta de su versión del catálogo. La versión nunca baja en esta página: una más vieja que la ya vista no
    cambia nada (post no deja pasar esa respuesta). Si sube, las listas, las fichas y lo comprobado de antes pueden tener nombres,
    marcas o estados viejos, y se olvidan; con la primera de la página, lo guardado hasta entonces se apunta con ella (se acaba de
    pedir). Se avisa cada vez que sube (catalogListeners), para que lo guardado en la cuenta se ponga al día una vez por versión.
    @param {any} j */
const noteCatalog = j => {
  const rev = catalogRev(j);
  if (!rev || rev <= catalogSeen)
    return;
  const before = catalogSeen;
  catalogSeen = rev;
  if (before) {
    searches.clear();
    lookups.clear();
    checks.clear();
    chars = 0;
  }
  else
    for (const map of /** @type {Map<string, { r: number }>[]} */ ([searches, lookups, checks]))
      for (const e of map.values())
        if (!e.r)
          e.r = rev;
  for (const f of catalogListeners)
    try {
      f(rev, before);
    }
    catch (e) {
    }
};
/** La versión del catálogo que han traído las respuestas de esta página (0 si aún ninguna). */
export const catalogVersion = () => catalogSeen;
/** Segundos que faltan para poder pedir algo (0 si ya se puede). */
export const apiWaitLeft = () => {
  const now = Date.now();
  const local = sent.length >= LOCAL_MAX ? sent[sent.length - LOCAL_MAX] + 6e4 - now : 0;
  return Math.max(0, Math.ceil(Math.max(blockedUntil - now, local) / 1e3));
};
/** Cuándo empieza el día siguiente en Madrid (ms), que es cuando el servidor vuelve a contar el cupo del día. Los dos días
    del año que cambia la hora puede errar en una hora: si se pide antes de tiempo, el servidor vuelve a decir «daily» y se
    vuelve a esperar. Sin el huso de Madrid en el navegador, una hora. @param {number} [now] */
const madridMidnight = (now = Date.now()) => {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(now));
    const v = (/** @type {string} */ t) => +((p.find(x => x.type == t) || { value: '0' }).value);
    return now - now % 1e3 - ((v('hour') * 60 + v('minute')) * 60 + v('second')) * 1e3 + 864e5;
  }
  catch (e) {
    return now + 36e5;
  }
};
const ownerNow = () => account && account.uid || '';
/** ¿Hay una sesión con la que comprobar algo en la Librería? Sin cuenta, o con la sesión caducada (account.x: hay que volver a
    entrar), no: lo que haya que comprobar no se puede comprobar (y no sale ninguna petición). */
export const sessionOk = () => signedIn() && !(account && account.x);
/* si la cuenta ya no es la de las cachés, se vacían */
const checkOwner = () => {
  const o = ownerNow();
  if (o != owner) {
    clearLibrary();
    owner = o;
  }
};
/** @param {Map<string, { v: any, t: number, sz: number, r: number }>} map */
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
/** Lo guardado con esa clave, si no ha caducado (o aunque lo haya, con `stale`) y es de la última versión del catálogo que se ha
    visto (nunca algo de una anterior); pasa a ser lo último usado.
    @param {Map<string, { v: any, t: number, sz: number, r: number }>} map @param {string} key @param {number} ttl @param {boolean} [stale] */
const cacheGet = (map, key, ttl, stale) => {
  const e = map.get(key);
  if (!e || e.r < catalogSeen || !stale && Date.now() - e.t > ttl)
    return null;
  map.delete(key);
  map.set(key, e);
  return e;
};
/** Guarda lo que llegó con la versión `r` del catálogo; si ya se ha visto una más nueva, no (es de antes).
    @param {Map<string, { v: any, t: number, sz: number, r: number }>} map @param {string} key @param {any} v @param {number} max
    @param {number} r */
const cachePut = (map, key, v, max, r) => {
  if (r < catalogSeen)
    return;
  const sz = JSON.stringify(v).length;
  const old = map.get(key);
  if (old) {
    chars -= old.sz;
    map.delete(key);
  }
  map.set(key, { v, t: Date.now(), sz, r });
  chars += sz;
  prune();
  while (map.size > max)
    cacheDrop(map);
  while (chars > CACHE_CHARS && searches.size + lookups.size > 1)
    cacheDrop(searches.size >= lookups.size ? searches : lookups);
};
/** Una espera que acaba antes si la petición se cancela. @param {number} ms @param {AbortSignal} [signal] */
const libPause = (ms, signal) => new Promise(res => {
  const end = () => {
    clearTimeout(tm);
    if (signal)
      signal.removeEventListener('abort', end);
    res(undefined);
  };
  const tm = setTimeout(end, ms);
  if (signal)
    signal.addEventListener('abort', end, { once: true });
});
/** El nombre del error de una respuesta que no es 2xx. @param {number} st @param {any} j */
const errorOf = (st, j) => st == 401 ? 'session' : st == 403 ? 'forbidden' : st == 402 || st == 404 || st == 406 ? 'schema' : st == 400 || st == 422 ? 'params' : st == 429 ? 'limit' : st >= 500 ? 'server' : 'net';
/** Una llamada a la API: el JSON de la respuesta o el nombre de su error. `sel`: las columnas que se piden (select de PostgREST),
    para las listas. `weight`: cuántas consultas cuenta en el límite propio (un lote de lookup_foods_v1, una por cada 10 códigos,
    como en el servidor). @param {string} fn @param {Record<string, any>} body @param {AbortSignal} [signal] @param {string} [sel]
    @param {number} [weight] */
const post = async (fn, body, signal, sel, weight = 1) => {
  if (!RPC.includes(fn))
    throw 'bad';
  if (!sessionOk())
    throw 'session';
  if (isOffline())
    throw 'offline';
  if (signal && signal.aborted)
    throw 'aborted';
  const who = ownerNow();
  /* con el despertar en marcha, esta espera a que acabe (WARM_HOLD como mucho): así usa la conexión que él ha abierto */
  if (warming && body !== WARM_BODY) {
    await Promise.race([warming, libPause(WARM_HOLD, signal)]);
    if (signal && signal.aborted)
      throw 'aborted';
  }
  /** @type {string} */
  let tok;
  try {
    tok = await idToken();
  }
  catch (e) {
    throw isOffline() ? 'offline' : 'session';
  }
  /* lo que se repite: con un token caducado, una vez (renewed); con el 429 por ir demasiadas a la vez, CROWD_TRIES (crowd) */
  let renewed = false;
  let crowd = 0;
  let again = false;
  for (;;) {
    const now = Date.now();
    if (now < blockedUntil)
      throw blockedWhy;
    sent = sent.filter(t => now - t < 6e4);
    if (sent.length + weight > LOCAL_MAX)
      throw 'busy';
    for (let k = 0; k < weight; k++)
      sent.push(now);
    lastCall = now;
    /* la versión del catálogo que se conocía al salir: si llega una más nueva mientras tanto, una lista (que no trae la suya) puede
       ser de antes */
    const seen0 = catalogSeen;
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
    const withSel = !!sel && !noSelect;
    try {
      res = await fetch(BASE + fn + (withSel ? '?select=' + sel : ''), { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'Content-Profile': SCHEMA }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', redirect: 'error', signal: ctl.signal });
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
      /* de una versión del catálogo más vieja que la ya vista (o una lista que salió antes de que llegara una más nueva): no se
         guarda, no se enseña y no sirve para anotar. Se pide otra vez, una sola; si vuelve a pasar, 'changed' */
      const rev = catalogRev(j);
      if (rev ? rev < catalogSeen : seen0 > 0 && catalogSeen > seen0) {
        if (again)
          throw 'changed';
        again = true;
        continue;
      }
      noteCatalog(j);
      if (j && typeof j == 'object')
        revAt.set(j, catalogSeen);
      return j;
    }
    if (res.status == 429) {
      /* demasiadas en curso a la vez: no es el límite del minuto. Un momento y otra vez; si sigue igual, una espera corta */
      if (j && typeof j == 'object' && j.details == 'concurrent') {
        if (crowd < CROWD_TRIES) {
          await libPause(CROWD_WAIT * ++crowd, signal);
          if (signal && signal.aborted || ownerNow() != who)
            throw 'aborted';
          continue;
        }
        blockedUntil = Date.now() + CROWD_BLOCK;
        blockedWhy = 'limit';
        throw 'limit';
      }
      /* el cupo del día de la cuenta (detalle «daily») o el de todas las cuentas juntas («global»): nada hasta que empiece otro
         día en Madrid */
      const det = j && typeof j == 'object' ? j.details : '';
      if (det == 'daily' || det == 'global') {
        blockedUntil = madridMidnight() + 2e3;
        blockedWhy = det;
        throw det;
      }
      const ra = parseInt(res.headers.get('Retry-After') || '', 10);
      const next = Math.ceil((Date.now() + 1) / 6e4) * 6e4 + 2e3;
      /* el de la conexión («ip»): como el del minuto, con su propio aviso */
      blockedUntil = ra > 0 && ra < 3600 ? Date.now() + ra * 1e3 : next;
      blockedWhy = det == 'ip' ? 'ip' : 'limit';
      throw blockedWhy;
    }
    /* la cuenta está en la lista de bloqueadas del servidor: no se insiste en un rato */
    if (res.status == 403 && j && typeof j == 'object' && j.details == 'blocked') {
      blockedUntil = Date.now() + BLOCKED_WAIT;
      blockedWhy = 'blocked';
      throw 'blocked';
    }
    /* el servidor no acepta el select de las listas (400 de PostgREST): otra vez sin él, una sola, y ya no se manda */
    if (res.status == 400 && withSel && j && typeof j == 'object' && typeof j.code == 'string' && (/^PGRST1/.test(j.code) || j.code == '42703')) {
      noSelect = true;
      continue;
    }
    /* un token caducado: uno nuevo y otra vez, una sola. Un permiso denegado (42501) no es eso: no se reintenta */
    const code = j && typeof j == 'object' && typeof j.code == 'string' ? j.code : '';
    const msg = j && typeof j == 'object' ? String(j.message || j.msg || '') : '';
    if (res.status == 401 && !renewed && code != '42501' && (/^PGRST30/.test(code) || /jwt|expired/i.test(msg)) && sessionOk()) {
      renewed = true;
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
/** Despierta la Librería si esta página lleva WARM_GAP sin consultarla: una búsqueda mínima (WARM_BODY), sin enseñar ni guardar
    nada y sin decir nada si falla. Se llama al enseñarse la Librería o el escáner (sheet.js); con el despertar ya en marcha, sin
    sesión, sin conexión o con el límite encima, no hace nada. */
export const warmLibrary = () => {
  if (warming || Date.now() - lastCall < WARM_GAP || Date.now() < blockedUntil || !sessionOk() || isOffline())
    return;
  checkOwner();
  const p = post(LIBRARY_API.search, WARM_BODY).then(() => {
  }, () => {
  });
  warming = p;
  p.then(() => {
    if (warming === p)
      warming = null;
  });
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
/** Una lista (búsqueda o página de una categoría): de la caché si está (10 min); si no, del servidor, y se guarda. Sin conexión,
    lo guardado de antes aunque haya caducado (stale). @param {string} key @param {string} fn @param {Record<string, any>} body
    @param {(j: any) => any} parse @param {AbortSignal} [signal] @param {string} [sel] */
const listed = async (key, fn, body, parse, signal, sel) => {
  const hit = cacheGet(searches, key, SEARCH_TTL);
  if (hit)
    return { ...hit.v, cached: true, stale: false };
  try {
    const { v, r } = await shared(key, () => fetched(fn, body, parse, signal, sel), signal);
    cachePut(searches, key, v, SEARCH_KEEP, r);
    return { ...v, cached: false, stale: false };
  }
  catch (e) {
    const old = e == 'offline' && cacheGet(searches, key, SEARCH_TTL, true);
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
  return listed(key, LIBRARY_API.search, { p_query: query, p_lang: lang, p_limit: SEARCH_LIMIT, p_category_id: category || null }, j => ({ rows: parseSearch(j) }), o.signal, LIST_COLS);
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
  const r = await listed(key, LIBRARY_API.browse, body, j => parseBrowse(j, cat), o.signal, BROWSE_COLS);
  return { ...r, end: r.n < SEARCH_LIMIT };
};
/** Una ficha (get_food_v1 o lookup_food_v1): de la caché de las últimas 24 h si está (solo para consultar); con `fresh`, del
    servidor siempre (lo que se va a anotar se comprueba antes). Lo de `parse` y { cached, stale, at, rev } (cuándo se pidió y
    con qué versión del catálogo llegó: library.js no la usa para anotar si ya se ha visto una más nueva).
    @param {string} key @param {string} fn @param {string} code @param {(j: any) => any} parse @param {{ fresh?: boolean, signal?: AbortSignal }} o */
const record = async (key, fn, code, parse, o) => {
  const hit = !o.fresh && cacheGet(lookups, key, LOOKUP_TTL);
  if (hit)
    return { ...hit.v, cached: true, stale: false, at: hit.t, rev: hit.r };
  try {
    const { v, r } = await shared((o.fresh ? 'f|' : '') + key, () => fetched(fn, { p_code: code }, parse, o.signal), o.signal);
    cachePut(lookups, key, v, LOOKUP_KEEP, r);
    return { ...v, cached: false, stale: false, at: Date.now(), rev: r };
  }
  catch (e) {
    const old = e == 'offline' && !o.fresh && cacheGet(lookups, key, LOOKUP_TTL, true);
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
    bloqueada, contesta hold). Lo de parseLookup. Los códigos de las listas van por getFood. La clave de la caché es el código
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
    Open Food Facts), lo comprobado hace menos de CHECK_TTL no se vuelve a pedir; con `fresh` (antes de copiar o de anotar), todo
    del servidor. Cuenta una consulta por cada 10 códigos. @param {string[]} codes
    @param {{ fresh?: boolean, signal?: AbortSignal }} [o] */
export const lookupFoods = async (codes, o = {}) => {
  checkOwner();
  const list = [...new Set(codes)];
  if (!list.length || list.length > BATCH_MAX || !list.every(c => !!c && offCode(c) === c))
    throw 'params';
  /** @type {Map<string, any>} */
  const out = new Map();
  const now = Date.now();
  const ask = o.fresh ? list : list.filter(c => {
    const e = checks.get(c);
    if (e && now - e.t < CHECK_TTL && e.r >= catalogSeen) {
      out.set(c, e.v);
      return false;
    }
    return true;
  });
  if (ask.length) {
    const key = 'm|' + (o.fresh ? 'f|' : '') + ask.join(',');
    const { v: r, r: rev } = await shared(key, () => fetched(LIBRARY_API.lookups, { p_codes: ask }, j => parseLookups(j, ask), o.signal, undefined, Math.ceil(ask.length / BATCH_PER_HIT)), o.signal);
    for (const c of ask) {
      const v = r.items.get(c);
      out.set(c, v);
      checks.delete(c);
      if (rev >= catalogSeen)
        checks.set(c, { v, t: Date.now(), r: rev });
    }
    while (checks.size > CHECK_KEEP)
      checks.delete(/** @type {string} */ (checks.keys().next().value));
  }
  return out;
};
