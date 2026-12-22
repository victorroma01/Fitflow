/* ═══ nutrition/v5/messages ═══
   Nutrición V5 (solo en la versión de pruebas). Lo que se dice de la Librería en sus listas y en sus fichas: el texto de cada error
   de la API (sus nombres, en request.js), con «Reintentar» o «Volver a entrar» si tiene sentido, y la atribución que piden la
   licencia de los datos y Open Food Facts.
   Define: attributionLine, ERRORS, errorText, retryable, errorBlock
*/
import { say, tr } from '../../core/i18n.js';
import { html } from '../../core/html.js';
import { apiWaitLeft } from './request.js';
/** La atribución que piden la licencia de los datos (ODbL 1.0) y Open Food Facts donde se enseñan: al pie de la Librería, de
    cada lista y de cada ficha. Corta y discreta, con el texto que propone Open Food Facts y sus dos enlaces, el suyo y el de la
    licencia (decidido el 07-12-2026); la completa, con la copia de la base, está en el Aviso legal. Es igual en inglés. */
export const attributionLine = () => html`
  <p class="n5-attr">
    © <a href="https://world.openfoodfacts.org/data" target="_blank" rel="noopener noreferrer">Open Food Facts contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/"
        target="_blank" rel="noopener noreferrer">ODbL</a>
  </p>`;
/** Qué decir de cada error de la API (request.js). */
const ERRORS = {
  offline: 'Sin conexión. La Librería necesita internet; tus alimentos de «Alimentos» funcionan sin ella.',
  timeout: 'La Librería tarda demasiado en responder. Inténtalo otra vez.',
  session: 'Tu sesión ha caducado: vuelve a entrar para usar la Librería. Tus alimentos de «Alimentos» siguen disponibles.',
  changed: 'La Librería se acaba de actualizar. Vuelve a intentarlo.',
  forbidden: 'La Librería no permite esta consulta.',
  schema: 'La Librería no está disponible ahora mismo.',
  params: 'La Librería no ha aceptado esta consulta.',
  server: 'La Librería tiene un problema ahora mismo. Inténtalo en un momento.',
  net: 'No se ha podido consultar la Librería. Comprueba la conexión.',
  bad: 'La Librería ha devuelto algo que no se puede usar. Inténtalo más tarde.',
  daily: 'Has llegado al límite de consultas de hoy de la Librería. Mañana vuelve a funcionar; tus alimentos de «Alimentos» siguen disponibles.',
  global: 'La Librería ha llegado hoy a su límite de consultas. Mañana vuelve a funcionar; tus alimentos de «Alimentos» siguen disponibles.',
  blocked: 'Esta cuenta no puede usar ahora la Librería. Tus alimentos de «Alimentos» siguen disponibles.'
};
/** El texto de un error de la API (los de límite, con lo que falta para poder seguir). @param {any} e */
export const errorText = e => e == 'limit' || e == 'busy' ? say `Has hecho muchas consultas seguidas. Espera ${Math.max(1, apiWaitLeft())} s y vuelve a probar.`
  : e == 'ip' ? say `Hay muchas consultas desde esta conexión. Espera ${Math.max(1, apiWaitLeft())} s y vuelve a probar.` : tr(ERRORS[ /** @type {keyof ERRORS} */(e)] || ERRORS.net);
/** ¿Tiene sentido «Reintentar»? (no con la sesión, los permisos, el esquema, los cupos del día ni una cuenta bloqueada: repetir
    no lo arregla) @param {any} e */
const retryable = e => !['session', 'forbidden', 'schema', 'params', 'daily', 'global', 'blocked'].includes(e);
/** Un error, con «Reintentar» (la acción `act`) si tiene sentido, o «Volver a entrar» si la sesión ha caducado.
    @param {any} e @param {string} act */
export const errorBlock = (e, act) => html`
  <p class="n5-msg n5-err" role="alert">${errorText(e)}</p>
  ${e == 'session' ? html`<button class="primary w-full" data-a="reloginShow">Volver a entrar</button>` : retryable(e) ? html`<button class="w-full" data-a="${act}">Reintentar</button>` : ''}`;
