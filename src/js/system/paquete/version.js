/* ═══ system/paquete/version ═══
   ¿Es esta página la última publicada? (solo en la versión de pruebas; README.md, «La versión nueva»). La que se ve puede ser la que
   guardaba el móvil: su service worker la enseña al momento y descarga la nueva por detrás. build.py pone en la página su huella
   (<meta name="ff-pruebas">: las 10 primeras cifras del SHA-256 de la página y de todo lo que va con ella) y publica a su lado
   version.json con la misma: si no coinciden, hay una nueva. version.json no pasa por el service worker y se pide sin caché.
   No conoce a quien lo usa: la cinta (index.js) y el diagnóstico de Supabase se apuntan con onPageVersion.
   Define: PAGE_PRINT, pubPrint, pubAt, PUB_EVERY, PUB_WAIT, pageWatch, onPageVersion, pageHeld, pageKnown, newPrint, pageStale, checkPageVersion, checkPageIfDue, takeNewPage
*/
import { reloadApp } from '../../core/persist.js';
/** La huella de esta página: '' si no la lleva (la compila build.py --pruebas). */
export const PAGE_PRINT = (() => {
  const c = (document.querySelector('meta[name="ff-pruebas"]') || { getAttribute: () => '' }).getAttribute('content') || '';
  return /^[0-9a-f]{10}$/.test(c) ? c : '';
})();
/** La huella de la publicada ('' mientras no se sepa: sin conexión o sin version.json) y cuándo se miró por última vez. */
let pubPrint = '';
let pubAt = 0;
/** Cada cuánto, como mucho, se vuelve a mirar al volver a la página o al abrir el diagnóstico (ms). */
const PUB_EVERY = 6e4;
/** Lo que se espera a version.json (ms). */
const PUB_WAIT = 4e3;
/* quién quiere saber que ha cambiado lo que se sabe (changed) y si hay algo en marcha que una recarga cortaría (busy) */
/** @type {{ changed: (() => void)[], busy: () => boolean }} */
const pageWatch = { changed: [], busy: () => false };
/** Llama a `f` cuando cambia lo que se sabe de la versión publicada. @param {() => void} f */
export const onPageVersion = f => {
  pageWatch.changed.push(f);
};
/** Con `busy()` a true hay una prueba en marcha: ni se mira la versión al volver a la página ni se recarga. Sin él, lo dice.
    @param {() => boolean} [busy] */
export const pageHeld = busy => {
  if (busy)
    pageWatch.busy = busy;
  return pageWatch.busy();
};
/** ¿Se sabe ya cuál es la publicada? */
export const pageKnown = () => !!pubPrint;
/** La huella de la publicada, si es otra; si no, o si no se sabe, ''. */
export const newPrint = () => PAGE_PRINT && pubPrint && pubPrint != PAGE_PRINT ? pubPrint : '';
/** ¿Es esta página una copia vieja? Solo si se ha podido saber. */
export const pageStale = () => !!newPrint();
/** Mira la huella de la publicada y avisa si cambia lo que se sabe. */
export const checkPageVersion = async () => {
  if (!PAGE_PRINT)
    return;
  pubAt = Date.now();
  const before = pubPrint;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), PUB_WAIT);
  try {
    /* (con una dirección distinta cada vez: GitHub Pages también la guarda 10 minutos) */
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
    const j = r.ok ? await r.json() : null;
    if (j && typeof j.id == 'string' && /^[0-9a-f]{10}$/.test(j.id))
      pubPrint = j.id;
  }
  catch (e) {
    /* sin conexión o sin respuesta: se queda lo que se sabía */
  }
  finally {
    clearTimeout(t);
  }
  if (pubPrint != before)
    pageWatch.changed.forEach(f => f());
};
/** Lo mira si toca: sin una prueba en marcha y si hace PUB_EVERY que no se mira. */
export const checkPageIfDue = () => {
  if (!pageHeld() && Date.now() - pubAt > PUB_EVERY)
    checkPageVersion();
};
/** Cambia esta página por la nueva. Con un service worker, antes se pide a la red con ?fresh=: él la guarda en lugar de la vieja, con
    su código (como «Actualizar» en la app publicada); sin él, recargar ya la pide al servidor. Lo pendiente de guardar se escribe antes.
    @param {() => boolean} [still] si al tenerla ya no toca (se ha empezado a usar la app), no recarga */
export const takeNewPage = async (still) => {
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller)
      await fetch(location.pathname + '?fresh=' + Date.now(), { cache: 'reload' });
  }
  catch (e) {
    /* sin red: se recarga igual */
  }
  if (!still || still())
    reloadApp();
};
