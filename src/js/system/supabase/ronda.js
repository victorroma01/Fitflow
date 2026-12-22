/* ═══ system/supabase/ronda ═══
   Diagnóstico de Supabase (solo en la versión de pruebas): las rondas de la API v1. Cada ronda son siete pruebas, una detrás de
   otra: POST a /rest/v1/rpc/<función> con las cabeceras apikey (la clave publicable), Authorization (Bearer y el token de Firebase
   de la sesión), Content-Type (JSON) y Content-Profile (el esquema stratafit_api); la séptima, sin Authorization, como la haría
   alguien que no ha entrado. De cada una, el estado HTTP, el tiempo de respuesta, cuántos resultados, el error, si lo hay, y si
   pasa. Se hacen de una en una, cinco seguidas («Medir en caliente») o con un token nuevo («Renovar el token»). Aquí están también
   sus comprobaciones y sus tiempos, en la página y en el informe.
   Define: WARM_ROUNDS, ROUND_TESTS, ROUND_WANT, rounds, pageRounds, roundEnd, roundVerdict, roundCall, roundTestName, roundPassed, coldText, renewText, roundText, canonText, roundResText, roundTimes, medianText, roundChecks, tokenView, roundTestView, roundTimeRow, roundResultsView, runRound  · acciones/registros: 3
*/
import { account, signedIn } from '../../cloud/session.js';
import { html, raw } from '../../core/html.js';
import { A } from '../../core/registry.js';
import { tabList, acctText, callErrText, safeText, hourText, COLD_AFTER, countText, diag, diagBusy, diagToken, durText, httpOk, median, minsSince, minsText, supaCall, tokenClaims, verdictText } from './comun.js';
/** Las rondas seguidas de «Medir en caliente». Cada una gasta 5 de las 60 llamadas por minuto que Supabase deja a cada cuenta
    (stratafit_api.check_rate_limit): la 6 se deniega antes de llegar a la función y la 7 no lleva cuenta. */
export const WARM_ROUNDS = 5;
/** Las pruebas: la función, sus parámetros, qué tiene que dar y, la última, sin el token (anon). */
export const ROUND_TESTS = [
  { fn: 'search_foods_v1', args: { p_query: 'atun', p_lang: 'es' }, want: 'rows' },
  { fn: 'search_foods_v1', args: { p_query: 'almond', p_lang: 'en' }, want: 'rows' },
  { fn: 'lookup_food_v1', args: { p_code: '8410090051363' }, want: 'food' },
  { fn: 'lookup_food_v1', args: { p_code: '00000000050968' }, want: 'food' },
  { fn: 'lookup_food_v1', args: { p_code: '00000000002820' }, want: 'hold' },
  { fn: 'search_foods', args: { p_query: 'atun' }, want: 'denied' },
  { fn: 'search_foods_v1', args: { p_query: 'atun', p_lang: 'es' }, want: 'denied', anon: true }
];
/** @type {Record<string, string>} */
const ROUND_WANT = { rows: 'una lista de alimentos', food: 'su ficha (estado pass)', hold: 'estado hold, sin ficha nutricional', denied: 'acceso denegado (401 o 403)' };
/** Las rondas hechas: n, at (cuándo empezó), acct ('admin' o 'normal'), role, auth e iat (las horas de la sesión y del token,
    en segundos), age (minutos que tenía el token), ses y newSes (la sesión: cambia al volver a entrar o con otra cuenta), cold e
    idle (si es en frío y cuánto llevaba sin llamadas), renew (si se renovó el token: a petición, o lo hizo la app al empezar a
    sincronizar tras abrirse o al quedarle menos de 5 minutos), fresh (si a petición salió otro) y res (lo que dio cada prueba).
    Nada del token ni de la cuenta. Se guardan las 40 últimas. */
export const rounds = tabList('ffpruebas-supabase', 40, r => typeof r.n == 'number' && typeof r.at == 'number' && Array.isArray(r.res));
/** Las rondas hechas desde que se abrió la página y cuándo acabó la última: si la siguiente es en frío. */
let pageRounds = 0;
let roundEnd = 0;
/** ¿Ha dado lo que tenía que dar? true, false o null (no se puede decir: un error distinto al esperado, o el límite de llamadas).
    @param {any} t @param {any} r */
const roundVerdict = (t, r) => {
  const ok = httpOk(r.http);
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
const roundCall = async (t, tok) => {
  const x = await supaCall(t.fn, t.args, t.anon ? '' : tok);
  /** @type {any} */
  const r = { http: x.http, ms: x.ms, n: null, status: '', food: false, canon: '', err: callErrText(x, tok, true), ok: null };
  if (!r.err && Array.isArray(x.j))
    r.n = x.j.length;
  else if (!r.err && x.j && typeof x.j == 'object') {
    r.status = safeText(x.j.status, tok);
    r.food = !!x.j.food;
    r.n = x.j.food ? 1 : 0;
    r.canon = safeText(x.j.food && x.j.food.code || x.j.canonical_code || '', tok);
  }
  else if (!r.err)
    r.err = 'Respuesta vacía';
  r.ok = roundVerdict(t, r);
  return r;
};
/** El nombre de una prueba: la función y sus parámetros (y «sin sesión», la que va sin el token). @param {any} t */
export const roundTestName = t => t.fn + ' · ' + Object.values(t.args).join(' · ') + (t.anon ? ' · sin sesión' : '');
/** Cuántas pruebas de una ronda pasan. @param {any} r */
export const roundPassed = r => r.res.filter((/** @type {any} */ x) => x && x.ok).length;
/** @param {any} r */
const coldText = r => r.cold ? r.idle == null ? 'en frío (primera de la página)' : 'en frío (tras ' + durText(r.idle) + ' sin llamadas)' : 'en caliente (tras ' + durText(r.idle) + ')';
/** @param {any} r */
const renewText = r => r.renew == 'forzada' ? r.fresh ? ' · token renovado a petición' : ' · token renovado a petición (Firebase dio el mismo)' : r.renew == 'automática' ? ' · token renovado por la app' : '';
/** Una ronda, en una línea: su número, la hora, la cuenta, la sesión, si es en frío, el token y cuántas pasan. @param {any} r */
export const roundText = r => 'Ronda ' + r.n + ' · ' + hourText(r.at) + ' · ' + acctText(r) + ' · sesión ' + r.ses + (r.newSes ? ' (nueva)' : '') + ' · ' + coldText(r) + renewText(r) + (r.age == null ? '' : ' · token de hace ' + minsText(r.age)) + ' · ' + roundPassed(r) + ' de ' + ROUND_TESTS.length;
/** El código canónico, si la búsqueda llevó a otro. @param {any} t @param {any} x */
const canonText = (t, x) => x.canon && x.canon != String(t.args.p_code).padStart(14, '0') ? x.canon : '';
/** Lo que dio una prueba, en una línea (para el informe). @param {any} t @param {any} x */
export const roundResText = (t, x) => verdictText(x) + ' · HTTP ' + (x.http || '—') + ' · ' + x.ms + ' ms · ' + countText(x) + (x.status ? ' · estado ' + x.status + (x.food ? ', con ficha' : ', sin ficha') : '') + (canonText(t, x) ? ' · código canónico ' + canonText(t, x) : '') + (x.err ? ' · ' + x.err : '');
/** Los tiempos de una prueba en las rondas guardadas que llegaron a Supabase, en frío y en caliente. @param {number} i */
export const roundTimes = i => {
  /** @type {number[]} */
  const cold = [];
  /** @type {number[]} */
  const warm = [];
  for (const r of rounds.list) {
    const x = r.res[i];
    if (x && x.http)
      (r.cold ? cold : warm).push(x.ms);
  }
  return { cold, warm };
};
/** La mediana y, entre paréntesis, de cuántas rondas. @param {number[]} a */
export const medianText = a => a.length ? median(a) + ' ms (' + a.length + ')' : '—';
/** Lo que pide la validación, con lo último que lo dice (y su ronda) o «sin hacer». @returns {string[][]} */
export const roundChecks = () => {
  /** @param {(r: any) => boolean} f */
  const lastOf = f => {
    for (let k = rounds.list.length - 1; k >= 0; k--)
      if (f(rounds.list[k]))
        return rounds.list[k];
    return null;
  };
  /** @param {any} r */
  const score = r => roundPassed(r) + ' de ' + ROUND_TESTS.length + ' (ronda ' + r.n + ')';
  const ad = lastOf(r => r.acct == 'admin');
  const no = lastOf(r => r.acct != 'admin');
  const last = rounds.list[rounds.list.length - 1];
  const x = last && last.res[ROUND_TESTS.length - 1];
  const rn = lastOf(r => !!r.renew);
  const ns = lastOf(r => !!r.newSes);
  const cold = rounds.list.filter(r => r.cold).length;
  return [
    ['Cuenta de admin', ad ? score(ad) : 'sin hacer'],
    ['Cuenta normal', no ? score(no) : 'sin hacer'],
    ['Sin sesión (prueba 7)', !x ? 'sin hacer' : (x.ok ? 'acceso denegado' : verdictText(x)) + ', HTTP ' + (x.http || '—') + ' (ronda ' + last.n + ')'],
    ['Renovación del token', !rn ? 'sin hacer' : (rn.renew != 'forzada' ? 'la hizo la app, token nuevo' : rn.fresh ? 'a petición, token nuevo' : 'a petición, y Firebase dio el mismo token') + '; ' + score(rn)],
    ['Cerrar y volver a iniciar sesión', ns ? 'sesión nueva, ' + acctText(ns) + '; ' + score(ns) : 'sin hacer'],
    ['En frío y en caliente', rounds.list.length ? cold + (cold == 1 ? ' ronda' : ' rondas') + ' en frío y ' + (rounds.list.length - cold) + ' en caliente' : 'sin hacer']
  ];
};
/** Lo que se lee del token de la sesión: si es de este proyecto, el proveedor, el claim role (con su aviso si no es de
    Supabase) y sus horas. */
export const tokenView = () => {
  const c = account ? tokenClaims(account.it) : null;
  if (!c)
    return '';
  const yes = (/** @type {boolean} */ v) => v ? 'sí' : 'no';
  const left = c.exp ? Math.floor((c.exp - Date.now() / 1e3) / 60) : null;
  return html`
    <div class="supa-kv"><span>Token de este proyecto (emisor · audiencia)</span><b>${yes(c.iss)} · ${yes(c.aud)}</b></div>
    <div class="supa-kv"><span>Proveedor de la sesión</span><b>${c.provider || '—'}</b></div>
    <div class="supa-kv"><span>Claim role</span><b>${c.role || 'sin claim (Supabase usa anon)'}</b></div>
    <div class="supa-kv"><span>Sesión iniciada</span><b>${c.auth ? 'hace ' + minsText(minsSince(c.auth)) : '—'}</b></div>
    <div class="supa-kv">
      <span>Token</span>
      <b>
        ${c.iat ? 'de hace ' + minsText(minsSince(c.iat)) : '—'}
        ${left == null ? '' : left > 0 ? ' · caduca en ' + minsText(left) : ' · caducado: se renueva al usarlo'}
      </b>
    </div>
    ${c.role && c.role != 'anon' && c.role != 'authenticated' ? html`
      <p class="supa-warn">
        Supabase usa el claim role del token como rol de Postgres: «${c.role}». Ese rol tiene que existir en Supabase con permiso para estas funciones; si no, rechaza las llamadas. Las cuentas que no son de admin no llevan ese claim y entran como anon.
      </p>` : ''}`;
};
/** La tarjeta de una prueba: qué tiene que dar y lo que ha dado en la ronda en marcha o en la última. @param {any} t @param {number} i */
export const roundTestView = (t, i) => {
  const last = rounds.list[rounds.list.length - 1];
  const r = diag.round ? diag.round.res[i] : last && last.res[i];
  const tag = diag.round && diag.round.at == i ? ['Probando…', ''] : !r ? ['', ''] : r.ok ? ['Pasa', 'ok'] : r.ok === false ? ['Falla', 'bad'] : ['Sin decidir', 'mid'];
  return html`
    <div class="card supa-test" data-supa="${raw(i + 1)}">
      <div class="supa-top">
        <b>${raw(i + 1)}. ${roundTestName(t)}</b>
        ${tag[0] ? html`<span class="supa-tag ${tag[1]}">${tag[0]}</span>` : ''}
      </div>
      <small class="muted">Tiene que dar ${ROUND_WANT[t.want]}</small>
      ${r ? html`
        <div class="supa-line">HTTP ${r.http || '—'} · ${raw(r.ms)} ms · ${countText(r)}</div>
        ${r.status ? html`
          <div class="supa-line">
            Estado ${r.status} · ${r.food ? 'con ficha nutricional' : 'sin ficha nutricional'}
            ${canonText(t, r) ? html` · código canónico ${canonText(t, r)}` : ''}
          </div>` : ''}
        ${r.err ? html`<div class="supa-err">${r.err}</div>` : ''}` : ''}
    </div>`;
};
/** Una fila de la tabla de tiempos: la prueba y sus medianas en frío y en caliente. @param {any} t @param {number} i */
const roundTimeRow = (t, i) => {
  const tm = roundTimes(i);
  return html`<tr data-supa-t="${raw(i + 1)}"><td>${raw(i + 1)}</td><td>${medianText(tm.cold)}</td><td>${medianText(tm.warm)}</td></tr>`;
};
/** Lo que se ha guardado: las comprobaciones, los tiempos, las rondas y el informe. */
export const roundResultsView = () => html`
  <h2 class="supa-h">Comprobaciones</h2>
  <div class="card supa-box" id="supa-checks">
    ${roundChecks().map(c => html`<div class="supa-kv"><span>${c[0]}</span><b>${c[1]}</b></div>`)}
  </div>
  <h2 class="supa-h">Tiempos</h2>
  <div class="card supa-box" id="supa-times">
    <table class="supa-times">
      <thead><tr><th>Prueba</th><th>En frío</th><th>En caliente</th></tr></thead>
      <tbody>${ROUND_TESTS.map(roundTimeRow)}</tbody>
    </table>
    <small class="muted">
      La mediana y, entre paréntesis, de cuántas rondas. En frío: la primera ronda de la página o la que llega tras más de 5 min sin llamadas; en caliente, las demás.
    </small>
  </div>
  <h2 class="supa-h">Rondas</h2>
  <div class="card supa-box" id="supa-rounds">
    ${rounds.list.map(r => html`<div class="supa-line" data-round="${raw(r.n)}">${roundText(r)}</div>`)}
  </div>`;
/** Una ronda: el token (uno nuevo, si force), las siete pruebas, y se guarda. Devuelve si se pudo hacer.
    @param {boolean} force @param {number} k @param {number} of */
const runRound = async (force, k, of) => {
  const prev = rounds.list[rounds.list.length - 1];
  const n = (prev ? prev.n : 0) + 1;
  diag.round = { at: 0, res: [], n, k, of };
  diag.err = '';
  diag.repaint();
  /* el token de antes de renovarlo (solo en memoria, para ver si Firebase ha dado otro) */
  let old = force ? await diagToken() : '';
  let tok = force && !old ? '' : await diagToken(force);
  if (!tok) {
    diag.round = null;
    diag.repaint();
    return false;
  }
  const c = tokenClaims(tok);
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
    age: c && c.iat ? minsSince(c.iat) : null,
    ses: prev ? prev.ses + (newSes ? 1 : 0) : 1,
    newSes,
    cold: !pageRounds || now - roundEnd > COLD_AFTER,
    idle: pageRounds ? now - roundEnd : null,
    renew: force ? 'forzada' : prev && !newSes && c && c.iat > prev.iat ? 'automática' : '',
    fresh: force && tok !== old,
    res: diag.round.res
  };
  old = '';
  for (let i = 0; i < ROUND_TESTS.length; i++) {
    diag.round.at = i;
    diag.repaint();
    diag.round.res[i] = await roundCall(ROUND_TESTS[i], tok);
  }
  tok = '';
  pageRounds++;
  roundEnd = Date.now();
  rounds.add(r);
  diag.round = null;
  diag.repaint();
  return true;
};
A.supaRun = async () => {
  if (signedIn() && !diagBusy())
    await runRound(false, 1, 1);
};
A.supaMeasure = async () => {
  if (!signedIn() || diagBusy())
    return;
  for (let k = 1; k <= WARM_ROUNDS; k++)
    if (!await runRound(false, k, WARM_ROUNDS))
      break;
};
A.supaRenew = async () => {
  if (signedIn() && !diagBusy())
    await runRound(true, 1, 1);
};
