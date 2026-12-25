/* ═══ system/contacto/charla ═══
   Versión de pruebas: la conversación del chat de Contacto, en pantalla. Es la misma para el usuario (./index) y para la administración
   (./administracion): cada uno ve los suyos a la derecha. Lo cuenta su README.md.
   - Mientras está abierta, la página no se pinta otra vez: solo cambian los mensajes (core/morph), y lo que se está escribiendo no se toca.
   - A la vista, pregunta si hay algo nuevo, cada vez más despacio si no pasa nada (CHECKS). Cada pregunta es una lectura que no baja los
     mensajes; si algo ha cambiado, se leen.
   - Con el teclado abierto, el título sigue arriba, y donde se escribe, justo encima de él (./teclado).
   Define: talkHooks, CHECKS, GROUP, talk, talkTimer, drafts, talkNews, HOUR, talkOpen, chatIcon, asWritten, dayName, waitIcon, bubble, statusLine, messages, talkList, talkPaint, talkRead, talkSet, talkLoad, talkWatch, talkFlush, talkGrow, sendIcon, talkPage, openTalk, talkBack  · acciones/registros: 5
*/
import { $, dayKey, fmtDate, fmtDateShort, X } from '../../core/util.js';
import { logError } from '../../core/errors.js';
import { html, raw } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { morph } from '../../core/morph.js';
import { A, U } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { toast } from '../../core/toast.js';
import { confirmDialog, fullPage } from '../../core/ui.js';
import { lineIcon } from '../../profile/perfil/index.js';
import { addMessage, dropTalk, flushOutbox, known, markTalkRead, outbox, peekTalk, queueMessage, readTalk, saveOutbox, TALK_TEXT } from './mensajes.js';
import { atEnd, talkFit, toEnd } from './teclado.js';
const talkHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* cada cuánto se pregunta si hay algo nuevo, según lo que lleva sin pasar nada: [hasta, cada] (ms) */
const CHECKS = [[6e4, 6e3], [3e5, 15e3], [Infinity, 45e3]];
/* dos mensajes seguidos de la misma parte van juntos si entre ellos pasa menos de esto */
const GROUP = 3e5;
/** La conversación abierta. uid: de qué cuenta; who: quién la mira, 'u' el usuario o 'a' la administración; title y back: su título y la acción
    de su «←»; data: los mensajes de la nube (null, si aún no hay conversación; undefined, sin leer todavía); st: 'load' | 'ok' | 'err'; busy: 1
    mientras se envía; err: por qué no ha salido lo último; out: lo que envía la administración; at: cuándo pasó algo por última vez; n: cambia
    con cada cambio de data; asking: se está preguntando.
    @typedef {{ uid: string, who: string, title: string, back: string, data: Talk | null | undefined, st: string, busy: number, err: string,
      out: { t: string, at: number }[], at: number, n: number, asking: number }} TalkState */
/** @type {TalkState | null} */
let talk = null;
/** @type {any} */
let talkTimer = 0;
/* lo que se dejó a medio escribir en cada una, hasta que se cierra la app */
/** @type {Record<string, string>} */
const drafts = {};
/** Lo que se sabe sin abrir el chat (./index lo pregunta): mine, 1 si el usuario tiene algo sin leer; admin, cuántas conversaciones tienen algo
    que la administración no ha leído. */
export const talkNews = { mine: 0, admin: 0 };
/** Cómo se escribe la hora de un mensaje. */
export const HOUR = { hour: '2-digit', minute: '2-digit' };
/** ¿Está abierta la conversación? */
export const talkOpen = () => !!talk && !!$('#talk');
/** El icono del chat: dos bocadillos. @param {number} [size] */
export const chatIcon = size => lineIcon(['M4.6 4h8.8A1.6 1.6 0 0 1 15 5.6v4.8a1.6 1.6 0 0 1-1.6 1.6H8.2L5 14.6V12h-.4A1.6 1.6 0 0 1 3 10.4V5.6A1.6 1.6 0 0 1 4.6 4z',
  'M18 9h1.4a1.6 1.6 0 0 1 1.6 1.6v4.8a1.6 1.6 0 0 1-1.6 1.6H19v2.6L15.8 17h-5.2A1.6 1.6 0 0 1 9 15.4V15'], size);
/** Lo que ha escrito una persona, tal cual: escapado, y sin traducir aunque sea, letra por letra, una frase del diccionario. Es de la clase de lo que
    devuelve html`…`, y por eso la plantilla no lo toca.
    @param {any} v
    @returns {string} */
export const asWritten = v => new /** @type {any} */ (raw('')).constructor(X(v));
/** El día de unos mensajes: Hoy, Ayer o la fecha. @param {number} at */
const dayName = at => {
  const k = dayKey(new Date(at));
  const now = new Date();
  if (k == dayKey(now))
    return 'Hoy';
  if (k == dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12)))
    return 'Ayer';
  return fmtDateShort(k, { weekday: 'long', day: 'numeric', month: 'long', ...(k.slice(0, 4) == dayKey(now).slice(0, 4) ? {} : { year: 'numeric' }) });
};
/* un reloj, junto a la hora de lo que aún no ha salido */
const waitIcon = lineIcon(['M12 3.4a8.6 8.6 0 1 0 0 17.2 8.6 8.6 0 0 0 0-17.2z', 'M12 7.4V12l3 2.2'], 12);
/** Un mensaje. `end`: el último de los que van juntos. @param {TalkMessage} x @param {boolean} end @param {boolean} sent */
const bubble = (x, end, sent) => {
  const own = x.w == talk.who;
  return html`
    <div class="talk-msg${own ? ' own' : ''}${end ? ' end' : ''}">
      <span class="visually-hidden">${own ? 'Tú:' : talk.who == 'a' ? asWritten(talk.title + ':') : 'StrataFit:'}</span>
      <span class="talk-text">${asWritten(x.t)}</span>
      <time>${sent ? '' : waitIcon}${fmtDate(new Date(x.at), HOUR)}</time>
    </div>`;
};
/** Debajo del último, si es mío: por dónde va. @param {boolean} sent */
const statusLine = sent => {
  if (sent)
    return html`<p class="talk-status">${talk.data && talk.data.p && talk.data.p != talk.who ? 'Enviado' : 'Visto'}</p>`;
  if (talk.busy || !talk.err)
    return html`<p class="talk-status">Enviando…</p>`;
  return html`
    <p class="talk-status">
      <span>${talk.err == 'NETWORK' ? 'Sin conexión: se enviará al volver la red.' : say `Aún no ha salido (${talk.err}).`}</span>
      <button data-a="talkRetry">Reintentar</button>
    </p>`;
};
/** Los mensajes, con los que faltan por salir al final: [mensaje, si ya ha salido]. @returns {[TalkMessage, boolean][]} */
const messages = () => {
  const t = /** @type {TalkState} */ (talk);
  const wait = t.who == 'u' ? outbox() : t.out;
  return [... /** @type {TalkMessage[]} */(t.data ? t.data.m : []).map(x => /** @type {[TalkMessage, boolean]} */ ([x, true])),
    ...wait.map(x => /** @type {[TalkMessage, boolean]} */ ([{ w: t.who, ...x }, false]))];
};
const talkList = () => {
  const t = /** @type {TalkState} */ (talk);
  const L = messages();
  let day = '';
  const rows = L.map(([x, sent], i) => {
    const k = dayKey(new Date(x.at));
    const next = L[i + 1] && L[i + 1][0];
    const end = !next || next.w != x.w || next.at - x.at > GROUP || dayKey(new Date(next.at)) != k;
    const head = k == day ? '' : html`<div class="talk-day">${dayName(x.at)}</div>`;
    day = k;
    return html`${head}${bubble(x, end, sent)}`;
  });
  const last = L[L.length - 1];
  return html`
    ${t.who == 'u' ? html`
      <div class="talk-msg end">
        ¡Hola! Cuéntanos tu duda, un problema o una idea. Te contestamos aquí, y en Perfil verás cuándo hay un mensaje nuevo.
      </div>
      <p class="talk-note">Solo lo leéis tú y la administración de la app. Nunca te pediremos la contraseña.</p>` : ''}
    ${t.data === undefined && t.st == 'load' ? html`<p class="talk-note late">Cargando…</p>` : ''}
    ${t.data === undefined && t.st == 'err' ? html`
      <p class="talk-note"><span>No se han podido cargar los mensajes.</span><button data-a="talkRetry">Reintentar</button></p>` : ''}
    ${t.who == 'a' && t.data === null ? html`<p class="talk-note">El usuario ha borrado la conversación.</p>` : ''}
    ${rows}
    ${last && last[0].w == t.who ? statusLine(last[1]) : ''}`;
};
/** Pinta los mensajes. `end`: baja hasta el último (si no, solo si ya se estaba abajo). @param {any} [end] */
const talkPaint = end => {
  if (!talkOpen())
    return;
  const down = end || atEnd();
  morph($('#talk'), String(talkList()));
  $('.talk-drop').hidden = !messages().length;
  if (down)
    toEnd();
};
/** Si la otra parte ha escrito algo y la página está a la vista, queda leído. */
const talkRead = () => {
  const t = /** @type {TalkState} */ (talk);
  const d = t.data;
  if (!d || d.p != t.who || document.visibilityState != 'visible')
    return;
  if (t.who == 'u')
    talkNews.mine = 0;
  else
    talkNews.admin = Math.max(0, talkNews.admin - 1);
  R();
  markTalkRead(t.uid, t.who, d).then(ut => {
    if (t.data != d)
      return;
    d.p = '';
    d.ut = ut;
    t.n++;
  }, e => {
    /* ha llegado otro mensaje a la vez, o no hay red: se verá en la próxima pregunta */
    if (e.code != 'NETWORK' && e.code != 'FAILED_PRECONDITION')
      logError('chat: marcar como leído', e);
  });
};
/** La conversación, como está ahora en la nube. @param {Talk | null} d */
const talkSet = d => {
  const t = /** @type {TalkState} */ (talk);
  const had = t.data ? t.data.m.length : 0;
  t.data = known[t.uid] = d;
  t.st = 'ok';
  t.n++;
  if (d && d.m.length != had)
    t.at = Date.now();
  talkRead();
};
/** Pregunta si hay algo nuevo y, si lo hay, lo lee. `all`: lo lee sin preguntar antes. @param {any} [all] */
const talkLoad = async (all) => {
  const t = talk;
  if (!t || t.asking)
    return;
  t.asking = 1;
  const n = t.n;
  try {
    const now = t.data && !all ? await peekTalk(t.uid) : null;
    if (!now || now.ut != t.data.ut) {
      const d = await readTalk(t.uid);
      /* lo que se ha enviado o leído mientras tanto es más nuevo que esta respuesta */
      if (t == talk && t.n == n)
        talkSet(d);
    }
  }
  catch (e) {
    if (t.data === undefined)
      t.st = 'err';
    if (e.code != 'NETWORK')
      logError('chat: leer los mensajes', e);
  }
  t.asking = 0;
  if (t == talk)
    talkPaint();
};
/** Mientras la página está abierta y a la vista, pregunta cada cierto tiempo. Sin conversación no hace falta: solo la empieza el usuario. */
const talkWatch = () => {
  clearTimeout(talkTimer);
  const t = talk;
  if (!t)
    return;
  const idle = Date.now() - t.at;
  talkTimer = setTimeout(async () => {
    if (!talkOpen())
      return;
    if (document.visibilityState == 'visible' && t.data !== null)
      await talkLoad();
    if (t == talk)
      talkWatch();
  }, CHECKS.find(c => idle < c[0])[1]);
};
/** Envía lo que falta por salir. */
const talkFlush = async () => {
  const t = talk;
  if (!t || t.who == 'a' && t.busy)
    return;
  t.busy = 1;
  t.err = '';
  const put = (/** @type {Talk | null} */ d) => {
    if (d && t == talk && d != t.data) {
      talkSet(d);
      talkPaint(1);
    }
  };
  try {
    if (t.who == 'u')
      put(await flushOutbox(t.data, put));
    else {
      const d = await addMessage(t.uid, 'a', t.out[0], t.data);
      t.out = [];
      put(d);
    }
  }
  catch (e) {
    t.err = e.code || 'error';
    if (e.code != 'NETWORK')
      logError('chat: enviar', e);
    /* lo de la administración no se guarda: vuelve a donde se escribe */
    if (t.who == 'a') {
      const text = t.out[0].t;
      t.out = [];
      if (e.code == 'GONE' && t == talk)
        talkSet(null);
      drafts[t.uid] = [text, drafts[t.uid]].filter(Boolean).join('\n');
      const f = $('#tkt');
      if (t == talk && f)
        f.value = drafts[t.uid];
      toast(e.code == 'GONE' ? 'El usuario ha borrado la conversación' : say `No se ha podido enviar (${t.err})`);
    }
  }
  t.busy = 0;
  if (t != talk)
    return;
  talkPaint();
  talkGrow();
  talkWatch();
};
/** El campo crece con lo que se escribe, hasta seis líneas, y el botón de enviar se enciende. */
const talkGrow = () => {
  const f = $('#tkt');
  if (!f)
    return;
  const down = atEnd();
  f.style.height = 'auto';
  f.style.height = Math.min(f.scrollHeight, 142) + 'px';
  $('#sh').style.setProperty('--tb', $('#tkb').offsetHeight + 'px');
  $('.talk-send').disabled = !f.value.trim();
  if (down)
    toEnd();
};
/* la flecha de enviar */
const sendIcon = lineIcon(['M12 19V5.6', 'M5.8 11.4L12 5.2l6.2 6.2']);
/** @param {TalkState} t */
const talkPage = t => html`
  <div class="row cr-top">
    <button data-a="${t.back}" aria-label="Volver" class="bd-0 bg-none fs-24 p-6-10">←</button>
    ${talkHooks.rowTitle ? talkHooks.rowTitle(asWritten(tr(t.title))) : ''}
    <button class="talk-drop" data-a="talkDropAsk" aria-label="Borrar la conversación" hidden>${icon('del', 21)}</button>
  </div>
  <h1 class="page-title">${asWritten(tr(t.title))}</h1>
  <div id="talk" class="talk" role="log" aria-label="Mensajes"></div>
  <div class="sticky-btn talk-bar" id="tkb">
    <textarea id="tkt" rows="1" maxlength="${TALK_TEXT}" placeholder="Escribe un mensaje" aria-label="Escribe un mensaje" data-u="talkText">
      ${drafts[t.uid] || ''}
    </textarea>
    <button class="primary talk-send" data-a="talkSend" aria-label="Enviar" disabled>${sendIcon}</button>
  </div>`;
/** Abre la conversación de la cuenta `uid`. @param {{ uid: string, who: string, title: string, back: string }} o */
export const openTalk = o => {
  talk = { ...o, data: known[o.uid], st: 'load', busy: 0, err: '', out: [], at: Date.now(), n: 0, asking: 0 };
  fullPage(talkPage(talk));
  talkFit(1);
  talkPaint(1);
  talkGrow();
  toEnd();
  if (talk.who == 'u' && outbox().length)
    talkFlush();
  talkLoad(1);
  talkWatch();
};
/* — manejadores (registros A / C / U) — */
U.talkText = v => {
  if (talk)
    drafts[talk.uid] = String(v);
  talkGrow();
};
A.talkSend = () => {
  const f = $('#tkt');
  const t = talk;
  const text = String(f ? f.value : '').trim().slice(0, TALK_TEXT);
  if (!t || !text || t.who == 'a' && t.busy)
    return;
  if (t.who == 'a')
    t.out = [{ t: text, at: Date.now() }];
  else if (!queueMessage(text)) {
    toast('No queda sitio en el móvil para guardar el mensaje');
    return;
  }
  f.value = '';
  drafts[t.uid] = '';
  t.at = Date.now();
  talkFlush();
  talkPaint(1);
  talkGrow();
};
A.talkRetry = () => {
  if (!talk)
    return;
  talk.at = Date.now();
  if (talk.who == 'u' && outbox().length)
    talkFlush();
  if (talk.data === undefined) {
    talk.st = 'load';
    talkLoad(1);
  }
  talkPaint();
};
A.talkDropAsk = () => confirmDialog('¿Borrar la conversación?', 'Se borra para las dos partes y no se puede recuperar.', 'talkDrop', 'Borrar');
A.talkDrop = async () => {
  const t = talk;
  if (!t)
    return;
  try {
    await dropTalk(t.uid);
  }
  catch (e) {
    toast(e.code == 'NETWORK' ? 'Sin conexión: la conversación no se ha borrado' : say `No se ha podido borrar (${e.code || 'error'})`);
    return;
  }
  if (t.who == 'u')
    saveOutbox([]);
  toast('Conversación borrada');
  known[t.uid] = null;
  if (t != talk || !talkOpen())
    return;
  t.err = '';
  if (t.who == 'a') {
    A[t.back]();
    return;
  }
  talkSet(null);
  talkPaint(1);
};
/* con un teclado de verdad, Intro envía y Mayús + Intro cambia de línea; en el del móvil, Intro cambia de línea */
document.addEventListener('keydown', e => {
  if (e.key == 'Enter' && !e.shiftKey && !e.isComposing && e.target instanceof Element && e.target.id == 'tkt' && matchMedia('(pointer:fine)').matches) {
    e.preventDefault();
    A.talkSend();
  }
});
/* al volver a la app, o a haber red, con la conversación abierta */
const talkBack = () => {
  if (document.visibilityState != 'visible' || !talkOpen())
    return;
  A.talkRetry();
  talkRead();
  talkLoad();
  talkWatch();
};
document.addEventListener('visibilitychange', talkBack);
window.addEventListener('online', talkBack);
