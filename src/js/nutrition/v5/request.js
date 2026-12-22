/* ═══ nutrition/v5/request ═══
   Nutrición V5 (solo en la versión de pruebas). Una llamada a la Librería en Supabase, API v2 (stratafit_api, anexo 9A.8–9A.12
   de la especificación): cómo se pide, cuánto se espera, cuántas se dejan salir, qué se repite y el nombre de cada error. Qué se
   pide y qué se guarda es cosa de api.js y cache.js. La dirección, el esquema y las funciones (LIBRARY_API) son fijos.
   · Cabeceras: apikey (la clave publicable, que no es secreta), Authorization (Bearer y el token de la sesión de Firebase:
     cloud/auth idToken, que lo renueva si le quedan menos de 5 minutos), Content-Type y Content-Profile. Sin cookies
     (credentials: omit), sin seguir redirecciones y sin caché del navegador. El token solo va en esa cabecera: no se guarda, no
     se enseña y no sale en ningún registro ni en ningún error.
   · Errores, cada uno con su nombre (los textos, en messages.js): 'session' (sin sesión, o ya no vale: hay que volver a entrar),
     'forbidden' (403), 'schema' (404 o 406; 402, con el que Supabase contesta a todo si restringe el proyecto por pasarse de su
     cuota; y 540, si el proyecto está en pausa), 'params' (400: lo que la API no admite, como un cursor incompleto), 'limit' (429
     del servidor: se espera a lo que diga Retry-After o al minuto siguiente), 'daily' (429 con el detalle «daily»: el cupo del día
     de la cuenta, desde el 04-12-2026 600 consultas, o 3.000 la de admin, por día de Madrid; no se pide nada hasta las 00:00 de
     Madrid, madridMidnight), 'global' (429 con el detalle «global», desde el 05-12-2026: el tope del día de todas las cuentas
     juntas; también hasta las 00:00 de Madrid), 'ip' (429 con el detalle «ip», desde el 05-12-2026: demasiadas consultas desde la
     misma conexión, sumando todas sus cuentas; se espera al minuto siguiente), 'blocked' (403 con el detalle «blocked», desde el
     05-12-2026: la cuenta está en la lista de bloqueadas; no se pide nada en BLOCKED_WAIT), 'busy' (el límite propio: LOCAL_MAX
     por minuto, todas las funciones juntas, porque el de Supabase, 60 por minuto y cuenta, también es de todas juntas), 'server'
     (5xx, o Firebase no ha podido renovar el token), 'timeout', 'offline', 'net' (también si la red falla al renovar el token:
     hasta el 22-12-2026 eso se decía como 'session' y se pedía volver a entrar sin hacer falta), 'bad' (una respuesta que no
     cuadra), 'changed' (dos veces seguidas de una versión del catálogo más vieja que la ya vista) y 'aborted' (cancelada, o de
     otra cuenta).
   · Lo que se repite solo, cada cosa por su lado y nunca en bucle (recover): un 401 de token caducado, una vez con uno nuevo (un
     permiso denegado, 42501, no); un 429 por tener demasiadas consultas en curso a la vez (desde el 03-12-2026 el servidor deja 6
     por cuenta y a la séptima contesta con el detalle «concurrent»), CROWD_TRIES veces tras un momento y, si sigue igual, 'limit'
     con una espera corta (CROWD_BLOCK); una lista cuyo select no acepta el servidor, sin él, y ya no se manda en esta página
     (noSelect); y una respuesta de una versión del catálogo más vieja que la ya vista, una vez.
   · Despertar (warmLibrary, desde el 04-12-2026): tras un rato sin consultas, la primera tarda de 1 a 1,3 s más, porque la API
     abre su conexión con la base de datos y prepara la búsqueda (las pruebas con dispositivos del 02-12 al 04-12-2026). Al
     enseñarse la Librería o el escáner, si esta página lleva WARM_GAP sin consultar, sale una búsqueda mínima (WARM_BODY: una
     fila de una palabra que no da resultados) para que ese coste lo pague ella; la primera consulta de verdad que salga mientras
     tanto la espera, WARM_HOLD como mucho, y así usa la conexión ya abierta. Cuenta como una consulta más (en el límite propio y
     en el del servidor), no enseña ni guarda nada, y si falla no se dice. Sin sesión, sin conexión o con el límite encima, no
     sale.
   · Sin sesión, o con la sesión caducada (sessionOk: account.x, hay que volver a entrar), no sale nada: 'session'. Al cambiar de
     cuenta (checkOwner) se olvidan las cachés y los límites, y lo que llegue de la anterior no vale ('aborted').
   Define: BASE, KEY, SCHEMA, LIBRARY_API, RPC, WAIT, LOCAL_MAX, CROWD_TRIES, CROWD_WAIT, CROWD_BLOCK, BLOCKED_WAIT, WARM_GAP, WARM_HOLD, WARM_BODY, sent, blockedUntil, blockedWhy, noSelect, owner, lastCall, warming, inflight, ownerNow, sessionOk, checkOwner, apiWaitLeft, madridMidnight, libPause, errorOf, tokenError, sessionToken, stopFor, spendCall, waitWarm, jsonOf, sendCall, acceptReply, tooMany, recover, post, askLibrary, warmLibrary, shared
*/
import { idToken } from '../../cloud/auth.js';
import { account, signedIn } from '../../cloud/session.js';
import { isOffline } from '../../core/platform.js';
import { catalogVersion, clearCaches, noteCatalog } from './cache.js';
import { API_VERSION, catalogRev } from './catalog.js';
const BASE = 'https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/';
const KEY = 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD';
const SCHEMA = 'stratafit_api';
/** Las funciones de la API v2 de la Librería: buscar, navegar por una categoría, la ficha de una fila, la del escáner y varios
    códigos a la vez. */
export const LIBRARY_API = Object.freeze({ version: API_VERSION, search: 'search_foods_v2', browse: 'browse_category_v1', get: 'get_food_v1', lookup: 'lookup_food_v1', lookups: 'lookup_foods_v1' });
/** Las únicas funciones a las que se llama. @type {string[]} */
const RPC = [LIBRARY_API.search, LIBRARY_API.browse, LIBRARY_API.get, LIBRARY_API.lookup, LIBRARY_API.lookups];
/** Lo que se espera a una respuesta (ms). */
const WAIT = 15e3;
/** Peticiones por minuto que se permite la app (el servidor deja 60 por cuenta, todas las funciones juntas): todo junto, en esta
    pestaña. */
const LOCAL_MAX = 45;
/** Un 429 por demasiadas consultas a la vez (detalle «concurrent»): cuántas veces se repite sola, lo que espera antes de la
    primera (antes de la segunda, el doble) y, si sigue igual, lo que se espera antes de dejar pedir otra (ms). */
const CROWD_TRIES = 2;
const CROWD_WAIT = 400;
const CROWD_BLOCK = 2e3;
/** Lo que se espera sin pedir nada si la cuenta está bloqueada (ms). */
const BLOCKED_WAIT = 6e5;
/** El despertar (warmLibrary): cuánto tiempo sin consultar lo pide, cuánto le espera como mucho la primera consulta de verdad
    (ms) y lo que manda: una búsqueda de una fila con una palabra que no da resultados, que recorre el mismo camino que una de
    verdad en el servidor y casi no cuesta. */
const WARM_GAP = 3e5;
const WARM_HOLD = 1500;
const WARM_BODY = Object.freeze({ p_query: 'zzqx', p_lang: 'es', p_limit: 1, p_category_id: null });
/** Cuándo salió cada petición del último minuto (el límite propio). @type {number[]} */
let sent = [];
/** Hasta cuándo no se pide nada tras un 429 (o un 403 de cuenta bloqueada), y por qué ('limit': el del minuto o el de ir a la
    vez; 'daily': el cupo del día de la cuenta; 'global': el de todas las cuentas; 'ip': el de la conexión; 'blocked'). */
let blockedUntil = 0;
let blockedWhy = 'limit';
/** El servidor no ha aceptado el parámetro select: las listas se piden enteras en esta página. */
let noSelect = false;
/** De qué cuenta son las cachés y los límites (su uid). */
let owner = '';
/* cuándo salió la última consulta (Date.now(); el despertar la mira) y el despertar en marcha (nunca falla: se calla) */
let lastCall = 0;
/** @type {Promise<void> | null} */
let warming = null;
/** Peticiones iguales en marcha: la segunda espera a la primera (si la primera no se ha cancelado).
    @type {Map<string, { p: Promise<any>, signal?: AbortSignal }>} */
const inflight = new Map();
/** Una llamada en curso: lo que se pide y lo que ya se ha repetido (cada cosa, su cuenta).
    @typedef {{ fn: string, body: Record<string, any>, signal?: AbortSignal, sel: string, withSel: boolean, who: string, tok: string, renewed: boolean, crowd: number, again: boolean }} LibraryCall */
const ownerNow = () => account && account.uid || '';
/** ¿Hay una sesión con la que comprobar algo en la Librería? Sin cuenta, o con la sesión caducada (account.x: hay que volver a
    entrar), no: lo que haya que comprobar no se puede comprobar (y no sale ninguna petición). */
export const sessionOk = () => signedIn() && !(account && account.x);
/** Si la cuenta ya no es la de lo guardado, se olvida todo: las cachés, lo que está en marcha y los límites. */
export const checkOwner = () => {
  const o = ownerNow();
  if (o == owner)
    return;
  owner = o;
  clearCaches();
  inflight.clear();
  sent = [];
  blockedUntil = 0;
  blockedWhy = 'limit';
};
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
/** El nombre del error de una respuesta que no es 2xx. @param {number} st */
const errorOf = st => st == 401 ? 'session' : st == 403 ? 'forbidden' : st == 402 || st == 404 || st == 406 || st == 540 ? 'schema' : st == 400 || st == 422 ? 'params' : st == 429 ? 'limit' : st >= 500 ? 'server' : 'net';
/** El nombre del error al pedir el token de la sesión (los códigos, de cloud/auth y cloud/net): la sesión solo ha caducado si
    cloud/auth lo dice; sin red (o con una que no contesta), o si es Firebase quien falla, vale con intentarlo otra vez.
    @param {any} e */
const tokenError = e => {
  const code = e && e.code;
  return code == 'SESSION' || code == 'NO_SESSION' ? 'session' : isOffline() ? 'offline' : code == 'NETWORK' ? 'net' : 'server';
};
/** El token de la sesión (con `fresh`, uno nuevo) o el nombre de su error. @param {boolean} fresh */
const sessionToken = async (fresh) => {
  try {
    return await idToken(fresh);
  }
  catch (e) {
    throw tokenError(e);
  }
};
/** No se pide nada más hasta `until` (ms), por `why`. Devuelve `why`, para lanzarlo. @param {string} why @param {number} until */
const stopFor = (why, until) => {
  blockedUntil = until;
  blockedWhy = why;
  return why;
};
/** Antes de cada salida: si hay que esperar, el nombre del límite; si no, cuenta `weight` consultas en el propio.
    @param {number} weight */
const spendCall = weight => {
  const now = Date.now();
  if (now < blockedUntil)
    throw blockedWhy;
  sent = sent.filter(t => now - t < 6e4);
  if (sent.length + weight > LOCAL_MAX)
    throw 'busy';
  for (let k = 0; k < weight; k++)
    sent.push(now);
  lastCall = now;
};
/** Con el despertar en marcha, espera a que acabe (WARM_HOLD como mucho): así la llamada usa la conexión que él ha abierto.
    @param {LibraryCall} call */
const waitWarm = async (call) => {
  if (warming && call.body !== WARM_BODY)
    await Promise.race([warming, libPause(WARM_HOLD, call.signal)]);
};
/** El JSON de un texto: null si viene vacío y undefined si no es JSON. @param {string} text */
const jsonOf = text => {
  try {
    return text ? JSON.parse(text) : null;
  }
  catch (e) {
    return undefined;
  }
};
/** Una salida a la red: la respuesta y su JSON (jsonOf), o el nombre del error si no la hay. @param {LibraryCall} call
    @returns {Promise<{ res: Response, j: any }>} */
const sendCall = async (call) => {
  const { fn, body, signal, tok } = call;
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  const tm = setTimeout(stop, WAIT);
  if (signal)
    signal.addEventListener('abort', stop, { once: true });
  call.withSel = !!call.sel && !noSelect;
  try {
    const res = await fetch(BASE + fn + (call.withSel ? '?select=' + call.sel : ''), { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'Content-Profile': SCHEMA }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', redirect: 'error', signal: ctl.signal });
    return { res, j: jsonOf(await res.text()) };
  }
  catch (e) {
    throw signal && signal.aborted ? 'aborted' : ctl.signal.aborted ? 'timeout' : isOffline() ? 'offline' : 'net';
  }
  finally {
    clearTimeout(tm);
    if (signal)
      signal.removeEventListener('abort', stop);
  }
};
/** ¿Vale esta respuesta? No, si es de una versión del catálogo más vieja que la ya vista (o una lista, que no trae la suya, que
    salió, cuando se conocía `seen`, antes de que llegara una más nueva): ni se guarda, ni se enseña, ni sirve para anotar. Si vale,
    apunta su versión. @param {any} j @param {number} seen */
const acceptReply = (j, seen) => {
  const rev = catalogRev(j);
  if (rev ? rev < catalogVersion() : seen > 0 && catalogVersion() > seen)
    return false;
  noteCatalog(j);
  return true;
};
/** Un 429, según su detalle: por ir demasiadas a la vez («concurrent») se espera un momento y se repite, CROWD_TRIES veces como
    mucho; el cupo del día de la cuenta («daily») o de todas («global») para hasta que empiece otro día en Madrid; el del minuto o
    el de la conexión («ip»), hasta lo que diga Retry-After o el minuto siguiente. Si no se puede repetir, lanza su nombre.
    @param {LibraryCall} call @param {Response} res @param {string} detail */
const tooMany = async (call, res, detail) => {
  if (detail == 'concurrent') {
    if (call.crowd >= CROWD_TRIES)
      throw stopFor('limit', Date.now() + CROWD_BLOCK);
    await libPause(CROWD_WAIT * ++call.crowd, call.signal);
    return;
  }
  if (detail == 'daily' || detail == 'global')
    throw stopFor(detail, madridMidnight() + 2e3);
  const wait = parseInt(res.headers.get('Retry-After') || '', 10);
  const next = Math.ceil((Date.now() + 1) / 6e4) * 6e4 + 2e3;
  throw stopFor(detail == 'ip' ? 'ip' : 'limit', wait > 0 && wait < 3600 ? Date.now() + wait * 1e3 : next);
};
/** Tras una respuesta con error: si se puede arreglar repitiendo la llamada, la deja lista para otra salida; si no, lanza el nombre
    del error. @param {LibraryCall} call @param {Response} res @param {any} j */
const recover = async (call, res, j) => {
  const d = j && typeof j == 'object' ? j : {};
  const code = typeof d.code == 'string' ? d.code : '';
  if (res.status == 429)
    return tooMany(call, res, d.details);
  /* la cuenta está en la lista de bloqueadas del servidor: no se insiste en un rato */
  if (res.status == 403 && d.details == 'blocked')
    throw stopFor('blocked', Date.now() + BLOCKED_WAIT);
  /* el servidor no acepta el select de las listas (400 de PostgREST): otra vez sin él, y ya no se manda */
  if (res.status == 400 && call.withSel && (/^PGRST1/.test(code) || code == '42703')) {
    noSelect = true;
    return undefined;
  }
  /* un token caducado: uno nuevo y otra vez, una sola. Un permiso denegado (42501) no es eso: no se repite */
  if (res.status == 401 && !call.renewed && code != '42501' && (/^PGRST30/.test(code) || /jwt|expired/i.test(String(d.message || d.msg || ''))) && sessionOk()) {
    call.renewed = true;
    call.tok = await sessionToken(true);
    return undefined;
  }
  throw errorOf(res.status);
};
/** Una llamada a la API: el JSON de la respuesta (j) y la versión del catálogo con la que se acepta (r), o el nombre de su error.
    `sel`: las columnas que se piden (select de PostgREST), para las listas. `weight`: cuántas consultas cuenta en el límite propio
    (un lote de lookup_foods_v1, una por cada 10 códigos, como en el servidor).
    @param {string} fn @param {Record<string, any>} body @param {AbortSignal} [signal] @param {string} [sel] @param {number} [weight] */
const post = async (fn, body, signal, sel = '', weight = 1) => {
  if (!RPC.includes(fn))
    throw 'bad';
  if (!sessionOk())
    throw 'session';
  if (isOffline())
    throw 'offline';
  /** @type {LibraryCall} */
  const call = { fn, body, signal, sel, withSel: false, who: ownerNow(), tok: '', renewed: false, crowd: 0, again: false };
  /* cancelada, o de otra cuenta (se cerró la sesión o se entró con otra mientras tanto): lo que llegue ya no vale */
  const alive = () => {
    if (signal && signal.aborted || ownerNow() != call.who)
      throw 'aborted';
  };
  alive();
  await waitWarm(call);
  alive();
  call.tok = await sessionToken(false);
  for (;;) {
    alive();
    spendCall(weight);
    const seen = catalogVersion();
    const { res, j } = await sendCall(call);
    alive();
    if (!res.ok) {
      await recover(call, res, j);
      continue;
    }
    if (j === undefined)
      throw 'bad';
    if (acceptReply(j, seen))
      return { j, r: catalogVersion() };
    if (call.again)
      throw 'changed';
    call.again = true;
  }
};
/** Pide algo a la API y lo comprueba (parse): { v, r } (r: la versión del catálogo con la que llegó, para guardarlo con ella).
    @param {string} fn @param {Record<string, any>} body @param {(j: any) => any} parse
    @param {{ signal?: AbortSignal, sel?: string, weight?: number }} [o] */
export const askLibrary = async (fn, body, parse, o = {}) => {
  const { j, r } = await post(fn, body, o.signal, o.sel, o.weight);
  return { v: parse(j), r };
};
/** Despierta la Librería si esta página lleva WARM_GAP sin consultarla: una búsqueda mínima (WARM_BODY), sin enseñar ni guardar
    nada y sin decir nada si falla. Se llama al enseñarse la Librería o el escáner (sheet.js); con el despertar ya en marcha, sin
    sesión, sin conexión o con el límite encima, no hace nada. */
export const warmLibrary = () => {
  if (warming || Date.now() - lastCall < WARM_GAP || Date.now() < blockedUntil || !sessionOk() || isOffline())
    return;
  checkOwner();
  const done = () => {
    warming = null;
  };
  warming = post(LIBRARY_API.search, WARM_BODY).then(done, done);
};
/** La misma petición en marcha se comparte: no salen dos iguales a la vez. Una que ya se ha cancelado no se comparte (daría
    «cancelada» a quien la pide de nuevo). @param {string} key @param {() => Promise<any>} run @param {AbortSignal} [signal] */
export const shared = (key, run, signal) => {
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
