/* ═══ system/android/atras ═══
   Versión de pruebas: el botón y el gesto «atrás» de Android, tantas veces seguidas como haga falta. Lo cuenta su README.md.
   La app atiende «atrás» con entradas suyas en el historial: al volver a la anterior no se sale, se cierra lo de arriba (core/back). La publicada
   tiene una sola, y la vuelve a poner después de cada vuelta. Pero si una página añade alguna sin que se haya tocado nada desde la última vuelta
   atrás, Chrome se salta todas las suyas: con dos «atrás» seguidos, el segundo salía de la app.
   Aquí hay una por cada cosa que «atrás» va a cerrar (la pestaña, la página, la de dentro, la ventana…), y se pone al abrirla, que es cuando se ha tocado.
   Volver no añade nunca nada. Y mientras se hace el gesto, Chrome puede enseñar por debajo la pantalla que había al poner cada una, que es justo la
   que va a quedar.
   Define: backHooks, SPARE, SPARE_WORKOUT, stock, tapped, ownPop, trail, pageDepth, backDepth, backKeep
*/
import { backTarget } from '../../core/back.js';
import { logError } from '../../core/errors.js';
import { deviceOS } from '../../core/platform.js';
import { overviewMode, S, W, weightView } from '../../core/state.js';
import { $ } from '../../core/util.js';
const backHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* unas cuantas de más, por debajo de las otras, por si «atrás» abre algo en lugar de cerrarlo (una pregunta antes de perder unos cambios). Al no quedar
   nada que cerrar se quitan solas. En un entreno «atrás» no sale: lo avisa, y puede ser varias veces */
const SPARE = 2;
const SPARE_WORKOUT = 5;
/* cuántas entradas nuestras hay hasta la de ahora. Lo lleva escrito cada una ({ sf: 1 }, { sf: 2 }…), y así vale también tras recargar la página */
let stock = +(history.state && history.state.sf) || 0;
/* si se ha tocado algo desde la última vuelta atrás, también si la ha pedido la app: solo entonces se pueden añadir */
let tapped = false;
/* 1 mientras vuelve atrás la propia app: ese popstate no es del usuario */
let ownPop = 0;
/** Las páginas abiertas, una dentro de otra, por su clave (core/ui, data-pg): Ajustes y, dentro, Estilo. @type {string[]} */
let trail = [];
/* cuántas son, con el paso de dentro de la última, si lo tiene (data-back: un grupo de la Librería) */
const pageDepth = () => {
  const p = $('#sh .sheet');
  if (!p) {
    trail = [];
    return 0;
  }
  const key = p.dataset.pg || '';
  const back = p.querySelector('[aria-label="Volver"],[aria-label="Back"]');
  const at = trail.indexOf(key);
  if (!back || back.dataset.a == 'closeSheet')
    trail = [key];
  else if (at >= 0)
    trail.length = at + 1;
  else
    trail.push(...trail.length ? [] : [''], key);
  return trail.length + (p.querySelector('[data-back]') ? 1 : 0);
};
/** Cuántas entradas tiene que haber: ninguna si «atrás» sale de la app; si no, una por cada cosa que cerraría, y las de más. */
const backDepth = () => {
  if (!backTarget())
    return 0;
  const over = ['#wlc', '#upd', '#dg > *', '#tour', '.level-backdrop', '#f2w', '#mn .menu-panel:not(.out)'].filter(q => $(q)).length;
  return over + pageDepth() + (S.tab ? 1 : 0) + (overviewMode || weightView ? 1 : 0) + (W ? SPARE_WORKOUT : SPARE);
};
/** Pone las que faltan, si se puede, o vuelve atrás para quitar las que sobran. Sin ninguna se ponen siempre: no hay ninguna que perder, y valdrán en
    cuanto se toque algo. */
const backKeep = () => {
  if (ownPop)
    return;
  const need = backDepth();
  try {
    if (need < stock) {
      ownPop = 1;
      history.go(need - stock);
    }
    else if (tapped || !stock)
      while (stock < need)
        history.pushState({ sf: ++stock }, '');
  }
  catch (e) {
    logError('historial (atrás)', e);
  }
};
/* (el iPhone no tiene botón «atrás»: core/back, I-20) */
if (deviceOS() != 'ios') {
  /* lo que para el navegador es tocar algo: levantar el dedo sin haber desplazado nada, el ratón o el teclado */
  for (const w of ['pointerup', 'mousedown', 'keydown'])
    document.addEventListener(w, () => {
      tapped = true;
      backKeep();
    }, { capture: true, passive: true });
  window.addEventListener('popstate', e => {
    const was = stock;
    stock = +(e.state && e.state.sf) || 0;
    tapped = false;
    if (ownPop)
      ownPop = 0;
    /* (hacia delante, con el botón del navegador, no hay nada que cerrar) */
    else if (stock < was) {
      const t = backTarget();
      try {
        /* si Chrome ya ha enseñado cómo se va lo de arriba, siguiendo al dedo, no se mueve otra vez (core/pantallas) */
        if (t && e.hasUAVisualTransition && backHooks.byFinger)
          backHooks.byFinger(t.go);
        else if (t)
          t.go();
      }
      catch (x) {
        logError('atrás', x);
      }
    }
    backKeep();
  });
  /* cada vez que se abre o se cierra algo (pantalla, hoja, un paso dentro de ella, ventana, menú, recorrido…), se revisa */
  const mo = new MutationObserver(backKeep);
  for (const q of ['#app', '#sh', '#dg', '#mn'])
    mo.observe($(q), { childList: true, subtree: q == '#sh' });
  mo.observe(document.body, { childList: true });
  backKeep();
}
