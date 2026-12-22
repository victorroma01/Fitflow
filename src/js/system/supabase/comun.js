/* ═══ system/supabase/comun ═══
   Diagnóstico de Supabase (solo en la versión de pruebas): lo que comparten sus partes. A qué proyecto se llama, con qué token y
   cómo (supaCall), lo que hay en marcha (diag), los resultados que se guardan en la pestaña (tabList) y los textos y las cuentas que usan las
   rondas (ronda.js), las tandas (tandas.js), la carga (carga.js) y el informe (index.js).
   · Del token solo se leen, en memoria, los datos que mira Supabase (emisor, audiencia, proveedor y claim role) y sus horas
     (tokenClaims). Ni se enseña, ni se guarda, ni sale en un error: todo texto que llega de fuera pasa por safeText.
   Define: SUPA_API, SUPA_ISSUER, SUPA_WAIT, COLD_AFTER, diag, diagBusy, tabList, tokenClaims, safeText, apiErrText, why429, supaCall, httpOk, callErrText, diagToken, minsText, minsSince, durText, hourText, acctText, countText, verdictText, median, browserText, diagSleep, tokenSession, percentile, p5095
*/
import { idToken } from '../../cloud/auth.js';
import { deviceOS, userAgent } from '../../core/platform.js';
/** El proyecto de Supabase: su dirección, la clave publicable (no es secreta: va en el código de la web, como la de Firebase)
    y el esquema de la API. */
export const SUPA_API = { url: 'https://geczdfrycywzziphetfk.supabase.co', key: 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD', schema: 'stratafit_api' };
/** El proyecto de Firebase que Supabase exige en el token (stratafit_api.require_firebase: emisor y audiencia). */
export const SUPA_ISSUER = 'stratafit-960ec';
/** Lo que se espera a cada respuesta (ms). */
const SUPA_WAIT = 2e4;
/** Una ronda es «en frío» si es la primera de la página o si llega tras más de 5 minutos sin llamadas. */
export const COLD_AFTER = 3e5;
/** Lo que hay en marcha (null si nada): la ronda, la tanda y la carga; por qué no se pudo empezar lo último (err: sin token, sin
    red…), cuándo salió la última llamada de una tanda o de una carga (lastCall, ms) y cómo volver a pintar la página si sigue
    abierta (repaint: lo pone index.js, y así las demás partes no lo importan). */
export const diag = {
  /** la prueba que se está haciendo, lo que han dado las anteriores, su número y, en «Medir», cuál de cuántas es
      @type {{ at: number, res: any[], n: number, k: number, of: number } | null} */
  round: null,
  /** @type {any} */
  tanda: null,
  /** @type {any} */
  load: null,
  err: '',
  lastCall: 0,
  repaint: () => {
  }
};
/** ¿Hay algo en marcha? Las pruebas van de una en una. */
export const diagBusy = () => !!(diag.round || diag.tanda || diag.load);
/** Una lista de resultados que sigue ahí al recargar la página, al cerrar la sesión y al volver a entrar, pero no al cerrar la
    pestaña (sessionStorage): los `keep` últimos, en `list`. `valid` dice si algo guardado tiene la forma que toca (lo que no,
    no se lee). @param {string} key @param {number} keep @param {(x: any) => boolean} valid */
export const tabList = (key, keep, valid) => {
  const save = () => {
    try {
      sessionStorage.setItem(key, JSON.stringify(box.list));
    }
    catch (e) {
      /* sin sessionStorage (o lleno): los resultados siguen en la página, pero no sobreviven a recargarla */
    }
  };
  const box = {
    /** @type {any[]} */
    list: [],
    /** @param {any} x */
    add: x => {
      box.list = box.list.concat([x]).slice(-keep);
      save();
    },
    clear: () => {
      box.list = [];
      save();
    }
  };
  try {
    const a = JSON.parse(sessionStorage.getItem(key) || '[]');
    if (Array.isArray(a))
      box.list = a.filter(x => x && valid(x)).slice(-keep);
  }
  catch (e) {
    /* lo guardado no se puede leer: se empieza sin nada */
  }
  return box;
};
/** Lo que Supabase mira del token, sin el token: el emisor y la audiencia (¿de este proyecto?), el proveedor y el claim role;
    y sus horas (en segundos): auth_time, cuando se entró, e iat y exp, cuando se hizo el token y cuando caduca.
    @param {string} t */
export const tokenClaims = t => {
  try {
    const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    const num = (/** @type {any} */ v) => typeof v == 'number' && isFinite(v) ? v : 0;
    return {
      iss: p.iss == 'https://securetoken.google.com/' + SUPA_ISSUER,
      aud: p.aud == SUPA_ISSUER,
      provider: String(p.firebase && p.firebase.sign_in_provider || ''),
      role: p.role == null ? '' : String(p.role),
      auth: num(p.auth_time),
      iat: num(p.iat),
      exp: num(p.exp)
    };
  }
  catch (e) {
    return null;
  }
};
/** Un texto que llega de fuera, corto y sin nada que parezca un token. @param {any} s @param {string} tok */
export const safeText = (s, tok) => (tok ? String(s || '').split(tok).join('[token]') : String(s || '')).replace(/[\w-]{12,}\.[\w-]{12,}\.[\w-]{12,}/g, '[token]').slice(0, 300);
/** El error que devuelve Supabase (PostgREST: code, message, hint, details; la pasarela: message, msg o error).
    @param {any} j @param {string} tok */
const apiErrText = (j, tok) => {
  if (!j || typeof j != 'object')
    return '';
  const m = j.message || j.msg || j.error_description || j.error || '';
  return safeText([j.code, m, j.hint && 'pista: ' + j.hint, j.details && 'detalle: ' + j.details].filter(Boolean).join(' · '), tok);
};
/** Lo que quiere decir un 429 de Supabase: el límite del minuto o, según su detalle, demasiadas llamadas de la cuenta en curso a
    la vez («concurrent», desde el 03-12-2026), el cupo del día de la cuenta («daily», desde el 04-12-2026), el tope del día de
    todas las cuentas («global») o el de la conexión («ip», los dos desde el 05-12-2026). @param {any} j @param {boolean} wait */
const why429 = (j, wait) => j && typeof j == 'object' && j.details == 'concurrent' ? ' (demasiadas llamadas de esta cuenta a la vez: Supabase deja 6 en curso)'
  : j && typeof j == 'object' && j.details == 'daily' ? ' (el cupo del día de esta cuenta en Supabase: 600 llamadas, o 3.000 la de admin; vuelve a las 00:00 de Madrid)'
    : j && typeof j == 'object' && j.details == 'global' ? ' (el tope del día de todas las cuentas juntas en Supabase: 25.000 llamadas; vuelve a las 00:00 de Madrid)'
      : j && typeof j == 'object' && j.details == 'ip' ? ' (demasiadas llamadas desde esta conexión: Supabase deja 300 por minuto y 3.000 al día por IP, sin contar la cuenta de admin)'
        : ' (el límite de Supabase: 60 llamadas por minuto y cuenta' + (wait ? '; espera al minuto siguiente' : '') + ')';
/** Una llamada a una función de Supabase (sin el token, si `tok` es ''), y lo que ha vuelto, sin juzgarlo: el estado HTTP (0 si no
    ha contestado), lo que ha tardado (ms), los bytes que han llegado (sin comprimir), la respuesta (j; undefined si no es JSON) y,
    si no ha contestado, por qué (fail: 'timeout' tras SUPA_WAIT, 'net' si la red la cortó o no la dejó salir).
    @param {string} fn @param {any} args @param {string} tok @param {string} [schema] */
export const supaCall = async (fn, args, tok, schema = SUPA_API.schema) => {
  /** @type {{ http: number, ms: number, bytes: number, text: string, j: any, fail: string }} */
  const r = { http: 0, ms: 0, bytes: 0, text: '', j: undefined, fail: '' };
  /** @type {Record<string, string>} */
  const headers = { apikey: SUPA_API.key, 'Content-Type': 'application/json', 'Content-Profile': schema };
  if (tok)
    headers.Authorization = 'Bearer ' + tok;
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), SUPA_WAIT);
  const t0 = performance.now();
  try {
    const res = await fetch(SUPA_API.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', signal: ctl.signal });
    r.text = await res.text();
    r.ms = Math.round(performance.now() - t0);
    r.http = res.status;
    r.bytes = new TextEncoder().encode(r.text).length;
    try {
      r.j = r.text ? JSON.parse(r.text) : null;
    }
    catch (e) {
      /* no es JSON: j se queda en undefined, y callErrText lo dice */
    }
  }
  catch (e) {
    r.ms = Math.round(performance.now() - t0);
    r.fail = e && /** @type {any} */ (e).name == 'AbortError' ? 'timeout' : 'net';
  }
  finally {
    clearTimeout(tm);
  }
  return r;
};
/** ¿Es un estado HTTP de los que dicen que ha ido bien? @param {number} http */
export const httpOk = http => http >= 200 && http < 300;
/** El error de una llamada, en texto ('' si ha ido bien). @param {any} x @param {string} tok @param {boolean} wait */
export const callErrText = (x, tok, wait) => {
  if (x.fail)
    return x.fail == 'timeout' ? 'Sin respuesta en 20 s' : 'No se ha podido enviar: sin conexión o la red no la deja salir';
  if (x.j === undefined)
    return 'La respuesta no es JSON: ' + safeText(x.text, tok);
  return httpOk(x.http) ? '' : (apiErrText(x.j, tok) || 'HTTP ' + x.http) + (x.http == 429 ? why429(x.j, wait) : '');
};
/** El token de la sesión para una prueba (uno nuevo, si force); si no se puede, '' y se dice en la página (diag.err).
    @param {boolean} [force] */
export const diagToken = async (force) => {
  try {
    return await idToken(force);
  }
  catch (e) {
    diag.err = 'No se ha podido obtener el token de Firebase (' + safeText(e && /** @type {any} */ (e).code || 'error', '') + ').';
    return '';
  }
};
/** Minutos, en texto: «menos de 1 min», «25 min», «1 h 5 min». @param {number} m */
export const minsText = m => m < 1 ? 'menos de 1 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + m % 60 + ' min';
/** Los minutos que han pasado desde una hora del token (en segundos). @param {number} s */
export const minsSince = s => Math.max(0, Math.floor((Date.now() / 1e3 - s) / 60));
/** Lo que ha pasado entre dos rondas: «12 s» o «7 min». @param {number} ms */
export const durText = ms => ms < 6e4 ? Math.round(ms / 1e3) + ' s' : Math.round(ms / 6e4) + ' min';
/** La hora de una ronda. @param {number} t */
export const hourText = t => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
/** @param {any} r */
export const acctText = r => r.acct == 'admin' ? 'cuenta de admin' : 'cuenta normal';
/** @param {any} x */
export const countText = x => x.n == null ? '—' : x.n + (x.n == 1 ? ' resultado' : ' resultados');
/** @param {any} x */
export const verdictText = x => x.ok ? 'Pasa' : x.ok === false ? 'Falla' : 'Sin decidir';
/** @param {number[]} a */
export const median = a => {
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
/** El sistema y el navegador, sin más (para el informe). */
export const browserText = () => {
  const ua = userAgent() || '';
  const os = deviceOS() == 'ios' ? 'iOS' : deviceOS() == 'android' ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'otro sistema';
  const br = /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'otro navegador';
  return os + ' · ' + br;
};
/** @param {number} ms */
export const diagSleep = ms => new Promise(res => setTimeout(res, ms));
/** Lo de la sesión para una tanda (como en las rondas de la v1): la cuenta, si es una sesión nueva y si el token se renovó.
    @param {string} tok @param {any} prev */
export const tokenSession = (tok, prev) => {
  const c = tokenClaims(tok);
  const acct = c && c.role == 'admin' ? 'admin' : 'normal';
  const newSes = !!prev && (!c || prev.auth != c.auth || prev.acct != acct);
  return { acct, role: c ? c.role : '', auth: c ? c.auth : 0, iat: c ? c.iat : 0, age: c && c.iat ? minsSince(c.iat) : null, ses: prev ? prev.ses + (newSes ? 1 : 0) : 1, newSes, renew: prev && !newSes && c && c.iat > prev.iat ? 'automática' : '' };
};
/** Percentil `p` (0–1) de una lista de tiempos: el de su posición (nearest rank). @param {number[]} a @param {number} p */
export const percentile = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.max(0, Math.ceil(p * s.length) - 1)];
};
/** p50 / p95 y cuántas. @param {number[]} a */
export const p5095 = a => a.length ? percentile(a, 0.5) + ' / ' + percentile(a, 0.95) + ' ms (' + a.length + ')' : '—';
