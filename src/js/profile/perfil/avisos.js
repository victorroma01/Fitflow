/* ═══ profile/perfil/avisos ═══
   Versión de pruebas (pedido el 25-12-2026): Fallos y sugerencias, en una sola página. En Ajustes había dos opciones que venían a ser lo mismo,
   «Informar de un fallo», para escribir, y «Fallos y sugerencias», para ver lo enviado. Ahora arriba se cuenta algo (al elegir qué, se abre lo demás)
   y debajo están los avisos enviados, con su estado y su respuesta.
   Los campos, el envío y la lista son los de system/report, que pinta la página con esto (pruebas/parches/11-perfil.json).
   Define: noticeHooks
*/
import { html } from '../../core/html.js';
import { pgHead } from '../../core/ui.js';
const noticeHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** La página. `back`: la acción de su «←»; `kinds`: los tipos de aviso; `fields`: lo demás del aviso, o '' si aún no se ha elegido el tipo; `list`: los
    enviados. @param {string} back @param {any} kinds @param {any} fields @param {any} list */
noticeHooks.noticesPage = (back, kinds, fields, list) => html`
  <div id="rpp">
    ${pgHead('Fallos y sugerencias', back)}
    <p class="muted m-n6-0-14">Cuéntanos qué ha fallado, qué mejorarías o qué necesitas sobre tus datos. Te contestamos aquí mismo.</p>
    <label>¿Qué quieres contarnos?</label>
    ${kinds}
    ${fields ? html`${fields}<button class="primary w-full p-15 r-16 fs-16 mt-16" data-a="reportSend">Enviar</button>` : ''}
    <div class="section-label">Tus avisos</div>
    <div id="rpl">${list}</div>
  </div>`;
