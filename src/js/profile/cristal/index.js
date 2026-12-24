/* ═══ profile/cristal ═══
   Solo en la versión de pruebas (pruebas/cristal.js; README.md), pedido por el propietario el 23-12-2026: el estilo Cristal, como el
   Liquid Glass del iPhone. El aspecto es de css/pruebas/cristal, y la gota de la barra de pestañas, de gota.js; aquí está lo que depende de
   por dónde va la pantalla: lo que sube por debajo del botón de volver, o de la banda de arriba del iPhone, se funde con el fondo; y cuando
   el título grande de una página ya ha pasado, sale en pequeño junto al botón.
   Un solo aviso de desplazamiento, pasivo, que pone y quita clases cuando algo cambia. Con el estilo Clásico no hace nada.
   Lo llaman los parches (pruebas/parches/16-cristal.json) de core/ui y library/browse (rowTitle) y de profile/appearance (glassOne,
   glassWhat, glassNote).
   Define: crHooks, crRoot, CR_EDGE, crSet, pageScrolled
*/
import { html, raw } from '../../core/html.js';
import '../../i18n/en-cristal.js';
import './gota.js';
const crHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
const crRoot = document.documentElement;
/* a partir de cuántos píxeles de desplazamiento hay algo por debajo de lo de arriba */
const CR_EDGE = 6;
/** Pone o quita la clase `cls` de `el`, solo si cambia. @param {Element} el @param {string} cls @param {boolean} on */
const crSet = (el, cls, on) => {
  if (el.classList.contains(cls) != on)
    el.classList.toggle(cls, on);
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
/* sin niveles, desde el 24-12-2026 (lo pidió el propietario): Cristal es siempre el que era «Máximo». El nivel que cada uno tenga guardado
   no se toca: la app publicada sí los lleva, y es la misma cuenta */
crHooks.glassOne = true;
/** Ajustes → Estilo, en su botón: qué es el estilo Cristal. */
crHooks.glassWhat = () => 'Con la barra de cristal';
/** Ajustes → Estilo, debajo: qué hace el estilo elegido. @param {boolean} on Cristal, o Clásico */
crHooks.glassNote = on => on ? 'Se ve lo que pasa por debajo de la barra. Lo demás va liso, para que la app vaya más fluida.' : 'El aspecto de siempre, y el más ligero.';
document.addEventListener('scroll', e => {
  if (!crRoot.classList.contains('glass'))
    return;
  if (e.target == document)
    crSet(crRoot, 'cr-deep', scrollY > CR_EDGE);
  else if (e.target instanceof Element && e.target.matches('.sheet,.pt-view'))
    pageScrolled(e.target);
}, { capture: true, passive: true });
