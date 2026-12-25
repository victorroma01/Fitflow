/* ═══ account/correo/cuenta ═══
   Solo en la versión de pruebas (README.md). La página «Cuenta» de Ajustes, mejorada (el parche de account/account la pinta en
   lugar de la de siempre), y el aviso para añadir el correo a una cuenta que no lo tiene (no obliga: «Ahora no» lo aparta dos
   semanas, y siempre está en Cuenta).
   - La página: «Tu cuenta» (usuario, correo y tipo), el correo (añadirlo, confirmarlo o cambiarlo), «Sincronización»,
     «Seguridad» (contraseña y correo) y «Eliminar cuenta». «Cerrar sesión» está al final de Perfil (profile/perfil).
   - Añadir o cambiar el correo pide la contraseña: con el móvil desbloqueado, otra persona no podría llevarse la cuenta a su
     correo. Firebase manda un enlace al correo nuevo y lo cambia al abrirlo; hasta entonces se entra como antes.
   Define: mailUi, resentAt, checkedAt, noticeTries, mailState, accountRow, mailOut, mailForm, mailCard, autoCheck, accountPageV2, noticeDue, emailNoticeCheck  · acciones/registros: 7
*/
import { say, tr } from '../../core/i18n.js';
import { $ } from '../../core/util.js';
import { A } from '../../core/registry.js';
import { R } from '../../core/render.js';
import { toast } from '../../core/toast.js';
import { appBusy, dialog } from '../../core/ui.js';
import { W } from '../../core/state.js';
import { html, raw } from '../../core/html.js';
import { account, acctSave, isAdmin, signedIn } from '../../cloud/session.js';
import { authMessage } from '../../cloud/auth.js';
import { syncBusy, syncLine } from '../../cloud/sync.js';
import { consentPending } from '../../cloud/consent.js';
import { claimsOf, emailProblem, isTechEmail, refreshEmail, reloginAny, requestEmailChange, sendVerify } from './auth.js';
/** el formulario de añadir o cambiar el correo (abierto o no), su último aviso y si está esperando a Firebase */
let mailUi = { open: 0, msg: '', busy: 0 };
/* cuándo se reenvió el enlace por última vez (uno por minuto) y cuándo se miró en Firebase si ya está confirmado */
let resentAt = 0;
let checkedAt = 0;
/* intentos de enseñar el aviso mientras la app está ocupada (uno por segundo) */
let noticeTries = 0;
/** Lo que se sabe del correo de la cuenta: el personal (m), si está confirmado (ok) y el pedido sin confirmar (pe). */
const mailState = () => {
  const a = account;
  if (!a)
    return { m: '', ok: 0, pe: '' };
  const c = claimsOf(a.it);
  const t = String(c.email || '').toLowerCase();
  const m = a.em || (t && !isTechEmail(t) ? t : '');
  return { m, ok: m && (a.ev || m == t && c.email_verified) ? 1 : 0, pe: a.pe || '' };
};
const accountRow = (/** @type {string} */ l, /** @type {any} */ v) => html`
  <div class="item cols-auto-1fr gap-12"><span>${raw(l)}</span><b class="ta-r ow-anywhere">${v}</b></div>`;
const mailOut = (/** @type {string} */ t) => {
  mailUi.msg = t;
  const e = $('#ffae');
  if (e)
    e.textContent = tr(t);
};
/* el formulario: el correo nuevo y la contraseña */
const mailForm = (/** @type {string} */ m) => html`
  <div class="card">
    <b>${m ? 'Cambiar el correo' : 'Añadir tu correo'}</b>
    <p class="muted fs-13 mt-4">Te mandaremos un enlace a ese correo. Cuando lo abras, será el de tu cuenta y entrarás con él.</p>
    <p class="muted fs-13 mt-4">
      La app publicada todavía entra solo con el usuario: desde entonces, con esta cuenta solo podrás entrar en la versión de pruebas.
    </p>
    <label for="ffam">Correo</label>
    <input id="ffam" type="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="254"
        data-enter="ffMailSend">
    <label for="ffap">Tu contraseña</label>
    <input id="ffap" type="password" autocomplete="current-password" maxlength="100" data-enter="ffMailSend">
    <p id="ffae" class="form-error" role="alert">${mailUi.msg}</p>
    <div class="grid-2">
      <button data-a="ffMailCancel">Cancelar</button>
      <button class="primary" data-a="ffMailSend"${raw(mailUi.busy ? ' disabled' : '')}>Enviar el enlace</button>
    </div>
  </div>`;
/* lo que toca con el correo: añadirlo, abrir el enlace pedido o confirmar el de la cuenta (nada si ya está confirmado) */
const mailCard = (/** @type {{ m: string, ok: number, pe: string }} */ s) => {
  if (mailUi.open)
    return mailForm(s.m);
  if (s.pe)
    return html`
      <div class="card">
        <b>Confirma tu correo</b>
        <p class="muted fs-13 mt-4">
          ${say `Te hemos enviado un enlace a ${s.pe}. Ábrelo para que sea el correo de tu cuenta: hasta entonces sigues entrando como hasta ahora.`}
        </p>
        <div class="grid-2">
          <button data-a="ffMailResend">Reenviar</button>
          <button class="primary" data-a="ffMailCheck">Ya lo he abierto</button>
        </div>
        <button class="w-full mt-8" data-a="ffMailForm">Usar otro correo</button>
      </div>`;
  if (!s.m)
    return html`
      <div class="card">
        <b>Añade tu correo</b>
        <p class="muted fs-13 mt-4">
          Con tu correo entrarás con él y podrás recuperar la contraseña tú mismo, sin pedírsela al administrador. No es obligatorio.
        </p>
        <button class="primary w-full mt-8" data-a="ffMailForm">Añadir correo</button>
      </div>`;
  if (!s.ok)
    return html`
      <div class="card">
        <b>Confirma tu correo</b>
        <p class="muted fs-13 mt-4">Te mandamos un enlace al crear la cuenta. Ábrelo para confirmar que el correo es tuyo.</p>
        <div class="grid-2">
          <button data-a="ffMailResend">Reenviar</button>
          <button class="primary" data-a="ffMailCheck">Ya lo he abierto</button>
        </div>
      </div>`;
  return '';
};
/* con un correo por confirmar, al abrir Cuenta se mira en Firebase si ya se ha confirmado (una vez por minuto como mucho) */
const autoCheck = async () => {
  checkedAt = Date.now();
  const before = JSON.stringify(mailState());
  try {
    await refreshEmail();
  }
  catch (e) {
    return;
  }
  if (JSON.stringify(mailState()) != before)
    R();
};
/** La página «Cuenta» de Ajustes (con el parche, en lugar de la de account/account). */
export const accountPageV2 = () => {
  const s = mailState();
  if ((s.pe || s.m && !s.ok) && account && !account.x && Date.now() - checkedAt > 6e4)
    setTimeout(autoCheck, 0);
  const mail = s.m ? s.m : s.pe ? 'Por confirmar' : 'Sin añadir';
  return html`
    <div class="section-label">Tu cuenta</div>
    <div class="card account-list">
      ${raw(accountRow('Usuario', account ? account.u : ''))}
      ${raw(accountRow('Correo', s.m && !s.ok ? say `${s.m} (sin confirmar)` : mail))}
      ${raw(accountRow('Tipo de cuenta', isAdmin() ? 'Administrador' : 'Usuario'))}
    </div>
    ${raw(mailCard(s))}
    <div class="section-label">Sincronización</div>
    <div class="card account-list">${raw(accountRow('Estado', syncLine()))}</div>
    ${account && account.x ? html`<button class="primary w-full m-4-0-8" data-a="reloginShow">Volver a entrar</button>` : html`<button data-a="accountSyncNow" class="w-full m-4-0-8">Sincronizar ahora</button>`}
    <div class="section-label">Seguridad</div>
    <button data-a="openSettingsPage" data-v="clave" class="w-full">Cambiar contraseña</button>
    ${s.m && !s.pe && !mailUi.open ? html`<button data-a="ffMailForm" class="w-full mt-8">Cambiar el correo</button>` : ''}
    <p class="muted fs-13 m-14-2">
      Tus datos se guardan en este móvil y en tu cuenta. Sin conexión todo sigue funcionando: lo que hagas se sube solo al volver la red.
    </p>
    <button data-a="openDeleteAccount" class="w-full danger-btn">Eliminar cuenta</button>`;
};
/* el aviso toca con una sesión que vale, la aceptación hecha, sin contraseña temporal, sin correo personal ni pedido y sin un
   «Ahora no» de las dos últimas semanas */
const noticeDue = () => {
  const a = account;
  return !!a && !a.x && !a.mc && !consentPending() && !a.em && !a.pe && !(a.ea && Date.now() - a.ea < 14 * 864e5) && isTechEmail(String(claimsOf(a.it).email || ''));
};
/** Al arrancar (index.js): el aviso de añadir el correo, si toca, cuando la app esté libre. Antes se mira en Firebase: la cuenta
    puede tenerlo ya, añadido en otro móvil. */
export const emailNoticeCheck = async () => {
  if (!signedIn() || !noticeDue())
    return;
  if (W || appBusy() || syncBusy()) {
    if (++noticeTries < 120)
      setTimeout(emailNoticeCheck, 1000);
    return;
  }
  try {
    if (await refreshEmail())
      return;
  }
  catch (e) {
    return;
  }
  if (!noticeDue() || W || appBusy())
    return;
  dialog('Añade tu correo', 'Con tu correo entrarás con él y podrás recuperar la contraseña tú mismo, sin pedírsela al administrador. No es obligatorio: puedes seguir entrando con tu usuario.', [['Ahora no', 'ffMailLater', ''], ['Añadir correo', 'ffMailNow', 'primary']]);
};
/* — manejadores de esta función (registros A / C / U) — */
A.ffMailForm = () => {
  mailUi = { open: 1, msg: '', busy: 0 };
  R();
  setTimeout(() => {
    const f = /** @type {HTMLInputElement | null} */ ($('#ffam'));
    f && f.focus();
  }, 50);
};
A.ffMailCancel = () => {
  mailUi = { open: 0, msg: '', busy: 0 };
  R();
};
A.ffMailSend = async () => {
  if (mailUi.busy || !account)
    return;
  const v = (/** @type {string} */ id) => ( /** @type {HTMLInputElement | null} */($('#' + id)) || { value: '' }).value;
  const m = v('ffam').trim().toLowerCase();
  const p = v('ffap');
  const pr = emailProblem(m) || (m == mailState().m ? 'Ese ya es el correo de tu cuenta.' : '') || (!p ? 'Escribe tu contraseña.' : '');
  if (pr) {
    mailOut(pr);
    return;
  }
  mailUi.busy = 1;
  mailOut('Enviando…');
  try {
    /* primero, la contraseña: da también una sesión recién abierta, que Firebase pide para cambiar el correo */
    const a = account;
    const s = await reloginAny(p);
    if (s.uid !== a.uid) {
      mailOut('La cuenta no coincide con la de este móvil.');
      return;
    }
    acctSave({ ...s, u: a.u });
    await requestEmailChange(m);
  }
  catch (e) {
    mailOut(['INVALID_LOGIN_CREDENTIALS', 'INVALID_PASSWORD', 'EMAIL_NOT_FOUND'].includes(e.code) ? 'La contraseña no es correcta.' : authMessage(e));
    return;
  }
  finally {
    mailUi.busy = 0;
  }
  mailUi = { open: 0, msg: '', busy: 0 };
  R();
  toast(say `Enlace enviado a ${m}`);
};
A.ffMailResend = async () => {
  if (Date.now() - resentAt < 6e4) {
    toast('Espera un minuto antes de pedir otro enlace');
    return;
  }
  /* desde ya cuenta como pedido (dos toques seguidos no mandan dos), salvo si al final no sale */
  const was = resentAt;
  resentAt = Date.now();
  const s = mailState();
  try {
    if (s.pe)
      await requestEmailChange(s.pe);
    else
      await sendVerify();
  }
  catch (e) {
    resentAt = was;
    /* para el correo pedido, Firebase quiere una sesión recién abierta: se vuelve a pedir con la contraseña */
    if (e.code == 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN') {
      A.ffMailForm();
      return;
    }
    toast(authMessage(e));
    return;
  }
  toast(say `Enlace enviado a ${s.pe || s.m}`);
};
A.ffMailCheck = async () => {
  const before = mailState();
  try {
    await refreshEmail();
  }
  catch (e) {
    toast(authMessage(e));
    R();
    return;
  }
  checkedAt = Date.now();
  const now = mailState();
  R();
  toast(before.pe && !now.pe ? 'Correo confirmado: desde ahora entras con él' : now.m && now.ok && !before.ok ? 'Correo confirmado' : 'Aún no está confirmado: abre el enlace del correo');
};
A.ffMailLater = () => {
  if (account)
    acctSave({ ...account, ea: Date.now() });
};
A.ffMailNow = () => {
  A.openSettings();
  A.openSettingsPage(0, { dataset: { v: 'cuenta' } });
  A.ffMailForm();
};
