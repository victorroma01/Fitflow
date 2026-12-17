/* ═══ nutrition/v5/fab ═══
   Nutrición V5 (solo en la versión de pruebas). El botón + de Nutrición (el menú flotante del diseño V5): un círculo blanco de
   44 px con un + negro, centrado encima de la barra de pestañas, solo en la pestaña Nutrición (no durante un entreno, en
   Overview, con algo encima ni mientras se escribe en un campo de la pestaña: el teclado lo taparía o lo subiría). Al tocarlo
   se abre el menú: sus tres acciones, Añadir, Guardar plato y Escanear, salen en abanico desde el centro con un pequeño rebote
   (420 ms, una tras otra con 35 ms de diferencia; su nombre aparece al llegar) sobre el fondo oscurecido (negro, más oscuro
   abajo y más claro arriba del todo), y el + gira −45° y se vuelve rojo (una X). Se cierra con la X, tocando fuera, al elegir
   una acción, con «atrás» y con Escape: las acciones vuelven al + más deprisa (240 ms) y se apagan al llegar. Si se toca el +
   mientras se cierra, vuelve a abrirse desde donde iba. Los tiempos y las curvas, en css/pruebas/nutricion5.css.
   El menú abierto va en la capa de los avisos (#dg, core/ui): así «atrás» lo cierra (core/back), el foco entra en él y vuelve
   al botón al cerrarse, deslizar no hace nada mientras está y lo que sale solo (el recorrido, los avisos) espera a que se cierre.
   Define: FAB_ID, CLOSE_MS, closeTimer, fabEl, menuEl, TYPING_IN_APP, typingInApp, fabWanted, syncTimer, fabSync, fabSyncSoon, reduced, closeMenu, menuAction  · acciones/registros: 5
*/
import { S, W, overviewMode } from '../../core/state.js';
import { $ } from '../../core/util.js';
import { A } from '../../core/registry.js';
import { backTarget } from '../../core/back.js';
import { html } from '../../core/html.js';
import { ico, isOpen } from './state.js';
import { openSheet } from './sheet.js';
const FAB_ID = 'n5fab';
/** Lo que tarda en cerrarse el menú (su transición más larga, con margen; ms). */
const CLOSE_MS = 300;
/** @type {any} el cierre en curso (quitar el menú al acabar su animación) */
let closeTimer = 0;
/** @returns {HTMLButtonElement | null} */
const fabEl = () => /** @type {any} */ (document.getElementById(FAB_ID));
/** @returns {HTMLElement | null} */
const menuEl = () => document.querySelector('#dg .n5-fab-menu');
/* escribir en un campo de la pestaña (los gramos de un alimento anotado…) */
const TYPING_IN_APP = '#app input:not([type=checkbox]):not([type=radio]):not([type=range]), #app textarea, #app select';
const typingInApp = () => {
  const a = document.activeElement;
  return !!a && !!a.matches && a.matches(TYPING_IN_APP);
};
/** ¿Tiene que verse el botón? En Nutrición, sin entreno, sin Overview, con la barra de pestañas a la vista, sin el inicio de
    sesión, la bienvenida, el recorrido ni el aviso de versión delante, y sin escribir en un campo. */
/* con el recorrido de la versión de pruebas (system/recorrido, que marca el suyo con data-fab), sí: queda debajo de su capa
   oscura, no se puede tocar y uno de sus pasos lo ilumina */
const fabWanted = () => S.tab == 1 && !W && !overviewMode && !!$('nav') && $('nav').style.display != 'none' && !$('#lgw') && !$('#wlc') && !$('#tour:not([data-fab])') && !$('#upd') && !typingInApp();
/** @type {any} */
let syncTimer = 0;
/** Pone o quita el botón según fabWanted (lo crea la primera vez, ya con el idioma de la app). */
const fabSync = () => {
  const want = fabWanted();
  let b = fabEl();
  if (!b && want) {
    document.body.insertAdjacentHTML('beforeend', html`
      <button id="${FAB_ID}" class="n5-fab" data-a="n5FabOpen" aria-label="Añadir: abre el menú" aria-haspopup="dialog"
          aria-expanded="false">${ico('plus', 24, 2.5)}</button>`);
    b = fabEl();
  }
  if (b)
    b.hidden = !want;
  document.body.classList.toggle('n5-fab-on', want);
  if (!want && menuEl())
    closeMenu(true);
};
/* después de lo que lo cambia (pintar, abrir algo, el foco): una vez, al final */
const fabSyncSoon = () => {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(fabSync, 0);
};
/* lo que puede cambiarlo: pintar la app (#app), lo que se pone delante (hijos de <body>) y el foco */
if (typeof MutationObserver != 'undefined') {
  const mo = new MutationObserver(fabSyncSoon);
  const app = document.getElementById('app');
  if (app)
    mo.observe(app, { childList: true });
  mo.observe(document.body, { childList: true });
}
document.addEventListener('focusin', fabSyncSoon);
document.addEventListener('focusout', fabSyncSoon);
/** ¿Sin animaciones? (Ajustes o el sistema) */
const reduced = () => document.documentElement.classList.contains('reduce-motion') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
/** Cierra el menú: con su animación o, con `now`, al momento. @param {boolean} now */
const closeMenu = now => {
  const m = menuEl();
  const b = fabEl();
  if (b)
    b.setAttribute('aria-expanded', 'false');
  if (!m)
    return;
  const clear = () => {
    if (m.isConnected)
      $('#dg').innerHTML = '';
  };
  if (now || reduced()) {
    clear();
    return;
  }
  m.classList.remove('open');
  m.classList.add('closing');
  clearTimeout(closeTimer);
  closeTimer = setTimeout(clear, CLOSE_MS);
};
/** Elegir una acción: el menú se cierra ya, el foco vuelve al botón (al que vuelve también al cerrar la hoja) y se abre lo
    elegido. @param {() => void} go */
const menuAction = go => {
  closeMenu(true);
  const b = fabEl();
  if (b)
    b.focus({ preventScroll: true });
  go();
};
/* Escape: cierra el menú o, con la hoja V5 abierta y nada encima, hace lo que «atrás» */
document.addEventListener('keydown', e => {
  if (e.key != 'Escape' || e.defaultPrevented)
    return;
  if (menuEl()) {
    e.preventDefault();
    closeMenu(false);
    return;
  }
  if (isOpen() && !$('#dg').firstChild) {
    const t = backTarget();
    if (t && t.k == 'hoja') {
      e.preventDefault();
      t.go();
    }
  }
});
/* — manejadores (registros A / C / U) — */
A.n5FabOpen = () => {
  const dg = $('#dg');
  const old = menuEl();
  /* tocado mientras se cierra: se abre otra vez desde donde va (las transiciones siguen desde ahí) */
  if (old && old.classList.contains('closing') && fabWanted()) {
    clearTimeout(closeTimer);
    old.classList.remove('closing');
    old.classList.add('open');
    const b = fabEl();
    if (b)
      b.setAttribute('aria-expanded', 'true');
    return;
  }
  if (!dg || dg.firstChild || !fabWanted())
    return;
  dg.innerHTML = html`
    <div class="n5-fab-menu" role="dialog" aria-modal="true" aria-label="Añadir a Nutrición">
      <div class="n5-fab-shade" data-a="n5FabClose" aria-hidden="true"></div>
      <button class="n5-fab-act n5-a1" data-a="n5FabAdd"><span>Añadir</span>${ico('plus', 22, 2)}</button>
      <button class="n5-fab-act n5-a2" data-a="n5FabSave"><span>Guardar plato</span>${ico('bookmark', 20)}</button>
      <button class="n5-fab-act n5-a3" data-a="n5FabScan"><span>Escanear</span>${ico('scan', 22)}</button>
      <button class="n5-fab n5-fab-x" data-a="n5FabClose" aria-label="Cerrar el menú" aria-expanded="true">${ico('plus', 24, 2.5)}</button>
    </div>`;
  const b = fabEl();
  if (b)
    b.setAttribute('aria-expanded', 'true');
  const m = menuEl();
  if (m) {
    /* con el menú ya pintado cerrado, la clase «open» lo abre con sus transiciones */
    m.getBoundingClientRect();
    m.classList.add('open');
  }
};
A.n5FabClose = () => closeMenu(false);
A.n5FabAdd = () => menuAction(() => openSheet('foods'));
A.n5FabSave = () => menuAction(() => openSheet('dishes', null, 'save'));
A.n5FabScan = () => menuAction(() => openSheet('foods', null, 'scan'));
