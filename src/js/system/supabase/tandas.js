/* ═══ system/supabase/tandas ═══
   Diagnóstico de Supabase (solo en la versión de pruebas): las tandas de la API v2 de la Librería (anexo 9A.8–9A.12, §6), desde el
   30-11-2026: búsqueda v2 y fichas (search_foods_v2, get_food_v1 y lookup_food_v1, también sin sesión, una función privada y el
   esquema off_2m), las primeras páginas de las 16 categorías (browse_category_v1), y la página 2, el cambio de idioma y un cursor
   incompleto (TANDAS); y, aparte y a petición, el límite de 60 llamadas por minuto (el 429) y su recuperación (runLimit).
   Cada tanda, una llamada detrás de otra y sin pasar de TANDA_PACE con token por minuto: el límite de Supabase, 60 por minuto y
   cuenta, es de todas las funciones juntas (stratafit_api.check_rate_limit, por minuto de reloj). Aquí están también sus
   comprobaciones, las latencias de cada función (p50 y p95, en frío y en caliente) y cuántas peticiones hubo y cómo acabaron.
   Define: TANDA_PACE, NOT_THERE, LIMIT_TRIES, isWhole, rowsProblem, rowsInfo, browseKey, rowBefore, pageCheck, cursorOf, page2Check, getCheck, sameAsRow, firstRow, firstUnclassified, TANDAS, TANDA_WANT, tandas, tandaHits, tandaPace, tandaCall, tandaVerdict, runTanda, runLimit, LIMIT_TESTS, tandaOf, tandaTestName, tandaWantText, tandaResText, tandaPassed, tandaText, callLatencies, callCounts, tandaChecks, tandaReport, tandaTestView, tandaView  · acciones/registros: 3
*/
import { signedIn } from '../../cloud/session.js';
import { html, raw } from '../../core/html.js';
import { A } from '../../core/registry.js';
import { confirmDialog } from '../../core/ui.js';
import { tabList, acctText, callErrText, safeText, hourText, COLD_AFTER, countText, diag, diagBusy, diagSleep, diagToken, httpOk, minsText, p5095, supaCall, tokenSession, verdictText } from './comun.js';
import { ROUND_TESTS, rounds } from './ronda.js';
/** Las llamadas con token que se permite el diagnóstico en 60 s (Supabase deja 60 por minuto y cuenta, todas juntas). */
const TANDA_PACE = 50;
/** Un código que no está en la Librería (64 nueves, el más largo que admite get_food_v1). */
const NOT_THERE = '9'.repeat(64);
/** Cuántas llamadas, como mucho, en la prueba del límite antes de darla por fallida (sin 429). */
const LIMIT_TRIES = 75;
/** @param {any} v */
const isWhole = v => Number.isInteger(v);
/** Lo que pide el contrato a las filas de una lista (search_foods_v2 y browse_category_v1): el código como texto de 1 a 64
    cifras, kcal_x10 entero o null, nutriscore de 1 a 5 o null, category_id de 1 a 16 o null (y la de `cat`, si se pide), estado
    pass o review, auto_registration_allowed false y sin filas repetidas. '' si todo cuadra. @param {any[]} j @param {number} [cat] */
const rowsProblem = (j, cat) => {
  for (const r of j) {
    if (!r || typeof r.code != 'string' || !/^[0-9]{1,64}$/.test(r.code))
      return 'una fila sin un código de 1 a 64 cifras como texto';
    if (!(r.kcal_x10 === null || isWhole(r.kcal_x10)))
      return 'kcal_x10 que no es un entero ni null (' + r.code + ')';
    if (!(r.nutriscore === null || isWhole(r.nutriscore) && r.nutriscore >= 1 && r.nutriscore <= 5))
      return 'nutriscore fuera de 1–5 (' + r.code + ')';
    if (!(r.category_id === null || isWhole(r.category_id) && r.category_id >= 1 && r.category_id <= 16))
      return 'category_id fuera de 1–16 (' + r.code + ')';
    if (cat && r.category_id !== cat)
      return 'una fila de otra categoría: ' + r.category_id + ' (' + r.code + ')';
    if (r.quality_status != 'pass' && r.quality_status != 'review')
      return 'una fila en estado ' + r.quality_status + ' (' + r.code + ')';
    if (r.auto_registration_allowed !== false)
      return 'auto_registration_allowed no es false (' + r.code + ')';
  }
  return new Set(j.map(r => r.code)).size == j.length ? '' : 'filas repetidas';
};
/** Lo que trae una lista, en pocas palabras: cuántas sin clasificar, sin kcal y sin Nutri-Score, y cuántas en review. @param {any[]} j */
const rowsInfo = j => j.filter(r => r.category_id === null).length + ' sin clasificar · ' + j.filter(r => r.kcal_x10 === null).length + ' sin kcal · ' + j.filter(r => r.nutriscore === null).length + ' sin Nutri-Score · ' + j.filter(r => r.quality_status == 'review').length + ' en review';
/** El orden del servidor en la navegación: España primero, bucket de mayor a menor y pos de menor a mayor. @param {any} r */
const browseKey = r => [r.in_spain ? 0 : 1, -r.cursor_bucket, r.cursor_pos];
/** ¿Va `a` antes que `b` en ese orden? @param {any} a @param {any} b */
const rowBefore = (a, b) => {
  const x = browseKey(a);
  const y = browseKey(b);
  for (let i = 0; i < 3; i++)
    if (x[i] != y[i])
      return x[i] < y[i];
  return false;
};
/** Una página de browse_category_v1: lo de rowsProblem, los tres campos del cursor en cada fila, el orden del servidor y, con
    `full`, las 30 filas. @param {number} cat @param {boolean} full */
const pageCheck = (cat, full) => (/** @type {any} */ j) => {
  if (full && j.length != 30)
    return 'llegan ' + j.length + ' filas, no 30';
  const p = rowsProblem(j, cat);
  if (p)
    return p;
  if (j.some((/** @type {any} */ r) => typeof r.in_spain != 'boolean' || !isWhole(r.cursor_bucket) || !isWhole(r.cursor_pos)))
    return 'una fila sin los tres campos del cursor';
  for (let i = 1; i < j.length; i++)
    if (!rowBefore(j[i - 1], j[i]))
      return 'fuera del orden del servidor en la fila ' + (i + 1);
  return '';
};
/** El cursor de la página siguiente: los tres campos de la última fila, tal como llegó. @param {any[]} j */
export const cursorOf = j => {
  const l = Array.isArray(j) && j.length ? j[j.length - 1] : null;
  return l ? { p_after_spain: l.in_spain, p_after_bucket: l.cursor_bucket, p_after_pos: l.cursor_pos } : null;
};
/** La página 2 (la prueba `k`) tras la 1 (la `k - 1`): sin repetir filas de la 1 y empezando después de su última fila.
    @param {number} cat @param {number} k */
const page2Check = (cat, k) => (/** @type {any} */ j, /** @type {any} */ ctx) => {
  const p = pageCheck(cat, false)(j);
  const one = ctx.j[k - 1];
  if (p || !Array.isArray(one) || !one.length || !j.length)
    return p || (j.length ? '' : 'la página 2 llega vacía');
  const seen = new Set(one.map((/** @type {any} */ r) => r.code));
  if (j.some((/** @type {any} */ r) => seen.has(r.code)))
    return 'repite filas de la página 1';
  return rowBefore(one[one.length - 1], j[0]) ? '' : 'no empieza después de la última fila de la página 1';
};
/** La ficha de get_food_v1: con el código pedido tal cual (en la ficha y en canonical_code), lookup_mode internal_id, sin
    scanned_code ni scanned_basis_hint, con category_id y auto_registration_allowed false. @param {string} code */
const getCheck = code => (/** @type {any} */ j) => {
  const f = j.food;
  if (j.canonical_code !== code)
    return 'canonical_code no es el código pedido (' + j.canonical_code + ')';
  if (f.code !== code)
    return 'la ficha trae otro código (' + f.code + ')';
  if (j.lookup_mode != 'internal_id' || j.auto_registration_allowed !== false || f.auto_registration_allowed !== false)
    return 'lookup_mode o auto_registration_allowed no son los del contrato';
  if ('scanned_code' in f || 'scanned_basis_hint' in f || 'reasons' in f)
    return 'la ficha trae scanned_code, scanned_basis_hint o reasons';
  return 'category_id' in f ? '' : 'la ficha no trae category_id';
};
/** La ficha de la fila `pick` de una lista anterior (la prueba `k`): kcal_x10 y nutriscore como en la fila (null también).
    @param {number} k @param {(j: any[]) => any} pick */
const sameAsRow = (k, pick) => (/** @type {any} */ j, /** @type {any} */ ctx) => {
  const row = pick(ctx.j[k]);
  const p = getCheck(row.code)(j);
  if (p)
    return p;
  return j.food.kcal_x10 === row.kcal_x10 && j.food.nutriscore === row.nutriscore && j.food.category_id === row.category_id ? '' : 'kcal_x10, nutriscore o category_id no son los de la fila (' + [row.kcal_x10, row.nutriscore, row.category_id].join(', ') + ' en la fila; ' + [j.food.kcal_x10, j.food.nutriscore, j.food.category_id].join(', ') + ' en la ficha)';
};
/** @param {any} j */
const firstRow = j => Array.isArray(j) && j[0] || null;
/** @param {any} j */
const firstUnclassified = j => Array.isArray(j) && j.find(r => r.category_id === null) || null;
/** Las tandas de la v2 (anexo 9A, §6). Cada prueba: la función, sus parámetros (o cómo sacarlos de las anteriores de la misma
    tanda: args(ctx), con su nombre en label), qué tiene que dar (want: rows, empty, food, review, hold, not_found, error 400,
    denied 401/403, nospace: el esquema no está expuesto), y check: lo demás que pide el contrato ('' si cuadra). anon: sin el
    token; schema: otro Content-Profile. */
const TANDAS = [
  { id: 'v2', name: 'Búsqueda v2 y fichas', tests: [
      { fn: 'search_foods_v2', args: { p_query: 'atun', p_lang: 'es', p_limit: 30, p_category_id: null }, want: 'rows', check: (/** @type {any} */ j) => rowsProblem(j), info: rowsInfo },
      { fn: 'search_foods_v2', args: { p_query: 'atun', p_lang: 'es', p_limit: 30, p_category_id: 2 }, want: 'rows', check: (/** @type {any} */ j) => rowsProblem(j, 2), info: rowsInfo },
      { fn: 'search_foods_v2', args: { p_query: 'almond', p_lang: 'en', p_limit: 30, p_category_id: null }, want: 'rows', check: (/** @type {any} */ j) => rowsProblem(j), info: rowsInfo },
      { fn: 'search_foods_v2', args: { p_query: 'tostarica', p_lang: 'es', p_limit: 30, p_category_id: null }, want: 'rows', check: (/** @type {any} */ j) => rowsProblem(j) || (firstUnclassified(j) ? '' : 'ninguna fila sin clasificar'), info: rowsInfo },
      { fn: 'search_foods_v2', args: { p_query: 'at', p_lang: 'es', p_limit: 30, p_category_id: null }, want: 'empty' },
      { fn: 'search_foods_v2', args: { p_query: 'atun', p_lang: 'es', p_limit: 30, p_category_id: 17 }, want: 'error' },
      { fn: 'get_food_v1', label: '1.ª fila de la prueba 1', args: (/** @type {any} */ ctx) => firstRow(ctx.j[0]) && { p_code: firstRow(ctx.j[0]).code }, want: 'food', check: sameAsRow(0, firstRow) },
      { fn: 'get_food_v1', label: '1.ª sin clasificar de la prueba 4', args: (/** @type {any} */ ctx) => firstUnclassified(ctx.j[3]) && { p_code: firstUnclassified(ctx.j[3]).code }, want: 'food', check: sameAsRow(3, firstUnclassified) },
      { fn: 'get_food_v1', args: { p_code: '00000050184453' }, want: 'food', check: getCheck('00000050184453') },
      { fn: 'get_food_v1', args: { p_code: '09051209' }, want: 'food', check: getCheck('09051209') },
      { fn: 'get_food_v1', args: { p_code: '236839950000100344002755' }, want: 'food', check: getCheck('236839950000100344002755') },
      { fn: 'get_food_v1', args: { p_code: '00004467' }, want: 'review', check: getCheck('00004467') },
      { fn: 'get_food_v1', args: { p_code: '232849010000100320003202' }, want: 'review', check: getCheck('232849010000100320003202') },
      { fn: 'get_food_v1', args: { p_code: '03270190117209' }, want: 'hold', check: (/** @type {any} */ j) => j.canonical_code === '03270190117209' ? '' : 'canonical_code no es el código pedido' },
      { fn: 'get_food_v1', args: { p_code: '14104228' }, want: 'hold', check: (/** @type {any} */ j) => j.canonical_code === '14104228' ? '' : 'canonical_code no es el código pedido' },
      { fn: 'get_food_v1', args: { p_code: '602200015115010803328' }, want: 'hold', check: (/** @type {any} */ j) => j.canonical_code === '602200015115010803328' ? '' : 'canonical_code no es el código pedido' },
      { fn: 'get_food_v1', args: { p_code: 'invalid-code' }, want: 'error' },
      { fn: 'get_food_v1', label: '64 nueves', args: { p_code: NOT_THERE }, want: 'not_found' },
      { fn: 'lookup_food_v1', args: { p_code: '8410090051363' }, want: 'food' },
      { fn: 'lookup_food_v1', args: { p_code: '00000000050968' }, want: 'food', check: (/** @type {any} */ j) => j.food.code === '02350965003997' ? '' : 'el alias no lleva a 02350965003997 (' + j.food.code + ')' },
      { fn: 'lookup_food_v1', args: { p_code: '00000000002820' }, want: 'hold' },
      { fn: 'search_foods_v2', args: { p_query: 'atun', p_lang: 'es', p_limit: 30, p_category_id: null }, want: 'denied', anon: true },
      { fn: 'browse_category_v1', args: { p_category_id: 2, p_lang: 'es', p_limit: 30 }, want: 'denied', anon: true },
      { fn: 'get_food_v1', args: { p_code: '09051209' }, want: 'denied', anon: true },
      { fn: 'search_foods', args: { p_query: 'atun' }, want: 'denied' },
      { fn: 'find_foods_fast', args: { s: 'atun' }, want: 'nospace', schema: 'off_2m' }
    ] },
  { id: 'cat', name: 'Las 16 categorías: primera página', tests: Array.from({ length: 16 }, (_, i) => ({ fn: 'browse_category_v1', args: { p_category_id: i + 1, p_lang: 'es', p_limit: 30 }, want: 'rows', check: pageCheck(i + 1, true), info: rowsInfo })) },
  { id: 'pag', name: 'Página 2, idioma y cursor incompleto', tests: [
      { fn: 'browse_category_v1', args: { p_category_id: 2, p_lang: 'es', p_limit: 30 }, want: 'rows', check: pageCheck(2, true) },
      { fn: 'browse_category_v1', label: '2 · es · 30 · página 2', args: (/** @type {any} */ ctx) => cursorOf(ctx.j[0]) && { p_category_id: 2, p_lang: 'es', p_limit: 30, ...cursorOf(ctx.j[0]) }, want: 'rows', check: page2Check(2, 1) },
      { fn: 'browse_category_v1', args: { p_category_id: 11, p_lang: 'es', p_limit: 30 }, want: 'rows', check: pageCheck(11, true) },
      { fn: 'browse_category_v1', label: '11 · es · 30 · página 2', args: (/** @type {any} */ ctx) => cursorOf(ctx.j[2]) && { p_category_id: 11, p_lang: 'es', p_limit: 30, ...cursorOf(ctx.j[2]) }, want: 'rows', check: page2Check(11, 3) },
      { fn: 'browse_category_v1', args: { p_category_id: 14, p_lang: 'es', p_limit: 30 }, want: 'rows', check: pageCheck(14, true) },
      { fn: 'browse_category_v1', label: '14 · es · 30 · página 2', args: (/** @type {any} */ ctx) => cursorOf(ctx.j[4]) && { p_category_id: 14, p_lang: 'es', p_limit: 30, ...cursorOf(ctx.j[4]) }, want: 'rows', check: page2Check(14, 5) },
      { fn: 'browse_category_v1', args: { p_category_id: 2, p_lang: 'en', p_limit: 30 }, want: 'rows', check: (/** @type {any} */ j, /** @type {any} */ ctx) => pageCheck(2, true)(j) || (Array.isArray(ctx.j[0]) && j.map((/** @type {any} */ r) => r.code).join() == ctx.j[0].map((/** @type {any} */ r) => r.code).join() ? '' : 'en inglés no salen las mismas filas, en el mismo orden'), info: (/** @type {any} */ j, /** @type {any} */ ctx) => Array.isArray(ctx.j[0]) ? j.filter((/** @type {any} */ r, /** @type {number} */ i) => ctx.j[0][i] && r.display_name != ctx.j[0][i].display_name).length + ' nombres distintos en inglés' : '' },
      { fn: 'browse_category_v1', label: '2 · es · 30 · solo p_after_bucket', args: (/** @type {any} */ ctx) => cursorOf(ctx.j[0]) && { p_category_id: 2, p_lang: 'es', p_limit: 30, p_after_bucket: /** @type {any} */ (cursorOf(ctx.j[0])).p_after_bucket }, want: 'error' }
    ] }
];
/** @type {Record<string, string>} */
const TANDA_WANT = { rows: 'filas, como pide el contrato', empty: 'ninguna fila', food: 'su ficha (estado pass)', review: 'su ficha (estado review)', hold: 'estado hold, sin ficha', not_found: 'estado not_found', error: 'un error 400 (22023)', denied: 'acceso denegado (401 o 403)', nospace: 'esquema no expuesto (401, 403, 404 o 406)' };
/** Las tandas hechas: n, t (la tanda, o 'lim'), at, acct, role, auth, iat, age, ses, newSes, renew y res (lo de cada prueba,
    con c: si fue en frío, la primera llamada de la página o tras más de 5 min sin llamadas). Nada del token ni de la cuenta. */
export const tandas = tabList('ffpruebas-supabase-v2', 60, r => typeof r.n == 'number' && typeof r.t == 'string' && Array.isArray(r.res));
/** Las llamadas con token de los últimos 60 s (para no pasar de TANDA_PACE). @type {number[]} */
let tandaHits = [];
/** Espera, si hace falta, a que en los últimos 60 s haya menos de TANDA_PACE llamadas con token (y lo dice). */
const tandaPace = async () => {
  for (;;) {
    const now = Date.now();
    tandaHits = tandaHits.filter(t => now - t < 6e4);
    if (tandaHits.length < TANDA_PACE) {
      tandaHits.push(now);
      if (diag.tanda && diag.tanda.wait) {
        diag.tanda.wait = 0;
        diag.repaint();
      }
      return;
    }
    if (diag.tanda) {
      diag.tanda.wait = Math.ceil((tandaHits[0] + 6e4 - now) / 1e3);
      diag.repaint();
    }
    await diagSleep(1e3);
  }
};
/** Una llamada de la v2: la petición y lo que se ha visto (r, que se guarda) y la respuesta (j, solo para las pruebas
    siguientes de la tanda). @param {any} t @param {any} args @param {string} tok */
const tandaCall = async (t, args, tok) => {
  if (!t.anon && !t.free)
    await tandaPace();
  const cold = !diag.lastCall || Date.now() - diag.lastCall > COLD_AFTER ? 1 : 0;
  const x = await supaCall(t.fn, args, t.anon ? '' : tok, t.schema);
  diag.lastCall = Date.now();
  /** @type {any} */
  const r = { http: x.http, ms: x.ms, n: null, status: '', food: false, err: callErrText(x, tok, false), ok: null, info: '', c: cold };
  if (!r.err && Array.isArray(x.j))
    r.n = x.j.length;
  else if (!r.err && x.j && typeof x.j == 'object') {
    r.status = safeText(x.j.status, tok);
    r.food = !!x.j.food;
    r.n = x.j.food ? 1 : 0;
  }
  return { r, j: x.j };
};
/** ¿Ha dado lo que tenía que dar? true, false o null (no se puede decir: el límite de llamadas, o un error distinto al
    esperado). Con check, además, lo que pide el contrato (r.prob, si no cuadra). @param {any} t @param {any} r @param {any} j @param {any} ctx */
const tandaVerdict = (t, r, j, ctx) => {
  const ok = httpOk(r.http);
  if (r.http == 429)
    return null;
  if (t.want == 'denied')
    return r.http == 401 || r.http == 403 ? true : ok ? false : null;
  if (t.want == 'nospace')
    return [401, 403, 404, 406].includes(r.http) ? true : ok ? false : null;
  if (t.want == 'error')
    return r.http == 400 ? true : ok ? false : null;
  if (!ok || r.err)
    return false;
  const want = t.want == 'rows' ? Array.isArray(j) && j.length > 0 : t.want == 'empty' ? Array.isArray(j) && !j.length : t.want == 'food' ? r.status == 'pass' && r.food : t.want == 'review' ? r.status == 'review' && r.food : t.want == 'hold' ? r.status == 'hold' && !r.food && !(j && 'food' in j) : r.status == 'not_found' && !r.food;
  if (!want)
    return false;
  if (t.info)
    r.info = safeText(t.info(j, ctx), '');
  const p = t.check ? t.check(j, ctx) : '';
  if (p)
    r.prob = safeText(p, '');
  return !p;
};
/** Una tanda (`id`): sus pruebas, una detrás de otra, y se guarda. */
const runTanda = async (/** @type {string} */ id) => {
  const td = TANDAS.find(x => x.id == id);
  if (!td || diagBusy())
    return;
  const prev = tandas.list[tandas.list.length - 1];
  const n = (prev ? prev.n : 0) + 1;
  diag.tanda = { t: id, at: 0, res: [], n, wait: 0, note: '' };
  diag.err = '';
  diag.repaint();
  let tok = await diagToken();
  if (!tok) {
    diag.tanda = null;
    diag.repaint();
    return;
  }
  const r = { n, t: id, at: Date.now(), ...tokenSession(tok, prev), res: diag.tanda.res };
  /** lo que ha llegado de cada prueba (solo en memoria, para las siguientes) @type {{ j: any[] }} */
  const ctx = { j: [] };
  for (let i = 0; i < td.tests.length; i++) {
    const t = /** @type {any} */ (td.tests[i]);
    diag.tanda.at = i;
    diag.repaint();
    const args = typeof t.args == 'function' ? t.args(ctx) : t.args;
    if (!args) {
      diag.tanda.res[i] = { http: 0, ms: 0, n: null, status: '', food: false, err: 'Sin el resultado de la prueba de la que sale', ok: null, info: '', c: 0 };
      continue;
    }
    const { r: x, j } = await tandaCall(t, args, tok);
    x.ok = tandaVerdict(t, x, j, ctx);
    if (typeof t.args == 'function')
      x.args = safeText(Object.values(args).join(' · '), tok);
    ctx.j[i] = j;
    diag.tanda.res[i] = x;
  }
  tok = '';
  tandas.add(r);
  diag.tanda = null;
  diag.repaint();
};
/** El límite y su recuperación (aparte, a petición): get_food_v1 de un código que no está, una llamada detrás de otra, hasta el
    primer 429 (o LIMIT_TRIES sin él: falla); después, se espera al minuto siguiente (el límite es por minuto de reloj) y una más,
    que tiene que pasar (si no, se reintenta a los 10 s, tres veces). */
const runLimit = async () => {
  if (diagBusy())
    return;
  const prev = tandas.list[tandas.list.length - 1];
  const n = (prev ? prev.n : 0) + 1;
  diag.tanda = { t: 'lim', at: 0, res: [], n, wait: 0, note: '' };
  diag.err = '';
  diag.repaint();
  let tok = await diagToken();
  if (!tok) {
    diag.tanda = null;
    diag.repaint();
    return;
  }
  const r = { n, t: 'lim', at: Date.now(), ...tokenSession(tok, prev), res: diag.tanda.res };
  /* las llamadas de esta prueba van con el token, pero sin esperar a TANDA_PACE (free): se busca el 429 */
  const one = async () => (await tandaCall({ fn: 'get_food_v1', free: true }, { p_code: NOT_THERE }, tok)).r;
  let ok = 0;
  /** @type {any} */
  let hit = null;
  const t0 = Date.now();
  for (let k = 1; k <= LIMIT_TRIES && !hit; k++) {
    diag.tanda.note = 'Llamada ' + k + ' de ' + LIMIT_TRIES + ' como mucho: ' + ok + ' bien hasta ahora';
    diag.repaint();
    const x = await one();
    if (x.http == 429)
      hit = x;
    else if (x.http == 200)
      ok++;
    else {
      hit = x;
      break;
    }
  }
  const first = hit || { http: 0, ms: 0, err: 'Sin 429 en ' + LIMIT_TRIES + ' llamadas' };
  diag.tanda.res[0] = { http: first.http, ms: Date.now() - t0, n: ok, status: '', food: false, err: first.err, ok: first.http == 429 && ok <= 60, info: ok + ' llamadas bien antes del 429', c: 0 };
  /** @type {any} */
  let back = null;
  if (first.http == 429) {
    const wait = typeof ( /** @type {any} */(window).__supaLimWait) == 'number' ? /** @type {any} */ (window).__supaLimWait : 6e4 - Date.now() % 6e4 + 3e3;
    const t1 = Date.now();
    for (let left = Math.ceil(wait / 1e3); left > 0; left--) {
      diag.tanda.note = 'Esperando ' + left + ' s al minuto siguiente para ver si se recupera';
      diag.repaint();
      await diagSleep(Math.min(1e3, wait));
    }
    for (let k = 0; k < 4; k++) {
      back = await one();
      if (back.http == 200)
        break;
      diag.tanda.note = 'Aún con el límite: se reintenta en 10 s';
      diag.repaint();
      await diagSleep(typeof ( /** @type {any} */(window).__supaLimWait) == 'number' ? 100 : 1e4);
    }
    diag.tanda.res[1] = { http: back.http, ms: back.ms, n: back.n, status: back.status, food: false, err: back.err, ok: back.http == 200 && back.status == 'not_found', info: 'recuperada a los ' + Math.round((Date.now() - t1) / 1e3) + ' s del 429', c: 0 };
  }
  else
    diag.tanda.res[1] = { http: 0, ms: 0, n: null, status: '', food: false, err: 'Sin 429, no hay recuperación que ver', ok: null, info: '', c: 0 };
  tok = '';
  tandas.add(r);
  diag.tanda = null;
  diag.repaint();
};
/** Las dos pruebas del límite, para enseñarlas como las de una tanda. */
const LIMIT_TESTS = [{ fn: 'get_food_v1', label: '64 nueves, hasta el primer 429', want: 'limit' }, { fn: 'get_food_v1', label: '64 nueves, al minuto siguiente', want: 'back' }];
/** La tanda `id` (o la del límite), con su nombre y sus pruebas. @param {string} id */
const tandaOf = id => id == 'lim' ? { id, name: 'Límite de 60 por minuto y recuperación', tests: LIMIT_TESTS } : /** @type {any} */ (TANDAS.find(x => x.id == id));
/** El nombre de una prueba de la v2. @param {any} t @param {any} [x] */
const tandaTestName = (t, x) => t.fn + ' · ' + (t.label ? t.label + (x && x.args ? ' (' + x.args + ')' : '') : Object.values(t.args).map(v => v === null ? 'general' : v).join(' · ')) + (t.anon ? ' · sin sesión' : '') + (t.schema ? ' · esquema ' + t.schema : '');
/** Qué tiene que dar. @param {any} t */
const tandaWantText = t => t.want == 'limit' ? 'un 429 (PT429) tras 60 llamadas como mucho' : t.want == 'back' ? 'otra vez estado not_found (recuperada)' : TANDA_WANT[t.want];
/** Lo que dio una prueba de la v2, en una línea. @param {any} x */
const tandaResText = x => verdictText(x) + ' · HTTP ' + (x.http || '—') + ' · ' + x.ms + ' ms · ' + countText(x) + (x.status ? ' · estado ' + x.status : '') + (x.info ? ' · ' + x.info : '') + (x.prob ? ' · no cuadra: ' + x.prob : '') + (x.err ? ' · ' + x.err : '');
/** Cuántas pasan de una tanda. @param {any} r */
const tandaPassed = r => r.res.filter((/** @type {any} */ x) => x && x.ok).length;
/** Una tanda, en una línea. @param {any} r */
const tandaText = r => 'Tanda ' + r.n + ' · ' + tandaOf(r.t).name + ' · ' + hourText(r.at) + ' · ' + acctText(r) + ' · sesión ' + r.ses + (r.newSes ? ' (nueva)' : '') + (r.renew ? ' · token renovado por la app' : '') + (r.age == null ? '' : ' · token de hace ' + minsText(r.age)) + ' · ' + tandaPassed(r) + ' de ' + tandaOf(r.t).tests.length;
/** Los tiempos de cada función (las respuestas 2xx de las rondas de la v1 y de las tandas de la v2, sin las del límite), en
    frío y en caliente: { función: { cold, warm } }. En la v1, en frío es la primera llamada de una ronda en frío. */
const callLatencies = () => {
  /** @type {Record<string, { cold: number[], warm: number[] }>} */
  const out = {};
  /** @param {string} fn @param {any} x @param {boolean} cold */
  const add = (fn, x, cold) => {
    if (!x || !(x.http >= 200 && x.http < 300))
      return;
    const e = out[fn] = out[fn] || { cold: [], warm: [] };
    (cold ? e.cold : e.warm).push(x.ms);
  };
  for (const r of rounds.list)
    ROUND_TESTS.forEach((t, i) => add(t.fn, r.res[i], r.cold && i == 0));
  for (const r of tandas.list)
    if (r.t != 'lim')
      tandaOf(r.t).tests.forEach((/** @type {any} */ t, /** @type {number} */ i) => add(t.fn, r.res[i], !!(r.res[i] && r.res[i].c)));
  return out;
};
/** Cuántas peticiones y cómo acabaron (todas las guardadas, v1 y v2): total, con token, 2xx, negativas esperadas (lo que se
    pedía: 400, 401, 403, 404 o 406), errores que no se esperaban, 429 y sin respuesta. */
const callCounts = () => {
  const c = { all: 0, tok: 0, ok: 0, neg: 0, bad: 0, lim: 0, none: 0 };
  /** @param {any} t @param {any} x */
  const add = (t, x) => {
    if (!x || !x.ms && !x.http && !x.err)
      return;
    c.all++;
    if (!t.anon)
      c.tok++;
    if (x.http == 429)
      c.lim++;
    else if (!x.http)
      c.none++;
    else if (x.http < 300)
      c.ok++;
    else if (x.ok)
      c.neg++;
    else
      c.bad++;
  };
  for (const r of rounds.list)
    ROUND_TESTS.forEach((t, i) => add(t, r.res[i]));
  for (const r of tandas.list)
    if (r.t != 'lim')
      tandaOf(r.t).tests.forEach((/** @type {any} */ t, /** @type {number} */ i) => add(t, r.res[i]));
  return c;
};
/** Las comprobaciones de la v2: cada tanda con cada cuenta, sin sesión, lo privado, el límite y si se hizo tras renovar el token
    o volver a entrar. @returns {string[][]} */
const tandaChecks = () => {
  /** @param {(r: any) => boolean} f */
  const lastOf = f => {
    for (let k = tandas.list.length - 1; k >= 0; k--)
      if (f(tandas.list[k]))
        return tandas.list[k];
    return null;
  };
  /** @param {any} r */
  const score = r => r ? tandaPassed(r) + ' de ' + tandaOf(r.t).tests.length + ' (tanda ' + r.n + ')' : 'sin hacer';
  /** @type {string[][]} */
  const out = [];
  for (const td of TANDAS)
    for (const a of ['admin', 'normal'])
      out.push([td.name + ' · ' + (a == 'admin' ? 'cuenta de admin' : 'cuenta normal'), score(lastOf(r => r.t == td.id && (r.acct == 'admin') == (a == 'admin')))]);
  const v2 = lastOf(r => r.t == 'v2');
  /** @param {number[]} ix */
  const of = ix => !v2 ? 'sin hacer' : ix.map(i => v2.res[i]).every(x => x && x.ok) ? 'denegado en las ' + ix.length + ', HTTP ' + [...new Set(ix.map(i => v2.res[i].http))].join(' y ') + ' (tanda ' + v2.n + ')' : 'no en todas (tanda ' + v2.n + ')';
  out.push(['Sin sesión: las tres funciones nuevas', of([21, 22, 23])]);
  out.push(['Función privada y esquema off_2m', of([24, 25])]);
  const lim = lastOf(r => r.t == 'lim');
  out.push(['Límite (429) y recuperación', !lim ? 'sin hacer' : (lim.res[0] && lim.res[0].ok ? '429 tras ' + lim.res[0].n + ' llamadas bien' : 'sin el 429 esperado') + '; ' + (lim.res[1] && lim.res[1].ok ? lim.res[1].info : 'no recuperada') + ' (tanda ' + lim.n + ')']);
  const again = lastOf(r => r.t != 'lim' && (r.newSes || !!r.renew));
  out.push(['Tras renovar el token o volver a entrar', again ? (again.newSes ? 'sesión nueva' : 'token renovado') + ', ' + acctText(again) + '; ' + score(again) : 'sin hacer']);
  return out;
};
/** El informe de la v2 (se añade al de la v1). @returns {string[]} */
export const tandaReport = () => {
  const out = ['', 'API v2 de la Librería (anexo 9A, §6)', 'Comprobaciones de la v2'];
  for (const c of tandaChecks())
    out.push('· ' + c[0] + ': ' + c[1]);
  out.push('', 'Latencias por función: p50 / p95 en ms y, entre paréntesis, cuántas respuestas (2xx; sin las del límite)');
  const lat = callLatencies();
  for (const fn of Object.keys(lat).sort())
    out.push('· ' + fn + ': en frío ' + p5095(lat[fn].cold) + ' · en caliente ' + p5095(lat[fn].warm));
  const c = callCounts();
  out.push('Peticiones: ' + c.all + ' (' + c.tok + ' con token) · 2xx ' + c.ok + ' · negativas esperadas ' + c.neg + ' · errores no esperados ' + c.bad + ' · 429 ' + c.lim + ' · sin respuesta ' + c.none + ' (sin las de la prueba del límite)', '', 'Tandas');
  for (const r of tandas.list) {
    out.push(tandaText(r));
    tandaOf(r.t).tests.forEach((/** @type {any} */ t, /** @type {number} */ i) => out.push('  ' + (i + 1) + '. ' + tandaTestName(t, r.res[i]) + ': ' + (r.res[i] ? tandaResText(r.res[i]) : 'sin hacer')));
  }
  return out;
};
/** La tarjeta de una prueba de la v2 (la de la tanda en marcha o la última). @param {any} t @param {number} i @param {any} r */
const tandaTestView = (t, i, r) => {
  const x = r && r.res[i];
  const doing = diag.tanda && diag.tanda.at == i && r == diag.tanda;
  const tag = doing ? ['Probando…', ''] : !x ? ['', ''] : x.ok ? ['Pasa', 'ok'] : x.ok === false ? ['Falla', 'bad'] : ['Sin decidir', 'mid'];
  return html`
    <div class="card supa-test" data-supa2="${raw(i + 1)}">
      <div class="supa-top">
        <b>${raw(i + 1)}. ${tandaTestName(t, x)}</b>
        ${tag[0] ? html`<span class="supa-tag ${tag[1]}">${tag[0]}</span>` : ''}
      </div>
      <small class="muted">Tiene que dar ${tandaWantText(t)}</small>
      ${x ? html`
        <div class="supa-line">HTTP ${x.http || '—'} · ${raw(x.ms)} ms · ${countText(x)}${x.status ? ' · estado ' + x.status : ''}</div>
        ${x.info ? html`<div class="supa-line">${x.info}</div>` : ''}
        ${x.prob ? html`<div class="supa-err">No cuadra: ${x.prob}</div>` : ''}
        ${x.err ? html`<div class="supa-err">${x.err}</div>` : ''}` : ''}
    </div>`;
};
/** La parte de la v2 de la página: las tandas, lo que se está haciendo (o lo último), sus comprobaciones, las latencias y las
    peticiones. */
export const tandaView = () => {
  const off = raw(diagBusy() ? ' disabled' : '');
  const shown = diag.tanda || tandas.list[tandas.list.length - 1];
  const td = shown ? tandaOf(shown.t) : null;
  const sum = diag.tanda ? 'Probando… tanda ' + diag.tanda.n + ' · ' + tandaOf(diag.tanda.t).name + (diag.tanda.wait ? ' · esperando ' + diag.tanda.wait + ' s para no pasar de 60 llamadas por minuto' : '') + (diag.tanda.note ? ' · ' + diag.tanda.note : '') : shown ? 'Tanda ' + shown.n + ' · ' + td.name + ': ' + tandaPassed(shown) + ' de ' + td.tests.length + ' pasan' : '';
  const lat = callLatencies();
  const c = callCounts();
  return html`
    <h2 class="supa-h">API v2 de la Librería (anexo 9A, §6)</h2>
    <p class="muted">
      Tandas por separado, una detrás de otra, con la sesión de esta cuenta: hazlas con la cuenta normal y con la de admin (y, si quieres, después de «Renovar el token» o de volver a entrar). No pasan de 50 llamadas por minuto: si hace falta, esperan. Para la carga moderada, hazlas a la vez desde 2 a 5 cuentas, cada una en su móvil o navegador.
    </p>
    ${TANDAS.map(t => html`
      <button class="w-full mt-8" data-a="supaTanda" data-v="${t.id}"${off}>${t.name} (${raw(t.tests.length)} pruebas)</button>`)}
    <button class="w-full mt-8" data-a="supaLimit"${off}>Límite de 60 por minuto y recuperación (aparte)</button>
    <small class="muted d-block mt-6">
      La del límite gasta las 60 llamadas del minuto de esta cuenta y espera al minuto siguiente: mientras, la Librería de esta cuenta no responde.
    </small>
    ${sum ? html`<p class="supa-sum" id="supa-sum2">${sum}</p>` : ''}
    ${td ? td.tests.map((/** @type {any} */ t, /** @type {number} */ i) => tandaTestView(t, i, shown)) : ''}
    ${tandas.list.length ? html`
      <h2 class="supa-h">Comprobaciones de la v2</h2>
      <div class="card supa-box" id="supa-checks2">
        ${tandaChecks().map(x => html`<div class="supa-kv"><span>${x[0]}</span><b>${x[1]}</b></div>`)}
      </div>
      <h2 class="supa-h">Latencias por función</h2>
      <div class="card supa-box" id="supa-lat">
        <table class="supa-times">
          <thead><tr><th>Función</th><th>En frío</th><th>En caliente</th></tr></thead>
          <tbody>
            ${Object.keys(lat).sort().map(fn => html`
              <tr data-fn="${fn}"><td>${fn}</td><td>${p5095(lat[fn].cold)}</td><td>${p5095(lat[fn].warm)}</td></tr>`)}
          </tbody>
        </table>
        <small class="muted">
          p50 / p95 en ms y, entre paréntesis, cuántas respuestas 2xx (de las rondas de la v1 y de las tandas, sin las del límite). En frío: la primera llamada de la página o tras más de 5 min sin llamadas.
        </small>
      </div>
      <h2 class="supa-h">Peticiones</h2>
      <div class="card supa-box" id="supa-count">
        <div class="supa-kv"><span>En total (con token)</span><b>${raw(c.all)} (${raw(c.tok)})</b></div>
        <div class="supa-kv"><span>2xx · negativas esperadas</span><b>${raw(c.ok)} · ${raw(c.neg)}</b></div>
        <div class="supa-kv">
          <span>Errores no esperados · 429 · sin respuesta</span>
          <b>${raw(c.bad)} · ${raw(c.lim)} · ${raw(c.none)}</b>
        </div>
      </div>
      <div class="card supa-box mt-10" id="supa-tandas">
        ${tandas.list.map(r => html`<div class="supa-line" data-tanda="${raw(r.n)}">${tandaText(r)}</div>`)}
      </div>` : ''}`;
};
A.supaTanda = (i, b) => {
  if (signedIn())
    runTanda(b.dataset.v);
};
A.supaLimit = () => {
  if (signedIn() && !diagBusy())
    confirmDialog('Límite y recuperación', 'Se hacen llamadas seguidas hasta que Supabase dé el 429 (60 por minuto y cuenta) y, al minuto siguiente, una más para ver que se recupera. Mientras, la Librería de esta cuenta no responde.', 'supaLimitConfirmed', 'Empezar');
};
A.supaLimitConfirmed = () => {
  if (signedIn())
    runLimit();
};
