/* ═══ account/correo/auth ═══
   Solo en la versión de pruebas (pruebas/cuenta.js; README.md). El correo personal en Firebase Authentication, por su API REST,
   como cloud/auth: crear una cuenta con correo, entrar con el correo o con el usuario, confirmar el correo, recuperar la
   contraseña y añadir o cambiar el correo de una cuenta (pedido por el propietario el 14-12-2026).
   - El correo de una cuenta es el de Firebase Authentication. Una cuenta de antes tiene uno técnico (cloud/config: TECH_DOMAIN),
     sin buzón; al añadir el personal, Firebase lo cambia cuando se abre el enlace que manda (VERIFY_AND_CHANGE_EMAIL: con la
     protección contra la enumeración de correos, no se puede cambiar sin ese enlace). Desde entonces se entra con el correo.
   - El usuario va como displayName de la cuenta: al entrar con el correo, la app lo recupera de ahí.
   - Lo que se sabe del correo va en la sesión (cloud/session: account): em, el correo personal con el que se entra; ev, 1 si
     está confirmado; pe, el que se ha pedido y aún no se ha confirmado. El correo no se guarda en Firestore.
   - Los correos de Firebase salen en el idioma de la app (X-Firebase-Locale).
   Define: EMAIL_RE, isTechEmail, emailProblem, claimsOf, authPost, sessionOf, signUpWithEmail, signInAny, NO_SUCH, badLogin, nameFrom, reloginAny, sendVerify, sendReset, requestEmailChange, setDisplayName, profileName, reportName, noteProfile, refreshEmail
*/
import { LANG } from '../../core/util.js';
import { AUTH_URL, FIREBASE, OLD_TECH_DOMAIN, TECH_DOMAIN } from '../../cloud/config.js';
import { netError } from '../../cloud/net.js';
import { appCheckToken } from '../../cloud/appcheck.js';
import { account, acctSave } from '../../cloud/session.js';
import { idToken, signIn, userProblem } from '../../cloud/auth.js';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** ¿Es un correo técnico (de una cuenta de usuario sin correo personal)? @param {string} m */
export const isTechEmail = m => /@(.+)$/.test(m) && [TECH_DOMAIN, OLD_TECH_DOMAIN].includes(String(m).toLowerCase().split('@')[1]);
/** Qué le falta a un correo personal ('' si vale). @param {string} m */
export const emailProblem = m => !m ? 'Escribe tu correo.' : m.length > 254 || !EMAIL_RE.test(m) ? 'Ese correo no es válido.' : isTechEmail(m) ? 'Escribe tu correo personal.' : '';
/** Los datos de un token de sesión: email, email_verified, name… ({} si no se puede leer). @param {string} [it] */
export const claimsOf = it => {
  try {
    const o = JSON.parse(atob(String(it).split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return o && typeof o == 'object' ? o : {};
  }
  catch (e) {
    return {};
  }
};
/** Una llamada a accounts:`op` de Authentication, con App Check y el idioma de la app para los correos que mande. Los fallos, como
    los de cloud/net: un error con su código (EMAIL_EXISTS…; NETWORK sin conexión). @param {string} op @param {Record<string, any>} body
    @returns {Promise<any>} */
const authPost = async (op, body) => {
  const ac = await appCheckToken();
  /** @type {Record<string, string>} */
  const headers = { 'Content-Type': 'application/json', 'X-Firebase-Locale': LANG == 'en' ? 'en' : 'es' };
  if (ac)
    headers['X-Firebase-AppCheck'] = ac;
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), 2e4);
  let r;
  let t;
  try {
    r = await fetch(AUTH_URL + 'accounts:' + op + '?key=' + FIREBASE.apiKey, { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal, cache: 'no-store', credentials: 'omit' });
    t = await r.text();
  }
  catch (e) {
    throw netError('NETWORK', 0, 'sin conexión');
  }
  finally {
    clearTimeout(tm);
  }
  let j = null;
  try {
    j = t ? JSON.parse(t) : {};
  }
  catch (e) {
    j = null;
  }
  if (!r.ok) {
    const msg = String(j && j.error && j.error.message || '');
    const m = msg.split(/[\s:]/)[0];
    throw netError(/app ?check/i.test(msg) ? 'APP_CHECK' : /^[A-Z][A-Z0-9_]{2,}$/.test(m) ? m : 'HTTP_' + r.status, r.status);
  }
  if (j === null)
    throw netError('BAD_RESPONSE', r.status);
  return j;
};
/** La sesión (cloud/session) de una respuesta de Authentication: con el usuario `u` y lo que se sabe del correo.
    @param {any} r @param {string} u @returns {Account} */
const sessionOf = (r, u) => {
  const c = claimsOf(r.idToken);
  const m = String(r.email || c.email || '');
  /** @type {any} */
  const s = { uid: r.localId, u, it: r.idToken, rt: r.refreshToken, exp: Date.now() + (+r.expiresIn || 3600) * 1e3 };
  if (m && !isTechEmail(m)) {
    s.em = m.toLowerCase();
    s.ev = c.email_verified ? 1 : 0;
  }
  return s;
};
/** Crea una cuenta con el correo personal `m`, el usuario `u` (su nombre en la app, que va como displayName) y la contraseña
    `p`, y manda el enlace para confirmar el correo (si no sale, la cuenta se crea igual: se reenvía desde Cuenta). Devuelve la
    sesión, sin guardarla, con un token que ya lleva el nombre: las reglas de Firestore lo piden a una cuenta de correo personal
    (su usuario). Si el nombre no se puede poner, la cuenta se borra y falla, para volver a probar: no queda ninguna sin él.
    Un correo que ya tiene cuenta: error FF_EMAIL_EXISTS. @param {string} u @param {string} p @param {string} m */
export const signUpWithEmail = async (u, p, m) => {
  const email = m.trim().toLowerCase();
  let r;
  try {
    r = await authPost('signUp', { email, password: p, returnSecureToken: true });
  }
  catch (e) {
    throw e.code == 'EMAIL_EXISTS' ? netError('FF_EMAIL_EXISTS', e.status) : e.code == 'INVALID_EMAIL' ? netError('FF_INVALID_EMAIL', e.status) : e;
  }
  try {
    const n = await authPost('update', { idToken: r.idToken, displayName: u, returnSecureToken: true });
    r = n.idToken ? { ...r, idToken: n.idToken, refreshToken: n.refreshToken || r.refreshToken, expiresIn: n.expiresIn || r.expiresIn } : await authPost('signInWithPassword', { email, password: p, returnSecureToken: true });
  }
  catch (e) {
    try {
      await authPost('delete', { idToken: r.idToken });
    }
    catch (e2) {
      /* sin conexión: queda la cuenta, sin nombre; al entrar con el correo, la app se lo pone (refreshEmail) */
    }
    throw e;
  }
  try {
    await authPost('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: r.idToken });
  }
  catch (e) {
    /* se reenvía desde Cuenta */
  }
  return sessionOf(r, u);
};
/** Entra con un correo o con un usuario (el de siempre: cloud/auth, con su correo técnico). Devuelve la sesión, sin guardarla.
    Con un usuario que no entra, el error lleva ffHint: si la cuenta tiene correo, se entra con él. @param {string} id @param {string} p */
export const signInAny = async (id, p) => {
  const x = id.trim();
  if (x.includes('@')) {
    const r = await authPost('signInWithPassword', { email: x.toLowerCase(), password: p, returnSecureToken: true });
    return sessionOf(r, String(r.displayName || '').trim() || nameFrom(x));
  }
  try {
    return await signIn(x, p);
  }
  catch (e) {
    if (NO_SUCH.includes(e.code))
      e.ffHint = 1;
    throw e;
  }
};
/** Códigos de Authentication de una cuenta que no existe o una contraseña que no es (con la protección contra la enumeración,
    no se distinguen). */
const NO_SUCH = ['INVALID_LOGIN_CREDENTIALS', 'EMAIL_NOT_FOUND', 'INVALID_PASSWORD'];
/** ¿No ha entrado porque no hay esa cuenta o la contraseña no es? @param {any} e */
export const badLogin = e => NO_SUCH.includes(e && e.code);
/** Un usuario para una cuenta de correo que no tiene nombre (no se pudo poner al crearla): la primera parte del correo, con la
    forma de un usuario (de 3 a 20 caracteres: letras sin tilde, números, punto, guion y guion bajo). @param {string} m */
const nameFrom = m => {
  const n = String(m).split('@')[0].replace(/[^A-Za-z0-9._-]/g, '_').replace(/\.{2,}/g, '.').slice(0, 20).replace(/^\.+|\.+$/g, '');
  return (n + '___').slice(0, Math.max(3, n.length));
};
/** Vuelve a entrar con la cuenta de este móvil y la contraseña `p` (la sesión caducada, cambiar la contraseña o el correo): con
    el correo con que se entra, o con el usuario; y, si no, con el correo pedido, por si ya se confirmó, o con el que se ha
    escrito (`m`: se le añadió en otro móvil). Devuelve la sesión, sin guardarla, con el usuario de siempre y lo que se sabía del
    correo. @param {string} p @param {string} [m] */
export const reloginAny = async (p, m = '') => {
  const a = /** @type {Account} */ (account);
  const ids = [...new Set([a.em || a.u, a.pe, m.trim().toLowerCase()].filter(Boolean))];
  let last;
  for (const id of ids)
    try {
      const s = /** @type {any} */ (await signInAny(/** @type {string} */ (id), p));
      /* el pedido, si ya es el de la cuenta, deja de estar pendiente */
      const pe = a.pe && s.em != a.pe ? a.pe : undefined;
      return { ...s, u: a.u, em: s.em, ev: s.ev, pe, ea: a.ea };
    }
    catch (e) {
      last = e;
      if (!badLogin(e))
        throw e;
    }
  throw last;
};
/** Manda otra vez el enlace para confirmar el correo de la cuenta. */
export const sendVerify = async () => {
  await authPost('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: await idToken() });
};
/** Manda el enlace para elegir otra contraseña al correo `m`. Firebase no dice si hay una cuenta con él (protección contra la
    enumeración): siempre responde lo mismo. @param {string} m */
export const sendReset = async (m) => {
  await authPost('sendOobCode', { requestType: 'PASSWORD_RESET', email: m.trim().toLowerCase() });
};
/** Pide cambiar el correo de la cuenta a `m`: Firebase manda un enlace a ese correo y lo cambia al abrirlo. Antes, el usuario
    va a la cuenta como displayName (las de antes no lo tienen), para tenerlo al entrar con el correo. Lo pedido queda en la
    sesión (pe). @param {string} m */
export const requestEmailChange = async (m) => {
  const it = await idToken();
  await setDisplayName(it);
  await authPost('sendOobCode', { requestType: 'VERIFY_AND_CHANGE_EMAIL', idToken: it, newEmail: m.trim().toLowerCase() });
  acctSave({ ... /** @type {Account} */(account), pe: m.trim().toLowerCase() });
};
/** Pone el usuario de la sesión como displayName de la cuenta, si aún no lo tiene. @param {string} it */
const setDisplayName = async (it) => {
  const a = /** @type {Account} */ (account);
  if (String(claimsOf(it).name || '') != a.u)
    await authPost('update', { idToken: it, displayName: a.u, returnSecureToken: false });
};
/** El usuario de la cuenta como va en su perfil de Firestore. El de una cuenta de correo lo elige su móvil, y podría ser el de otra
    persona: lleva una arroba delante, que ningún usuario puede llevar. Así, en Administración, no se confunde con la cuenta de usuario
    del mismo nombre. Lo exigen las reglas (firestore.rules, ownName); en la app sigue viéndose sin ella. */
export const profileName = () => {
  const a = /** @type {Account} */ (account);
  return a.em ? '@' + a.u : a.u;
};
/** El usuario con el que firma sus avisos: el de su perfil (firestore.rules, signedBy). Una cuenta de antes que añadió su correo
    sigue con el de siempre, sin la arroba. */
export const reportName = () => /** @type {Account} */ (account).pu || profileName();
/** Anota en la sesión (pu) el usuario del perfil, si no es el que le toca por su correo. @param {any} u */
export const noteProfile = u => {
  const a = /** @type {Account} */ (account);
  const pu = typeof u == 'string' && u && u != profileName() ? u : undefined;
  if (pu !== a.pu)
    acctSave({ ...a, pu });
};
/** Mira en Firebase el correo de la cuenta (con un token de sesión nuevo, que lo trae) y lo anota en la sesión: el personal (em,
    y ev si está confirmado) y, si ya se confirmó el pedido, lo quita de pendiente. A una cuenta de correo sin su usuario como
    nombre se lo pone. Devuelve el correo personal ('' si no tiene). */
export const refreshEmail = async () => {
  let c = claimsOf(await idToken(true));
  const u = /** @type {Account} */ (account).u;
  if (c.email && !isTechEmail(c.email) && String(c.name || '') != u && !userProblem(u)) {
    /* una cuenta de correo sin su usuario como nombre (no se pudo poner al crearla, o se cambió): las reglas de Firestore lo piden */
    await authPost('update', { idToken: await idToken(), displayName: u, returnSecureToken: false });
    c = claimsOf(await idToken(true));
  }
  const a = /** @type {Account} */ (account);
  const m = String(c.email || '').toLowerCase();
  /** @type {any} */
  const s = { ...a };
  if (m && !isTechEmail(m)) {
    s.em = m;
    s.ev = c.email_verified ? 1 : 0;
  }
  if (s.pe && s.pe == s.em)
    delete s.pe;
  acctSave(s);
  return s.em || '';
};
