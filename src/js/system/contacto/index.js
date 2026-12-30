/* ═══ system/contacto ═══
   Versión de pruebas (pedido el 25-12-2026): «Contacto», en Perfil, entre Información y «Cerrar sesión», con dos formas de hablar con la
   administración de la app. Lo cuenta su README.md.
   - Chat: una conversación dentro de la app (./charla; en la nube, ./mensajes), a la que se entra desde su página (./entrada). La administración
     contesta desde Perfil → Administración → Mensajes (./administracion).
   - Correo electrónico: abre la app de correo del móvil con la dirección ya puesta; el botón de al lado la copia.
   Tras sincronizar se envía lo que quedó escrito sin conexión y, de vez en cuando, se mira si hay algo sin leer: se dice en un aviso breve, en
   Perfil y en el globo del icono (system/phone).
   Define: contactHooks, MAIL, NEWS_EVERY, mailIcon, copyIcon, askedAt, noTalk, sendPending, myNews, checkNews, chatNote, mailRow  · acciones/registros: 1
*/
import { html, raw } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { logError } from '../../core/errors.js';
import { A } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { toast } from '../../core/toast.js';
import { appBusy } from '../../core/ui.js';
import { afterSync } from '../../cloud/hooks.js';
import { account, isAdmin } from '../../cloud/session.js';
import { lineIcon, profileRow } from '../../profile/perfil/index.js';
import { copyText } from '../files.js';
import { chatIcon, talkNews, talkOpen } from './charla.js';
import { flushOutbox, known, outbox, peekTalk, readTalk, waitingTalks } from './mensajes.js';
import './administracion.js';
import './entrada.js';
import '../../i18n/en-contacto.js';
const contactHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** El correo de la app. */
const MAIL = 'stratafit.support@gmail.com';
/* cada cuánto se mira, como mucho, si hay algo sin leer: es una lectura en la nube */
const NEWS_EVERY = 6e5;
const mailIcon = lineIcon(['M5 5.4h14a2 2 0 0 1 2 2v9.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.4a2 2 0 0 1 2-2z', 'M3.7 7l7.1 5.5a2 2 0 0 0 2.4 0L20.3 7']);
const copyIcon = lineIcon(['M10 8.4h8.4A1.6 1.6 0 0 1 20 10v8.4a1.6 1.6 0 0 1-1.6 1.6H10a1.6 1.6 0 0 1-1.6-1.6V10A1.6 1.6 0 0 1 10 8.4z', 'M15.6 8.2V5.6A1.6 1.6 0 0 0 14 4H5.6A1.6 1.6 0 0 0 4 5.6V14a1.6 1.6 0 0 0 1.6 1.6h2.6']);
let askedAt = 0;
/* 1 si esta cuenta no tiene ninguna conversación: no puede llegarle nada hasta que escriba (solo la empieza ella) */
let noTalk = 0;
/** Envía lo que quedó escrito sin conexión. Con el chat abierto lo hace él. */
const sendPending = async () => {
  if (!account || !outbox().length || talkOpen())
    return;
  try {
    await flushOutbox();
    noTalk = 0;
    R();
  }
  catch (e) {
    if (e.code != 'NETWORK')
      logError('chat: enviar lo pendiente', e);
  }
};
/** ¿Tiene la cuenta algo sin leer? 1 o 0. La primera vez se lee la conversación entera, que es también una lectura: así, al abrir el chat, ya está. Después,
    solo si ha cambiado. @param {string} uid */
const myNews = async (uid) => {
  const had = known[uid];
  const now = had && await peekTalk(uid);
  const d = now && now.ut == had.ut ? had : await readTalk(uid);
  /* con el chat abierto entretanto, él la tiene más al día */
  if (!talkOpen())
    known[uid] = d;
  noTalk = d ? 0 : 1;
  return d && d.p == 'u' ? 1 : 0;
};
/** Mira si hay algo sin leer: para el usuario, en su conversación; para la administración, en cuántas. */
const checkNews = async () => {
  if (!account || talkOpen() || Date.now() - askedAt < NEWS_EVERY)
    return;
  askedAt = Date.now();
  const had = [talkNews.mine, talkNews.admin];
  try {
    if (isAdmin())
      talkNews.admin = (await waitingTalks()).length;
    if (!noTalk)
      talkNews.mine = await myNews(account.uid);
  }
  catch (e) {
    if (e.code != 'NETWORK')
      logError('chat: ver si hay mensajes nuevos', e);
    return;
  }
  if (had[0] == talkNews.mine && had[1] == talkNews.admin)
    return;
  R();
  /* con algo delante (un entreno, una página abierta) no se avisa: queda en Perfil */
  if (appBusy())
    return;
  if (talkNews.mine > had[0])
    toast('Tienes un mensaje nuevo: está en Perfil → Chat');
  else if (talkNews.admin > had[1])
    toast('Hay mensajes por leer: están en Perfil → Administración');
};
afterSync.push(sendPending, checkNews);
window.addEventListener('online', sendPending);
/** Lo que dice la fila del chat. */
const chatNote = () => talkNews.mine ? { note: 'Mensaje nuevo', news: true } : { note: outbox().length ? 'Sin enviar: saldrá al volver la red' : 'Escríbenos y te contestamos aquí' };
/** La fila del correo: un enlace, que abre la app de correo, y el botón que copia la dirección (se parte por la arroba si no cabe). */
const mailRow = () => html`
  <div class="contact-mail">
    <a class="setting-row" href="mailto:${MAIL}?subject=${encodeURIComponent(tr('Consulta sobre StrataFit'))}">
      <span class="setting-icon">${mailIcon}</span>
      <span class="setting-label pf-label">Correo electrónico<small>${raw(MAIL.replace('@', '<wbr>@'))}</small></span>
    </a>
    <button class="contact-copy" data-a="contactCopy" aria-label="Copiar la dirección de correo">${copyIcon}</button>
  </div>`;
/** Perfil → Contacto (profile/perfil lo pide aquí). */
contactHooks.contactCard = () => html`
  <div class="section-label">Contacto</div>
  <div class="card setting-group">${profileRow(chatIcon(), 'Chat', 'openChat', chatNote())}${mailRow()}</div>`;
/** Lo que dice la fila de Administración (profile/perfil), o ''. */
contactHooks.adminNote = () => [talkNews.admin ? say `${talkNews.admin}${talkNews.admin == 1 ? ' mensaje por leer' : ' mensajes por leer'}` : '', contactHooks.adminFoodsNote ? contactHooks.adminFoodsNote() : ''].filter(Boolean).join(' · ');
/** Lo que añade a la página «Eliminar cuenta» (account/privacy). */
contactHooks.eraseNote = () => html`
  <p class="m-0-0-10">También se borran tu conversación del chat de Contacto y tus correcciones de productos.</p>`;
/** Lo que suma al globo del icono, y cómo se cuenta en Ajustes → Sonido y avisos (system/phone). */
contactHooks.unreadTalks = () => talkNews.mine + talkNews.admin;
contactHooks.badgeNote = () => html`
  <small class="muted d-block m-n4-0-8">
    Al salir de la app, el icono enseña cuántas cosas tienes pendientes: el pesaje de hoy, las respuestas nuevas a tus fallos y sugerencias y los mensajes del chat sin leer. En iPhone, la primera vez pide permiso de avisos.
  </small>`;
/* — manejadores (registros A / C / U) — */
A.contactCopy = async () => {
  toast(await copyText(MAIL) ? 'Dirección copiada' : MAIL);
};
