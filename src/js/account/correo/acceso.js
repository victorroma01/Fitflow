/* ═══ account/correo/acceso ═══
   Solo en la versión de pruebas (README.md). El inicio de sesión con el correo personal: los parches de pruebas/parches/02-correo.json en
   account/login llaman a esto en lugar de lo de siempre. Entrar con «Correo o usuario»; crear la cuenta con correo, usuario y
   contraseña; volver a entrar con el correo, si la cuenta lo tiene (o si se le añadió en otro móvil: se escribe); y recuperar
   la contraseña con un enlace al correo.
   Define: loginFields, signUpMore, forgotNote, loginProblem, signUpHook, signInHook, reloginMore, reloginHook, authHint, forgotAt, forgotOut, forgotSheet  · acciones/registros: 2
*/
import { tr } from '../../core/i18n.js';
import { $ } from '../../core/util.js';
import { A } from '../../core/registry.js';
import { sheet } from '../../core/ui.js';
import { html } from '../../core/html.js';
import { authMessage, userProblem } from '../../cloud/auth.js';
import { account } from '../../cloud/session.js';
import { badLogin, emailProblem, reloginAny, sendReset, signInAny, signUpWithEmail } from './auth.js';
/** Los campos del principio: al entrar, «Correo o usuario» (lgu); al crear la cuenta, «Correo» (lgm) y «Usuario» (lgu).
    @param {boolean} up */
export const loginFields = up => up ? html`
  <label for="lgm">Correo</label>
  <input id="lgm" type="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="254"
      data-enter="loginSubmit">
  <label for="lgu">Usuario</label>
  <input id="lgu" autocomplete="nickname" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20"
      data-enter="loginSubmit">
` : html`
  <label for="lgu">Correo o usuario</label>
  <input id="lgu" inputmode="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="254"
      data-enter="loginSubmit">`;
/** Al crear la cuenta: repetir la contraseña y qué se pide (`eye`: la contraseña se ve). @param {number} eye */
export const signUpMore = eye => html`
  <label for="lgp2">Repite la contraseña</label>
  <input id="lgp2" type="${eye ? 'text' : 'password'}" autocomplete="new-password" maxlength="100" data-enter="loginSubmit">
  <p class="muted login-hint">
    Te mandaremos un enlace para confirmar el correo: con él entrarás y podrás recuperar la contraseña. El usuario es tu nombre en la app: de 3 a 20 caracteres, letras sin tilde, números, punto, guion y guion bajo. Contraseña de 8 caracteres o más.
  </p>
  <p class="muted login-hint">
    Por ahora, una cuenta con correo solo entra en la versión de pruebas: la app publicada entra solo con usuario.
  </p>`;
/** Bajo el formulario de entrar: recuperar la contraseña. */
export const forgotNote = () => html`
  <p class="login-note"><button class="login-link" data-a="ffForgotOpen">¿Has olvidado la contraseña?</button></p>`;
/** Qué falta en el formulario ('' si nada): al entrar, un correo o un usuario válidos; al crear la cuenta, el usuario y el correo.
    @param {string} u @param {boolean} up */
export const loginProblem = (u, up) => {
  if (up)
    return userProblem(u) || emailProblem(( /** @type {HTMLInputElement | null} */($('#lgm')) || { value: '' }).value.trim());
  return !u ? 'Escribe tu correo o tu usuario.' : u.includes('@') ? emailProblem(u) : userProblem(u);
};
/** Crear la cuenta: con el correo del formulario. @param {string} u @param {string} p */
export const signUpHook = (u, p) => signUpWithEmail(u, p, ( /** @type {HTMLInputElement | null} */($('#lgm')) || { value: '' }).value.trim());
/** Entrar con un correo o con un usuario. @param {string} u @param {string} p */
export const signInHook = (u, p) => signInAny(u, p);
/** En «Vuelve a entrar», con una cuenta que en este móvil entra con el usuario: si se le añadió el correo en otro móvil, con el
    usuario ya no entra. Si falla, sale esto para escribir el correo (reloginHook). */
export const reloginMore = () => account && !account.em ? html`
  <div id="lrmw" hidden>
    <label for="lrm">Tu correo</label>
    <input id="lrm" type="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="254"
        data-enter="reloginSubmit">
  </div>` : '';
/** Volver a entrar (la sesión caducada, cambiar la contraseña): con el correo escrito en «Vuelve a entrar», si lo hay. Si con el
    usuario no entra, se pide el correo, por si se le añadió en otro móvil. @param {string} p */
export const reloginHook = async (/** @type {string} */ p) => {
  const m = ( /** @type {HTMLInputElement | null} */($('#lrm')) || { value: '' }).value.trim();
  if (m && emailProblem(m))
    throw Object.assign(new Error('correo'), { code: 'FF_INVALID_EMAIL' });
  try {
    return await reloginAny(p, m);
  }
  catch (e) {
    const w = $('#lrmw');
    if (badLogin(e) && w) {
      w.hidden = false;
      e.ffRelogin = 1;
    }
    throw e;
  }
};
/** Los mensajes de lo que es de aquí ('' si es uno de siempre: cloud/auth, authMessage). @param {any} e */
export const authHint = e => !e ? '' : e.code == 'FF_EMAIL_EXISTS' ? 'Ya hay una cuenta con ese correo. Entra con él o recupera la contraseña.'
  : e.code == 'FF_INVALID_EMAIL' ? 'Ese correo no es válido.'
    : e.ffRelogin ? 'No se ha podido entrar: revisa la contraseña. Si le añadiste tu correo a la cuenta en otro móvil, escríbelo arriba.'
      : e.ffHint ? 'Usuario o contraseña incorrectos. Si tu cuenta tiene correo, entra con tu correo.' : '';
/* cuándo se mandó el último enlace para recuperar la contraseña: uno por minuto como mucho (Firebase manda 150 al día) */
let forgotAt = 0;
const forgotOut = (/** @type {string} */ t) => {
  const e = $('#ffre');
  if (e)
    e.textContent = tr(t);
};
const forgotSheet = () => html`
  <h3>Recuperar la contraseña</h3>
  <p class="muted m-0-0-10">Escribe el correo de tu cuenta y te mandaremos un enlace para elegir otra contraseña.</p>
  <label for="ffrm">Correo</label>
  <input id="ffrm" type="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="254"
      data-enter="ffForgotSend">
  <p id="ffre" class="form-error" role="alert"></p>
  <button class="primary w-full mt-6" data-a="ffForgotSend">Enviar el enlace</button>
  <p class="muted fs-13 m-12-2">Si entras con usuario y tu cuenta no tiene correo, pide al administrador una contraseña temporal.</p>`;
/* — manejadores de esta función (registros A / C / U) — */
A.ffForgotOpen = () => {
  const typed = ( /** @type {HTMLInputElement | null} */($('#lgu')) || { value: '' }).value.trim();
  sheet(forgotSheet());
  const f = /** @type {HTMLInputElement | null} */ ($('#ffrm'));
  if (f && typed.includes('@'))
    f.value = typed;
};
A.ffForgotSend = async () => {
  const f = /** @type {HTMLInputElement | null} */ ($('#ffrm'));
  const m = f ? f.value.trim() : '';
  const pr = emailProblem(m);
  if (pr) {
    forgotOut(pr);
    return;
  }
  if (Date.now() - forgotAt < 6e4) {
    forgotOut('Espera un minuto antes de pedir otro enlace.');
    return;
  }
  forgotOut('Enviando…');
  /* desde ya cuenta como pedido (dos toques seguidos no mandan dos), salvo si al final no sale */
  const was = forgotAt;
  forgotAt = Date.now();
  try {
    await sendReset(m);
  }
  catch (e) {
    /* sin conexión, sin App Check o con demasiados intentos, se dice; lo demás, como si hubiera ido bien: no se cuenta si hay
       una cuenta con ese correo */
    if (['NETWORK', 'APP_CHECK', 'TOO_MANY_ATTEMPTS_TRY_LATER', 'RESET_PASSWORD_EXCEED_LIMIT'].includes(e.code)) {
      forgotAt = was;
      forgotOut(e.code == 'RESET_PASSWORD_EXCEED_LIMIT' ? 'Hoy ya se han pedido muchos enlaces. Vuelve a probar mañana.' : authMessage(e));
      return;
    }
  }
  sheet(html`
    <h3>Mira tu correo</h3>
    <p class="muted m-0-0-10">
      Si hay una cuenta con ${m}, te llegará un enlace en unos minutos para elegir otra contraseña. Mira también en el correo no deseado.
    </p>
    <button class="primary w-full mt-6" data-a="closeSheet">Entendido</button>`);
};
