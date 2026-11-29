/* ═══ pruebas/supabase ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): diagnóstico temporal de la integración entre Firebase Authentication y Supabase, la
   biblioteca de alimentos, solo para la cuenta con rol de admin. No sustituye al buscador de alimentos de la app.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso sus import van a ../core/… y ../cloud/….
   Seis pruebas, una detrás de otra: POST a /rest/v1/rpc/<función> con las cabeceras apikey (la clave publicable),
   Authorization (Bearer y el token de Firebase de la sesión), Content-Type (JSON) y Content-Profile (el esquema
   stratafit_api). De cada una, el estado HTTP, el tiempo de respuesta, cuántos resultados y el error, si lo hay.
   El token sale de cloud/auth (idToken: el getIdToken() de la app, que lo renueva si le quedan menos de 5 minutos) y solo va
   en esa cabecera: no se enseña, no se guarda y no se escribe en ningún registro. De él solo se leen, en memoria, los datos
   que mira Supabase: el emisor, la audiencia, el proveedor y el claim role. Qué hace y cómo quitarlo: pruebas/README.md.
*/
import { A } from '../core/registry.js';
import { html, raw } from '../core/html.js';
import { toast } from '../core/toast.js';
import { fullPage, pgHead, sheet } from '../core/ui.js';
import { idToken } from '../cloud/auth.js';
import { isAdmin } from '../cloud/session.js';
/** El proyecto de Supabase: su dirección, la clave publicable (no es secreta: va en el código de la web, como la de Firebase)
    y el esquema de la API. */
const SUPABASE = { url: 'https://geczdfrycywzziphetfk.supabase.co', key: 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD', schema: 'stratafit_api' };
/** El proyecto de Firebase que Supabase exige en el token (stratafit_api.require_firebase: emisor y audiencia). */
const FIREBASE_PROJECT = 'stratafit-960ec';
/** Lo que se espera a cada respuesta (ms). */
const WAIT = 2e4;
/** Las pruebas: la función, sus parámetros y qué tiene que dar. */
const TESTS = [
  { fn: 'search_foods_v1', args: { p_query: 'atun', p_lang: 'es' }, want: 'rows' },
  { fn: 'search_foods_v1', args: { p_query: 'almond', p_lang: 'en' }, want: 'rows' },
  { fn: 'lookup_food_v1', args: { p_code: '8410090051363' }, want: 'food' },
  { fn: 'lookup_food_v1', args: { p_code: '00000000050968' }, want: 'food' },
  { fn: 'lookup_food_v1', args: { p_code: '00000000002820' }, want: 'hold' },
  { fn: 'search_foods', args: { p_query: 'atun' }, want: 'denied' }
];
/** @type {Record<string, string>} */
const WANT = { rows: 'una lista de alimentos', food: 'su ficha (estado pass)', hold: 'estado hold, sin ficha nutricional', denied: 'acceso denegado (401 o 403)' };
/** La última ejecución: st 'idle' | 'run' | 'done'; at, la prueba en marcha; res, el resultado de cada una; tok, lo que Supabase
    mira del token (nunca el token); err, si no se pudo empezar. @type {{ st: string, at: number, res: any[], tok: any, err: string }} */
let diag = { st: 'idle', at: -1, res: [], tok: null, err: '' };
/** Lo que Supabase mira del token, sin el token: el emisor y la audiencia (¿de este proyecto?), el proveedor y el claim role.
    @param {string} t */
const claimsOf = t => {
  try {
    const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return {
      iss: p.iss == 'https://securetoken.google.com/' + FIREBASE_PROJECT,
      aud: p.aud == FIREBASE_PROJECT,
      provider: String(p.firebase && p.firebase.sign_in_provider || ''),
      role: p.role == null ? '' : String(p.role)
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
/** ¿Ha dado lo que tenía que dar? true, false o null (no se puede decir: un error distinto al esperado). @param {any} t @param {any} r */
const verdict = (t, r) => {
  const ok = r.http >= 200 && r.http < 300;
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
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), WAIT);
  const t0 = performance.now();
  try {
    const res = await fetch(SUPABASE.url + '/rest/v1/rpc/' + t.fn, {
      method: 'POST',
      headers: { apikey: SUPABASE.key, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'Content-Profile': SUPABASE.schema },
      body: JSON.stringify(t.args),
      cache: 'no-store',
      credentials: 'omit',
      signal: ctl.signal
    });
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
      r.err = errText(j, tok) || 'HTTP ' + res.status;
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
/** El nombre de una prueba: la función y sus parámetros. @param {any} t */
const testName = t => t.fn + ' · ' + Object.values(t.args).join(' · ');
/** Lo que se ha leído del token: si es de este proyecto, el proveedor y el claim role, con su aviso si no es de Supabase. */
const tokenView = () => {
  const c = diag.tok;
  if (!c)
    return diag.st == 'done' && !diag.err ? html`<p class="supa-err">No se ha podido leer el token.</p>` : '';
  const yes = (/** @type {boolean} */ v) => v ? 'sí' : 'no';
  return html`
    <div class="supa-kv"><span>Token de este proyecto (emisor · audiencia)</span><b>${yes(c.iss)} · ${yes(c.aud)}</b></div>
    <div class="supa-kv"><span>Proveedor de la sesión</span><b>${c.provider || '—'}</b></div>
    <div class="supa-kv"><span>Claim role</span><b>${c.role || 'sin claim (Supabase usa anon)'}</b></div>
    ${c.role && c.role != 'anon' && c.role != 'authenticated' ? html`
      <p class="supa-warn">Supabase usa el claim role del token como rol de Postgres: «${c.role}». Ese rol tiene que existir en Supabase con permiso para estas funciones; si no, rechaza las llamadas. Las cuentas que no son de admin no llevan ese claim y entran como anon.</p>` : ''}`;
};
/** La tarjeta de una prueba: qué tiene que dar y, si ya se ha hecho, lo que ha dado. @param {any} t @param {number} i */
const testView = (t, i) => {
  const r = diag.res[i];
  const tag = diag.at == i ? ['Probando…', ''] : !r ? ['', ''] : r.ok ? ['Pasa', 'ok'] : r.ok === false ? ['Falla', 'bad'] : ['Sin decidir', 'mid'];
  const count = !r || r.n == null ? '—' : r.n + (r.n == 1 ? ' resultado' : ' resultados');
  return html`
    <div class="card supa-test" data-supa="${raw(i + 1)}">
      <div class="supa-top"><b>${i + 1}. ${testName(t)}</b>${tag[0] ? html`<span class="supa-tag ${tag[1]}">${tag[0]}</span>` : ''}</div>
      <small class="muted">Tiene que dar ${WANT[t.want]}</small>
      ${r ? html`
        <div class="supa-line">HTTP ${r.http || '—'} · ${raw(r.ms)} ms · ${count}</div>
        ${r.status ? html`<div class="supa-line">Estado ${r.status} · ${r.food ? 'con ficha nutricional' : 'sin ficha nutricional'}${r.canon && r.canon != String(t.args.p_code).padStart(14, '0') ? html` · código canónico ${r.canon}` : ''}</div>` : ''}
        ${r.err ? html`<div class="supa-err">${r.err}</div>` : ''}` : ''}
    </div>`;
};
/** La página del diagnóstico. */
const view = () => {
  const run = diag.st == 'run';
  const passed = diag.res.filter(r => r && r.ok).length;
  return html`
    <div class="supa-panel" id="supa">
      ${pgHead('Supabase · diagnóstico')}
      <p class="muted m-n6-0-10">Versión de pruebas, solo para el admin. Seis llamadas a la API de la biblioteca de alimentos con la sesión de Firebase de esta cuenta. No cambia nada en Firebase ni en Supabase, y el token no se enseña ni se guarda.</p>
      <div class="card supa-box">
        <div class="supa-kv"><span>Supabase</span><b>geczdfrycywzziphetfk · ${SUPABASE.schema}</b></div>
        <div class="supa-kv"><span>Firebase</span><b>${FIREBASE_PROJECT}</b></div>
        ${tokenView()}
      </div>
      ${diag.err ? html`<p class="supa-err">${diag.err}</p>` : ''}
      <button class="primary w-full mt-10" data-a="supaRun"${raw(run ? ' disabled' : '')}>${run ? 'Probando…' : diag.st == 'done' ? 'Repetir las 6 pruebas' : 'Hacer las 6 pruebas'}</button>
      ${diag.st == 'done' && !diag.err ? html`<p class="supa-sum">${raw(passed)} de ${raw(TESTS.length)} pasan</p>` : ''}
      ${TESTS.map(testView)}
    </div>`;
};
/** Vuelve a pintar la página si sigue abierta. */
const repaint = () => {
  const s = document.getElementById('sh');
  if (s && s.className == 'full' && s.querySelector('#supa'))
    sheet(view());
};
A.openSupabaseDiag = () => {
  if (!isAdmin()) {
    toast('Solo para la cuenta de admin');
    return;
  }
  fullPage(view());
};
A.supaRun = async () => {
  if (!isAdmin() || diag.st == 'run')
    return;
  diag = { st: 'run', at: 0, res: [], tok: null, err: '' };
  repaint();
  let tok = '';
  try {
    tok = await idToken();
  }
  catch (e) {
    diag = { ...diag, st: 'done', at: -1, err: 'No se ha podido obtener el token de Firebase (' + clean(e && /** @type {any} */ (e).code || 'error', '') + ').' };
    repaint();
    return;
  }
  diag.tok = claimsOf(tok);
  for (let i = 0; i < TESTS.length; i++) {
    diag.at = i;
    repaint();
    diag.res[i] = await call(TESTS[i], tok);
  }
  tok = '';
  diag.st = 'done';
  diag.at = -1;
  repaint();
};
/** La cinta «Versión de pruebas» (abajo, sobre la barra de pestañas); con la cuenta de admin es el botón del diagnóstico. Se
    rehace al pintarse la app (al entrar o salir de la cuenta). */
const ribbon = () => {
  let el = document.getElementById('pruebas');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pruebas';
    el.className = 'pruebas-cinta';
    document.body.appendChild(el);
  }
  const admin = String(isAdmin());
  if (el.dataset.admin === admin)
    return;
  el.dataset.admin = admin;
  el.innerHTML = admin == 'true'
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
