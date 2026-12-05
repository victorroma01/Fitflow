/* ═══ pruebas/supabase ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): diagnóstico temporal de la integración entre Firebase Authentication y Supabase, la
   biblioteca de alimentos. No sustituye al buscador de alimentos de la app.
   Desde el 29-11-2026 lo abre cualquier cuenta con la sesión iniciada (antes, solo la de admin), para validar también una
   cuenta normal: no da a nadie permisos de admin ni nada más de la app, y no cambia los claims de nadie.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso sus import van a ../core/… y ../cloud/….
   Cada ronda son siete pruebas, una detrás de otra: POST a /rest/v1/rpc/<función> con las cabeceras apikey (la clave
   publicable), Authorization (Bearer y el token de Firebase de la sesión), Content-Type (JSON) y Content-Profile (el esquema
   stratafit_api); la séptima, sin Authorization, como la haría alguien que no ha entrado. De cada una, el estado HTTP, el
   tiempo de respuesta, cuántos resultados y el error, si lo hay.
   Desde el 30-11-2026, además, las tandas de la API v2 de la Librería (anexo 9A.8–9A.12, §6): búsqueda v2 y fichas
   (search_foods_v2, get_food_v1 y lookup_food_v1, también sin sesión, una función privada y el esquema off_2m), las primeras
   páginas de las 16 categorías (browse_category_v1), la página 2, el cambio de idioma y un cursor incompleto; y, aparte y a
   petición, el límite de 60 llamadas por minuto (el 429) y su recuperación. Van de una en una, sin pasar de 50 llamadas con
   token por minuto (el límite de Supabase es de todas las funciones juntas), y el informe suma sus comprobaciones, las
   latencias de cada función (p50 y p95, en frío y en caliente) y cuántas peticiones hubo y cómo acabaron.
   El token sale de cloud/auth (idToken: el getIdToken() de la app, que lo renueva si le quedan menos de 5 minutos; «Renovar
   el token» lo pide nuevo aunque no toque) y solo va en esa cabecera: no se enseña, no se guarda y no se escribe en ningún
   registro. De él solo se leen, en memoria, los datos que mira Supabase (emisor, audiencia, proveedor y claim role) y sus
   horas: la del inicio de sesión (auth_time) y las del token (iat y exp).
   Las rondas y las tandas se guardan en sessionStorage (solo en esta pestaña; sin el token ni nada de la cuenta salvo si es la
   de admin y las horas de su sesión y de su token): así siguen ahí al cerrar la sesión y volver a entrar, y el informe las
   junta todas.
   Desde el 04-12-2026, la versión del panel: si la página que se ve es una copia vieja (el service worker de la app publicada
   la guarda y la enseña antes de descargar la nueva), la cinta y el panel lo avisan con «Recargar» y la carga no empieza.
   Qué hace y cómo quitarlo: pruebas/README.md.
*/
import { A } from '../core/registry.js';
import { html, raw } from '../core/html.js';
import { toast } from '../core/toast.js';
import { confirmDialog, fullPage, pgHead, sheet } from '../core/ui.js';
import { APPV } from '../core/util.js';
import { deviceOS } from '../core/platform.js';
import { idToken } from '../cloud/auth.js';
import { account, signedIn } from '../cloud/session.js';
/** El proyecto de Supabase: su dirección, la clave publicable (no es secreta: va en el código de la web, como la de Firebase)
    y el esquema de la API. */
const SUPABASE = { url: 'https://geczdfrycywzziphetfk.supabase.co', key: 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD', schema: 'stratafit_api' };
/** El proyecto de Firebase que Supabase exige en el token (stratafit_api.require_firebase: emisor y audiencia). */
const FIREBASE_PROJECT = 'stratafit-960ec';
/** Lo que se espera a cada respuesta (ms). */
const WAIT = 2e4;
/** Dónde se guardan las rondas (sessionStorage: solo esta pestaña, y sobrevive a recargarla) y cuántas como mucho. */
const STORE = 'ffpruebas-supabase';
const KEEP = 40;
/** Una ronda es «en frío» si es la primera de la página o si llega tras más de 5 minutos sin llamadas. */
const COLD = 3e5;
/** Las rondas seguidas de «Medir en caliente». Cada una gasta 5 de las 60 llamadas por minuto que Supabase deja a cada cuenta
    (stratafit_api.check_rate_limit): la 6 se deniega antes de llegar a la función y la 7 no lleva cuenta. */
const MEASURE = 5;
/** Las pruebas: la función, sus parámetros, qué tiene que dar y, la última, sin el token (anon). */
const TESTS = [
  { fn: 'search_foods_v1', args: { p_query: 'atun', p_lang: 'es' }, want: 'rows' },
  { fn: 'search_foods_v1', args: { p_query: 'almond', p_lang: 'en' }, want: 'rows' },
  { fn: 'lookup_food_v1', args: { p_code: '8410090051363' }, want: 'food' },
  { fn: 'lookup_food_v1', args: { p_code: '00000000050968' }, want: 'food' },
  { fn: 'lookup_food_v1', args: { p_code: '00000000002820' }, want: 'hold' },
  { fn: 'search_foods', args: { p_query: 'atun' }, want: 'denied' },
  { fn: 'search_foods_v1', args: { p_query: 'atun', p_lang: 'es' }, want: 'denied', anon: true }
];
/** @type {Record<string, string>} */
const WANT = { rows: 'una lista de alimentos', food: 'su ficha (estado pass)', hold: 'estado hold, sin ficha nutricional', denied: 'acceso denegado (401 o 403)' };
/** Las rondas guardadas en esta pestaña (lo que no tiene la forma de una ronda no se lee). @returns {any[]} */
const load = () => {
  try {
    const a = JSON.parse(sessionStorage.getItem(STORE) || '[]');
    return Array.isArray(a) ? a.filter(r => r && typeof r.n == 'number' && typeof r.at == 'number' && Array.isArray(r.res)).slice(-KEEP) : [];
  }
  catch (e) {
    return [];
  }
};
/** Las rondas hechas: n, at (cuándo empezó), acct ('admin' o 'normal'), role, auth e iat (las horas de la sesión y del token,
    en segundos), age (minutos que tenía el token), ses y newSes (la sesión: cambia al volver a entrar o con otra cuenta), cold e
    idle (si es en frío y cuánto llevaba sin llamadas), renew (si se renovó el token: a petición, o lo hizo la app al empezar a
    sincronizar tras abrirse o al quedarle menos de 5 minutos), fresh (si a petición salió otro) y res (lo que dio cada prueba).
    Nada del token ni de la cuenta. */
let rounds = load();
const save = () => {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(rounds));
  }
  catch (e) {
    /* sin sessionStorage (o lleno): las rondas siguen en la página, pero no sobreviven a recargarla */
  }
};
/** La ronda en marcha: la prueba que se está haciendo, lo que han dado las anteriores, su número y, en «Medir», cuál de
    cuántas es. @type {{ at: number, res: any[], n: number, k: number, of: number } | null} */
let busy = null;
/** Las rondas hechas desde que se abrió la página y cuándo acabó la última: si la siguiente es en frío. */
let pageRounds = 0;
let lastEnd = 0;
/** Si no se pudo empezar la última ronda (sin token). */
let err = '';
/** Lo que Supabase mira del token, sin el token: el emisor y la audiencia (¿de este proyecto?), el proveedor y el claim role;
    y sus horas (en segundos): auth_time, cuando se entró, e iat y exp, cuando se hizo el token y cuando caduca.
    @param {string} t */
const claimsOf = t => {
  try {
    const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    const num = (/** @type {any} */ v) => typeof v == 'number' && isFinite(v) ? v : 0;
    return {
      iss: p.iss == 'https://securetoken.google.com/' + FIREBASE_PROJECT,
      aud: p.aud == FIREBASE_PROJECT,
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
const clean = (s, tok) => (tok ? String(s || '').split(tok).join('[token]') : String(s || '')).replace(/[\w-]{12,}\.[\w-]{12,}\.[\w-]{12,}/g, '[token]').slice(0, 300);
/** El error que devuelve Supabase (PostgREST: code, message, hint, details; la pasarela: message, msg o error).
    @param {any} j @param {string} tok */
const errText = (j, tok) => {
  if (!j || typeof j != 'object')
    return '';
  const m = j.message || j.msg || j.error_description || j.error || '';
  return clean([j.code, m, j.hint && 'pista: ' + j.hint, j.details && 'detalle: ' + j.details].filter(Boolean).join(' · '), tok);
};
/** Lo que quiere decir un 429 de Supabase: el límite del minuto o, según su detalle, demasiadas llamadas de la cuenta en curso a
    la vez («concurrent», desde el 03-12-2026), el cupo del día de la cuenta («daily», desde el 04-12-2026), el tope del día de
    todas las cuentas («global») o el de la conexión («ip», los dos desde el 05-12-2026). @param {any} j @param {boolean} wait */
const why429 = (j, wait) => j && typeof j == 'object' && j.details == 'concurrent' ? ' (demasiadas llamadas de esta cuenta a la vez: Supabase deja 6 en curso)'
  : j && typeof j == 'object' && j.details == 'daily' ? ' (el cupo del día de esta cuenta en Supabase: 600 llamadas, o 3.000 la de admin; vuelve a las 00:00 de Madrid)'
  : j && typeof j == 'object' && j.details == 'global' ? ' (el tope del día de todas las cuentas juntas en Supabase: 25.000 llamadas; vuelve a las 00:00 de Madrid)'
  : j && typeof j == 'object' && j.details == 'ip' ? ' (demasiadas llamadas desde esta conexión: Supabase deja 300 por minuto y 3.000 al día por IP, sin contar la cuenta de admin)'
  : ' (el límite de Supabase: 60 llamadas por minuto y cuenta' + (wait ? '; espera al minuto siguiente' : '') + ')';
/** ¿Ha dado lo que tenía que dar? true, false o null (no se puede decir: un error distinto al esperado, o el límite de llamadas).
    @param {any} t @param {any} r */
const verdict = (t, r) => {
  const ok = r.http >= 200 && r.http < 300;
  if (r.http == 429)
    return null;
  if (t.want == 'denied')
    return r.http == 401 || r.http == 403 ? true : ok ? false : null;
  if (!ok || r.err)
    return false;
  if (t.want == 'rows')
    return r.n > 0;
  if (t.want == 'food')
    return r.status == 'pass' && r.food;
  return r.status == 'hold' && !r.food;
};
/** Una prueba: la petición y lo que se ha visto de la respuesta. @param {any} t @param {string} tok */
const call = async (t, tok) => {
  /** @type {any} */
  const r = { http: 0, ms: 0, n: null, status: '', food: false, canon: '', err: '', ok: null };
  /** @type {Record<string, string>} */
  const headers = { apikey: SUPABASE.key, 'Content-Type': 'application/json', 'Content-Profile': SUPABASE.schema };
  if (!t.anon)
    headers.Authorization = 'Bearer ' + tok;
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), WAIT);
  const t0 = performance.now();
  try {
    const res = await fetch(SUPABASE.url + '/rest/v1/rpc/' + t.fn, { method: 'POST', headers, body: JSON.stringify(t.args), cache: 'no-store', credentials: 'omit', signal: ctl.signal });
    const text = await res.text();
    r.ms = Math.round(performance.now() - t0);
    r.http = res.status;
    let j;
    try {
      j = text ? JSON.parse(text) : null;
    }
    catch (e) {
      j = undefined;
    }
    if (j === undefined)
      r.err = 'La respuesta no es JSON: ' + clean(text, tok);
    else if (!res.ok)
      r.err = (errText(j, tok) || 'HTTP ' + res.status) + (res.status == 429 ? why429(j, true) : '');
    else if (Array.isArray(j))
      r.n = j.length;
    else if (j && typeof j == 'object') {
      r.status = clean(j.status, tok);
      r.food = !!j.food;
      r.n = j.food ? 1 : 0;
      r.canon = clean(j.food && j.food.code || j.canonical_code || '', tok);
    }
    else
      r.err = 'Respuesta vacía';
  }
  catch (e) {
    r.ms = Math.round(performance.now() - t0);
    r.err = e && /** @type {any} */ (e).name == 'AbortError' ? 'Sin respuesta en 20 s' : 'No se ha podido enviar: sin conexión o la red no la deja salir';
  }
  finally {
    clearTimeout(tm);
  }
  r.ok = verdict(t, r);
  return r;
};
/** El nombre de una prueba: la función y sus parámetros (y «sin sesión», la que va sin el token). @param {any} t */
const testName = t => t.fn + ' · ' + Object.values(t.args).join(' · ') + (t.anon ? ' · sin sesión' : '');
/** Cuántas pruebas de una ronda pasan. @param {any} r */
const passedOf = r => r.res.filter((/** @type {any} */ x) => x && x.ok).length;
/** Minutos, en texto: «menos de 1 min», «25 min», «1 h 5 min». @param {number} m */
const mins = m => m < 1 ? 'menos de 1 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + m % 60 + ' min';
/** Los minutos que han pasado desde una hora del token (en segundos). @param {number} s */
const since = s => Math.max(0, Math.floor((Date.now() / 1e3 - s) / 60));
/** Lo que ha pasado entre dos rondas: «12 s» o «7 min». @param {number} ms */
const dur = ms => ms < 6e4 ? Math.round(ms / 1e3) + ' s' : Math.round(ms / 6e4) + ' min';
/** La hora de una ronda. @param {number} t */
const clock = t => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
/** @param {any} r */
const acctOf = r => r.acct == 'admin' ? 'cuenta de admin' : 'cuenta normal';
/** @param {any} r */
const coldOf = r => r.cold ? r.idle == null ? 'en frío (primera de la página)' : 'en frío (tras ' + dur(r.idle) + ' sin llamadas)' : 'en caliente (tras ' + dur(r.idle) + ')';
/** @param {any} r */
const renewOf = r => r.renew == 'forzada' ? r.fresh ? ' · token renovado a petición' : ' · token renovado a petición (Firebase dio el mismo)' : r.renew == 'automática' ? ' · token renovado por la app' : '';
/** Una ronda, en una línea: su número, la hora, la cuenta, la sesión, si es en frío, el token y cuántas pasan. @param {any} r */
const roundText = r => 'Ronda ' + r.n + ' · ' + clock(r.at) + ' · ' + acctOf(r) + ' · sesión ' + r.ses + (r.newSes ? ' (nueva)' : '') + ' · ' + coldOf(r) + renewOf(r) + (r.age == null ? '' : ' · token de hace ' + mins(r.age)) + ' · ' + passedOf(r) + ' de ' + TESTS.length;
/** @param {any} x */
const countOf = x => x.n == null ? '—' : x.n + (x.n == 1 ? ' resultado' : ' resultados');
/** @param {any} x */
const verdictOf = x => x.ok ? 'Pasa' : x.ok === false ? 'Falla' : 'Sin decidir';
/** El código canónico, si la búsqueda llevó a otro. @param {any} t @param {any} x */
const canonOf = (t, x) => x.canon && x.canon != String(t.args.p_code).padStart(14, '0') ? x.canon : '';
/** Lo que dio una prueba, en una línea (para el informe). @param {any} t @param {any} x */
const resText = (t, x) => verdictOf(x) + ' · HTTP ' + (x.http || '—') + ' · ' + x.ms + ' ms · ' + countOf(x) + (x.status ? ' · estado ' + x.status + (x.food ? ', con ficha' : ', sin ficha') : '') + (canonOf(t, x) ? ' · código canónico ' + canonOf(t, x) : '') + (x.err ? ' · ' + x.err : '');
/** @param {number[]} a */
const median = a => {
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
/** Los tiempos de una prueba en las rondas guardadas que llegaron a Supabase, en frío y en caliente. @param {number} i */
const timesOf = i => {
  /** @type {number[]} */
  const cold = [];
  /** @type {number[]} */
  const warm = [];
  for (const r of rounds) {
    const x = r.res[i];
    if (x && x.http)
      (r.cold ? cold : warm).push(x.ms);
  }
  return { cold, warm };
};
/** La mediana y, entre paréntesis, de cuántas rondas. @param {number[]} a */
const medText = a => a.length ? median(a) + ' ms (' + a.length + ')' : '—';
/** Lo que pide la validación, con lo último que lo dice (y su ronda) o «sin hacer». @returns {string[][]} */
const checks = () => {
  /** @param {(r: any) => boolean} f */
  const lastOf = f => {
    for (let k = rounds.length - 1; k >= 0; k--)
      if (f(rounds[k]))
        return rounds[k];
    return null;
  };
  /** @param {any} r */
  const score = r => passedOf(r) + ' de ' + TESTS.length + ' (ronda ' + r.n + ')';
  const ad = lastOf(r => r.acct == 'admin');
  const no = lastOf(r => r.acct != 'admin');
  const last = rounds[rounds.length - 1];
  const x = last && last.res[TESTS.length - 1];
  const rn = lastOf(r => !!r.renew);
  const ns = lastOf(r => !!r.newSes);
  const cold = rounds.filter(r => r.cold).length;
  return [
    ['Cuenta de admin', ad ? score(ad) : 'sin hacer'],
    ['Cuenta normal', no ? score(no) : 'sin hacer'],
    ['Sin sesión (prueba 7)', !x ? 'sin hacer' : (x.ok ? 'acceso denegado' : verdictOf(x)) + ', HTTP ' + (x.http || '—') + ' (ronda ' + last.n + ')'],
    ['Renovación del token', !rn ? 'sin hacer' : (rn.renew != 'forzada' ? 'la hizo la app, token nuevo' : rn.fresh ? 'a petición, token nuevo' : 'a petición, y Firebase dio el mismo token') + '; ' + score(rn)],
    ['Cerrar y volver a iniciar sesión', ns ? 'sesión nueva, ' + acctOf(ns) + '; ' + score(ns) : 'sin hacer'],
    ['En frío y en caliente', rounds.length ? cold + (cold == 1 ? ' ronda' : ' rondas') + ' en frío y ' + (rounds.length - cold) + ' en caliente' : 'sin hacer']
  ];
};
/** El sistema y el navegador, sin más (para el informe). */
const browser = () => {
  const ua = navigator.userAgent || '';
  const os = deviceOS() == 'ios' ? 'iOS' : deviceOS() == 'android' ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'otro sistema';
  const br = /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'otro navegador';
  return os + ' · ' + br;
};
/** El informe, en texto: sin tokens, contraseñas ni datos personales (de cada cuenta, solo si es la de admin o una normal). */
const report = () => {
  const out = ['StrataFit · diagnóstico de Firebase Authentication con Supabase (versión de pruebas)', 'Informe del ' + new Date().toLocaleString('es-ES') + ' · app ' + APPV + ' · panel ' + versionText() + ' · ' + browser(),'Supabase geczdfrycywzziphetfk, esquema ' + SUPABASE.schema + ' · Firebase ' + FIREBASE_PROJECT, 'Sin tokens, contraseñas ni datos personales: de cada cuenta, solo si es la de admin o una normal.', '', 'Comprobaciones'];
  for (const c of checks())
    out.push('· ' + c[0] + ': ' + c[1]);
  out.push('', 'Tiempos: mediana en ms y, entre paréntesis, cuántas rondas');
  TESTS.forEach((t, i) => {
    const tm = timesOf(i);
    out.push(i + 1 + '. ' + testName(t) + ': en frío ' + medText(tm.cold) + ' · en caliente ' + medText(tm.warm));
  });
  out.push('En frío: la primera ronda de la página o la que llega tras más de 5 min sin llamadas. En caliente: las demás.', '', 'Rondas');
  for (const r of rounds) {
    out.push(roundText(r));
    TESTS.forEach((t, i) => out.push('  ' + (i + 1) + '. ' + (r.res[i] ? resText(t, r.res[i]) : 'sin hacer')));
  }
  return out.concat(tandas.length ? report2() : [], loads.length ? report3() : []).join('\n');
};
/** Lo que se lee del token de la sesión: si es de este proyecto, el proveedor, el claim role (con su aviso si no es de
    Supabase) y sus horas. */
const tokenView = () => {
  const c = account ? claimsOf(account.it) : null;
  if (!c)
    return '';
  const yes = (/** @type {boolean} */ v) => v ? 'sí' : 'no';
  const left = c.exp ? Math.floor((c.exp - Date.now() / 1e3) / 60) : null;
  return html`
    <div class="supa-kv"><span>Token de este proyecto (emisor · audiencia)</span><b>${yes(c.iss)} · ${yes(c.aud)}</b></div>
    <div class="supa-kv"><span>Proveedor de la sesión</span><b>${c.provider || '—'}</b></div>
    <div class="supa-kv"><span>Claim role</span><b>${c.role || 'sin claim (Supabase usa anon)'}</b></div>
    <div class="supa-kv"><span>Sesión iniciada</span><b>${c.auth ? 'hace ' + mins(since(c.auth)) : '—'}</b></div>
    <div class="supa-kv"><span>Token</span><b>${c.iat ? 'de hace ' + mins(since(c.iat)) : '—'}${left == null ? '' : left > 0 ? ' · caduca en ' + mins(left) : ' · caducado: se renueva al usarlo'}</b></div>
    ${c.role && c.role != 'anon' && c.role != 'authenticated' ? html`
      <p class="supa-warn">Supabase usa el claim role del token como rol de Postgres: «${c.role}». Ese rol tiene que existir en Supabase con permiso para estas funciones; si no, rechaza las llamadas. Las cuentas que no son de admin no llevan ese claim y entran como anon.</p>` : ''}`;
};
/** La tarjeta de una prueba: qué tiene que dar y lo que ha dado en la ronda en marcha o en la última. @param {any} t @param {number} i */
const testView = (t, i) => {
  const last = rounds[rounds.length - 1];
  const r = busy ? busy.res[i] : last && last.res[i];
  const tag = busy && busy.at == i ? ['Probando…', ''] : !r ? ['', ''] : r.ok ? ['Pasa', 'ok'] : r.ok === false ? ['Falla', 'bad'] : ['Sin decidir', 'mid'];
  return html`
    <div class="card supa-test" data-supa="${raw(i + 1)}">
      <div class="supa-top"><b>${raw(i + 1)}. ${testName(t)}</b>${tag[0] ? html`<span class="supa-tag ${tag[1]}">${tag[0]}</span>` : ''}</div>
      <small class="muted">Tiene que dar ${WANT[t.want]}</small>
      ${r ? html`
        <div class="supa-line">HTTP ${r.http || '—'} · ${raw(r.ms)} ms · ${countOf(r)}</div>
        ${r.status ? html`<div class="supa-line">Estado ${r.status} · ${r.food ? 'con ficha nutricional' : 'sin ficha nutricional'}${canonOf(t, r) ? html` · código canónico ${canonOf(t, r)}` : ''}</div>` : ''}
        ${r.err ? html`<div class="supa-err">${r.err}</div>` : ''}` : ''}
    </div>`;
};
/** Una fila de la tabla de tiempos: la prueba y sus medianas en frío y en caliente. @param {any} t @param {number} i */
const timeRow = (t, i) => {
  const tm = timesOf(i);
  return html`<tr data-supa-t="${raw(i + 1)}"><td>${raw(i + 1)}</td><td>${medText(tm.cold)}</td><td>${medText(tm.warm)}</td></tr>`;
};
/** Lo que se ha guardado: las comprobaciones, los tiempos, las rondas y el informe. */
const resultsView = () => html`
  <h2 class="supa-h">Comprobaciones</h2>
  <div class="card supa-box" id="supa-checks">${checks().map(c => html`<div class="supa-kv"><span>${c[0]}</span><b>${c[1]}</b></div>`)}</div>
  <h2 class="supa-h">Tiempos</h2>
  <div class="card supa-box" id="supa-times">
    <table class="supa-times">
      <thead><tr><th>Prueba</th><th>En frío</th><th>En caliente</th></tr></thead>
      <tbody>${TESTS.map(timeRow)}</tbody>
    </table>
    <small class="muted">La mediana y, entre paréntesis, de cuántas rondas. En frío: la primera ronda de la página o la que llega tras más de 5 min sin llamadas; en caliente, las demás.</small>
  </div>
  <h2 class="supa-h">Rondas</h2>
  <div class="card supa-box" id="supa-rounds">${rounds.map(r => html`<div class="supa-line" data-round="${raw(r.n)}">${roundText(r)}</div>`)}</div>`;
/** El informe (de la v1 y de la v2) y lo que se hace con él: copiarlo o borrar los resultados. */
const reportView = () => html`
  <h2 class="supa-h">Informe</h2>
  <button class="w-full" data-a="supaCopy">Copiar el informe</button>
  <button class="w-full mt-8" data-a="supaClear"${raw(anyBusy() ? ' disabled' : '')}>Borrar los resultados</button>
  <details class="supa-report mt-10"><summary>Ver el informe</summary><pre id="supa-informe">${report()}</pre></details>`;
/** La página del diagnóstico. */
const view = () => {
  const last = rounds[rounds.length - 1];
  const off = raw(anyBusy() ? ' disabled' : '');
  const sum = busy ? 'Probando… ronda ' + busy.n + (busy.of > 1 ? ' (' + busy.k + ' de ' + busy.of + ')' : '') : last ? 'Ronda ' + last.n + ', ' + (last.cold ? 'en frío' : 'en caliente') + ': ' + passedOf(last) + ' de ' + TESTS.length + ' pasan' : '';
  return html`
    <div class="supa-panel" id="supa">
      ${pgHead('Supabase · diagnóstico')}
      ${versionView()}
      <p class="muted m-n6-0-10">Versión de pruebas. En cada ronda, siete llamadas a la API de la biblioteca de alimentos: seis con la sesión de Firebase de esta cuenta y una sin ella. Mientras duren las pruebas, se abre con cualquier cuenta. No cambia nada en Firebase ni en Supabase, y el token no se enseña ni se guarda.</p>
      <div class="card supa-box">
        <div class="supa-kv"><span>Supabase</span><b>geczdfrycywzziphetfk · ${SUPABASE.schema}</b></div>
        <div class="supa-kv"><span>Firebase</span><b>${FIREBASE_PROJECT}</b></div>
        <div class="supa-kv" id="supa-version"><span>Versión del panel</span><b>${versionText()}</b></div>
        ${tokenView()}
      </div>
      ${err ? html`<p class="supa-err">${err}</p>` : ''}
      <button class="primary w-full mt-10" data-a="supaRun"${off}>${busy ? 'Probando…' : rounds.length ? 'Repetir las 7 pruebas' : 'Hacer las 7 pruebas'}</button>
      <button class="w-full mt-8" data-a="supaMeasure"${off}>Medir en caliente: ${raw(MEASURE)} rondas seguidas</button>
      <button class="w-full mt-8" data-a="supaRenew"${off}>Renovar el token y repetir</button>
      <small class="muted d-block mt-6">Cada ronda gasta 5 de las 60 llamadas por minuto que Supabase deja a cada cuenta (la 6 y la 7 no cuentan). Las rondas se guardan en esta pestaña, sin el token: siguen ahí al cerrar la sesión y volver a entrar.</small>
      ${sum ? html`<p class="supa-sum" id="supa-sum">${sum}</p>` : ''}
      ${TESTS.map(testView)}
      ${rounds.length ? resultsView() : ''}
      ${view2()}
      ${view3()}
      ${rounds.length || tandas.length || loads.length ? reportView() : ''}
    </div>`;
};
/* — API v2 de la Librería (anexo 9A.8–9A.12, §6) — tandas aparte de las siete de la v1: cada una, una detrás de otra y sin
   pasar de PACE llamadas con token por minuto (el límite de Supabase, 60 por minuto y cuenta, es de todas las funciones juntas:
   stratafit_api.check_rate_limit, por minuto de reloj). Se guardan en su propia clave de sessionStorage (STORE2), sin el token
   ni nada de la cuenta, como las de la v1. El límite (429) y su recuperación se prueban aparte, a petición. */
/** Dónde se guardan las tandas de la v2 y cuántas como mucho. */
const STORE2 = 'ffpruebas-supabase-v2';
const KEEP2 = 60;
/** Las llamadas con token que se permite el diagnóstico en 60 s (Supabase deja 60 por minuto y cuenta, todas juntas). */
const PACE = 50;
/** Un código que no está en la Librería (64 nueves, el más largo que admite get_food_v1). */
const NINES = '9'.repeat(64);
/** Cuántas llamadas, como mucho, en la prueba del límite antes de darla por fallida (sin 429). */
const LIMIT_MAX = 75;
/** @param {any} v */
const isInt = v => Number.isInteger(v);
/** Lo que pide el contrato a las filas de una lista (search_foods_v2 y browse_category_v1): el código como texto de 1 a 64
    cifras, kcal_x10 entero o null, nutriscore de 1 a 5 o null, category_id de 1 a 16 o null (y la de `cat`, si se pide), estado
    pass o review, auto_registration_allowed false y sin filas repetidas. '' si todo cuadra. @param {any[]} j @param {number} [cat] */
const rowsProblem = (j, cat) => {
  for (const r of j) {
    if (!r || typeof r.code != 'string' || !/^[0-9]{1,64}$/.test(r.code))
      return 'una fila sin un código de 1 a 64 cifras como texto';
    if (!(r.kcal_x10 === null || isInt(r.kcal_x10)))
      return 'kcal_x10 que no es un entero ni null (' + r.code + ')';
    if (!(r.nutriscore === null || isInt(r.nutriscore) && r.nutriscore >= 1 && r.nutriscore <= 5))
      return 'nutriscore fuera de 1–5 (' + r.code + ')';
    if (!(r.category_id === null || isInt(r.category_id) && r.category_id >= 1 && r.category_id <= 16))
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
const before = (a, b) => {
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
  if (j.some((/** @type {any} */ r) => typeof r.in_spain != 'boolean' || !isInt(r.cursor_bucket) || !isInt(r.cursor_pos)))
    return 'una fila sin los tres campos del cursor';
  for (let i = 1; i < j.length; i++)
    if (!before(j[i - 1], j[i]))
      return 'fuera del orden del servidor en la fila ' + (i + 1);
  return '';
};
/** El cursor de la página siguiente: los tres campos de la última fila, tal como llegó. @param {any[]} j */
const cursorOf = j => {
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
  return before(one[one.length - 1], j[0]) ? '' : 'no empieza después de la última fila de la página 1';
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
      { fn: 'get_food_v1', label: '64 nueves', args: { p_code: NINES }, want: 'not_found' },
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
const WANT2 = { rows: 'filas, como pide el contrato', empty: 'ninguna fila', food: 'su ficha (estado pass)', review: 'su ficha (estado review)', hold: 'estado hold, sin ficha', not_found: 'estado not_found', error: 'un error 400 (22023)', denied: 'acceso denegado (401 o 403)', nospace: 'esquema no expuesto (401, 403, 404 o 406)' };
/** Las tandas hechas: n, t (la tanda, o 'lim'), at, acct, role, auth, iat, age, ses, newSes, renew y res (lo de cada prueba,
    con c: si fue en frío, la primera llamada de la página o tras más de 5 min sin llamadas). Nada del token ni de la cuenta. */
let tandas = (() => {
  try {
    const a = JSON.parse(sessionStorage.getItem(STORE2) || '[]');
    return Array.isArray(a) ? a.filter(r => r && typeof r.n == 'number' && typeof r.t == 'string' && Array.isArray(r.res)).slice(-KEEP2) : [];
  }
  catch (e) {
    return [];
  }
})();
const save2 = () => {
  try {
    sessionStorage.setItem(STORE2, JSON.stringify(tandas));
  }
  catch (e) {
    /* sin sessionStorage (o lleno): siguen en la página */
  }
};
/** La tanda en marcha: cuál, la prueba que se está haciendo, lo que han dado las anteriores, su número y, si espera por el
    límite, cuántos segundos. @type {{ t: string, at: number, res: any[], n: number, wait: number, note: string } | null} */
let busy2 = null;
/** Las llamadas con token de los últimos 60 s (para no pasar de PACE) y la hora de la última llamada (para saber si la
    siguiente es en frío). @type {number[]} */
let hits = [];
let lastCall = 0;
/** @param {number} ms */
const sleep = ms => new Promise(res => setTimeout(res, ms));
/** Espera, si hace falta, a que en los últimos 60 s haya menos de PACE llamadas con token (y lo dice). */
const pace = async () => {
  for (;;) {
    const now = Date.now();
    hits = hits.filter(t => now - t < 6e4);
    if (hits.length < PACE) {
      hits.push(now);
      if (busy2 && busy2.wait) {
        busy2.wait = 0;
        repaint();
      }
      return;
    }
    if (busy2) {
      busy2.wait = Math.ceil((hits[0] + 6e4 - now) / 1e3);
      repaint();
    }
    await sleep(1e3);
  }
};
/** Una llamada de la v2: la petición y lo que se ha visto (r, que se guarda) y la respuesta (j, solo para las pruebas
    siguientes de la tanda). @param {any} t @param {any} args @param {string} tok */
const call2 = async (t, args, tok) => {
  /** @type {any} */
  const r = { http: 0, ms: 0, n: null, status: '', food: false, err: '', ok: null, info: '', c: 0 };
  /** @type {Record<string, string>} */
  const headers = { apikey: SUPABASE.key, 'Content-Type': 'application/json', 'Content-Profile': t.schema || SUPABASE.schema };
  if (!t.anon) {
    headers.Authorization = 'Bearer ' + tok;
    if (!t.free)
      await pace();
  }
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), WAIT);
  r.c = !lastCall || Date.now() - lastCall > COLD ? 1 : 0;
  const t0 = performance.now();
  let j;
  try {
    const res = await fetch(SUPABASE.url + '/rest/v1/rpc/' + t.fn, { method: 'POST', headers, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', signal: ctl.signal });
    const text = await res.text();
    r.ms = Math.round(performance.now() - t0);
    r.http = res.status;
    try {
      j = text ? JSON.parse(text) : null;
    }
    catch (e) {
      j = undefined;
    }
    if (j === undefined)
      r.err = 'La respuesta no es JSON: ' + clean(text, tok);
    else if (!res.ok)
      r.err = (errText(j, tok) || 'HTTP ' + res.status) + (res.status == 429 ? why429(j, false) : '');
    else if (Array.isArray(j))
      r.n = j.length;
    else if (j && typeof j == 'object') {
      r.status = clean(j.status, tok);
      r.food = !!j.food;
      r.n = j.food ? 1 : 0;
    }
  }
  catch (e) {
    r.ms = Math.round(performance.now() - t0);
    r.err = e && /** @type {any} */ (e).name == 'AbortError' ? 'Sin respuesta en 20 s' : 'No se ha podido enviar: sin conexión o la red no la deja salir';
  }
  finally {
    clearTimeout(tm);
    lastCall = Date.now();
  }
  return { r, j };
};
/** ¿Ha dado lo que tenía que dar? true, false o null (no se puede decir: el límite de llamadas, o un error distinto al
    esperado). Con check, además, lo que pide el contrato (r.prob, si no cuadra). @param {any} t @param {any} r @param {any} j @param {any} ctx */
const verdict2 = (t, r, j, ctx) => {
  const ok = r.http >= 200 && r.http < 300;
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
    r.info = clean(t.info(j, ctx), '');
  const p = t.check ? t.check(j, ctx) : '';
  if (p)
    r.prob = clean(p, '');
  return !p;
};
/** Lo de la sesión para una tanda (como en las rondas de la v1): la cuenta, si es una sesión nueva y si el token se renovó.
    @param {string} tok @param {any} prev */
const sessionOf = (tok, prev) => {
  const c = claimsOf(tok);
  const acct = c && c.role == 'admin' ? 'admin' : 'normal';
  const newSes = !!prev && (!c || prev.auth != c.auth || prev.acct != acct);
  return { acct, role: c ? c.role : '', auth: c ? c.auth : 0, iat: c ? c.iat : 0, age: c && c.iat ? since(c.iat) : null, ses: prev ? prev.ses + (newSes ? 1 : 0) : 1, newSes, renew: prev && !newSes && c && c.iat > prev.iat ? 'automática' : '' };
};
/** Una tanda (`id`): sus pruebas, una detrás de otra, y se guarda. */
const runTanda = async (/** @type {string} */ id) => {
  const td = TANDAS.find(x => x.id == id);
  if (!td || anyBusy())
    return;
  const prev = tandas[tandas.length - 1];
  const n = (prev ? prev.n : 0) + 1;
  busy2 = { t: id, at: 0, res: [], n, wait: 0, note: '' };
  err = '';
  repaint();
  let tok = '';
  try {
    tok = await idToken();
  }
  catch (e) {
    err = 'No se ha podido obtener el token de Firebase (' + clean(e && /** @type {any} */ (e).code || 'error', '') + ').';
    busy2 = null;
    repaint();
    return;
  }
  const r = { n, t: id, at: Date.now(), ...sessionOf(tok, prev), res: busy2.res };
  /** lo que ha llegado de cada prueba (solo en memoria, para las siguientes) @type {{ j: any[] }} */
  const ctx = { j: [] };
  for (let i = 0; i < td.tests.length; i++) {
    const t = /** @type {any} */ (td.tests[i]);
    busy2.at = i;
    repaint();
    const args = typeof t.args == 'function' ? t.args(ctx) : t.args;
    if (!args) {
      busy2.res[i] = { http: 0, ms: 0, n: null, status: '', food: false, err: 'Sin el resultado de la prueba de la que sale', ok: null, info: '', c: 0 };
      continue;
    }
    const { r: x, j } = await call2(t, args, tok);
    x.ok = verdict2(t, x, j, ctx);
    if (typeof t.args == 'function')
      x.args = clean(Object.values(args).join(' · '), tok);
    ctx.j[i] = j;
    busy2.res[i] = x;
  }
  tok = '';
  tandas = tandas.concat([r]).slice(-KEEP2);
  save2();
  busy2 = null;
  repaint();
};
/** El límite y su recuperación (aparte, a petición): get_food_v1 de un código que no está, una llamada detrás de otra, hasta el
    primer 429 (o LIMIT_MAX sin él: falla); después, se espera al minuto siguiente (el límite es por minuto de reloj) y una más,
    que tiene que pasar (si no, se reintenta a los 10 s, tres veces). */
const runLimit = async () => {
  if (anyBusy())
    return;
  const prev = tandas[tandas.length - 1];
  const n = (prev ? prev.n : 0) + 1;
  busy2 = { t: 'lim', at: 0, res: [], n, wait: 0, note: '' };
  err = '';
  repaint();
  let tok = '';
  try {
    tok = await idToken();
  }
  catch (e) {
    err = 'No se ha podido obtener el token de Firebase (' + clean(e && /** @type {any} */ (e).code || 'error', '') + ').';
    busy2 = null;
    repaint();
    return;
  }
  const r = { n, t: 'lim', at: Date.now(), ...sessionOf(tok, prev), res: busy2.res };
  /* las llamadas de esta prueba van con el token, pero sin esperar a PACE (free): se busca el 429 */
  const one = async () => (await call2({ fn: 'get_food_v1', free: true }, { p_code: NINES }, tok)).r;
  let ok = 0;
  /** @type {any} */
  let hit = null;
  const t0 = Date.now();
  for (let k = 1; k <= LIMIT_MAX && !hit; k++) {
    busy2.note = 'Llamada ' + k + ' de ' + LIMIT_MAX + ' como mucho: ' + ok + ' bien hasta ahora';
    repaint();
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
  const first = hit || { http: 0, ms: 0, err: 'Sin 429 en ' + LIMIT_MAX + ' llamadas' };
  busy2.res[0] = { http: first.http, ms: Date.now() - t0, n: ok, status: '', food: false, err: first.err, ok: first.http == 429 && ok <= 60, info: ok + ' llamadas bien antes del 429', c: 0 };
  /** @type {any} */
  let back = null;
  if (first.http == 429) {
    const wait = typeof ( /** @type {any} */(window).__supaLimWait) == 'number' ? /** @type {any} */ (window).__supaLimWait : 6e4 - Date.now() % 6e4 + 3e3;
    const t1 = Date.now();
    for (let left = Math.ceil(wait / 1e3); left > 0; left--) {
      busy2.note = 'Esperando ' + left + ' s al minuto siguiente para ver si se recupera';
      repaint();
      await sleep(Math.min(1e3, wait));
    }
    for (let k = 0; k < 4; k++) {
      back = await one();
      if (back.http == 200)
        break;
      busy2.note = 'Aún con el límite: se reintenta en 10 s';
      repaint();
      await sleep(typeof ( /** @type {any} */(window).__supaLimWait) == 'number' ? 100 : 1e4);
    }
    busy2.res[1] = { http: back.http, ms: back.ms, n: back.n, status: back.status, food: false, err: back.err, ok: back.http == 200 && back.status == 'not_found', info: 'recuperada a los ' + Math.round((Date.now() - t1) / 1e3) + ' s del 429', c: 0 };
  }
  else
    busy2.res[1] = { http: 0, ms: 0, n: null, status: '', food: false, err: 'Sin 429, no hay recuperación que ver', ok: null, info: '', c: 0 };
  tok = '';
  tandas = tandas.concat([r]).slice(-KEEP2);
  save2();
  busy2 = null;
  repaint();
};
/** Las dos pruebas del límite, para enseñarlas como las de una tanda. */
const LIMIT_TESTS = [{ fn: 'get_food_v1', label: '64 nueves, hasta el primer 429', want: 'limit' }, { fn: 'get_food_v1', label: '64 nueves, al minuto siguiente', want: 'back' }];
/** La tanda `id` (o la del límite), con su nombre y sus pruebas. @param {string} id */
const tandaOf = id => id == 'lim' ? { id, name: 'Límite de 60 por minuto y recuperación', tests: LIMIT_TESTS } : /** @type {any} */ (TANDAS.find(x => x.id == id));
/** El nombre de una prueba de la v2. @param {any} t @param {any} [x] */
const testName2 = (t, x) => t.fn + ' · ' + (t.label ? t.label + (x && x.args ? ' (' + x.args + ')' : '') : Object.values(t.args).map(v => v === null ? 'general' : v).join(' · ')) + (t.anon ? ' · sin sesión' : '') + (t.schema ? ' · esquema ' + t.schema : '');
/** Qué tiene que dar. @param {any} t */
const wantOf = t => t.want == 'limit' ? 'un 429 (PT429) tras 60 llamadas como mucho' : t.want == 'back' ? 'otra vez estado not_found (recuperada)' : WANT2[t.want];
/** Lo que dio una prueba de la v2, en una línea. @param {any} x */
const resText2 = x => verdictOf(x) + ' · HTTP ' + (x.http || '—') + ' · ' + x.ms + ' ms · ' + countOf(x) + (x.status ? ' · estado ' + x.status : '') + (x.info ? ' · ' + x.info : '') + (x.prob ? ' · no cuadra: ' + x.prob : '') + (x.err ? ' · ' + x.err : '');
/** Cuántas pasan de una tanda. @param {any} r */
const passed2 = r => r.res.filter((/** @type {any} */ x) => x && x.ok).length;
/** Una tanda, en una línea. @param {any} r */
const tandaText = r => 'Tanda ' + r.n + ' · ' + tandaOf(r.t).name + ' · ' + clock(r.at) + ' · ' + acctOf(r) + ' · sesión ' + r.ses + (r.newSes ? ' (nueva)' : '') + (r.renew ? ' · token renovado por la app' : '') + (r.age == null ? '' : ' · token de hace ' + mins(r.age)) + ' · ' + passed2(r) + ' de ' + tandaOf(r.t).tests.length;
/** Percentil `p` (0–1) de una lista de tiempos: el de su posición (nearest rank). @param {number[]} a @param {number} p */
const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.max(0, Math.ceil(p * s.length) - 1)];
};
/** p50 / p95 y cuántas. @param {number[]} a */
const p5095 = a => a.length ? pct(a, 0.5) + ' / ' + pct(a, 0.95) + ' ms (' + a.length + ')' : '—';
/** Los tiempos de cada función (las respuestas 2xx de las rondas de la v1 y de las tandas de la v2, sin las del límite), en
    frío y en caliente: { función: { cold, warm } }. En la v1, en frío es la primera llamada de una ronda en frío. */
const latencies = () => {
  /** @type {Record<string, { cold: number[], warm: number[] }>} */
  const out = {};
  /** @param {string} fn @param {any} x @param {boolean} cold */
  const add = (fn, x, cold) => {
    if (!x || !(x.http >= 200 && x.http < 300))
      return;
    const e = out[fn] = out[fn] || { cold: [], warm: [] };
    (cold ? e.cold : e.warm).push(x.ms);
  };
  for (const r of rounds)
    TESTS.forEach((t, i) => add(t.fn, r.res[i], r.cold && i == 0));
  for (const r of tandas)
    if (r.t != 'lim')
      tandaOf(r.t).tests.forEach((/** @type {any} */ t, /** @type {number} */ i) => add(t.fn, r.res[i], !!(r.res[i] && r.res[i].c)));
  return out;
};
/** Cuántas peticiones y cómo acabaron (todas las guardadas, v1 y v2): total, con token, 2xx, negativas esperadas (lo que se
    pedía: 400, 401, 403, 404 o 406), errores que no se esperaban, 429 y sin respuesta. */
const counts = () => {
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
  for (const r of rounds)
    TESTS.forEach((t, i) => add(t, r.res[i]));
  for (const r of tandas)
    if (r.t != 'lim')
      tandaOf(r.t).tests.forEach((/** @type {any} */ t, /** @type {number} */ i) => add(t, r.res[i]));
  return c;
};
/** Las comprobaciones de la v2: cada tanda con cada cuenta, sin sesión, lo privado, el límite y si se hizo tras renovar el token
    o volver a entrar. @returns {string[][]} */
const checks2 = () => {
  /** @param {(r: any) => boolean} f */
  const lastOf = f => {
    for (let k = tandas.length - 1; k >= 0; k--)
      if (f(tandas[k]))
        return tandas[k];
    return null;
  };
  /** @param {any} r */
  const score = r => r ? passed2(r) + ' de ' + tandaOf(r.t).tests.length + ' (tanda ' + r.n + ')' : 'sin hacer';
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
  out.push(['Tras renovar el token o volver a entrar', again ? (again.newSes ? 'sesión nueva' : 'token renovado') + ', ' + acctOf(again) + '; ' + score(again) : 'sin hacer']);
  return out;
};
/** El informe de la v2 (se añade al de la v1). @returns {string[]} */
const report2 = () => {
  const out = ['', 'API v2 de la Librería (anexo 9A, §6)', 'Comprobaciones de la v2'];
  for (const c of checks2())
    out.push('· ' + c[0] + ': ' + c[1]);
  out.push('', 'Latencias por función: p50 / p95 en ms y, entre paréntesis, cuántas respuestas (2xx; sin las del límite)');
  const lat = latencies();
  for (const fn of Object.keys(lat).sort())
    out.push('· ' + fn + ': en frío ' + p5095(lat[fn].cold) + ' · en caliente ' + p5095(lat[fn].warm));
  const c = counts();
  out.push('Peticiones: ' + c.all + ' (' + c.tok + ' con token) · 2xx ' + c.ok + ' · negativas esperadas ' + c.neg + ' · errores no esperados ' + c.bad + ' · 429 ' + c.lim + ' · sin respuesta ' + c.none + ' (sin las de la prueba del límite)', '', 'Tandas');
  for (const r of tandas) {
    out.push(tandaText(r));
    tandaOf(r.t).tests.forEach((/** @type {any} */ t, /** @type {number} */ i) => out.push('  ' + (i + 1) + '. ' + testName2(t, r.res[i]) + ': ' + (r.res[i] ? resText2(r.res[i]) : 'sin hacer')));
  }
  return out;
};
/** La tarjeta de una prueba de la v2 (la de la tanda en marcha o la última). @param {any} t @param {number} i @param {any} r */
const testView2 = (t, i, r) => {
  const x = r && r.res[i];
  const doing = busy2 && busy2.at == i && r == busy2;
  const tag = doing ? ['Probando…', ''] : !x ? ['', ''] : x.ok ? ['Pasa', 'ok'] : x.ok === false ? ['Falla', 'bad'] : ['Sin decidir', 'mid'];
  return html`
    <div class="card supa-test" data-supa2="${raw(i + 1)}">
      <div class="supa-top"><b>${raw(i + 1)}. ${testName2(t, x)}</b>${tag[0] ? html`<span class="supa-tag ${tag[1]}">${tag[0]}</span>` : ''}</div>
      <small class="muted">Tiene que dar ${wantOf(t)}</small>
      ${x ? html`
        <div class="supa-line">HTTP ${x.http || '—'} · ${raw(x.ms)} ms · ${countOf(x)}${x.status ? ' · estado ' + x.status : ''}</div>
        ${x.info ? html`<div class="supa-line">${x.info}</div>` : ''}
        ${x.prob ? html`<div class="supa-err">No cuadra: ${x.prob}</div>` : ''}
        ${x.err ? html`<div class="supa-err">${x.err}</div>` : ''}` : ''}
    </div>`;
};
/** La parte de la v2 de la página: las tandas, lo que se está haciendo (o lo último), sus comprobaciones, las latencias y las
    peticiones. */
const view2 = () => {
  const off = raw(anyBusy() ? ' disabled' : '');
  const shown = busy2 || tandas[tandas.length - 1];
  const td = shown ? tandaOf(shown.t) : null;
  const sum = busy2 ? 'Probando… tanda ' + busy2.n + ' · ' + tandaOf(busy2.t).name + (busy2.wait ? ' · esperando ' + busy2.wait + ' s para no pasar de 60 llamadas por minuto' : '') + (busy2.note ? ' · ' + busy2.note : '') : shown ? 'Tanda ' + shown.n + ' · ' + td.name + ': ' + passed2(shown) + ' de ' + td.tests.length + ' pasan' : '';
  const lat = latencies();
  const c = counts();
  return html`
    <h2 class="supa-h">API v2 de la Librería (anexo 9A, §6)</h2>
    <p class="muted">Tandas por separado, una detrás de otra, con la sesión de esta cuenta: hazlas con la cuenta normal y con la de admin (y, si quieres, después de «Renovar el token» o de volver a entrar). No pasan de 50 llamadas por minuto: si hace falta, esperan. Para la carga moderada, hazlas a la vez desde 2 a 5 cuentas, cada una en su móvil o navegador.</p>
    ${TANDAS.map(t => html`<button class="w-full mt-8" data-a="supaTanda" data-v="${t.id}"${off}>${t.name} (${raw(t.tests.length)} pruebas)</button>`)}
    <button class="w-full mt-8" data-a="supaLimit"${off}>Límite de 60 por minuto y recuperación (aparte)</button>
    <small class="muted d-block mt-6">La del límite gasta las 60 llamadas del minuto de esta cuenta y espera al minuto siguiente: mientras, la Librería de esta cuenta no responde.</small>
    ${sum ? html`<p class="supa-sum" id="supa-sum2">${sum}</p>` : ''}
    ${td ? td.tests.map((/** @type {any} */ t, /** @type {number} */ i) => testView2(t, i, shown)) : ''}
    ${tandas.length ? html`
      <h2 class="supa-h">Comprobaciones de la v2</h2>
      <div class="card supa-box" id="supa-checks2">${checks2().map(x => html`<div class="supa-kv"><span>${x[0]}</span><b>${x[1]}</b></div>`)}</div>
      <h2 class="supa-h">Latencias por función</h2>
      <div class="card supa-box" id="supa-lat">
        <table class="supa-times">
          <thead><tr><th>Función</th><th>En frío</th><th>En caliente</th></tr></thead>
          <tbody>${Object.keys(lat).sort().map(fn => html`<tr data-fn="${fn}"><td>${fn}</td><td>${p5095(lat[fn].cold)}</td><td>${p5095(lat[fn].warm)}</td></tr>`)}</tbody>
        </table>
        <small class="muted">p50 / p95 en ms y, entre paréntesis, cuántas respuestas 2xx (de las rondas de la v1 y de las tandas, sin las del límite). En frío: la primera llamada de la página o tras más de 5 min sin llamadas.</small>
      </div>
      <h2 class="supa-h">Peticiones</h2>
      <div class="card supa-box" id="supa-count">
        <div class="supa-kv"><span>En total (con token)</span><b>${raw(c.all)} (${raw(c.tok)})</b></div>
        <div class="supa-kv"><span>2xx · negativas esperadas</span><b>${raw(c.ok)} · ${raw(c.neg)}</b></div>
        <div class="supa-kv"><span>Errores no esperados · 429 · sin respuesta</span><b>${raw(c.bad)} · ${raw(c.lim)} · ${raw(c.none)}</b></div>
      </div>
      <div class="card supa-box mt-10" id="supa-tandas">${tandas.map(r => html`<div class="supa-line" data-tanda="${raw(r.n)}">${tandaText(r)}</div>`)}</div>` : ''}`;
};
/* — Concurrencia: de 2 a 5 cuentas a la vez (30-11-2026) — cada cuenta, en su móvil o navegador, pone la misma hora de inicio
   y pulsa «Esperar y empezar». A esa hora (la del reloj de cada móvil), dos minutos de llamadas mezcladas como las de alguien
   que usa la Librería (buscar, también dentro de una categoría; abrir categorías y su página 2; abrir fichas; el escáner): 48
   por minuto de reloj (Supabase deja 60 por minuto y cuenta), cada una a su hora aunque la anterior no haya contestado (así se
   solapan, como entre usuarios de verdad) y, a los 37,5 s de cada minuto, cuatro a la vez. De cada llamada se guarda la
   función, cuándo salió (y cuánto tarde respecto a su hora), lo que tardó, el estado HTTP, los bytes que llegaron (sin
   comprimir) y cómo acabó. El informe lo resume por función (p50 y p95) con los errores y lo recibido, y lleva una marca
   anónima de la cuenta (6 cifras del SHA-256 de su uid, que no lo descubren) para ver que cada móvil usa una distinta: dos con
   la misma comparten el límite y darían 429. Lo del servidor (tiempo de base de datos, conexiones, peticiones y errores en los
   registros de Supabase) se mira después en Supabase: docs/tecnica/pruebas.md.
   Desde el 04-12-2026 (la prueba del 03-12: 32 llamadas de 288 no llegaron a Supabase porque la red de cada móvil se cortó
   de 10 a 15 s, dos de ellos al cambiar de red), el informe dice qué se quedó sin respuesta y cuándo: cada tramo de llamadas
   seguidas, con su hora, si las cortó la red o pasaron 20 s sin contestar y lo que esperaron, y lo que avisó el navegador
   (sin conexión, la página oculta). Esas llamadas, y las páginas 2 que por eso no se pudieron pedir, se repiten una vez al
   acabar, cuando ya cuentan en un minuto nuevo del límite (las de una ráfaga, juntas), y se cuentan aparte. De cada ráfaga
   dice cuánto pasó hasta su última respuesta, y los 429 van separados: los del límite del minuto y los de ir demasiadas a la
   vez (detalle «concurrent»: el servidor deja 6 en curso por cuenta desde el 03-12-2026). */
/** Dónde se guardan las pruebas de carga (sessionStorage) y cuántas como mucho. */
const STORE3 = 'ffpruebas-supabase-carga';
const KEEP3 = 10;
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
let loads = (() => {
  try {
    const a = JSON.parse(sessionStorage.getItem(STORE3) || '[]');
    return Array.isArray(a) ? a.filter(r => r && typeof r.n == 'number' && Array.isArray(r.calls)).slice(-KEEP3) : [];
  }
  catch (e) {
    return [];
  }
})();
const save3 = () => {
  try {
    sessionStorage.setItem(STORE3, JSON.stringify(loads));
  }
  catch (e) {
    /* sin sessionStorage (o lleno): siguen en la página */
  }
};
/** La prueba de carga en marcha o esperando: la hora pedida, si ya empezó, cuántas han salido y han vuelto, cuántas van mal,
    cuántas a la vez como mucho y, al acabar, cuántas se repiten y cuántas de esas han vuelto.
    @type {{ plan: number, run: boolean, sent: number, done: number, bad: number, peak: number, stop: boolean, left: number, again: number, back: number } | null} */
let busy3 = null;
/** ¿Hay algo en marcha (una ronda, una tanda o la carga)? */
const anyBusy = () => !!(busy || busy2 || busy3);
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
/** Una llamada de la carga, a su hora: lo que se guarda de ella. @param {string} f @param {any} args @param {string} tok @param {number} k @param {number} t0 @param {number} due */
const loadCall = async (f, args, tok, k, t0, due) => {
  const now = Date.now();
  /** @type {any} */
  const c = { f, k, t: now - t0, late: Math.max(0, now - due), ms: 0, http: 0, b: 0, st: '', e: '' };
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), WAIT);
  const p0 = performance.now();
  let j;
  try {
    const res = await fetch(SUPABASE.url + '/rest/v1/rpc/' + LOAD_FN[f], { method: 'POST', headers: { apikey: SUPABASE.key, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'Content-Profile': SUPABASE.schema }, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', signal: ctl.signal });
    const text = await res.text();
    c.ms = Math.round(performance.now() - p0);
    c.http = res.status;
    c.b = new TextEncoder().encode(text).length;
    try {
      j = text ? JSON.parse(text) : null;
    }
    catch (e) {
      j = undefined;
    }
    const det = j && typeof j == 'object' ? j.details : '';
    c.e = res.status == 429 ? det == 'concurrent' ? 'crowd' : det == 'daily' || det == 'global' || det == 'ip' ? det : 'limit' : !res.ok ? 'http' : j === undefined ? 'json' : '';
    if (!c.e && j && !Array.isArray(j) && typeof j == 'object')
      c.st = clean(j.status, tok).slice(0, 12);
  }
  catch (e) {
    c.ms = Math.round(performance.now() - p0);
    c.e = e && /** @type {any} */ (e).name == 'AbortError' ? 'timeout' : 'net';
  }
  finally {
    clearTimeout(tm);
    lastCall = Date.now();
  }
  return { c, j };
};
/** La prueba de carga: espera a la hora `plan` y, desde ella, las 96 llamadas, cada una a su hora. @param {number} plan */
const runLoad = async plan => {
  if (anyBusy() || !signedIn())
    return;
  busy3 = { plan, run: false, sent: 0, done: 0, bad: 0, peak: 0, stop: false, left: Math.ceil((plan - Date.now()) / 1e3), again: 0, back: 0 };
  err = '';
  repaint();
  /* que el móvil no apague la pantalla mientras tanto (si lo deja: Safari 16.4 o más, Chrome) */
  /** @type {any} */
  let lock = null;
  try {
    lock = 'wakeLock' in navigator ? await /** @type {any} */ (navigator).wakeLock.request('screen') : null;
  }
  catch (e) {
    lock = null;
  }
  const tag = await accountTag();
  while (Date.now() < plan) {
    if (!busy3 || busy3.stop) {
      busy3 = null;
      if (lock)
        lock.release().catch(() => { });
      repaint();
      return;
    }
    busy3.left = Math.ceil((plan - Date.now()) / 1e3);
    repaint3();
    await sleep(Math.min(1e3, Math.max(10, plan - Date.now())));
  }
  let tok = '';
  try {
    tok = await idToken();
  }
  catch (e) {
    err = 'No se ha podido obtener el token de Firebase (' + clean(e && /** @type {any} */ (e).code || 'error', '') + ').';
    busy3 = null;
    repaint();
    return;
  }
  const b = busy3;
  if (!b || b.stop) {
    tok = '';
    busy3 = null;
    if (lock)
      lock.release().catch(() => { });
    repaint();
    return;
  }
  b.run = true;
  repaint();
  /* lo que avise el navegador mientras dura: que se queda sin conexión o la recupera, y que la página deja de estar delante
     o vuelve (entonces, la pantalla encendida otra vez: el navegador suelta el bloqueo al ocultarse la página) */
  /** @type {{ k: string, t: number }[]} */
  const evs = [];
  /** @param {string} k */
  const note = k => {
    if (evs.length < LOAD_EVENTS)
      evs.push({ k, t: Date.now() - plan });
  };
  const onOff = () => note('off');
  const onOn = () => note('on');
  const onVis = () => {
    note(document.hidden ? 'hid' : 'vis');
    if (!document.hidden && 'wakeLock' in navigator)
      /** @type {any} */ (navigator).wakeLock.request('screen').then((/** @type {any} */ l) => {
        lock = l;
      }, () => { });
  };
  if (navigator.onLine === false)
    note('off');
  if (document.hidden)
    note('hid');
  addEventListener('offline', onOff);
  addEventListener('online', onOn);
  document.addEventListener('visibilitychange', onVis);
  const prev = loads[loads.length - 1];
  const s = sessionOf(tok, null);
  const r = { n: (prev ? prev.n : 0) + 1, plan, at: Date.now(), acct: s.acct, tag, dev: browser(), panel: PAGE_ID, calls: /** @type {any[]} */ ([]) };
  /** el cursor de la primera página de cada categoría (para su página 2) @type {Record<number, any>} */
  const cur = {};
  /** @type {Promise<void>[]} */
  const pending = [];
  let flying = 0;
  const slot = typeof ( /** @type {any} */(window).__supaLoadSlot) == 'number' ? /** @type {any} */ (window).__supaLoadSlot : LOAD_SLOT;
  for (let m = 0; m < LOAD_MIN && !b.stop; m++) {
    const plan2 = loadPlan(m);
    for (let i = 0; i < plan2.length && !b.stop; i++) {
      const due = plan + m * slot * 48 + (LOAD_BURST.includes(i) ? LOAD_BURST[0] : i) * slot;
      if (Date.now() < due)
        await sleep(due - Date.now());
      const x = plan2[i];
      const k = m * 48 + i + 1;
      const args = loadArgs(x, cur);
      if (!args) {
        r.calls.push({ f: x.f, k, t: Date.now() - plan, late: 0, ms: 0, http: 0, b: 0, st: '', e: 'skip' });
        continue;
      }
      b.sent++;
      flying++;
      b.peak = Math.max(b.peak, flying);
      pending.push(loadCall(x.f, args, tok, k, plan, due).then(({ c, j }) => {
        flying--;
        b.done++;
        if (c.e)
          b.bad++;
        if (x.f == 'b' && !x.p2 && !c.e)
          cur[x.cat] = cursorOf(j);
        r.calls.push(c);
        repaint3();
      }));
      repaint3();
    }
  }
  await Promise.all(pending);
  r.calls.sort((x, y) => x.k - y.k);
  /* las que se quedaron sin respuesta, y las páginas 2 que por eso no se pudieron pedir, otra vez: cuando ha pasado el último
     minuto de la carga (así cuentan en un minuto nuevo del límite), una por hueco y las de una ráfaga juntas */
  const lost = b.stop ? [] : r.calls.filter(c => c.e == 'timeout' || c.e == 'net' || c.e == 'skip');
  const again = lost.slice(0, LOAD_AGAIN_MAX);
  if (again.length) {
    b.again = again.length;
    repaint3();
    const from = plan + LOAD_MIN * 48 * slot + 2 * slot;
    if (Date.now() < from)
      await sleep(from - Date.now());
    /** @type {Promise<void>[]} */
    const pending2 = [];
    let group = '';
    for (const c of again) {
      if (b.stop)
        break;
      const m = Math.floor((c.k - 1) / 48);
      const i = (c.k - 1) % 48;
      const x = loadPlan(m)[i];
      const g = LOAD_BURST.includes(i) ? 'r' + m : 'k' + c.k;
      if (group && g != group)
        await sleep(slot);
      group = g;
      /* una página 2 lleva el cursor de su página 1: si esa también se repite, se espera a que vuelva */
      if (x.f == 'b' && x.p2 && !cur[x.cat])
        await Promise.all(pending2);
      const args = loadArgs(x, cur);
      if (!args) {
        c.r = { t: Date.now() - plan, ms: 0, http: 0, b: 0, st: '', e: 'skip' };
        b.back++;
        continue;
      }
      pending2.push(loadCall(x.f, args, tok, c.k, plan, Date.now()).then(({ c: c2, j }) => {
        if (x.f == 'b' && !x.p2 && !c2.e)
          cur[x.cat] = cursorOf(j);
        c.r = { t: c2.t, ms: c2.ms, http: c2.http, b: c2.b, st: c2.st, e: c2.e };
        b.back++;
        repaint3();
      }));
    }
    await Promise.all(pending2);
  }
  removeEventListener('offline', onOff);
  removeEventListener('online', onOn);
  document.removeEventListener('visibilitychange', onVis);
  tok = '';
  if (lock)
    lock.release().catch(() => { });
  /** @type {any} */ (r).peak = b.peak;
  /** @type {any} */ (r).stopped = b.stop;
  /** @type {any} */ (r).ev = evs;
  /** @type {any} */ (r).more = lost.length - again.length;
  loads = loads.concat([r]).slice(-KEEP3);
  save3();
  busy3 = null;
  repaint();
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
  return { by, n: all.length, ok: count(['']), lim: count(['limit']), crowd: count(['crowd']), day: count(['daily']), glob: count(['global']), ip: count(['ip']), http: count(['http']), none: count(['timeout', 'net']), json: count(['json']), skip: r.calls.length - all.length, b: all.reduce((/** @type {number} */ s, /** @type {any} */ c) => s + (c.b || 0), 0), late95: lates.length ? pct(lates, 0.95) : 0, ms: all.filter((/** @type {any} */ c) => !c.e).map((/** @type {any} */ c) => c.ms), again: again.length, back: back.length, ms2: back.map((/** @type {any} */ c) => c.r.ms) };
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
const secs = ms => (ms / 1e3).toLocaleString('es-ES', { maximumFractionDigits: 1 });
/** Lo que esperaron las llamadas de un corte antes de fallar: «al momento», «tras esperar 9,8 s» o «tras esperar de 0,4 a
    10,2 s». @param {any} c */
const cutWait = c => c.hi < 100 ? 'al momento' : 'tras esperar ' + (secs(c.lo) == secs(c.hi) ? '' : 'de ' + secs(c.lo) + ' a ') + secs(c.hi) + ' s';
/** Un corte, en texto: cuántas, de qué hora a qué hora, y si las cortó la red (y lo que esperaron) o pasaron 20 s sin contestar.
    @param {any} r @param {any} c */
const cutText = (r, c) => (c.n == 1 ? '1 llamada, a las ' + clock(r.plan + c.a) : c.n + ' seguidas, de las ' + clock(r.plan + c.a) + ' a las ' + clock(r.plan + c.z))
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
        out.push(name + ' de las ' + clock(r.plan + from) + ' a las ' + clock(r.plan + e.t));
        from = null;
      }
    if (from !== null)
      out.push(name + ' desde las ' + clock(r.plan + from));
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
const kb = b => (b / 1024).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' KB';
/** Una prueba de carga, en una línea. @param {any} r */
const loadText = r => 'Carga ' + r.n + ' · empezó a las ' + clock(r.at) + ' (pedida a las ' + clock(r.plan) + ') · ' + acctOf(r) + ' · cuenta ' + r.tag + ' · ' + r.dev + (r.panel ? ' · panel ' + r.panel : '') + (r.stopped ? ' · parada a mano' : '');
/** Las líneas del informe de la carga. @returns {string[]} */
const report3 = () => {
  const out = ['', 'Concurrencia (de 2 a 5 cuentas a la vez)', 'Por función: p50 / p95 en ms de las que fueron bien (y cuántas fueron), errores y lo recibido (sin comprimir). «Cuenta» es una marca anónima: si dos cargas llevan la misma, eran la misma cuenta. «Sin respuesta»: la red la cortó o pasaron 20 s sin contestar; esas se repiten una vez al acabar y se cuentan aparte.'];
  for (const r of loads) {
    const s = loadSum(r);
    out.push(loadText(r));
    out.push('  Llamadas: ' + s.n + ' · bien ' + s.ok + ' · 429 del minuto ' + s.lim + ' · 429 por ir a la vez ' + s.crowd + ' · 429 del día ' + s.day + (s.glob ? ' · 429 de todas las cuentas ' + s.glob : '') + (s.ip ? ' · 429 de la conexión ' + s.ip : '') + ' · otros errores HTTP ' + s.http + ' · sin respuesta ' + s.none + ' · respuestas que no son JSON ' + s.json + (s.skip ? ' · sin hacer ' + s.skip : '') + ' · a la vez como mucho (este móvil) ' + (r.peak || 0) + ' · salida con retraso (p95) ' + s.late95 + ' ms');
    for (const l of loadNotes(r, s))
      out.push('  ' + l);
    out.push('  Todas: ' + p5095(s.ms) + ' · recibido ' + kb(s.b));
    for (const f of ['s', 'b', 'g', 'l']) {
      const e = s.by[f];
      if (e)
        out.push('  · ' + LOAD_FN[f] + ': ' + p5095(e.ms) + ' de ' + e.n + (e.lim ? ' · 429 ' + e.lim : '') + (e.bad ? ' · errores ' + e.bad : '') + ' · recibido ' + kb(e.b));
    }
  }
  return out;
};
/** Cómo va la carga (la cuenta atrás, las que han vuelto) o lo de la última. */
const sum3 = () => {
  const last = loads[loads.length - 1];
  const s = last ? loadSum(last) : null;
  return busy3 ? busy3.run ? busy3.again ? 'Probando… carga: se repiten las ' + busy3.again + ' que se quedaron sin respuesta o sin hacer (' + busy3.back + ' han vuelto)' : 'Probando… carga: ' + busy3.done + ' de ' + LOAD_MIN * 48 + ' han vuelto (' + busy3.bad + ' mal) · ' + busy3.peak + ' a la vez como mucho' : 'Empieza a las ' + clock(busy3.plan) + ' · faltan ' + busy3.left + ' s' : last && s ? 'Carga ' + last.n + ': ' + s.ok + ' de ' + s.n + ' bien · ' + p5095(s.ms) + (s.none ? ' · ' + s.none + ' sin respuesta' : '') + (s.again ? ' · repetidas al acabar: ' + s.back + ' de ' + s.again + ' bien' : '') : '';
};
/** Mientras espera o llama, solo cambia la línea de cómo va (pintar la página entera retrasaría las llamadas). */
const repaint3 = () => {
  const e = document.getElementById('supa-sum3');
  if (e)
    e.textContent = sum3();
  else
    repaint();
};
/** La parte de la carga de la página: qué hace, la hora de inicio, la cuenta atrás o cómo va, y lo de la última. */
const view3 = () => {
  const off = raw(anyBusy() ? ' disabled' : '');
  const sum = sum3();
  return html`
    <h2 class="supa-h">Concurrencia (de 2 a 5 cuentas a la vez)</h2>
    <p class="muted">En cada móvil o navegador, una cuenta distinta (con la misma comparten el límite de 60 llamadas por minuto y salen 429). Pon en todos la misma hora y pulsa «Esperar y empezar»: a esa hora, dos minutos de búsquedas, categorías, fichas y escáner, 48 llamadas por minuto, como alguien que usa la Librería. Deja la pantalla encendida y esta página delante hasta que termine, y cada móvil en una sola red: con wifi, los datos apagados; con datos, la wifi apagada. Si la red se corta, lo que se quede sin respuesta se repite al acabar y el informe dice cuándo fue. Después, copia el informe de cada uno.</p>
    <label for="supa-hora" class="d-block mt-8">Hora de inicio (HH:MM, la misma en todos)</label>
    <input id="supa-hora" inputmode="numeric" autocomplete="off" maxlength="5" value="${hhmm(loadDefault())}"${off}>
    ${busy3 ? html`<button class="w-full mt-8" data-a="supaLoadStop">${busy3.run ? 'Parar la carga' : 'Cancelar'}</button>` : html`<button class="w-full mt-8" data-a="supaLoad"${off}>Esperar y empezar</button>`}
    ${sum ? html`<p class="supa-sum" id="supa-sum3">${sum}</p>` : ''}
    ${loads.length ? html`<div class="card supa-box mt-10" id="supa-cargas">${loads.map(r => html`<div class="supa-line" data-carga="${raw(r.n)}">${loadText(r)}${loadNotes(r, loadSum(r)).map(l => html`<br><small class="muted">${l}</small>`)}</div>`)}</div>` : ''}`;
};
A.supaLoad = () => {
  if (!signedIn() || anyBusy())
    return;
  /* con una copia vieja de la página, la carga saldría con el panel anterior */
  if (stale()) {
    toast(STALE_MSG);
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
  checkVersion().then(() => {
    if (stale() && busy3 && !busy3.run && !busy3.stop) {
      busy3.stop = true;
      toast(STALE_MSG);
    }
  });
};
A.supaLoadStop = () => {
  if (busy3)
    busy3.stop = true;
};
A.supaTanda = (i, b) => {
  if (signedIn())
    runTanda(b.dataset.v);
};
A.supaLimit = () => {
  if (signedIn() && !anyBusy())
    confirmDialog('Límite y recuperación', 'Se hacen llamadas seguidas hasta que Supabase dé el 429 (60 por minuto y cuenta) y, al minuto siguiente, una más para ver que se recupera. Mientras, la Librería de esta cuenta no responde.', 'supaLimitConfirmed', 'Empezar');
};
A.supaLimitConfirmed = () => {
  if (signedIn())
    runLimit();
};
/** Vuelve a pintar la página si sigue abierta. */
const repaint = () => {
  const s = document.getElementById('sh');
  if (s && s.className == 'full' && s.querySelector('#supa'))
    sheet(view());
};
/** Una ronda: el token (uno nuevo, si force), las siete pruebas, y se guarda. Devuelve si se pudo hacer.
    @param {boolean} force @param {number} k @param {number} of */
const round = async (force, k, of) => {
  const prev = rounds[rounds.length - 1];
  const n = (prev ? prev.n : 0) + 1;
  busy = { at: 0, res: [], n, k, of };
  err = '';
  repaint();
  let tok = '';
  /* el token de antes de renovarlo (solo en memoria, para ver si Firebase ha dado otro) */
  let old = '';
  try {
    if (force)
      old = await idToken();
    tok = await idToken(force);
  }
  catch (e) {
    err = 'No se ha podido obtener el token de Firebase (' + clean(e && /** @type {any} */ (e).code || 'error', '') + ').';
    busy = null;
    repaint();
    return false;
  }
  const c = claimsOf(tok);
  const now = Date.now();
  const acct = c && c.role == 'admin' ? 'admin' : 'normal';
  const newSes = !!prev && (!c || prev.auth != c.auth || prev.acct != acct);
  /** @type {any} */
  const r = {
    n,
    at: now,
    acct,
    role: c ? c.role : '',
    auth: c ? c.auth : 0,
    iat: c ? c.iat : 0,
    age: c && c.iat ? since(c.iat) : null,
    ses: prev ? prev.ses + (newSes ? 1 : 0) : 1,
    newSes,
    cold: !pageRounds || now - lastEnd > COLD,
    idle: pageRounds ? now - lastEnd : null,
    renew: force ? 'forzada' : prev && !newSes && c && c.iat > prev.iat ? 'automática' : '',
    fresh: force && tok !== old,
    res: busy.res
  };
  old = '';
  for (let i = 0; i < TESTS.length; i++) {
    busy.at = i;
    repaint();
    busy.res[i] = await call(TESTS[i], tok);
  }
  tok = '';
  pageRounds++;
  lastEnd = Date.now();
  rounds = rounds.concat([r]).slice(-KEEP);
  save();
  busy = null;
  repaint();
  return true;
};
A.openSupabaseDiag = () => {
  if (!signedIn()) {
    toast('Entra con una cuenta para usar el diagnóstico');
    return;
  }
  fullPage(view());
  if (!anyBusy() && Date.now() - pubAt > PUB_EVERY)
    checkVersion();
};
A.supaRun = async () => {
  if (signedIn() && !anyBusy())
    await round(false, 1, 1);
};
A.supaMeasure = async () => {
  if (!signedIn() || anyBusy())
    return;
  for (let k = 1; k <= MEASURE; k++)
    if (!await round(false, k, MEASURE))
      break;
};
A.supaRenew = async () => {
  if (signedIn() && !anyBusy())
    await round(true, 1, 1);
};
A.supaCopy = () => {
  const fail = () => toast('No se ha podido copiar: el informe está en «Ver el informe»');
  try {
    /* algunos navegadores no contestan nunca si no dejan copiar: a los 3 s, se da por no copiado */
    Promise.race([navigator.clipboard.writeText(report()), new Promise((res, rej) => setTimeout(rej, 3e3))]).then(() => toast('Informe copiado'), fail);
  }
  catch (e) {
    fail();
  }
};
A.supaClear = () => {
  if (!anyBusy())
    confirmDialog('Borrar los resultados', 'Se borran las rondas, las tandas y las pruebas de carga guardadas en esta pestaña, y el informe se queda sin ellas.', 'supaClearConfirmed', 'Borrar');
};
A.supaClearConfirmed = () => {
  rounds = [];
  save();
  tandas = [];
  save2();
  loads = [];
  save3();
  repaint();
  toast('Resultados borrados');
};
/* — La versión del panel (desde el 04-12-2026) — la página que se ve puede ser una copia vieja: el service worker de la app
   publicada (su alcance, /Fitflow/, incluye /pruebas/) la guarda y la enseña al momento mientras descarga la nueva, sin
   avisar, y el navegador también la guarda (GitHub Pages deja 10 minutos). El 04-12-2026, Chrome hizo así una prueba con el
   panel anterior. Por eso build.py pone en la página su huella (<meta name="ff-pruebas">: las 10 primeras cifras del SHA-256
   de la página) y publica a su lado version.json con la misma: si la publicada no es esta, la cinta y el panel lo avisan con
   «Recargar», y la carga no empieza. version.json no pasa por el service worker (static/sw.js lo deja ir a la red) y se pide
   sin caché. Se mira al abrir la página, al volver a ella o abrir el panel (una vez por minuto como mucho, y no con una
   prueba en marcha) y al pulsar «Esperar y empezar». */
/** La huella de esta página: '' si no la lleva (la compila build.py --pruebas). */
const PAGE_ID = (() => {
  const c = (document.querySelector('meta[name="ff-pruebas"]') || { getAttribute: () => '' }).getAttribute('content') || '';
  return /^[0-9a-f]{10}$/.test(c) ? c : '';
})();
/** La huella de la publicada ('' mientras no se sepa: sin conexión o sin version.json) y cuándo se miró por última vez. */
let pubId = '';
let pubAt = 0;
/** Cada cuánto, como mucho, se vuelve a mirar al volver a la página o al abrir el panel (ms). */
const PUB_EVERY = 6e4;
/** Lo que se espera a version.json (ms). */
const PUB_WAIT = 4e3;
const STALE_MSG = 'Hay una versión nueva de esta página: recarga antes de empezar';
/** ¿Es esta página una copia vieja? Solo si se ha podido saber. */
const stale = () => !!(PAGE_ID && pubId && pubId != PAGE_ID);
/** Mira la huella de la publicada y, si cambia lo que se sabe, rehace la cinta y el panel (este, sin una prueba en marcha). */
const checkVersion = async () => {
  if (!PAGE_ID)
    return;
  pubAt = Date.now();
  const before = pubId;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), PUB_WAIT);
  try {
    const r = await fetch('version.json', { cache: 'no-store', signal: ctl.signal });
    const j = r.ok ? await r.json() : null;
    if (j && typeof j.id == 'string' && /^[0-9a-f]{10}$/.test(j.id))
      pubId = j.id;
  }
  catch (e) {
    /* sin conexión o sin respuesta: se queda lo que se sabía */
  }
  finally {
    clearTimeout(t);
  }
  if (pubId != before) {
    ribbon();
    if (!anyBusy())
      repaint();
  }
};
/** La versión del panel, en una línea (la página y el informe). */
const versionText = () => !PAGE_ID ? 'sin huella' : PAGE_ID + (stale() ? ' · hay una nueva, la ' + pubId : pubId ? ' · la última' : ' · sin comprobar');
/** El aviso de arriba del panel, si esta página es una copia vieja. */
const versionView = () => stale() ? html`
  <div class="card supa-box supa-nueva" id="supa-nueva">
    <b>Hay una versión nueva de esta página</b>
    <small>Esta es la ${PAGE_ID}, y la publicada, la ${pubId}. Recarga antes de hacer pruebas: con esta, saldrían con el panel anterior.</small>
    <button class="primary w-full" data-a="supaReload"${raw(anyBusy() ? ' disabled' : '')}>Recargar</button>
  </div>` : '';
/** Recargar con la página nueva. Con el service worker de la app (la página está en su alcance), antes se pide a la red con
    ?fresh=, que él guarda en lugar de la vieja (como «Actualizar» en la app); sin él, recargar ya la pide al servidor. */
A.supaReload = async (i, b) => {
  if (anyBusy()) {
    toast('Espera a que termine la prueba en marcha');
    return;
  }
  if (b) {
    b.disabled = true;
    b.textContent = 'Recargando…';
  }
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller)
      await fetch(location.pathname + '?fresh=' + Date.now(), { cache: 'reload' });
  }
  catch (e) {
    /* sin red: se recarga igual */
  }
  location.reload();
};
/** La cinta «Versión de pruebas» (abajo, sobre la barra de pestañas); con la sesión iniciada, es el botón del diagnóstico. Si
    la página es una copia vieja, a su lado, «Versión nueva · recargar». Se rehace al pintarse la app (al entrar o salir de la
    cuenta) y al saberse si hay una versión nueva. */
const ribbon = () => {
  let el = document.getElementById('pruebas');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pruebas';
    el.className = 'pruebas-cinta';
    document.body.appendChild(el);
  }
  const on = String(signedIn()) + (stale() ? ' nueva' : '');
  if (el.dataset.on === on)
    return;
  el.dataset.on = on;
  el.innerHTML = html`${signedIn()
    ? html`<button data-a="openSupabaseDiag" aria-label="Diagnóstico de Supabase (versión de pruebas)">Pruebas · Supabase</button>`
    : html`<span>Versión de pruebas</span>`}${stale() ? html`<button class="pruebas-nueva" data-a="supaReload">Versión nueva · recargar</button>` : ''}`;
};
const start = () => {
  ribbon();
  const app = document.getElementById('app');
  if (app)
    new MutationObserver(ribbon).observe(app, { childList: true });
  checkVersion();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState == 'visible' && !anyBusy() && Date.now() - pubAt > PUB_EVERY)
      checkVersion();
  });
};
if (document.readyState == 'loading')
  document.addEventListener('DOMContentLoaded', start);
else
  start();
