/* ═══ nutrition/verificar/propuestas ═══
   Versión de pruebas: las correcciones de productos que esperan a que la administración las verifique, en la nube. Sin pantalla. Lo cuenta su README.md.
   Cada una es un documento de foodReviews: { uid, u: quién, como firma sus avisos; c: el código (codeKey); n, b: nombre y marca; g: 'g' o 'ml'; l: lo que
   había (label.packLabel); p: lo que pone su etiqueta; k: 'c', una corrección, o 'r', la petición de revisar un producto ya verificado; at: cuándo;
   st: 'p' pendiente, 'v' verificada o 'n' no; rp, ra: lo que contesta la administración y cuándo }.
   Cada cuenta tiene diez huecos ({uid}-0 a {uid}-9) y no puede escribir en otro sitio (firestore.rules): no caben más propuestas suyas a la vez. Lo ya
   resuelto lo borra su app al verlo.
   En el móvil, la revisión de cada código va con lo corregido (v5/state: reviewOf): { s: 'q' por enviar (d: lo que se enviará; w: 1 si espera a que haya
   hueco), 'p' en revisión (i: su hueco) o 'n' no verificada (m: lo que dice la administración); k: 'c' o 'r' }.
   Define: REVIEWS, MAX_REVIEWS, CHECK_EVERY, fullAt, reviewsAt, slotOf, nextQueued, sending, sendOne, sendQueued, flushProposals, queueProposal, dropProposal, checkProposals, waitingProposals, settle, resolveAll, verifyProduct, refuseProposals
*/
import { logError } from '../../core/errors.js';
import { reportName } from '../../account/correo/auth.js';
import { commitWrites, deleteDoc, queryDocs, setWrite } from '../../cloud/firestore.js';
import { account } from '../../cloud/session.js';
import { fixesNow, reviewOf, setReview } from '../v5/state.js';
import { codeKey, refreshVerified, verifiedOf, verifyWrites } from './verificados.js';
/** @typedef {RemoteDoc & { id: string }} ReviewDoc */
const REVIEWS = 'foodReviews';
/* cuántas propuestas puede tener una cuenta a la vez (también en firestore.rules) */
const MAX_REVIEWS = 10;
/* cada cuánto se mira, como mucho, si se ha resuelto alguna, y si vuelve a haber hueco */
const CHECK_EVERY = 6e5;
let fullAt = 0;
let reviewsAt = 0;
/* el hueco de un documento: el número de detrás del guion */
const slotOf = (/** @type {ReviewDoc} */ d) => +String(d.id).split('-').pop();
/* un código que tiene algo por enviar y aún no se ha intentado en esta vuelta */
const nextQueued = (/** @type {Set<any>} */ tried) => Object.keys(fixesNow()).find(c => {
  const r = reviewOf(c);
  return r && r.s == 'q' && r.d && !tried.has(r);
});
/** @type {Promise<boolean> | null} */
let sending = null;
/* Envía la de `code` a su hueco: el que ya tenía ese producto o uno libre. `mine`: las que hay en la nube. Devuelve la escrita, o null si no hay hueco o
   no se admite */
const sendOne = async (/** @type {string} */ code, /** @type {ReviewDoc[]} */ mine) => {
  const { uid } = /** @type {Account} */ (account);
  const r = reviewOf(code);
  const same = mine.find(d => d.data.c == r.d.c);
  const free = same ? slotOf(same) : [...Array(MAX_REVIEWS).keys()].find(i => !mine.some(d => slotOf(d) == i && d.data.st == 'p'));
  if (free == null) {
    fullAt = Date.now();
    if (!r.w)
      setReview(code, { ...r, w: 1 });
    return null;
  }
  const doc = { id: `${uid}-${free}`, ut: '', data: { ...r.d, uid, u: reportName(), at: Date.now(), st: 'p' } };
  try {
    await commitWrites([setWrite(REVIEWS + '/' + doc.id, doc.data)]);
  }
  catch (e) {
    /* lo que la nube no admite no se vuelve a enviar: se quedaría delante de las demás para siempre */
    if (e.code != 'PERMISSION_DENIED' && e.code != 'INVALID_ARGUMENT')
      throw e;
    /* lo normal es que se haya verificado entretanto: mandan sus valores */
    await refreshVerified(1);
    if (!verifiedOf(code))
      logError('verificar: enviar una propuesta', e);
    if (reviewOf(code) === r)
      setReview(code, null);
    return null;
  }
  /* si entretanto la ha cambiado otra vez, esa queda por enviar */
  if (reviewOf(code) === r)
    setReview(code, { s: 'p', k: r.k, i: free });
  return doc;
};
const sendQueued = async () => {
  /** @type {Set<any>} */
  const tried = new Set();
  let code = nextQueued(tried);
  if (!account || !code || Date.now() - fullAt < CHECK_EVERY)
    return false;
  let mine = await queryDocs(REVIEWS, 'uid', account.uid);
  while (code) {
    tried.add(reviewOf(code));
    const sent = await sendOne(code, mine);
    if (sent)
      mine = mine.filter(d => d.id != sent.id).concat(sent);
    else
      tried.add(reviewOf(code));
    code = nextQueued(tried);
  }
  return true;
};
/** Envía las que falten, de una en una. Dice si había alguna que enviar. @returns {Promise<boolean>} */
export const flushProposals = () => sending || (sending = sendQueued().catch(e => {
  if (e.code != 'NETWORK')
    logError('verificar: enviar las propuestas', e);
  return false;
}).finally(() => {
  sending = null;
}));
/** Apunta una propuesta para enviarla: `d`, lo que lleva (c, n, b, g, l, p y k). @param {string} code @param {any} d */
export const queueProposal = (code, d) => {
  setReview(code, { s: 'q', k: d.k, d });
  return flushProposals();
};
/** Retira la de ese código, si la hay (el usuario vuelve a lo de la Librería). @param {string} code */
export const dropProposal = async (code) => {
  const r = reviewOf(code);
  if (!r)
    return;
  setReview(code, null);
  if (!account || r.s != 'p')
    return;
  try {
    await deleteDoc(`${REVIEWS}/${account.uid}-${r.i}`);
    fullAt = 0;
  }
  catch (e) {
    /* sin conexión se queda allí: si se verifica, sale igual para todos */
    if (e.code != 'NETWORK')
      logError('verificar: retirar una propuesta', e);
  }
};
/** Mira si se ha resuelto alguna de las que están en revisión: [{ n: el producto, ok: si se ha verificado, m: lo que dice la administración }].
    @returns {Promise<{ n: string, ok: boolean, m: string }[]>} */
export const checkProposals = async () => {
  const open = Object.keys(fixesNow()).filter(c => (reviewOf(c) || {}).s == 'p');
  if (!account || !open.length || Date.now() - reviewsAt < CHECK_EVERY)
    return [];
  reviewsAt = Date.now();
  const mine = await queryDocs(REVIEWS, 'uid', account.uid);
  const news = [];
  const seen = [];
  for (const code of open) {
    const d = mine.find(x => x.data.c == codeKey(code));
    if (d && d.data.st == 'p')
      continue;
    const m = d ? String(d.data.rp || '').slice(0, 300) : '';
    const ok = !!d && d.data.st == 'v';
    setReview(code, d && !ok ? { s: 'n', k: d.data.k, m } : null);
    if (!d)
      continue;
    news.push({ n: String(d.data.n || ''), ok, m });
    seen.push(d.id);
  }
  if (!news.length)
    return news;
  fullAt = 0;
  await refreshVerified(1);
  try {
    await Promise.all(seen.map(id => deleteDoc(REVIEWS + '/' + id)));
  }
  catch (e) {
    /* resuelta, no ocupa hueco: se borrará al usarlo */
    if (e.code != 'NETWORK')
      logError('verificar: borrar lo resuelto', e);
  }
  return news;
};
/** Para la administración: las que esperan. */
export const waitingProposals = () => queryDocs(REVIEWS, 'st', 'p');
/* deja las propuestas `docs` como resueltas, si siguen siendo las que se han visto */
const settle = (/** @type {ReviewDoc[]} */ docs, /** @type {string} */ st, /** @type {string} */ rp) => docs.map(d => setWrite(REVIEWS + '/' + d.id, { st, rp, ra: Date.now() }, { updateTime: d.ut }, ['st', 'rp', 'ra']));
/* Escribe `more` y deja `docs` como resueltas, todo a la vez. Si entretanto alguien ha cambiado o retirado la suya, esa se queda como esté: la
   administración no la ha visto así */
const resolveAll = async (/** @type {ReviewDoc[]} */ docs, /** @type {string} */ st, /** @type {string} */ rp, /** @type {any[]} */ more) => {
  try {
    await commitWrites(more.concat(settle(docs, st, rp)));
  }
  catch (e) {
    if (!docs.length || e.code == 'NETWORK')
      throw e;
    const now = await waitingProposals();
    const same = docs.filter(d => now.some(x => x.id == d.id && x.ut == d.ut));
    if (same.length == docs.length)
      throw e;
    const writes = more.concat(settle(same, st, rp));
    if (writes.length)
      await commitWrites(writes);
  }
};
/** Para la administración: verifica el producto con `rec` (o, con null, quita la verificación) y da por resueltas sus propuestas, todo a la vez.
    @param {string} code @param {number[] | null} rec @param {ReviewDoc[]} docs */
export const verifyProduct = async (code, rec, docs) => {
  const v = verifyWrites(code, rec);
  await resolveAll(docs, 'v', '', v.writes);
  v.done();
};
/** Para la administración: no las verifica. `rp`: lo que se le dice a quien las envió. @param {ReviewDoc[]} docs @param {string} rp */
export const refuseProposals = (docs, rp) => resolveAll(docs, 'n', rp.trim().slice(0, 300), []);
