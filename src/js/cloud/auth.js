/* ═══ cloud/auth ═══
   Cuentas con Firebase Authentication (API REST): registro, entrada, renovación del token de sesión, cambio de contraseña y
   eliminación de la cuenta.
   Firebase trabaja con correo y contraseña; aquí el correo es técnico, `usuario@` y el dominio del proyecto (T-09,
   cloud/config: TECH_DOMAIN): el usuario solo ve su nombre de usuario. El token de sesión dura una hora y se renueva solo
   con el de renovación.
   Define: userProblem, passProblem, techEmail, authCall, sessionFrom, signUp, passwordSignIn, NO_SUCH_ACCOUNT, signIn, refreshing, DEAD_SESSION, idToken, changePassword, deleteAuthAccount, AUTH_MESSAGES, authMessage
*/
import { say } from '../core/i18n.js';
import { AUTH_URL, FIREBASE, OLD_TECH_DOMAIN, TECH_DOMAIN, TOKEN_URL } from './config.js';
import { fetchJson, netError } from './net.js';
import { appCheckToken } from './appcheck.js';
import { account, acctSave } from './session.js';
/** Qué le falta a un nombre de usuario ('' si vale): de 3 a 20 caracteres, letras sin tilde, números, punto, guion y guion
  bajo, sin punto al principio, al final ni dos seguidos (no valdría como correo técnico). @param {string} u */
export const userProblem = u => !u ? 'Escribe tu usuario.' : u.length < 3 || u.length > 20 ? 'El usuario tiene de 3 a 20 caracteres.' : !/^[A-Za-z0-9._-]+$/.test(u) ? 'El usuario solo lleva letras sin tilde, números, punto, guion y guion bajo.' : /^\.|\.$|\.\./.test(u) ? 'El usuario no puede empezar ni acabar en punto, ni llevar dos seguidos.' : '';
/** @param {string} p */
export const passProblem = p => !p ? 'Escribe la contraseña.' : p.length < 8 ? 'La contraseña tiene que tener 8 caracteres o más.' : p.length > 100 ? 'La contraseña tiene como mucho 100 caracteres.' : '';
/** Correo técnico de un usuario: sin distinguir mayúsculas, como el propio usuario. `domain`: otro que el de ahora.
    @param {string} u @param {string} [domain] */
const techEmail = (u, domain) => String(u).toLowerCase() + '@' + (domain || TECH_DOMAIN);
/** @param {string} op @param {Record<string, any>} body */
const authCall = async (op, body) => fetchJson(AUTH_URL + 'accounts:' + op + '?key=' + FIREBASE.apiKey, { method: 'POST', body, appCheck: await appCheckToken() });
/** Respuesta de Authentication → sesión de cloud/session. @param {any} r @param {string} u */
const sessionFrom = (r, u) => ({ uid: r.localId, u, it: r.idToken, rt: r.refreshToken, exp: Date.now() + (+r.expiresIn || 3600) * 1e3 });
/** Crea la cuenta. Devuelve la sesión (sin guardarla); lanza un error de cloud/net (EMAIL_EXISTS si el usuario ya existe).
    @param {string} u @param {string} p */
export const signUp = async (u, p) => sessionFrom(await authCall('signUp', { email: techEmail(u), password: p, returnSecureToken: true }), u);
/** @param {string} u @param {string} p @param {string} [domain] */
const passwordSignIn = async (u, p, domain) => sessionFrom(await authCall('signInWithPassword', { email: techEmail(u, domain), password: p, returnSecureToken: true }), u);
/** Códigos con los que Authentication dice que no hay tal cuenta. El primero vale también para una contraseña que no es:
  con la protección contra la enumeración de correos, Firebase no distingue un caso del otro. */
const NO_SUCH_ACCOUNT = ['INVALID_LOGIN_CREDENTIALS', 'EMAIL_NOT_FOUND'];
/** Entra con usuario y contraseña. Devuelve la sesión (sin guardarla); lanza un error de cloud/net (INVALID_LOGIN_CREDENTIALS…).
  Si con el dominio de ahora no hay tal cuenta, prueba con el anterior, que ya no tiene ninguna (cloud/config: OLD_TECH_DOMAIN).
  El error que se ve, si tampoco entra, es el de este segundo intento. @param {string} u @param {string} p */
export const signIn = async (u, p) => {
  try {
    return await passwordSignIn(u, p);
  }
  catch (e) {
    if (!NO_SUCH_ACCOUNT.includes(e.code))
      throw e;
    return passwordSignIn(u, p, OLD_TECH_DOMAIN);
  }
};
/** una sola renovación a la vez, aunque la pidan varias peticiones @type {Promise<string> | null} */
let refreshing = null;
/** Códigos con los que la sesión ya no vale (contraseña restablecida, cuenta borrada o desactivada): hay que volver a entrar. */
const DEAD_SESSION = ['TOKEN_EXPIRED', 'INVALID_REFRESH_TOKEN', 'USER_DISABLED', 'USER_NOT_FOUND', 'INVALID_ID_TOKEN', 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN'];
/** Token de sesión vigente: lo renueva si le quedan menos de 5 minutos (o con `force`). Si la sesión ya no vale, la marca
  (x: 1) y lanza un error de cloud/net('SESSION'). @param {boolean} [force] @returns {Promise<string>} */
export const idToken = async (force) => {
  const a = account;
  if (!a)
    throw netError('NO_SESSION');
  if (a.x)
    throw netError('SESSION');
  if (!force && a.exp - Date.now() > 3e5)
    return a.it;
  if (!refreshing)
    refreshing = (async () => {
      try {
        const r = await fetchJson(TOKEN_URL + '?key=' + FIREBASE.apiKey, { method: 'POST', form: { grant_type: 'refresh_token', refresh_token: a.rt }, appCheck: await appCheckToken() });
        if (account && account.uid == a.uid)
          acctSave({ ...account, it: r.id_token, rt: r.refresh_token, exp: Date.now() + (+r.expires_in || 3600) * 1e3 });
        return r.id_token;
      }
      catch (e) {
        if (DEAD_SESSION.includes(e.code) && account && account.uid == a.uid) {
          /* 2: no es que la sesión haya caducado, es que la cuenta ya no existe (se eliminó: account/privacy) */
          acctSave({ ...account, x: e.code == 'USER_NOT_FOUND' ? 2 : 1 });
          throw netError('SESSION');
        }
        throw e;
      }
      finally {
        refreshing = null;
      }
    })();
  return refreshing;
};
/** Cambia la contraseña de la cuenta con la que se ha entrado. Firebase cierra las demás sesiones y devuelve tokens nuevos.
    @param {string} p */
export const changePassword = async (p) => {
  const r = await authCall('update', { idToken: await idToken(), password: p, returnSecureToken: true });
  acctSave({ ... /** @type {Account} */(account), it: r.idToken, rt: r.refreshToken, exp: Date.now() + (+r.expiresIn || 3600) * 1e3, x: 0 });
};
/** Elimina de Authentication la cuenta con la que se ha entrado (cloud/erase, después de borrar sus datos). Firebase solo lo
    admite con una sesión recién abierta: quien lo pide vuelve a escribir su contraseña justo antes. */
export const deleteAuthAccount = async () => {
  await authCall('delete', { idToken: await idToken() });
};
/** Textos para cada código de error de Authentication o de red. */
/** @type {Record<string, string>} */
const AUTH_MESSAGES = {
  NETWORK: 'Sin conexión. Para entrar o crear la cuenta hace falta internet.',
  EMAIL_EXISTS: 'Ese usuario ya existe. Elige otro.',
  INVALID_LOGIN_CREDENTIALS: 'Usuario o contraseña incorrectos.',
  INVALID_PASSWORD: 'Usuario o contraseña incorrectos.',
  EMAIL_NOT_FOUND: 'Usuario o contraseña incorrectos.',
  USER_DISABLED: 'Esta cuenta está desactivada.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  WEAK_PASSWORD: 'La contraseña tiene que tener 8 caracteres o más.',
  INVALID_EMAIL: 'El usuario solo lleva letras sin tilde, números, punto, guion y guion bajo.',
  OPERATION_NOT_ALLOWED: 'El acceso con usuario y contraseña no está activado en el servidor.',
  SESSION: 'Tu sesión ha caducado: vuelve a entrar.',
  /* App Check exigido y sin su token: reCAPTCHA no ha cargado o no ha respondido (cloud/appcheck) */
  APP_CHECK: 'No se ha podido comprobar que entras desde la app. Revisa la conexión y que nada bloquee reCAPTCHA (un bloqueador de contenido, por ejemplo), y vuelve a intentarlo.'
};
/** @param {any} e */
export const authMessage = e => AUTH_MESSAGES[e && e.code] || say `No se ha podido conectar con el servidor (${e && e.code || 'error'}). Inténtalo de nuevo.`;
