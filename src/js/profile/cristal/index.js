/* ═══ profile/cristal ═══
   Solo en la versión de pruebas (pruebas/cristal.js; README.md), pedido por el propietario el 23-12-2026: el estilo Cristal, más cerca
   del Liquid Glass del iPhone. El aspecto es de css/pruebas/cristal; aquí está lo que depende de por dónde va la pantalla:
   - La barra de pestañas se encoge al bajar con el dedo y vuelve a su tamaño al subir, al llegar arriba y al tocarla.
   - Lo que sube por debajo del botón de volver, o de la banda de arriba del iPhone, se funde con el fondo; y cuando el título grande de
     una página ya ha pasado, sale en pequeño junto al botón.
   Un solo aviso de desplazamiento, pasivo, que pone y quita clases cuando algo cambia: lo que se mueve lo mueve el navegador (transform
   y opacity). Con el estilo Clásico no hace nada.
   Lo llaman los parches (pruebas/parches/16-cristal.json) de core/ui, library/browse (rowTitle) y core/tabbar (tabName).
   Define: crHooks, crRoot, crBar, CR_EDGE, CR_REST, CR_RUN, CR_USER, crY, crRun, crMoved, crX, crHold, crSet, minTabs, tabScrolled, pageScrolled
*/
import { $ } from '../../core/util.js';
import { html, raw } from '../../core/html.js';
const crHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
const crRoot = document.documentElement;
const crBar = $('nav');
/* a partir de cuántos píxeles de desplazamiento hay algo por debajo de lo de arriba */
const CR_EDGE = 6;
/* más arriba de aquí, la barra siempre entera */
const CR_REST = 40;
/* lo que hay que recorrer seguido hacia un lado para que la barra cambie: un temblor del dedo no la mueve */
const CR_RUN = 22;
/* cuánto después del dedo (o de la rueda) un desplazamiento sigue siendo suyo: la inercia avisa en cada fotograma (ms) */
const CR_USER = 160;
/* por dónde iba la pestaña, lo recorrido seguido hacia el mismo lado y cuándo la movió el usuario por última vez */
let crY = 0;
let crRun = 0;
let crMoved = -1e9;
/* el dedo sobre la barra encogida: dónde se puso y, si se queda, cuándo crece (temporizador) */
let crX = 0;
let crHold = 0;
/** Pone o quita la clase `cls` de `el`, solo si cambia. @param {Element} el @param {string} cls @param {boolean} on */
const crSet = (el, cls, on) => {
  if (el.classList.contains(cls) != on)
    el.classList.toggle(cls, on);
};
/** Encoge la barra de pestañas (`on`) o la deja entera. @param {boolean} on */
const minTabs = on => crSet(crRoot, 'cr-min', on);
/* la pestaña se ha desplazado. Si no ha sido el usuario (al cambiar de pestaña, al volver de Overview), la barra se queda como está */
const tabScrolled = () => {
  /* sin contar el rebote de arriba y el de abajo */
  const y = Math.max(0, Math.min(scrollY, crRoot.scrollHeight - innerHeight));
  const d = y - crY;
  crY = y;
  crSet(crRoot, 'cr-deep', y > CR_EDGE);
  const now = performance.now();
  const user = now - crMoved < CR_USER;
  if (user)
    crMoved = now;
  crRun = !user ? 0 : crRun * d > 0 ? crRun + d : d;
  /* en el entreno y en Overview no hay barra: al volver, sigue como se dejó */
  if (crBar.style.display == 'none')
    return;
  if (y <= CR_REST || crRun < -CR_RUN)
    minTabs(false);
  else if (crRun > CR_RUN)
    minTabs(true);
};
/* una página (o una ventana de abajo) se ha desplazado; también la que se va o se queda debajo en un cambio de pantalla, que
   core/pantallas pone en su capa y en el punto en que estaba. @param {Element} p */
const pageScrolled = (/** @type {Element} */ p) => {
  crSet(p, 'cr-deep', p.scrollTop > CR_EDGE);
  const row = p.querySelector('.cr-top');
  const title = row && p.querySelector('h1,h2');
  crSet(p, 'cr-titled', !!title && title.getBoundingClientRect().bottom < row.getBoundingClientRect().bottom);
};
/** El título de una página, en pequeño, para su fila de volver (core/ui, backRow; `t`, ya en HTML). Sin él, nada. Los lectores de
    pantalla ya leen el grande. @param {string} [t] */
crHooks.rowTitle = t => t ? html`<span class="cr-title" aria-hidden="true">${raw(t)}</span>` : '';
/** El nombre de una pestaña de la barra, en su elemento (core/tabbar): se apaga cuando la barra se encoge. @param {string} t */
crHooks.tabName = t => html`<bdi class="tab-name">${raw(t)}</bdi>`;
document.addEventListener('scroll', e => {
  if (!crRoot.classList.contains('glass'))
    return;
  if (e.target == document)
    tabScrolled();
  else if (e.target instanceof Element && e.target.matches('.sheet,.pt-view'))
    pageScrolled(e.target);
}, { capture: true, passive: true });
for (const type of ['touchmove', 'wheel'])
  document.addEventListener(type, () => crMoved = performance.now(), { capture: true, passive: true });
/* la barra encogida vuelve a su tamaño al mantenerla pulsada, al arrastrar por ella (la burbuja ya va con el dedo: core/tabbar) y al
   cambiar de pestaña. Con un toque corto espera a que acabe: si creciera bajo el dedo, un toque al borde caería en la de al lado */
crBar.addEventListener('pointerdown', e => {
  crX = e.clientX;
  clearTimeout(crHold);
  crHold = setTimeout(() => minTabs(false), 120);
});
crBar.addEventListener('pointermove', e => {
  if (e.buttons && Math.abs(e.clientX - crX) > 6)
    minTabs(false);
});
for (const type of ['pointerup', 'pointercancel'])
  crBar.addEventListener(type, () => clearTimeout(crHold));
crBar.addEventListener('click', () => minTabs(false));
