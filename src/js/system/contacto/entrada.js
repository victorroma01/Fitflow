/* ═══ system/contacto/entrada ═══
   Versión de pruebas (pedido el 30-12-2026): la página que se abre al tocar «Chat» en Perfil, antes de la conversación (./charla). Lo cuenta su
   README.md.
   - Con un chat ya empezado, su fila, como en la lista de la administración: lo último que se dijo, cuándo y si está sin leer. Al tocarla, se entra.
   - Sin ninguno, el botón blanco «Iniciar Chat».
   Cuál de las dos toca se sabe casi siempre de antes (./index lo mira tras sincronizar), y la página entra ya pintada; si no, se pregunta. A la vista
   y con un chat empezado, se mira cada poco si hay algo nuevo.
   Define: ENTRY_EVERY, entryErr, entryDrawn, entryTimer, supportPic, startView, chatRow, entryView, entryPaint, entryLoad, entryWatch  · acciones/registros: 3
*/
import { $ } from '../../core/util.js';
import { logError } from '../../core/errors.js';
import { html } from '../../core/html.js';
import { A } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { fullPage, pgHead } from '../../core/ui.js';
import { MEDIA } from '../../data/media.js';
import { account } from '../../cloud/session.js';
import { openTalk, SLIDE, talkNews } from './charla.js';
import { talkCard } from './filas.js';
import { known, outbox, peekTalk, readTalk } from './mensajes.js';
/* cada cuánto se mira si hay algo nuevo (ms) */
const ENTRY_EVERY = 1e4;
/* 1 si no se ha podido saber si hay un chat */
let entryErr = 0;
/* lo que hay pintado */
let entryDrawn = '';
/** @type {any} */
let entryTimer = 0;
/** Con quién se habla: el avatar del soporte técnico, del propietario (31-12-2026). Es src/assets/support-avatar.webp, que build.py mete en el código. */
const supportPic = () => html`<img class="chat-pic" src="${ /** @type {any} */(MEDIA).support}" alt="" width="46" height="46">`;
/** Sin chat, el botón para empezarlo. También si no se ha podido saber: lo que se escriba sale al volver la red, y si había uno, se añade a él. */
const startView = () => html`
  <div class="chat-start">
    ${supportPic()}
    <b>Habla con el equipo de soporte de StrataFit</b>
    <p>
      ${entryErr ? 'Ahora no se puede ver si ya tienes un chat. Puedes escribir igual: el mensaje saldrá al volver la red.' : 'Escríbenos y te contestamos aquí.'}
    </p>
    <button class="chat-go" data-a="chatEnter">Iniciar Chat</button>
    ${entryErr ? html`<button class="chat-retry" data-a="chatRetry">Reintentar</button>` : ''}
  </div>`;
/** La fila del chat: lo último, aunque aún no haya salido del móvil. @param {Talk | null | undefined} d @param {{ t: string, at: number }[]} wait */
const chatRow = (d, wait) => talkCard({
  act: 'chatEnter', name: 'Soporte técnico', who: 'u', pic: supportPic(),
  last: wait.length ? { w: 'u', ...wait[wait.length - 1] } : d && d.m[d.m.length - 1],
  pill: d && d.p == 'u' ? ['Nuevo', 'wait'] : wait.length ? ['Sin enviar', 'seen'] : null
});
const entryView = () => {
  const d = account ? known[account.uid] : null;
  const wait = outbox();
  if (d || wait.length)
    return chatRow(d, wait);
  return d === undefined && !entryErr ? html`<p class="talk-note late">Cargando…</p>` : startView();
};
/** Pinta la página, si está abierta y algo ha cambiado. Si el foco estaba en lo que se cambia, pasa a lo nuevo. */
const entryPaint = () => {
  const e = $('#chat');
  const h = String(entryView());
  if (!e || h == entryDrawn)
    return;
  const had = e.contains(document.activeElement);
  entryDrawn = e.innerHTML = h;
  const to = had && e.querySelector('button');
  if (to)
    to.focus({ preventScroll: true });
};
/** Pregunta si hay un chat y, si ha cambiado, lo lee: entero, que es también una sola lectura, y así al entrar ya está. */
const entryLoad = async () => {
  if (!account)
    return;
  const uid = account.uid;
  const had = known[uid];
  try {
    const now = had && await peekTalk(uid);
    const d = now && now.ut == had.ut ? had : await readTalk(uid);
    /* si entretanto se ha entrado, la conversación lo tiene más al día */
    if (known[uid] === had && $('#chat')) {
      known[uid] = d;
      const news = d && d.p == 'u' ? 1 : 0;
      if (news != talkNews.mine) {
        talkNews.mine = news;
        /* lo dice también Perfil, debajo */
        setTimeout(R, SLIDE);
      }
    }
    entryErr = 0;
  }
  catch (e) {
    entryErr = 1;
    if (e.code != 'NETWORK')
      logError('chat: ver si ya hay uno', e);
  }
  entryPaint();
};
const entryWatch = () => {
  clearTimeout(entryTimer);
  entryTimer = setTimeout(async () => {
    if (!$('#chat'))
      return;
    /* sin chat no hay nada que esperar: solo lo empieza el usuario */
    if (document.visibilityState == 'visible' && account && known[account.uid])
      await entryLoad();
    entryWatch();
  }, ENTRY_EVERY);
};
/* — manejadores (registros A / C / U) — */
A.openChat = () => {
  if (!account)
    return;
  entryErr = 0;
  entryDrawn = String(entryView());
  fullPage(html`${pgHead('Chat')}<div id="chat">${entryView()}</div>`);
  entryLoad();
  entryWatch();
};
A.chatEnter = () => {
  if (account)
    openTalk({ uid: account.uid, who: 'u', title: 'Chat', back: 'openChat' });
};
A.chatRetry = () => {
  entryErr = 0;
  entryPaint();
  entryLoad();
};
window.addEventListener('online', () => {
  if ($('#chat'))
    A.chatRetry();
});
