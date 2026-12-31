/* ═══ system/errores ═══
   Versión de pruebas (pedido el 31-12-2026): los fallos de la app llegan solos a quien la mantiene. Lo cuenta su README.md.
   - La app ya apunta en el móvil los últimos fallos (core/errors). Aquí, si la persona ha dicho que sí, se envían: tras sincronizar y, como
     mucho, una vez al día. En la nube, un solo documento por cuenta (appErrors/{uid}, en firestore.rules), que recoge cada mañana un flujo
     de GitHub (tools/admin/errores.mjs) y borra.
   - Sin su usuario ni nada suyo: qué ha fallado, en qué parte, la versión y el tipo de móvil (./limpiar).
   - Se pregunta una sola vez, con la app tranquila, cuando ya ha fallado algo. Si no contesta, no se envía nada. Se cambia cuando se quiera en
     Ajustes → Soporte; al decir que no, se borra lo que estuviera en la nube.
   - Lo que contesta se guarda en este móvil, con su cuenta (fffails): con otra se vuelve a preguntar.
   - Un fallo al enviar no se apunta: no puede dar pie a otro envío.
   Define: failHooks, FAILS_KEY, FAILS_DAY, FAILS_RETRY, failsChoice, keepChoice, ownNames, deviceName, failsAllowed, pendingFails, failDoc, sendFails, askFails, chooseFails, planeIcon  · acciones/registros: 3
*/
import { html, raw } from '../../core/html.js';
import { errorLog } from '../../core/errors.js';
import { deviceOS, userAgent } from '../../core/platform.js';
import { A, C } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { Store } from '../../core/store.js';
import { toast } from '../../core/toast.js';
import { appBusy, dialog } from '../../core/ui.js';
import { APPV, LANG } from '../../core/util.js';
import { commitWrites, delWrite, setWrite } from '../../cloud/firestore.js';
import { afterSync } from '../../cloud/hooks.js';
import { account } from '../../cloud/session.js';
import { isStandalone } from '../files.js';
import { PAGE_PRINT } from '../supabase/version.js';
import { packErrors } from './limpiar.js';
import '../../i18n/en-errores.js';
const failHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* lo que contestó y por dónde va: { u: su cuenta, ok: 1 si deja enviarlos, at: cuándo lo dijo, d: el último envío, z: el último fallo enviado } */
const FAILS_KEY = 'fffails';
/* como mucho, un envío al día (las reglas de Firestore no admiten otro antes de 20 horas); si la nube falla, se prueba otra vez en una hora */
const FAILS_DAY = 20 * 36e5;
const FAILS_RETRY = 36e5;
const failsChoice = () => {
  try {
    const o = JSON.parse(Store.get(FAILS_KEY) || 'null');
    return o && account && o.u == account.uid ? o : null;
  }
  catch (e) {
    return null; /* sin acceso al almacenamiento: como si no hubiera contestado */
  }
};
const keepChoice = o => {
  try {
    Store.set(FAILS_KEY, JSON.stringify({ ...failsChoice(), ...o, u: account.uid }), 1);
  }
  catch (e) {
    /* sin espacio: se vuelve a preguntar otro día */
  }
};
/* lo que la app sabe que es suyo, para quitarlo si sale en un mensaje: su usuario, su cuenta, su nombre y los nombres que ha puesto (los correos los
   quita ./limpiar, sean de quien sean) */
const ownNames = () => {
  const named = [S.customExercises, S.routines, S.ownPrograms, S.savedDishes, S.myFoods].flatMap(l => Array.isArray(l) ? l.map(x => x && x.n) : []);
  return [account && account.u, account && account.uid, ...Object.values(S.profile || {}), ...named].filter(x => typeof x == 'string' && x.length > 2 && x.length < 80);
};
/** El tipo de dispositivo, como lo diría una persona: «iPhone · iOS 18.6 · Safari 26 · instalada». */
const deviceName = () => {
  const ua = userAgent();
  const os = deviceOS();
  const n = ua.match(os == 'ios' ? /OS (\d+[_.]\d+)/ : /Android (\d+)/);
  const app = [['SamsungBrowser', 'Samsung Internet'], ['EdgA', 'Edge'], ['EdgiOS', 'Edge'], ['Edg', 'Edge'], ['OPR', 'Opera'], ['FxiOS', 'Firefox'], ['Firefox', 'Firefox'], ['CriOS', 'Chrome'], ['Chrome', 'Chrome'], ['Version', 'Safari']]
    .map(([k, name]) => [name, (ua.match(new RegExp(k + '/(\\d+)')) || [])[1]]).find(x => x[1]);
  return [os == 'ios' ? (/iPhone/.test(ua) ? 'iPhone' : 'iPad') : os == 'android' ? '' : 'Ordenador', n && (os == 'ios' ? 'iOS ' + n[1].replace('_', '.') : 'Android ' + n[1]), app && app.join(' '), isStandalone() && 'instalada']
    .filter(Boolean).join(' · ').slice(0, 80);
};
const failsAllowed = () => {
  const c = failsChoice();
  return !!(c && c.ok);
};
/* los que aún no se han enviado */
const pendingFails = () => packErrors(errorLog(), ownNames(), (failsChoice() || {}).z);
/* el documento que piden las reglas (appErrors): ni usuario ni nada de la persona */
const failDoc = (list, now) => ({ v: APPV, b: 'pruebas ' + PAGE_PRINT, d: deviceName(), l: LANG == 'en' ? 'en' : 'es', c: failsChoice().at, at: now, e: JSON.stringify(list) });
/** Envía los fallos nuevos, si la persona lo ha permitido y hoy no se ha enviado nada. */
const sendFails = async () => {
  const c = failsChoice();
  const now = Date.now();
  if (!account || !failsAllowed() || now - (c.d || 0) < FAILS_DAY)
    return;
  const list = pendingFails();
  if (!list.length)
    return;
  const uid = account.uid;
  try {
    await commitWrites([setWrite('appErrors/' + uid, failDoc(list, now))]);
    if (account && account.uid == uid)
      keepChoice({ d: now, z: Math.max(...list.map(e => e.z)) });
  }
  catch (e) {
    /* las reglas no lo admiten si otro móvil de la cuenta ya envió los suyos hoy: mañana. Sin conexión, tras la siguiente sincronización */
    if (e.code != 'NETWORK' && account && account.uid == uid)
      keepChoice({ d: e.code == 'PERMISSION_DENIED' ? now : now - FAILS_DAY + FAILS_RETRY });
  }
};
/* la pregunta, una sola vez: se da por hecha al enseñarla. Cerrarla sin contestar es que no */
const askFails = () => {
  if (!account || failsChoice() || appBusy() || !pendingFails().length)
    return;
  keepChoice({ ok: 0, at: Date.now() });
  dialog('¿Nos avisas de los fallos?', 'Algo ha fallado en la app. Si quieres, puede avisarnos sola para que lo arreglemos: qué ha fallado, en qué parte, la versión y el tipo de móvil. Nunca tu usuario, tus registros ni nada que hayas escrito. Puedes cambiarlo en Ajustes → Soporte.', [['No enviar', 'failsNo', ''], ['Enviar', 'failsYes', '']]);
};
const chooseFails = ok => {
  if (!account)
    return;
  keepChoice({ ok: ok ? 1 : 0, at: Date.now() });
  if (ok)
    sendFails();
  else
    /* y lo que estuviera en la nube sin recoger, fuera */
    commitWrites([delWrite('appErrors/' + account.uid)]).catch(() => {
    });
  toast(ok ? 'Gracias. La app nos avisará si algo falla' : 'La app no enviará los fallos');
};
/* un avión de papel */
const planeIcon = html`
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
      stroke-linejoin="round">
    <path d="M20.5 3.5l-17 6.3 6.7 4 4 6.7zM20.5 3.5L10.2 13.8"/>
  </svg>`;
/** Ajustes → Soporte, debajo de Diagnóstico (profile/perfil lo pide aquí). */
failHooks.failsRow = () => account ? html`
  <label class="setting-row pf-fails">
    <span class="setting-icon">${planeIcon}</span>
    <span class="setting-label">
      Enviar los fallos de la app<small>Qué ha fallado, la versión y el tipo de móvil. Nunca tu usuario ni tus registros.</small>
    </span>
    <span><input type="checkbox" data-c="failsToggle"${raw(failsAllowed() ? ' checked' : '')}></span>
  </label>` : '';
/* — manejadores (registros A / C) — */
A.failsYes = () => chooseFails(1);
A.failsNo = () => chooseFails(0);
C.failsToggle = e => chooseFails(e.checked);
afterSync.push(async () => {
  askFails();
  await sendFails();
});
