/* ═══ system/supabase/carga ═══
   Diagnóstico de Supabase (solo en la versión de pruebas): la prueba de concurrencia, de 2 a 5 cuentas a la vez (30-11-2026). Cada
   cuenta, en su móvil o navegador, pone la misma hora de inicio y pulsa «Esperar y empezar». A esa hora (la del reloj de cada
   móvil), dos minutos de llamadas mezcladas como las de alguien que usa la Librería (buscar, también dentro de una categoría; abrir
   categorías y su página 2; abrir fichas; el escáner): 48 por minuto de reloj (Supabase deja 60 por minuto y cuenta), cada una a su
   hora aunque la anterior no haya contestado (así se solapan, como entre usuarios de verdad) y, a los 37,5 s de cada minuto,
   cuatro a la vez. De cada llamada se guarda la función, cuándo salió (y cuánto tarde respecto a su hora), lo que tardó, el estado
   HTTP, los bytes que llegaron (sin comprimir) y cómo acabó. Lo que se queda sin respuesta se repite una vez al acabar.
   El informe lo resume por función (p50 y p95) con los errores y lo recibido, y lleva una marca anónima de la cuenta (6 cifras del
   SHA-256 de su uid, que no lo descubren) para ver que cada móvil usa una distinta: dos con la misma comparten el límite y darían
   429. Lo del servidor (tiempo de base de datos, conexiones, peticiones y errores en los registros de Supabase) se mira después en
   Supabase: docs/tecnica/pruebas.md.
   Define: STALE_TEXT, LOAD_MIN, LOAD_SLOT, LOAD_BURST, LOAD_AGAIN_MAX, LOAD_EVENTS, LOAD_CODES, LOAD_QUERIES, LOAD_CAT_QUERIES, LOAD_SCAN, LOAD_FN, loadPlan, loadArgs, loads, loadDefault, hhmm, loadWhen, accountTag, loadEnd, loadCall, screenOn, waitForStart, watchBrowser, keepCursor, sendLoad, sendAgain, runLoad, loadSum, loadCuts, secsText, cutWait, cutText, loadBursts, loadEvents, loadNotes, kbText, loadText, loadReport, loadProgress, repaintLoad, loadView  · acciones/registros: 2
*/
import { account, signedIn } from '../../cloud/session.js';
import { html, raw } from '../../core/html.js';
import { isOffline } from '../../core/platform.js';
import { A } from '../../core/registry.js';
import { toast } from '../../core/toast.js';
import { checkPageVersion, PAGE_PRINT, pageStale } from '../paquete/version.js';
import { tabList, acctText, browserText, safeText, hourText, diag, diagBusy, diagSleep, diagToken, httpOk, p5095, percentile, supaCall, tokenSession } from './comun.js';
import { cursorOf } from './tandas.js';
const STALE_TEXT = 'Hay una versión nueva de esta página: recarga antes de empezar';
/** Dos minutos de reloj, 48 llamadas en cada uno, una cada 1,25 s; las 31 a 34 de cada minuto salen juntas (a los 37,5 s). */
const LOAD_MIN = 2;
const LOAD_SLOT = 1250;
const LOAD_BURST = [30, 31, 32, 33];
/** Las que se quedan sin respuesta se repiten una vez al acabar: estas como mucho (con más, la carga entera está mal). */
const LOAD_AGAIN_MAX = 40;
/** Cuántos avisos del navegador (sin conexión, página oculta) se guardan de una carga. */
const LOAD_EVENTS = 40;
/** Lo que se abre (get_food_v1): 16 fichas reales de la Librería (pass, del mercado español, de varias categorías y sin
    clasificar; 30-11-2026); las búsquedas (24, y 8 dentro de una categoría) y los códigos del escáner (pass, un alias, hold y
    uno que no está). */
const LOAD_CODES = ['08436018838076', '07613036127097', '04056489407928', '08414430031251', '08421906212151', '08436010215134', '08411735000180', '08420515029167', '08690504096085', '08480010062601', '08413205004735', '08412600018248', '08414192312773', '08413080018711', '08410060685703', '08411816004014'];
const LOAD_QUERIES = ['atun', 'leche', 'pan', 'yogur', 'arroz', 'pollo', 'manzana', 'galletas', 'queso', 'tomate', 'huevos', 'cereales', 'chocolate', 'aceite', 'pasta', 'jamon', 'naranja', 'pizza', 'agua', 'cafe', 'zumo', 'patatas', 'salmon', 'lentejas'];
const LOAD_CAT_QUERIES = [['atun', 2], ['leche', 3], ['pan', 9], ['yogur', 3], ['aceite', 10], ['galletas', 9], ['queso', 3], ['pollo', 1]];
const LOAD_SCAN = ['8410090051363', '00000000050968', '00000000002820', '8410000000000'];
/** @type {Record<string, string>} */
const LOAD_FN = { s: 'search_foods_v2', b: 'browse_category_v1', g: 'get_food_v1', l: 'lookup_food_v1' };
/** El plan del minuto `m` (0 o 1): 48 llamadas, mezcladas. En la primera mitad, 8 fichas, las primeras páginas de 8
    categorías, 6 búsquedas y 2 del escáner; en la segunda, 8 fichas, la página 2 de 4 de esas categorías, 6 búsquedas, 4 dentro
    de una categoría y 2 del escáner. @param {number} m */
const loadPlan = m => {
  /** @param {any[][]} lists */
  const mix = lists => {
    const out = [];
    while (lists.some(l => l.length))
      for (const l of lists)
        if (l.length)
          out.push(l.shift());
    return out;
  };
  const cats = Array.from({ length: 8 }, (_, k) => m * 8 + k + 1);
  const gets = LOAD_CODES.map(code => ({ f: 'g', code }));
  const qs = LOAD_QUERIES.slice(m * 12, m * 12 + 12).map(q => ({ f: 's', q }));
  const scans = LOAD_SCAN.map(code => ({ f: 'l', code }));
  return mix([gets.slice(0, 8), cats.map(cat => ({ f: 'b', cat })), qs.slice(0, 6), scans.slice(0, 2)])
    .concat(mix([gets.slice(8), cats.slice(0, 4).map(cat => ({ f: 'b', cat, p2: true })), qs.slice(6), LOAD_CAT_QUERIES.slice(m * 4, m * 4 + 4).map(([q, cat]) => ({ f: 's', q, cat })), scans.slice(2)]));
};
/** Los parámetros de una llamada del plan (la página 2, con el cursor de la 1 de esa categoría; sin él, null).
    @param {any} x @param {Record<number, any>} cur */
const loadArgs = (x, cur) => x.f == 's' ? { p_query: x.q, p_lang: 'es', p_limit: 30, p_category_id: x.cat || null } : x.f == 'b' ? x.p2 ? cur[x.cat] ? { p_category_id: x.cat, p_lang: 'es', p_limit: 30, ...cur[x.cat] } : null : { p_category_id: x.cat, p_lang: 'es', p_limit: 30 } : { p_code: x.code };
/** Las pruebas de carga hechas: n, plan (la hora pedida), at (cuándo empezó de verdad), acct, tag (la marca de la cuenta), dev
    (sistema y navegador) y calls: [{ f, k (su número), t (cuándo salió desde el inicio), late (cuánto tarde respecto a su
    hora), ms, http, b (bytes recibidos), st (estado de la ficha), e ('' bien; 'limit' 429 del minuto; 'crowd' 429 por ir
    demasiadas a la vez; 'daily' 429 del cupo del día, desde el 04-12-2026; 'global' 429 del tope de todas las cuentas y 'ip'
    429 del de la conexión, los dos desde el 05-12-2026; 'http' otro error; 'timeout' 20 s sin contestar; 'net' la red la cortó o no la dejó salir; 'json';
    'skip' sin cursor) y, si se repitió al acabar, r: { t, ms, http, b, st, e } }]; ev: lo que avisó el navegador ([{ k:
    'off' sin conexión, 'on' con ella otra vez, 'hid' la página oculta, 'vis' delante otra vez; t }]) y more (las que
    quedaron sin repetir). Nada del token ni de la cuenta. */
export const loads = tabList('ffpruebas-supabase-carga', 10, r => typeof r.n == 'number' && Array.isArray(r.calls));
/** La hora de inicio que se propone: el minuto de reloj que quede a más de 2 min (para ponerla igual en los demás móviles).
    En las pruebas automáticas, window.__supaLoadIn (ms desde ahora). */
const loadDefault = () => {
  const t = Date.now() + 12e4;
  return new Date(Math.ceil(t / 6e4) * 6e4);
};
/** HH:MM de una hora. @param {Date} d */
const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
/** La hora pedida (HH:MM, hoy o, si ya ha pasado hace más de 1 min, mañana no: error), en ms; o un texto con lo que pasa.
    @param {string} v */
const loadWhen = v => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59)
    return 'Escribe la hora de inicio como HH:MM.';
  const d = new Date();
  d.setHours(+m[1], +m[2], 0, 0);
  const t = d.getTime();
  if (t < Date.now() + 5e3)
    return 'Esa hora ya ha pasado (o falta menos de 5 s): pon una más tarde.';
  if (t > Date.now() + 36e5)
    return 'Esa hora es dentro de más de una hora: pon una más cercana.';
  return t;
};
/** La marca anónima de la cuenta: 6 cifras hexadecimales del SHA-256 de su uid (no lo descubren). */
const accountTag = async () => {
  try {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('stratafit-carga:' + ( /** @type {any} */(account) || {}).uid));
    return [...new Uint8Array(h)].slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join('');
  }
  catch (e) {
    return '——';
  }
};
/** Cómo ha acabado una llamada de la carga (el campo `e` de lo que se guarda, arriba). @param {any} x */
const loadEnd = x => {
  if (x.fail)
    return x.fail;
  if (x.http == 429) {
    const why = x.j && typeof x.j == 'object' ? x.j.details : '';
    return why == 'concurrent' ? 'crowd' : why == 'daily' || why == 'global' || why == 'ip' ? why : 'limit';
  }
  return !httpOk(x.http) ? 'http' : x.j === undefined ? 'json' : '';
};
/** Una llamada de la carga, a su hora: lo que se guarda de ella (c) y la respuesta (j). @param {string} f @param {any} args
    @param {string} tok @param {number} k @param {number} t0 @param {number} due */
const loadCall = async (f, args, tok, k, t0, due) => {
  const now = Date.now();
  const x = await supaCall(LOAD_FN[f], args, tok);
  diag.lastCall = Date.now();
  const e = loadEnd(x);
  const st = !e && x.j && !Array.isArray(x.j) && typeof x.j == 'object' ? safeText(x.j.status, tok).slice(0, 12) : '';
  return { c: { f, k, t: now - t0, late: Math.max(0, now - due), ms: x.ms, http: x.http, b: x.bytes, st, e }, j: x.j };
};
/** La pantalla encendida mientras dura la carga, si el navegador lo deja (Safari 16.4 o más, Chrome). El navegador la suelta al
    ocultarse la página: por eso se pide otra vez (ask) al volver. */
const screenOn = () => {
  /** @type {any} */
  let lock = null;
  const ask = async () => {
    try {
      if ('wakeLock' in navigator)
        lock = await navigator.wakeLock.request('screen');
    }
    catch (e) {
      /* no lo deja: la carga sigue sin él */
    }
  };
  const release = () => {
    if (lock)
      lock.release().catch(() => {
      });
    lock = null;
  };
  return { ask, release };
};
/** Espera a la hora de inicio, con la cuenta atrás a la vista. Dice si se sigue (no, si se cancela). @param {number} plan */
const waitForStart = async (plan) => {
  while (Date.now() < plan) {
    if (!diag.load || diag.load.stop)
      return false;
    diag.load.left = Math.ceil((plan - Date.now()) / 1e3);
    repaintLoad();
    await diagSleep(Math.min(1e3, Math.max(10, plan - Date.now())));
  }
  return !!diag.load && !diag.load.stop;
};
/** Lo que avisa el navegador mientras dura la carga: que se queda sin conexión o la recupera, y que la página deja de estar
    delante o vuelve (entonces, `back`). Devuelve lo anotado y cómo dejar de mirar. @param {number} plan @param {() => void} back */
const watchBrowser = (plan, back) => {
  /** @type {{ k: string, t: number }[]} */
  const seen = [];
  /** @param {string} k */
  const note = k => {
    if (seen.length < LOAD_EVENTS)
      seen.push({ k, t: Date.now() - plan });
  };
  const onOff = () => note('off');
  const onOn = () => note('on');
  const onVis = () => {
    note(document.hidden ? 'hid' : 'vis');
    if (!document.hidden)
      back();
  };
  if (isOffline())
    note('off');
  if (document.hidden)
    note('hid');
  window.addEventListener('offline', onOff);
  window.addEventListener('online', onOn);
  document.addEventListener('visibilitychange', onVis);
  const stop = () => {
    window.removeEventListener('offline', onOff);
    window.removeEventListener('online', onOn);
    document.removeEventListener('visibilitychange', onVis);
  };
  return { seen, stop };
};
/** Una carga en marcha: su hora, el token (solo en memoria, mientras dura), cómo va (diag.load), lo que se guarda de cada llamada,
    el cursor de la primera página de cada categoría (para pedir su página 2) y lo que hay entre llamada y llamada (ms).
    @typedef {{ plan: number, tok: string, b: any, calls: any[], cur: Record<number, any>, slot: number }} LoadRun */
/** Si `x` es la primera página de una categoría y ha llegado bien, apunta su cursor. @param {LoadRun} run @param {any} x
    @param {any} c @param {any} j */
const keepCursor = (run, x, c, j) => {
  if (x.f == 'b' && !x.p2 && !c.e)
    run.cur[x.cat] = cursorOf(j);
};
/** Las llamadas de los dos minutos, cada una a su hora aunque la anterior no haya contestado, y las de una ráfaga, juntas. Acaba
    cuando han vuelto todas. @param {LoadRun} run */
const sendLoad = async (run) => {
  const { plan, b, slot } = run;
  /** @type {Promise<void>[]} */
  const pending = [];
  let flying = 0;
  for (let m = 0; m < LOAD_MIN && !b.stop; m++) {
    const minute = loadPlan(m);
    for (let i = 0; i < minute.length && !b.stop; i++) {
      const due = plan + m * slot * 48 + (LOAD_BURST.includes(i) ? LOAD_BURST[0] : i) * slot;
      if (Date.now() < due)
        await diagSleep(due - Date.now());
      const x = minute[i];
      const k = m * 48 + i + 1;
      const args = loadArgs(x, run.cur);
      if (!args) {
        run.calls.push({ f: x.f, k, t: Date.now() - plan, late: 0, ms: 0, http: 0, b: 0, st: '', e: 'skip' });
        continue;
      }
      b.sent++;
      flying++;
      b.peak = Math.max(b.peak, flying);
      pending.push(loadCall(x.f, args, run.tok, k, plan, due).then(({ c, j }) => {
        flying--;
        b.done++;
        if (c.e)
          b.bad++;
        keepCursor(run, x, c, j);
        run.calls.push(c);
        repaintLoad();
      }));
      repaintLoad();
    }
  }
  await Promise.all(pending);
  run.calls.sort((x, y) => x.k - y.k);
};
/** Las que se quedaron sin respuesta, y las páginas 2 que por eso no se pudieron pedir, otra vez: cuando ha pasado el último minuto
    de la carga (así cuentan en un minuto nuevo del límite), una por hueco y las de una ráfaga juntas. Lo que dan queda en cada
    una (r). @param {LoadRun} run @param {any[]} again */
const sendAgain = async (run, again) => {
  const { plan, b, slot } = run;
  b.again = again.length;
  repaintLoad();
  const from = plan + LOAD_MIN * 48 * slot + 2 * slot;
  if (Date.now() < from)
    await diagSleep(from - Date.now());
  /** @type {Promise<void>[]} */
  const pending = [];
  let group = '';
  for (const c of again) {
    if (b.stop)
      break;
    const m = Math.floor((c.k - 1) / 48);
    const i = (c.k - 1) % 48;
    const x = loadPlan(m)[i];
    const g = LOAD_BURST.includes(i) ? 'r' + m : 'k' + c.k;
    if (group && g != group)
      await diagSleep(slot);
    group = g;
    /* una página 2 lleva el cursor de su página 1: si esa también se repite, se espera a que vuelva */
    if (x.f == 'b' && x.p2 && !run.cur[x.cat])
      await Promise.all(pending);
    const args = loadArgs(x, run.cur);
    if (!args) {
      c.r = { t: Date.now() - plan, ms: 0, http: 0, b: 0, st: '', e: 'skip' };
      b.back++;
      continue;
    }
    pending.push(loadCall(x.f, args, run.tok, c.k, plan, Date.now()).then(({ c: c2, j }) => {
      keepCursor(run, x, c2, j);
      c.r = { t: c2.t, ms: c2.ms, http: c2.http, b: c2.b, st: c2.st, e: c2.e };
      b.back++;
      repaintLoad();
    }));
  }
  await Promise.all(pending);
};
/** La prueba de carga: espera a la hora `plan` y, desde ella, las 96 llamadas, cada una a su hora. @param {number} plan */
const runLoad = async (plan) => {
  if (diagBusy() || !signedIn())
    return;
  diag.load = { plan, run: false, sent: 0, done: 0, bad: 0, peak: 0, stop: false, left: Math.ceil((plan - Date.now()) / 1e3), again: 0, back: 0 };
  diag.err = '';
  diag.repaint();
  const screen = screenOn();
  const end = () => {
    diag.load = null;
    screen.release();
    diag.repaint();
  };
  await screen.ask();
  const tag = await accountTag();
  if (!await waitForStart(plan)) {
    end();
    return;
  }
  let tok = await diagToken();
  const b = diag.load;
  if (!tok || !b || b.stop) {
    end();
    return;
  }
  b.run = true;
  diag.repaint();
  const watch = watchBrowser(plan, screen.ask);
  const prev = loads.list[loads.list.length - 1];
  const s = tokenSession(tok, null);
  const slot = typeof ( /** @type {any} */(window).__supaLoadSlot) == 'number' ? /** @type {any} */ (window).__supaLoadSlot : LOAD_SLOT;
  /** @type {LoadRun} */
  const run = { plan, tok, b, calls: [], cur: {}, slot };
  const at = Date.now();
  await sendLoad(run);
  const lost = b.stop ? [] : run.calls.filter(c => c.e == 'timeout' || c.e == 'net' || c.e == 'skip');
  const again = lost.slice(0, LOAD_AGAIN_MAX);
  if (again.length)
    await sendAgain(run, again);
  watch.stop();
  tok = run.tok = '';
  loads.add({ n: (prev ? prev.n : 0) + 1, plan, at, acct: s.acct, tag, dev: browserText(), panel: PAGE_PRINT, calls: run.calls, peak: b.peak, stopped: b.stop, ev: watch.seen, more: lost.length - again.length });
  end();
};
/** Lo de una prueba de carga: por función, p50 / p95 de las que fueron bien, cuántas, los errores y los bytes recibidos.
    @param {any} r */
const loadSum = r => {
  /** @type {Record<string, { ms: number[], n: number, bad: number, lim: number, b: number }>} */
  const by = {};
  for (const c of r.calls) {
    if (c.e == 'skip')
      continue;
    const e = by[c.f] = by[c.f] || { ms: [], n: 0, bad: 0, lim: 0, b: 0 };
    e.n++;
    e.b += c.b || 0;
    if (!c.e)
      e.ms.push(c.ms);
    else if (c.e == 'limit' || c.e == 'crowd' || c.e == 'daily' || c.e == 'global' || c.e == 'ip')
      e.lim++;
    else
      e.bad++;
  }
  const all = r.calls.filter((/** @type {any} */ c) => c.e != 'skip');
  const lates = all.map((/** @type {any} */ c) => c.late || 0);
  /** @param {string[]} es */
  const count = es => all.filter((/** @type {any} */ c) => es.includes(c.e)).length;
  /* las repetidas al acabar: cuántas, cuántas fueron bien y lo que tardaron esas */
  const again = r.calls.filter((/** @type {any} */ c) => c.r);
  const back = again.filter((/** @type {any} */ c) => !c.r.e);
  return { by, n: all.length, ok: count(['']), lim: count(['limit']), crowd: count(['crowd']), day: count(['daily']), glob: count(['global']), ip: count(['ip']), http: count(['http']), none: count(['timeout', 'net']), json: count(['json']), skip: r.calls.length - all.length, b: all.reduce((/** @type {number} */ s, /** @type {any} */ c) => s + (c.b || 0), 0), late95: lates.length ? percentile(lates, 0.95) : 0, ms: all.filter((/** @type {any} */ c) => !c.e).map((/** @type {any} */ c) => c.ms), again: again.length, back: back.length, ms2: back.map((/** @type {any} */ c) => c.r.ms) };
};
/** Los cortes de una carga: cada tramo de llamadas seguidas (por su número; las que no se hicieron no lo parten) que se quedó
    sin respuesta. n, cuántas; net, a cuántas las cortó la red (a las demás les pasaron 20 s sin contestar); a y z, cuándo
    salieron la primera y la última (ms desde la hora de inicio); lo y hi, lo que menos y lo que más esperaron (ms).
    @param {any} r */
const loadCuts = r => {
  /** @type {{ n: number, net: number, a: number, z: number, lo: number, hi: number }[]} */
  const out = [];
  /** @type {any} */
  let cut = null;
  for (const c of r.calls) {
    if (c.e == 'skip')
      continue;
    if (c.e != 'timeout' && c.e != 'net') {
      cut = null;
      continue;
    }
    if (!cut)
      out.push(cut = { n: 0, net: 0, a: c.t, z: c.t, lo: c.ms, hi: c.ms });
    cut.n++;
    cut.net += c.e == 'net' ? 1 : 0;
    cut.z = c.t;
    cut.lo = Math.min(cut.lo, c.ms);
    cut.hi = Math.max(cut.hi, c.ms);
  }
  return out;
};
/** Segundos con una cifra decimal: «0,4». @param {number} ms */
const secsText = ms => (ms / 1e3).toLocaleString('es-ES', { maximumFractionDigits: 1 });
/** Lo que esperaron las llamadas de un corte antes de fallar: «al momento», «tras esperar 9,8 s» o «tras esperar de 0,4 a
    10,2 s». @param {any} c */
const cutWait = c => c.hi < 100 ? 'al momento' : 'tras esperar ' + (secsText(c.lo) == secsText(c.hi) ? '' : 'de ' + secsText(c.lo) + ' a ') + secsText(c.hi) + ' s';
/** Un corte, en texto: cuántas, de qué hora a qué hora, y si las cortó la red (y lo que esperaron) o pasaron 20 s sin contestar.
    @param {any} r @param {any} c */
const cutText = (r, c) => (c.n == 1 ? '1 llamada, a las ' + hourText(r.plan + c.a) : c.n + ' seguidas, de las ' + hourText(r.plan + c.a) + ' a las ' + hourText(r.plan + c.z))
  + ' (' + (!c.net ? '20 s sin contestar' : (c.net == c.n ? c.n == 1 ? 'cortada por la red' : 'cortadas por la red' : c.net + ' cortadas por la red y ' + (c.n - c.net) + ' con 20 s sin contestar') + ', ' + cutWait(c)) + ')';
/** Las ráfagas de una carga (las que salen juntas en cada minuto): de cada una, cuántas se pidieron, cuántas contestó el
    servidor y lo que pasó desde que salió la primera hasta que llegó la última respuesta (ms). En fila, eso es la suma de
    lo que tarda cada una; a la vez, lo que tarda la más lenta. @param {any} r */
const loadBursts = r => Array.from({ length: LOAD_MIN }, (_, m) => {
  const cs = r.calls.filter((/** @type {any} */ c) => c.e != 'skip' && Math.floor((c.k - 1) / 48) == m && LOAD_BURST.includes((c.k - 1) % 48));
  const got = cs.filter((/** @type {any} */ c) => c.http > 0);
  return { n: cs.length, got: got.length, ms: got.length ? Math.max(...got.map((/** @type {any} */ c) => c.t + c.ms)) - Math.min(...cs.map((/** @type {any} */ c) => c.t)) : 0 };
});
/** Lo que avisó el navegador durante una carga: los ratos sin conexión y con la página oculta. @param {any} r @returns {string[]} */
const loadEvents = r => {
  /** @type {string[]} */
  const out = [];
  for (const [a, z, name] of [['off', 'on', 'sin conexión'], ['hid', 'vis', 'la página oculta']]) {
    /** @type {number | null} */
    let from = null;
    for (const e of r.ev || [])
      if (e.k == a && from === null)
        from = e.t;
      else if (e.k == z && from !== null) {
        out.push(name + ' de las ' + hourText(r.plan + from) + ' a las ' + hourText(r.plan + e.t));
        from = null;
      }
    if (from !== null)
      out.push(name + ' desde las ' + hourText(r.plan + from));
  }
  return out;
};
/** Lo que hay que saber de una carga además de sus números: lo que se quedó sin respuesta y cuándo, lo que se repitió al
    acabar, lo que avisó el navegador y las ráfagas. @param {any} r @param {any} s @returns {string[]} */
const loadNotes = (r, s) => {
  /** @type {string[]} */
  const out = [];
  const cuts = loadCuts(r);
  if (cuts.length)
    out.push('Sin respuesta: ' + cuts.slice(0, 4).map(c => cutText(r, c)).join('; ') + (cuts.length > 4 ? '; y ' + (cuts.length - 4) + ' tramos más' : ''));
  if (s.again)
    out.push('Repetidas al acabar: ' + s.again + ' · bien ' + s.back + ' · ' + p5095(s.ms2) + (r.more ? ' · sin repetir ' + r.more : '') + ' · con ellas, bien ' + (s.ok + s.back) + ' de ' + r.calls.length);
  const evs = loadEvents(r);
  if (evs.length)
    out.push('El navegador avisó: ' + evs.join('; '));
  const bursts = loadBursts(r).map((x, m) => x.n ? 'minuto ' + (m + 1) + ', ' + x.got + ' de ' + x.n + ' contestadas' + (x.got ? ' en ' + x.ms + ' ms' : '') : '').filter(Boolean);
  if (bursts.length)
    out.push('Ráfagas (' + LOAD_BURST.length + ' a la vez): ' + bursts.join('; '));
  return out;
};
/** KB con una cifra decimal. @param {number} b */
const kbText = b => (b / 1024).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' KB';
/** Una prueba de carga, en una línea. @param {any} r */
const loadText = r => 'Carga ' + r.n + ' · empezó a las ' + hourText(r.at) + ' (pedida a las ' + hourText(r.plan) + ') · ' + acctText(r) + ' · cuenta ' + r.tag + ' · ' + r.dev + (r.panel ? ' · panel ' + r.panel : '') + (r.stopped ? ' · parada a mano' : '');
/** Las líneas del informe de la carga. @returns {string[]} */
export const loadReport = () => {
  const out = ['', 'Concurrencia (de 2 a 5 cuentas a la vez)', 'Por función: p50 / p95 en ms de las que fueron bien (y cuántas fueron), errores y lo recibido (sin comprimir). «Cuenta» es una marca anónima: si dos cargas llevan la misma, eran la misma cuenta. «Sin respuesta»: la red la cortó o pasaron 20 s sin contestar; esas se repiten una vez al acabar y se cuentan aparte.'];
  for (const r of loads.list) {
    const s = loadSum(r);
    out.push(loadText(r));
    out.push('  Llamadas: ' + s.n + ' · bien ' + s.ok + ' · 429 del minuto ' + s.lim + ' · 429 por ir a la vez ' + s.crowd + ' · 429 del día ' + s.day + (s.glob ? ' · 429 de todas las cuentas ' + s.glob : '') + (s.ip ? ' · 429 de la conexión ' + s.ip : '') + ' · otros errores HTTP ' + s.http + ' · sin respuesta ' + s.none + ' · respuestas que no son JSON ' + s.json + (s.skip ? ' · sin hacer ' + s.skip : '') + ' · a la vez como mucho (este móvil) ' + (r.peak || 0) + ' · salida con retraso (p95) ' + s.late95 + ' ms');
    for (const l of loadNotes(r, s))
      out.push('  ' + l);
    out.push('  Todas: ' + p5095(s.ms) + ' · recibido ' + kbText(s.b));
    for (const f of ['s', 'b', 'g', 'l']) {
      const e = s.by[f];
      if (e)
        out.push('  · ' + LOAD_FN[f] + ': ' + p5095(e.ms) + ' de ' + e.n + (e.lim ? ' · 429 ' + e.lim : '') + (e.bad ? ' · errores ' + e.bad : '') + ' · recibido ' + kbText(e.b));
    }
  }
  return out;
};
/** Cómo va la carga (la cuenta atrás, las que han vuelto) o lo de la última. */
const loadProgress = () => {
  const l = diag.load;
  if (l && !l.run)
    return 'Empieza a las ' + hourText(l.plan) + ' · faltan ' + l.left + ' s';
  if (l && l.again)
    return 'Probando… carga: se repiten las ' + l.again + ' que se quedaron sin respuesta o sin hacer (' + l.back + ' han vuelto)';
  if (l)
    return 'Probando… carga: ' + l.done + ' de ' + LOAD_MIN * 48 + ' han vuelto (' + l.bad + ' mal) · ' + l.peak + ' a la vez como mucho';
  const last = loads.list[loads.list.length - 1];
  if (!last)
    return '';
  const s = loadSum(last);
  return 'Carga ' + last.n + ': ' + s.ok + ' de ' + s.n + ' bien · ' + p5095(s.ms) + (s.none ? ' · ' + s.none + ' sin respuesta' : '') + (s.again ? ' · repetidas al acabar: ' + s.back + ' de ' + s.again + ' bien' : '');
};
/** Mientras espera o llama, solo cambia la línea de cómo va (pintar la página entera retrasaría las llamadas). */
const repaintLoad = () => {
  const e = document.getElementById('supa-sum3');
  if (e)
    e.textContent = loadProgress();
  else
    diag.repaint();
};
/** La parte de la carga de la página: qué hace, la hora de inicio, la cuenta atrás o cómo va, y lo de la última. */
export const loadView = () => {
  const off = raw(diagBusy() ? ' disabled' : '');
  const sum = loadProgress();
  return html`
    <h2 class="supa-h">Concurrencia (de 2 a 5 cuentas a la vez)</h2>
    <p class="muted">
      En cada móvil o navegador, una cuenta distinta (con la misma comparten el límite de 60 llamadas por minuto y salen 429). Pon en todos la misma hora y pulsa «Esperar y empezar»: a esa hora, dos minutos de búsquedas, categorías, fichas y escáner, 48 llamadas por minuto, como alguien que usa la Librería. Deja la pantalla encendida y esta página delante hasta que termine, y cada móvil en una sola red: con wifi, los datos apagados; con datos, la wifi apagada. Si la red se corta, lo que se quede sin respuesta se repite al acabar y el informe dice cuándo fue. Después, copia el informe de cada uno.
    </p>
    <label for="supa-hora" class="d-block mt-8">Hora de inicio (HH:MM, la misma en todos)</label>
    <input id="supa-hora" inputmode="numeric" autocomplete="off" maxlength="5" value="${hhmm(loadDefault())}"${off}>
    ${diag.load ? html`<button class="w-full mt-8" data-a="supaLoadStop">${diag.load.run ? 'Parar la carga' : 'Cancelar'}</button>` : html`<button class="w-full mt-8" data-a="supaLoad"${off}>Esperar y empezar</button>`}
    ${sum ? html`<p class="supa-sum" id="supa-sum3">${sum}</p>` : ''}
    ${loads.list.length ? html`
      <div class="card supa-box mt-10" id="supa-cargas">
        ${loads.list.map(r => html`
          <div class="supa-line" data-carga="${raw(r.n)}">
            ${loadText(r)}
            ${loadNotes(r, loadSum(r)).map(l => html`<br><small class="muted">${l}</small>`)}
          </div>`)}
      </div>` : ''}`;
};
A.supaLoad = () => {
  if (!signedIn() || diagBusy())
    return;
  /* con una copia vieja de la página, la carga saldría con el panel anterior */
  if (pageStale()) {
    toast(STALE_TEXT);
    return;
  }
  const testIn = /** @type {any} */ (window).__supaLoadIn;
  const v = String(( /** @type {HTMLInputElement | null} */(document.getElementById('supa-hora')) || { value: '' }).value);
  const t = typeof testIn == 'number' ? Date.now() + testIn : loadWhen(v);
  if (typeof t != 'number') {
    toast(t);
    return;
  }
  runLoad(t);
  /* se vuelve a mirar mientras espera la hora (por si se ha publicado otra desde que se abrió la página): si esta es vieja, la
     carga no llega a empezar. runLoad pide ya, al tocar el botón, que la pantalla no se apague: esto no lo retrasa */
  checkPageVersion().then(() => {
    if (pageStale() && diag.load && !diag.load.run && !diag.load.stop) {
      diag.load.stop = true;
      toast(STALE_TEXT);
    }
  });
};
A.supaLoadStop = () => {
  if (diag.load)
    diag.load.stop = true;
};
