/* ═══ account/privacidad ═══
   Solo en la versión de pruebas (pruebas/privacidad.js; README.md), pedido por el propietario el 16-12-2026: la protección de
   datos al día, con el consentimiento para los datos de salud más detallado, como en otras apps de entrenamiento. Los textos
   (la Política de privacidad y el consentimiento informado, en español y en inglés) y sus versiones van en
   pruebas/parches/07-privacidad.json (data/legal, i18n/en-legal y cloud/consent). Lo que cambia en la pantalla (account/login) también va
   en parches/07-privacidad.json, que llama a lo que este módulo deja en globalThis.ffPruebas: la casilla del consentimiento, que dice qué
   abarca y que se puede retirar, y el aviso de que se ha ampliado. También la edad mínima, 18 años (lo decidió el
   propietario el 05-12-2026; hasta entonces, 16): la casilla de las condiciones de uso, su aviso si falta y el de que las
   condiciones han cambiado. La app publicada no cambia.
   Define: healthConsentLabel, termsLabel, ageProblem, consentNote, privacyHooks
*/
import '../../i18n/en-privacidad.js';
import { html } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { account } from '../../cloud/session.js';
import { LEGAL, consentOf, consentOk } from '../../cloud/consent.js';
/** El texto de la segunda casilla, al crear la cuenta y en la pantalla de la aceptación (account/login, consentChecks): el
    consentimiento explícito, qué datos abarca, para qué y que se puede retirar. La casilla sigue apareciendo sin marcar. */
const healthConsentLabel = () => html`
  <span>
    Doy mi consentimiento explícito para que STRATAFIT Training & Nutrition trate mis datos de salud (entrenamientos, alimentación, peso, medidas y lo que se calcula con ellos) solo para mi seguimiento, según el <button type="button"
        class="legal-link" data-a="openLegal" data-v="consent">Consentimiento informado</button>
    . Puedo retirarlo cuando quiera.
  </span>`;
/** El texto de la primera casilla (account/login, consentChecks): las condiciones de uso, con la edad mínima, 18 años. */
const termsLabel = () => html`
  <span>
    Tengo 18 años o más y acepto las <button type="button" class="legal-link" data-a="openLegal" data-v="terms">Condiciones de uso</button>
    .
  </span>`;
/** Lo que dice account/login si falta esa casilla. */
const ageProblem = () => say `Para seguir, marca que tienes 18 años o más y que aceptas las condiciones de uso.`;
/** El aviso de la pantalla de la aceptación (account/login, consentView) cuando la cuenta había aceptado las condiciones o
    dado el consentimiento, pero a una versión que ya no vale: las condiciones de antes de la edad mínima de 18 años (las 1.0 y
    1.0.1) o el consentimiento de antes de ampliarlo (el 1.0). Dice qué ha cambiado y que hay que volver a marcar las casillas.
    Si no, nada, y account/login dice lo de siempre. */
const consentNote = () => {
  const { t, h } = consentOf(account && account.cs) || {};
  /* lo que diría consentOk de cada parte por separado: con la otra, la vigente */
  const healthOld = !!h && h.st === 1 && !consentOk(/** @type {any} */ ({ cs: { t: { v: LEGAL.terms.v, at: 1 }, h } }));
  const termsOld = !!t && !consentOk(/** @type {any} */ ({ cs: { t, h: { v: LEGAL.health.v, at: 1, st: 1 } } }));
  return healthOld && termsOld ? html`
    Hemos actualizado las condiciones de uso, que ahora piden 18 años o más, y ampliado el consentimiento para tratar tus datos de salud, que ahora detalla qué datos son, para qué los usamos y para qué no. Léelos y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.
  ` : healthOld ? html`
    Hemos ampliado el consentimiento para tratar tus datos de salud: ahora detalla qué datos son, para qué los usamos y para qué no. Léelo y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.
  ` : termsOld ? html`
    Hemos actualizado las condiciones de uso: ahora STRATAFIT Training & Nutrition es para personas de 18 años o más. Léelas y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.` : '';
};
/* lo que llaman los parches (pruebas/parches/07-privacidad.json) */
const privacyHooks = /** @type {any} */ (globalThis).ffPruebas || ( /** @type {any} */(globalThis).ffPruebas = {});
privacyHooks.healthConsentLabel = healthConsentLabel;
privacyHooks.termsLabel = termsLabel;
privacyHooks.ageProblem = ageProblem;
privacyHooks.consentNote = consentNote;
