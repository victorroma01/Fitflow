/* ═══ system/contacto/charla ═══
   Versión de pruebas: la conversación del chat de Contacto. Es la misma página para el usuario (./index) y para la administración (./administracion):
   cada uno ve los suyos a la derecha. Lo cuenta su README.md.
   - Se pinta de una vez al abrirla, ya en el último mensaje. Después solo cambian las filas que cambian (./filas), y lo que se está escribiendo no se
     toca.
   - Lo que cambia de sitio se ve ir, y el teclado del móvil no tapa nada (./sitio).
   - A la vista, pregunta si hay algo nuevo, cada vez más despacio si no pasa nada (CHECKS). Cada pregunta es una lectura que no baja los
     mensajes; si algo ha cambiado, se leen.
   Define: talkHooks, CHECKS, SLIDE, talk, talkTimer, drawn, drafts, talkNews, talkOpen, chatIcon, messages, newSeen, talkPaint, talkRead, talkSet, talkLoad, talkWatch, talkFlush, talkTyped, sendIcon, downIcon, talkPage, openTalk, talkBack  · acciones/registros: 7
*/
import { $ } from '../../core/util.js';
import { logError } from '../../core/errors.js';
import { html } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { deviceOS } from '../../core/platform.js';
import { A, U } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { toast } from '../../core/toast.js';
import { confirmDialog, fullPage } from '../../core/ui.js';
import { lineIcon } from '../../profile/perfil/index.js';
import { asIs, asWritten, TALK_LAST, talkRows } from './filas.js';
import { addMessage, dropTalk, flushOutbox, known, markTalkRead, outbox, peekTalk, queueMessage, readTalk, saveOutbox, TALK_TEXT } from './mensajes.js';
import { atEnd, talkEnter, talkGrow, talkMove, talkStart, toEnd } from './sitio.js';
const talkHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* cada cuánto se pregunta si hay algo nuevo, según lo que lleva sin pasar nada: [hasta, cada] (ms) */
const CHECKS = [[6e4, 6e3], [3e5, 15e3], [Infinity, 45e3]];
/* lo que tarda la página en entrar (core/pantallas). Lo que no corre prisa espera a que esté quieta */
const SLIDE = 420;
/** La conversación abierta. @type {TalkState | null} */
let talk = null;
/** @type {any} */
let talkTimer = 0;
/** Las filas que hay pintadas (./filas). @type {string[]} */
let drawn = [];
/* lo que se dejó a medio escribir en cada una, hasta que se cierra la app */
/** @type {Record<string, string>} */
const drafts = {};
/** Lo que se sabe sin abrir el chat (./index lo pregunta): mine, 1 si el usuario tiene algo sin leer; admin, cuántas conversaciones tienen algo
    que la administración no ha leído. */
export const talkNews = { mine: 0, admin: 0 };
/** ¿Está abierta la conversación? */
export const talkOpen = () => !!talk && !!$('#talk');
/** El icono del chat: dos bocadillos. @param {number} [size] */
export const chatIcon = size => lineIcon(['M4.6 4h8.8A1.6 1.6 0 0 1 15 5.6v4.8a1.6 1.6 0 0 1-1.6 1.6H8.2L5 14.6V12h-.4A1.6 1.6 0 0 1 3 10.4V5.6A1.6 1.6 0 0 1 4.6 4z',
  'M18 9h1.4a1.6 1.6 0 0 1 1.6 1.6v4.8a1.6 1.6 0 0 1-1.6 1.6H19v2.6L15.8 17h-5.2A1.6 1.6 0 0 1 9 15.4V15'], size);
/** Los mensajes, con los que faltan por salir al final: [mensaje, si ya ha salido]. @returns {[TalkMessage, boolean][]} */
const messages = () => {
  const t = /** @type {TalkState} */ (talk);
  const wait = t.who == 'u' ? outbox() : t.out;
  return [... /** @type {TalkMessage[]} */(t.data ? t.data.m : []).map(x => /** @type {[TalkMessage, boolean]} */ ([x, true])),
    ...wait.map(x => /** @type {[TalkMessage, boolean]} */ ([{ w: t.who, ...x }, false]))];
};
/* el aviso «Mensaje nuevo» se quita al llegar abajo */
const newSeen = () => {
  if (!atEnd())
    return;
  $('#tkn').hidden = true;
  $('#talk').parentElement.removeEventListener('scroll', newSeen);
};
/** Pinta lo que ha cambiado: las filas, desde la primera distinta. Los mensajes nuevos se ven entrar; si se está leyendo lo de antes, la página no se
    mueve y sale el aviso «Mensaje nuevo». `end`: acaba en el último; `also`: algo que cambia a la vez. @param {any} [end] @param {(() => void) | null} [also] */
const talkPaint = (end, also) => {
  if (!talkOpen())
    return;
  const t = /** @type {TalkState} */ (talk);
  const L = messages();
  const rows = talkRows(t, L);
  let i = 0;
  while (i < drawn.length && rows[i] === drawn[i])
    i++;
  if (i == drawn.length && i == rows.length && !also)
    return;
  const list = $('#talk');
  const first = t.shown == null;
  const fresh = first ? 0 : L.length - /** @type {number} */ (t.shown);
  t.shown = t.data === undefined ? null : L.length;
  drawn = rows;
  const down = talkMove(() => {
    while (list.children.length > i)
      list.lastElementChild.remove();
    list.insertAdjacentHTML('beforeend', rows.slice(i).join(''));
    if (also)
      also();
  }, end, first);
  $('.talk-drop').hidden = !L.length;
  if (fresh <= 0)
    return;
  talkEnter([...list.querySelectorAll('.talk-msg')].slice(-fresh));
  if (!down && L[L.length - 1][0].w != t.who) {
    $('#tkn').hidden = false;
    list.parentElement.addEventListener('scroll', newSeen, { passive: true });
  }
};
/** Si la otra parte ha escrito algo y la página está a la vista, queda leído. */
const talkRead = () => {
  const t = /** @type {TalkState} */ (talk);
  const d = t.data;
  if (!d || d.p != t.who || document.visibilityState != 'visible')
    return;
  if (t.who == 'u' ? talkNews.mine : talkNews.admin) {
    if (t.who == 'u')
      talkNews.mine = 0;
    else
      talkNews.admin--;
    /* lo dice también la pestaña de debajo, que ya no se ve */
    setTimeout(R, SLIDE);
  }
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
  const n = d ? d.m.length : 0;
  t.data = known[t.uid] = d;
  t.st = 'ok';
  t.n++;
  if (n != had)
    t.at = Date.now();
  /* la primera vez, y al irse los más antiguos */
  if (!had || n < had)
    t.from = Math.max(0, n - TALK_LAST);
  talkRead();
};
/** Pregunta si hay algo nuevo y, si lo hay, lo lee. */
const talkLoad = async () => {
  const t = talk;
  if (!t || t.asking)
    return;
  t.asking = 1;
  const n = t.n;
  /** @type {Talk | null | undefined} */
  let d;
  try {
    const now = t.data ? await peekTalk(t.uid) : null;
    if (!now || now.ut != t.data.ut)
      d = await readTalk(t.uid);
  }
  catch (e) {
    if (t.data === undefined)
      t.st = 'err';
    if (e.code != 'NETWORK')
      logError('chat: leer los mensajes', e);
  }
  if (t.data === undefined)
    await new Promise(ok => setTimeout(ok, t.born + SLIDE - Date.now()));
  t.asking = 0;
  /* lo que se ha enviado o leído mientras tanto es más nuevo que esta respuesta */
  if (t == talk && t.n == n && d !== undefined)
    talkSet(d);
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
      talkPaint();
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
      if (t == talk && f) {
        f.value = drafts[t.uid];
        talkTyped();
      }
      toast(e.code == 'GONE' ? 'El usuario ha borrado la conversación' : say `No se ha podido enviar (${t.err})`);
    }
  }
  t.busy = 0;
  if (t != talk)
    return;
  talkPaint();
  talkWatch();
};
/** Tras cambiar lo que se está escribiendo: el botón de enviar se enciende o se apaga y el campo crece. `within`: dentro de otro cambio.
    @param {any} [within] */
const talkTyped = within => {
  $('.talk-send').disabled = !$('#tkt').value.trim();
  talkGrow(within);
};
/* la flecha de enviar y la de bajar hasta el mensaje nuevo */
const sendIcon = lineIcon(['M12 19V5.6', 'M5.8 11.4L12 5.2l6.2 6.2']);
const downIcon = lineIcon(['M12 5v13.4', 'M5.8 12.6l6.2 6.2 6.2-6.2'], 15);
/** @param {TalkState} t */
const talkPage = t => html`
  <div class="row cr-top talk-top">
    <button data-a="${t.back}" aria-label="Volver" class="bd-0 bg-none fs-24 p-6-10">←</button>
    ${talkHooks.rowTitle ? talkHooks.rowTitle(asWritten(tr(t.title))) : ''}
    <button class="talk-drop" data-a="talkDropAsk" aria-label="Borrar la conversación"${messages().length ? '' : ' hidden'}>
      ${icon('del', 21)}
    </button>
  </div>
  <h1 class="page-title">${asWritten(tr(t.title))}</h1>
  <div id="talk" class="talk" role="log" aria-label="Mensajes">${asIs(drawn.join(''))}</div>
  <i class="talk-hold"></i>
  <div class="sticky-btn talk-bar" id="tkb">
    <button class="talk-new" id="tkn" data-a="talkEnd" hidden><span>Mensaje nuevo</span>${downIcon}</button>
    <div class="talk-pill">
      <textarea id="tkt" rows="1" maxlength="${TALK_TEXT}" placeholder="Escribe un mensaje" aria-label="Escribe un mensaje"
          data-u="talkText">${drafts[t.uid] || ''}</textarea>
      <button class="primary talk-send" data-a="talkSend" aria-label="Enviar"${(drafts[t.uid] || '').trim() ? '' : ' disabled'}>
        ${sendIcon}
      </button>
    </div>
  </div>`;
/** Abre la conversación de la cuenta `uid`. @param {{ uid: string, who: string, title: string, back: string }} o */
export const openTalk = o => {
  const now = Date.now();
  const d = known[o.uid];
  talk = { ...o, data: d, st: d === undefined ? 'load' : 'ok', from: d ? Math.max(0, d.m.length - TALK_LAST) : 0, shown: null, busy: 0, err: '', out: [], born: now, at: now, n: 0, asking: 0 };
  const L = messages();
  if (d !== undefined)
    talk.shown = L.length;
  drawn = talkRows(talk, L);
  fullPage(talkPage(talk));
  talkStart();
  if (talk.who == 'u' && outbox().length)
    talkFlush();
  if (d)
    talkRead();
  talkLoad();
  talkWatch();
};
/* — manejadores (registros A / C / U) — */
U.talkText = v => {
  if (talk)
    drafts[talk.uid] = String(v);
  talkTyped();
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
  drafts[t.uid] = '';
  t.at = Date.now();
  talkFlush();
  talkPaint(1, () => {
    f.value = '';
    talkTyped(1);
  });
};
/* los mensajes anteriores salen por encima, y lo que se estaba viendo no se mueve */
A.talkMore = () => {
  const list = $('#talk');
  const end = list.getBoundingClientRect().bottom;
  /** @type {TalkState} */ (talk).from = 0;
  /** @type {TalkState} */ (talk).shown = null;
  talkPaint();
  list.parentElement.scrollTop += list.getBoundingClientRect().bottom - end;
};
A.talkEnd = () => toEnd(1);
A.talkRetry = () => {
  if (!talk)
    return;
  talk.at = Date.now();
  if (talk.who == 'u' && outbox().length)
    talkFlush();
  if (talk.data === undefined) {
    talk.st = 'load';
    talkLoad();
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
/* en un ordenador, Intro envía y Mayús + Intro cambia de línea; en un móvil, Intro cambia de línea. No basta con mirar el puntero: algún móvil dice que
   tiene uno fino sin tenerlo */
document.addEventListener('keydown', e => {
  if (e.key == 'Enter' && !e.shiftKey && !e.isComposing && e.target instanceof Element && e.target.id == 'tkt' && deviceOS() == 'otro' && matchMedia('(pointer:fine)').matches) {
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
