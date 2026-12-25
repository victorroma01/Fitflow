/* ═══ system/contacto/administracion ═══
   Versión de pruebas: Administración → Mensajes, solo para la cuenta con rol de admin (las reglas de Firestore lo vuelven a exigir). La lista de
   conversaciones del chat de Contacto, primero la del último mensaje, y cada una, en la misma página que ve el usuario (./charla), con los
   mensajes de la administración a la derecha.
   La lista entera se pide al abrirla (son tantas lecturas como conversaciones); después, al volver a ella y mientras está a la vista, solo las que
   tienen algo sin leer, que son pocas.
   Define: adminHooks, ALL_EVERY, WAITING_EVERY, box, boxTimer, painted, countLine, when, talkState, talkRow, talksPage, loadTalks, talksWatch  · acciones/registros: 2
*/
import { $, dayKey, fmtDate, fmtDateShort } from '../../core/util.js';
import { logError } from '../../core/errors.js';
import { html } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { A } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { fullPage, pgHead, sheet } from '../../core/ui.js';
import { waitingView } from '../../account/admin.js';
import { chatIcon, openTalk, talkNews } from './charla.js';
import { asWritten, HOUR } from './filas.js';
import { allTalks, known, waitingTalks } from './mensajes.js';
const adminHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* cada cuánto se piden, como mucho, la lista entera y las que tienen algo sin leer (ms) */
const ALL_EVERY = 6e5;
const WAITING_EVERY = 2e4;
/** La lista: las cuentas que tienen conversación (cada una, en known), cuándo se pidió entera (at) y cuándo se miró lo que hay sin leer (seen).
    @type {{ st: string, err: string, uids: string[], at: number, seen: number }} */
let box = { st: 'load', err: '', uids: [], at: 0, seen: 0 };
/** @type {any} */
let boxTimer = 0;
/* la lista como se pintó por última vez */
let painted = '';
const countLine = () => talkNews.admin ? say `${talkNews.admin} por leer` : tr('Ninguno por leer');
/** Cuándo fue el último mensaje: la hora, si es de hoy, o el día. @param {number} at */
const when = at => {
  const k = dayKey(new Date(at));
  return k == dayKey(new Date()) ? fmtDate(new Date(at), HOUR) : fmtDateShort(k);
};
/** Cómo está una conversación para la administración: [texto, clase de la etiqueta], o null si ya está contestada. @param {Talk} t */
const talkState = t => t.p == 'a' ? ['Nuevo', 'wait'] : t.m.length && t.m[t.m.length - 1].w == 'u' ? ['Por contestar', 'seen'] : null;
/** @param {string} uid */
const talkRow = uid => {
  const t = /** @type {Talk} */ (known[uid]);
  const last = t.m[t.m.length - 1];
  const st = talkState(t);
  return html`
    <button class="card talk-row" data-a="talkShow" data-v="${uid}">
      <span class="row"><b>${asWritten(t.u || '—')}</b><small>${t.at ? when(t.at) : ''}</small></span>
      <span class="row">
        <span class="talk-last">${last && last.w == 'a' ? 'Tú: ' : ''}${last ? asWritten(last.t) : ''}</span>
        ${st ? html`<span class="status-pill ${st[1]}">${st[0]}</span>` : ''}
      </span>
    </button>`;
};
const talksPage = () => {
  const L = box.uids.filter(u => known[u]).sort((a, b) => known[b].at - known[a].at);
  painted = String(html`
    ${pgHead('Mensajes', 'openAdmin')}
    <div id="talks"></div>
    ${waitingView(box, 'No se han podido cargar', 'openTalks') || (L.length ? L.map(talkRow) : html`<p class="muted m-14-2">Nadie ha escrito todavía.</p>`)}`);
  return painted;
};
/** Pide la lista (`all`, entera; si no, solo las que tienen algo sin leer) y pone al día lo que se vea: la lista, la entrada desde Administración y
    Perfil. @param {any} [all] */
const loadTalks = async (all) => {
  const had = talkNews.admin;
  box.seen = Date.now();
  try {
    const uids = await (all ? allTalks() : waitingTalks());
    if (all)
      box = { ...box, st: 'ok', err: '', uids, at: Date.now() };
    else
      box.uids = [...new Set(box.uids.concat(uids))];
    talkNews.admin = uids.filter(u => known[u].p == 'a').length;
  }
  catch (e) {
    if (e.code != 'NETWORK')
      logError('administración: mensajes', e);
    /* con la lista ya cargada, se queda la que hay */
    if (all && box.st != 'ok')
      box = { ...box, st: 'err', err: e.code || 'error' };
  }
  const was = painted;
  if ($('#talks') && talksPage() != was)
    sheet(painted);
  const n = $('#talkn');
  if (n)
    n.textContent = countLine();
  if (talkNews.admin != had)
    R();
};
/* con la lista a la vista, se mira de vez en cuando si ha llegado algo */
const talksWatch = () => {
  clearTimeout(boxTimer);
  boxTimer = setTimeout(async () => {
    if (!$('#talks'))
      return;
    if (document.visibilityState == 'visible')
      await loadTalks();
    talksWatch();
  }, WAITING_EVERY);
};
/** La entrada a Mensajes desde la página de Administración (account/admin la pide aquí). */
adminHooks.adminTalks = () => {
  if (Date.now() - box.seen > WAITING_EVERY)
    loadTalks();
  return html`
    <button class="card link-card" data-a="openTalks">
      ${chatIcon(30)}
      <span><b>Mensajes</b><br><small id="talkn">${countLine()}</small></span>
    </button>`;
};
/* — manejadores (registros A / C / U) — */
A.openTalks = () => {
  if (box.st == 'err')
    box.st = 'load';
  fullPage(talksPage());
  loadTalks(box.st != 'ok' || Date.now() - box.at > ALL_EVERY);
  talksWatch();
};
A.talkShow = (i, b) => {
  const t = known[b.dataset.v];
  if (t)
    openTalk({ uid: b.dataset.v, who: 'a', title: t.u || '—', back: 'openTalks' });
};
