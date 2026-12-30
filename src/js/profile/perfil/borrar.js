/* ═══ profile/perfil/borrar ═══
   Versión de pruebas (pedido el 30-12-2026): para «Borrar todos los datos» hay que escribir BORRAR, en mayúsculas, y después confirmarlo. Así no se borra
   nada por un toque de más. Es la misma pregunta en los tres sitios desde los que se abre: Ajustes, Privacidad y la pantalla que pide la aceptación.
   La pide profile/home (pruebas/parches/11-perfil.json), con lo que se va a borrar.
   Define: eraseHooks, shorten  · acciones/registros: 1
*/
import { $ } from '../../core/util.js';
import { html, raw } from '../../core/html.js';
import { tr } from '../../core/i18n.js';
import { U } from '../../core/registry.js';
import { dialog } from '../../core/ui.js';
import { enterAfterTap } from '../../system/android/campo.js';
const eraseHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** Como confirmDialog (core/ui), pero el botón que confirma no se enciende hasta que se escribe la palabra. @param {string} title @param {string} text
    @param {string} action @param {string} label */
eraseHooks.typedDialog = (title, text, action, label) => {
  dialog(title, html`
    <span class="erase-what">${raw(text)}</span>
    <label class="erase-ask" for="erw">Para confirmar, escribe <b>BORRAR</b> en mayúsculas.</label>
    <input id="erw" class="erase-word" type="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"
        maxlength="20" data-u="eraseWord">
  `, [['Cancelar', 'doNothing', ''], [label, action, 'erase-go']]);
  $('#dg .erase-go').disabled = true;
};
/* al ir a escribir, la ventana se queda en lo justo, sin lo que ya se ha leído: así cabe entera encima del teclado, con sus dos botones. Se encoge antes de entrar en el
   campo: el iPhone sube la pantalla según dónde estaba al entrar, y encogida después se quedaba demasiado arriba, con el título cortado */
const shorten = () => $('#dg .dialog-box').classList.add('erase-short');
enterAfterTap(t => t.id == 'erw', shorten);
document.addEventListener('focusin', e => {
  if (e.target instanceof HTMLElement && e.target.id == 'erw')
    shorten();
});
/* — manejadores (registros A / C / U) — */
U.eraseWord = v => {
  $('#dg .erase-go').disabled = String(v).trim() != tr('BORRAR');
};
