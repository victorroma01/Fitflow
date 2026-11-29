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
   El token sale de cloud/auth (idToken: el getIdToken() de la app, que lo renueva si le quedan menos de 5 minutos; «Renovar
   el token» lo pide nuevo aunque no toque) y solo va en esa cabecera: no se enseña, no se guarda y no se escribe en ningún
   registro. De él solo se leen, en memoria, los datos que mira Supabase (emisor, audiencia, proveedor y claim role) y sus
   horas: la del inicio de sesión (auth_time) y las del token (iat y exp).
   Las rondas se guardan en sessionStorage (solo en esta pestaña; sin el token ni nada de la cuenta salvo si es la de admin y
   las horas de su sesión y de su token): así siguen ahí al cerrar la sesión y volver a entrar, y el informe las junta todas.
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
      r.err = (errText(j, tok) || 'HTTP ' + res.status) + (res.status == 429 ? ' (el límite de Supabase: 60 llamadas por minuto y cuenta; espera al minuto siguiente)' : '');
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
  const out = ['StrataFit · diagnóstico de Firebase Authentication con Supabase (versión de pruebas)', 'Informe del ' + new Date().toLocaleString('es-ES') + ' · app ' + APPV + ' · ' + browser(), 'Supabase geczdfrycywzziphetfk, esquema ' + SUPABASE.schema + ' · Firebase ' + FIREBASE_PROJECT, 'Sin tokens, contraseñas ni datos personales: de cada cuenta, solo si es la de admin o una normal.', '', 'Comprobaciones'];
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
  return out.join('\n');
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
  <div class="card supa-box" id="supa-rounds">${rounds.map(r => html`<div class="supa-line" data-round="${raw(r.n)}">${roundText(r)}</div>`)}</div>
  <button class="w-full mt-10" data-a="supaCopy">Copiar el informe</button>
  <button class="w-full mt-8" data-a="supaClear"${raw(busy ? ' disabled' : '')}>Borrar los resultados</button>
  <details class="supa-report mt-10"><summary>Ver el informe</summary><pre id="supa-informe">${report()}</pre></details>`;
/** La página del diagnóstico. */
const view = () => {
  const last = rounds[rounds.length - 1];
  const off = raw(busy ? ' disabled' : '');
  const sum = busy ? 'Probando… ronda ' + busy.n + (busy.of > 1 ? ' (' + busy.k + ' de ' + busy.of + ')' : '') : last ? 'Ronda ' + last.n + ', ' + (last.cold ? 'en frío' : 'en caliente') + ': ' + passedOf(last) + ' de ' + TESTS.length + ' pasan' : '';
  return html`
    <div class="supa-panel" id="supa">
      ${pgHead('Supabase · diagnóstico')}
      <p class="muted m-n6-0-10">Versión de pruebas. En cada ronda, siete llamadas a la API de la biblioteca de alimentos: seis con la sesión de Firebase de esta cuenta y una sin ella. Mientras duren las pruebas, se abre con cualquier cuenta. No cambia nada en Firebase ni en Supabase, y el token no se enseña ni se guarda.</p>
      <div class="card supa-box">
        <div class="supa-kv"><span>Supabase</span><b>geczdfrycywzziphetfk · ${SUPABASE.schema}</b></div>
        <div class="supa-kv"><span>Firebase</span><b>${FIREBASE_PROJECT}</b></div>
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
    </div>`;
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
};
A.supaRun = async () => {
  if (signedIn() && !busy)
    await round(false, 1, 1);
};
A.supaMeasure = async () => {
  if (!signedIn() || busy)
    return;
  for (let k = 1; k <= MEASURE; k++)
    if (!await round(false, k, MEASURE))
      break;
};
A.supaRenew = async () => {
  if (signedIn() && !busy)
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
  if (!busy)
    confirmDialog('Borrar los resultados', 'Se borran las rondas guardadas en esta pestaña, y el informe se queda sin ellas.', 'supaClearConfirmed', 'Borrar');
};
A.supaClearConfirmed = () => {
  rounds = [];
  save();
  repaint();
  toast('Resultados borrados');
};
/** La cinta «Versión de pruebas» (abajo, sobre la barra de pestañas); con la sesión iniciada, es el botón del diagnóstico. Se
    rehace al pintarse la app (al entrar o salir de la cuenta). */
const ribbon = () => {
  let el = document.getElementById('pruebas');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pruebas';
    el.className = 'pruebas-cinta';
    document.body.appendChild(el);
  }
  const on = String(signedIn());
  if (el.dataset.on === on)
    return;
  el.dataset.on = on;
  el.innerHTML = on == 'true'
    ? html`<button data-a="openSupabaseDiag" aria-label="Diagnóstico de Supabase (versión de pruebas)">Pruebas · Supabase</button>`
    : html`<span>Versión de pruebas</span>`;
};
const start = () => {
  ribbon();
  const app = document.getElementById('app');
  if (app)
    new MutationObserver(ribbon).observe(app, { childList: true });
};
if (document.readyState == 'loading')
  document.addEventListener('DOMContentLoaded', start);
else
  start();
