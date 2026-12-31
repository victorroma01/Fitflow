/* ═══ system/contacto/filas ═══
   Versión de pruebas: lo que se ve en una conversación del chat, fila a fila y en HTML: el saludo, los días, los mensajes y por dónde va el último. No
   toca la pantalla: ./charla compara las filas con las que hay y pinta solo las que cambian. También, la conversación en una lista (talkCard): la de la
   administración (./administracion) y la página que ve el usuario antes de entrar (./entrada).
   Define: TALK_LAST, GROUP, HOUR, asIs, asWritten, when, talkCard, dayName, waitIcon, LINK, bubbleText, bubble, statusLine, talkRows
*/
import { dayKey, fmtDate, fmtDateShort, X } from '../../core/util.js';
import { html, raw } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { lineIcon } from '../../profile/perfil/index.js';
/** Cuántos mensajes salen de entrada; los anteriores, con un botón. Así una conversación larga se abre y se cierra igual de deprisa que una corta. */
export const TALK_LAST = 40;
/* dos mensajes seguidos de la misma parte van juntos si entre ellos pasa menos de esto */
const GROUP = 3e5;
/** Cómo se escribe la hora de un mensaje. */
const HOUR = { hour: '2-digit', minute: '2-digit' };
/** Un texto que ya es HTML seguro, tal cual. Es de la clase de lo que devuelve html`…`, y por eso la plantilla no lo toca; `raw` lo traduciría si
    fuera, letra por letra, una frase del diccionario. @param {string} h @returns {string} */
export const asIs = h => new /** @type {any} */ (raw('')).constructor(h);
/** Lo que ha escrito una persona: escapado y sin traducir. @param {any} v @returns {string} */
export const asWritten = v => asIs(X(v));
/** Cuándo fue: la hora, si es de hoy, o el día. @param {number} at */
const when = at => {
  const k = dayKey(new Date(at));
  return k == dayKey(new Date()) ? fmtDate(new Date(at), HOUR) : fmtDateShort(k);
};
/** Una conversación, en una lista: con quién es, lo último que se dijo, cuándo y cómo está. `act` y `v`: su acción y de qué cuenta es; `who`: quién la
    mira ('u' o 'a'); `pill`: su etiqueta, [texto, clase]; `pic`: lo que lleva delante.
    @param {{ act: string, v?: string, who: string, name: any, last?: TalkMessage | null, pill?: string[] | null, pic?: any }} o */
export const talkCard = ({ act, v, who, name, last, pill, pic }) => html`
  <button class="card talk-row" data-a="${act}"${v ? html` data-v="${v}"` : ''}>
    ${pic || ''}
    <span class="talk-about">
      <span class="row"><b>${name}</b><small>${last ? when(last.at) : ''}</small></span>
      <span class="row">
        <span class="talk-last">${last && last.w == who ? 'Tú: ' : ''}${last ? asWritten(last.t) : ''}</span>
        ${pill ? html`<span class="status-pill ${pill[1]}">${pill[0]}</span>` : ''}
      </span>
    </span>
  </button>`;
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
/* una dirección web, sin el punto o la coma que la sigue */
const LINK = /https:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]]/g;
/** El texto de un mensaje. Al usuario, las direcciones web que le manda la administración le salen como enlaces. Lo que escribe un usuario, no: a quien
    administra, cualquiera podría mandarle una. @param {TalkState} t @param {TalkMessage} x */
const bubbleText = (t, x) => {
  if (t.who == 'a' || x.w == 'u')
    return asWritten(x.t);
  let i = 0;
  const parts = [...x.t.matchAll(LINK)].map(m => {
    const before = x.t.slice(i, m.index);
    i = m.index + m[0].length;
    return html`${asWritten(before)}<a href="${m[0]}" target="_blank" rel="noopener">${asWritten(m[0])}</a>`;
  });
  return html`${parts}${asWritten(x.t.slice(i))}`;
};
/** Un mensaje. `end`: el último de los que van juntos. @param {TalkState} t @param {TalkMessage} x @param {boolean} end @param {boolean} sent */
const bubble = (t, x, end, sent) => {
  const own = x.w == t.who;
  return html`
    <div class="talk-msg${own ? ' own' : ''}${end ? ' end' : ''}">
      <span class="visually-hidden">${own ? 'Tú:' : t.who == 'a' ? asWritten(t.title + ':') : 'Soporte técnico:'}</span>
      <span class="talk-text">${bubbleText(t, x)}</span>
      <time>${sent ? '' : waitIcon}${fmtDate(new Date(x.at), HOUR)}</time>
    </div>`;
};
/** Debajo del último, si es de quien mira: por dónde va. @param {TalkState} t @param {boolean} sent */
const statusLine = (t, sent) => {
  if (sent)
    return html`<p class="talk-status">${t.data && t.data.p && t.data.p != t.who ? 'Enviado' : 'Visto'}</p>`;
  if (t.busy || !t.err)
    return html`<p class="talk-status">Enviando…</p>`;
  return html`
    <p class="talk-status">
      <span>${t.err == 'NETWORK' ? 'Sin conexión: se enviará al volver la red.' : say `Aún no ha salido (${t.err}).`}</span>
      <button data-a="talkRetry">Reintentar</button>
    </p>`;
};
/** Las filas de la conversación `t`, de arriba abajo: el HTML de un elemento cada una. `L`: sus mensajes, [mensaje, si ya ha salido].
    @param {TalkState} t @param {[TalkMessage, boolean][]} L @returns {string[]} */
export const talkRows = (t, L) => {
  /** @type {string[]} */
  const rows = [];
  if (t.from)
    rows.push(html`<button class="talk-more" data-a="talkMore">Ver los mensajes anteriores</button>`);
  else if (t.who == 'u')
    rows.push(html`
      <div class="talk-msg end">
        ¡Hola! Cuéntanos tu duda, un problema o una idea. Te contestamos aquí, y en Perfil verás cuándo hay un mensaje nuevo.
      </div>
    `, html`<p class="talk-note">Solo lo leéis tú y la administración de la app. Nunca te pediremos la contraseña.</p>`);
  if (t.data === undefined)
    rows.push(t.st == 'err' ? html`
      <p class="talk-note"><span>No se han podido cargar los mensajes.</span><button data-a="talkRetry">Reintentar</button></p>
    ` : html`<p class="talk-note late">Cargando…</p>`);
  if (t.who == 'a' && t.data === null)
    rows.push(html`<p class="talk-note">El usuario ha borrado la conversación.</p>`);
  let day = '';
  L.slice(t.from).forEach(([x, sent], i, M) => {
    const k = dayKey(new Date(x.at));
    const next = M[i + 1] && M[i + 1][0];
    if (k != day)
      rows.push(html`<div class="talk-day">${dayName(x.at)}</div>`);
    day = k;
    rows.push(bubble(t, x, !next || next.w != x.w || next.at - x.at > GROUP || dayKey(new Date(next.at)) != k, sent));
  });
  const last = L[L.length - 1];
  if (last && last[0].w == t.who)
    rows.push(statusLine(t, last[1]));
  return rows.map(String);
};
