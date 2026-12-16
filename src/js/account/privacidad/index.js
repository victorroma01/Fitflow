/* ═══ account/privacidad ═══
   Solo en la versión de pruebas (pruebas/privacidad.js; README.md), pedido por el propietario el 16-12-2026: la protección de
   datos al día, con el consentimiento para los datos de salud más detallado, como en otras apps de entrenamiento. Los textos
   (la Política de privacidad 1.0.2 y el consentimiento informado 1.0.1, en español y en inglés) y sus versiones van en
   pruebas/parches.json (data/legal, i18n/en-legal y cloud/consent). Lo que cambia en la pantalla (account/login) también va
   en parches.json, que llama a lo que este módulo deja en globalThis.ffPruebas: la casilla del consentimiento, que dice qué
   abarca y que se puede retirar, y el aviso de que se ha ampliado. La app publicada no cambia.
   Define: healthConsentLabel, consentNote, privacyHooks
*/
import '../../i18n/en-privacidad.js';
import { html } from '../../core/html.js';
import { account } from '../../cloud/session.js';
import { LEGAL, consentOf, consentOk } from '../../cloud/consent.js';
/** El texto de la segunda casilla, al crear la cuenta y en la pantalla de la aceptación (account/login, consentChecks): el
    consentimiento explícito, qué datos abarca, para qué y que se puede retirar. La casilla sigue apareciendo sin marcar. */
const healthConsentLabel = () => html`
  <span>
    Doy mi consentimiento explícito para que StrataFit trate mis datos de salud (entrenamientos, alimentación, peso, medidas y lo que se calcula con ellos) solo para mi seguimiento, según el <button type="button"
        class="legal-link" data-a="openLegal" data-v="consent">Consentimiento informado</button>
    . Puedo retirarlo cuando quiera.
  </span>`;
/** El aviso de la pantalla de la aceptación (account/login, consentView) cuando la cuenta había dado el consentimiento, pero a
    una versión que ya no vale (la 1.0, antes de ampliarlo): que se ha ampliado y hay que volver a darlo. Si no, nada, y
    account/login dice lo de siempre. */
const consentNote = () => {
  const h = (consentOf(account && account.cs) || {}).h;
  if (!h || h.st !== 1)
    return '';
  /* lo que diría consentOk solo del consentimiento: con las condiciones vigentes en lugar de las que tenga la cuenta */
  const ok = consentOk(/** @type {any} */ ({ cs: { t: { v: LEGAL.terms.v, at: 1 }, h } }));
  return ok ? '' : html`
    Hemos ampliado el consentimiento para tratar tus datos de salud: ahora detalla qué datos son, para qué los usamos y para qué no. Léelo y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.`;
};
/* lo que llaman los parches (pruebas/parches.json) */
const privacyHooks = /** @type {any} */ (globalThis).ffPruebas || ( /** @type {any} */(globalThis).ffPruebas = {});
privacyHooks.healthConsentLabel = healthConsentLabel;
privacyHooks.consentNote = consentNote;
