/* ═══ system/contacto/mensajes ═══
   Versión de pruebas: los mensajes del chat de Contacto, en la nube y en este móvil. Sin pantalla. Lo cuenta su README.md.
   Cada cuenta tiene una sola conversación con la administración, en un solo documento (chats/{uid}): abrirla es una lectura y cada mensaje, una
   escritura, tenga los que tenga. Las reglas (firestore.rules) solo dejan añadir mensajes de uno en uno, cada parte los suyos:
     { u: el usuario, como firma sus avisos; m: los mensajes, del más antiguo al más nuevo, { w: 'u' el usuario o 'a' la administración, t: texto,
       at: cuándo }; at: cuándo fue el último; p: quién tiene algo sin leer, 'u', 'a' o '' (nadie) }
   Lo que el usuario escribe sin conexión espera en el móvil (clave ffchat, con el uid de su cuenta) y se envía solo tras la siguiente
   sincronización. De la conversación no se guarda nada en el móvil: solo lo que falta por enviar.
   Define: TALK_TEXT, TALK_FULL, TALK_KEEP, OUTBOX_KEY, known, talkPath, talkFrom, readTalk, peekTalk, keepTalks, waitingTalks, allTalks, dropTalk, markTalkRead, STALE, addMessage, outbox, saveOutbox, queueMessage, flushing, flushOutbox
*/
import { Store } from '../../core/store.js';
import { logError } from '../../core/errors.js';
import { reportName } from '../../account/correo/auth.js';
import { account } from '../../cloud/session.js';
import { netError } from '../../cloud/net.js';
import { commitWrites, deleteDoc, getDoc, listDocs, queryDocs, setWrite } from '../../cloud/firestore.js';
/** Lo más largo que puede ser un mensaje. */
export const TALK_TEXT = 1000;
/* cuántos lleva una conversación (los dos topes, también en firestore.rules). Con ella llena, al llegar otro se van los más antiguos y quedan
   TALK_KEEP */
const TALK_FULL = 200;
const TALK_KEEP = 150;
const OUTBOX_KEY = 'ffchat';
/** Las conversaciones leídas en esta apertura de la app, por cuenta (null: no tiene), como están ahora. Así una que ya se ha visto sale al
    momento al volver a abrirla. @type {Record<string, Talk | null>} */
export const known = {};
/** @param {string} uid */
const talkPath = uid => 'chats/' + uid;
/** Un documento de la nube → la conversación, solo con lo que vale. `ut`: su versión, para escribir con condición.
    @param {RemoteDoc} d @returns {Talk} */
const talkFrom = d => ({
  u: String(d.data.u || ''),
  m: (Array.isArray(d.data.m) ? d.data.m : []).filter((/** @type {any} */ x) => x && (x.w == 'u' || x.w == 'a') && typeof x.t == 'string' && +x.at > 0),
  at: +d.data.at || 0,
  p: d.data.p == 'u' || d.data.p == 'a' ? d.data.p : '',
  ut: d.ut
});
/** La conversación de una cuenta, o null si no tiene. @param {string} uid */
export const readTalk = async (uid) => {
  const d = await getDoc(talkPath(uid));
  return d && talkFrom(d);
};
/** Solo su versión y quién tiene algo sin leer: { ut, p }, o null si no hay conversación. También es una lectura, pero no baja los mensajes.
    @param {string} uid */
export const peekTalk = async (uid) => {
  const d = await getDoc(talkPath(uid) + '?mask.fieldPaths=p');
  return d && { ut: d.ut, p: String(d.data.p || '') };
};
/* las guarda en known y da sus cuentas */
const keepTalks = (/** @type {any[]} */ docs) => docs.map(d => {
  known[d.id] = talkFrom(d);
  return /** @type {string} */ (d.id);
});
/** Para la administración: las conversaciones con algo que no ha leído (quedan en known). Da sus cuentas. */
export const waitingTalks = async () => keepTalks(await queryDocs('chats', 'p', 'a'));
/** Para la administración: todas. */
export const allTalks = async () => keepTalks(await listDocs('chats'));
/** Borra la conversación, para las dos partes. @param {string} uid */
export const dropTalk = uid => deleteDoc(talkPath(uid));
/** Anota que `who` ha leído lo que tenía sin leer y devuelve la versión nueva. Si justo entonces ha llegado otro mensaje, no lo anota y lanza un
    error: ese no lo ha visto. @param {string} uid @param {string} who @param {Talk} talk */
export const markTalkRead = async (uid, who, talk) => {
  if (talk.p != who)
    return talk.ut;
  const [ut] = await commitWrites([setWrite(talkPath(uid), { p: '' }, { updateTime: talk.ut }, ['p'])]);
  return ut;
};
/* lo que responde Firestore si la conversación ha cambiado desde que se leyó. También un permiso denegado: las reglas comparan los mensajes de
   antes con los que hay ahora */
const STALE = ['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND', 'ABORTED', 'PERMISSION_DENIED'];
/** Añade a la conversación de `uid` el mensaje `x`, de `who`, y la devuelve como queda. `talk`: la última que se conoce (null, si no hay
    ninguna); si entretanto ha cambiado, se vuelve a leer y se intenta otra vez. Un mensaje que ya llegó (la respuesta se perdió por el camino) no
    se repite. Si contesta la administración y el usuario ya la ha borrado, GONE.
    @param {string} uid @param {string} who @param {{ t: string, at: number }} x @param {Talk | null} [talk] @returns {Promise<Talk>} */
export const addMessage = async (uid, who, x, talk) => {
  let now = talk === undefined ? await readTalk(uid) : talk;
  for (let i = 0; i < 4; i++) {
    if (!now && who == 'a')
      throw netError('GONE');
    const old = now ? now.m : [];
    if (now && old.some(y => y.w == who && y.at == x.at && y.t == x.t))
      return now;
    const next = { u: now ? now.u : reportName(), m: old.slice(old.length >= TALK_FULL ? -TALK_KEEP : 0).concat({ w: who, t: x.t, at: x.at }), at: x.at, p: who == 'u' ? 'a' : 'u' };
    try {
      const [ut] = await commitWrites([setWrite(talkPath(uid), next, now ? { updateTime: now.ut } : { exists: false })]);
      return { ...next, ut };
    }
    catch (e) {
      if (!STALE.includes(e.code))
        throw e;
      const fresh = await readTalk(uid);
      /* no ha cambiado: el permiso está denegado de verdad */
      if (e.code == 'PERMISSION_DENIED' && (fresh ? fresh.ut : '') == (now ? now.ut : ''))
        throw e;
      now = fresh;
    }
  }
  throw netError('BUSY');
};
/** Lo que el usuario ha escrito y aún no ha salido: [{ t, at }]. Lo de otra cuenta no cuenta. @returns {{ t: string, at: number }[]} */
export const outbox = () => {
  try {
    const o = JSON.parse(Store.get(OUTBOX_KEY) || 'null');
    return o && account && o.uid === account.uid && Array.isArray(o.q) ? o.q.filter((/** @type {any} */ x) => x && typeof x.t == 'string' && x.t && +x.at > 0) : [];
  }
  catch (e) {
    logError('chat: leer lo pendiente de enviar', e);
    return [];
  }
};
/** Guarda lo pendiente; sin nada, quita la clave. Devuelve si se ha podido. @param {{ t: string, at: number }[]} q */
export const saveOutbox = q => {
  try {
    if (q.length && account)
      Store.set(OUTBOX_KEY, JSON.stringify({ uid: account.uid, q }), 1);
    else
      Store.del(OUTBOX_KEY, 1);
    return true;
  }
  catch (e) {
    logError('chat: guardar lo pendiente de enviar', e);
    return false;
  }
};
/** Apunta un mensaje para enviarlo. Devuelve si se ha podido (en el móvil puede no quedar sitio). @param {string} t */
export const queueMessage = t => {
  const q = outbox();
  /* la hora distingue también dos mensajes iguales: nunca se repite */
  return saveOutbox(q.concat({ t, at: Math.max(Date.now(), q.length ? q[q.length - 1].at + 1 : 0) }));
};
/* el envío en marcha: uno a la vez, que cada mensaje se añade a la conversación como la dejó el anterior */
/** @type {Promise<Talk | null> | null} */
let flushing = null;
/** Envía lo pendiente, en orden, y devuelve la conversación como queda (null si no había nada). Si algo no sale, lanza el error y sigue
    pendiente. `talk`: la última que se conoce; `sent(talk)`: tras cada uno. @param {Talk | null} [talk] @param {(t: Talk) => void} [sent] */
export const flushOutbox = (talk, sent) => {
  if (flushing)
    return flushing;
  const go = async () => {
    /** @type {Talk | null} */
    let last = null;
    for (let q = outbox(); q.length && account; q = outbox()) {
      const x = q[0];
      last = await addMessage(account.uid, 'u', x, last || talk);
      saveOutbox(outbox().filter(y => y.at != x.at));
      if (sent)
        sent(last);
    }
    return last;
  };
  flushing = go().finally(() => {
    flushing = null;
  });
  return flushing;
};
/* al abrir la app: lo que dejó escrito otra cuenta en este móvil no se guarda más */
if (Store.get(OUTBOX_KEY) && !outbox().length)
  saveOutbox([]);
