/* ═══ account/correo ═══
   Solo en la versión de pruebas (pruebas/cuenta.js; README.md), pedido por el propietario el 14-12-2026: el correo personal en
   las cuentas (con él se entra y se recupera la contraseña), el aviso no obligatorio para añadirlo a las cuentas de antes y la
   página «Cuenta», mejorada. Lo que cambia en módulos de la app publicada (account/login, account/account, cloud/auth, cloud/sync…) va
   en pruebas/parches/02-correo.json, que llama a lo que este módulo deja en globalThis.ffPruebas: la app publicada no cambia.
   Define: mailHooks
*/
import '../../i18n/en-cuenta-correo.js';
import { authHint, forgotNote, loginFields, loginProblem, reloginHook, reloginMore, signInHook, signUpMore, signUpHook } from './acceso.js';
import { noteProfile, profileName, reportName } from './auth.js';
import { accountPageV2, emailNoticeCheck } from './cuenta.js';
/* lo que llaman los parches (pruebas/parches/02-correo.json) */
const mailHooks = /** @type {any} */ (globalThis).ffPruebas || ( /** @type {any} */(globalThis).ffPruebas = {});
mailHooks.loginFields = loginFields;
mailHooks.signUpExtra = signUpMore;
mailHooks.forgotNote = forgotNote;
mailHooks.loginProblem = loginProblem;
mailHooks.signUp = signUpHook;
mailHooks.signIn = signInHook;
mailHooks.relogin = reloginHook;
mailHooks.reloginMore = reloginMore;
mailHooks.authMessage = authHint;
mailHooks.accountPage = accountPageV2;
mailHooks.profileName = profileName;
mailHooks.reportName = reportName;
mailHooks.noteProfile = noteProfile;
/* el aviso de añadir el correo, después del arranque (el del icono nuevo sale a los 3 s: core/boot) */
setTimeout(emailNoticeCheck, 5000);
