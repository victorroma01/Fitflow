/* ═══ system/supabase/version ═══
   La cinta «Versión de pruebas», sobre la barra de pestañas (con la sesión iniciada, el botón que abre el diagnóstico de Supabase),
   y si esta página es la última publicada (desde el 04-12-2026).
   La página que se ve puede ser una copia vieja: el service worker de la app publicada (su alcance, /Fitflow/, incluye /pruebas/)
   la guarda y la enseña al momento mientras descarga la nueva, sin avisar, y el navegador también la guarda (GitHub Pages deja 10
   minutos). El 04-12-2026, Chrome hizo así una prueba con el panel anterior. Por eso build.py pone en la página su huella (<meta
   name="ff-pruebas">: las 10 primeras cifras del SHA-256 de la página) y publica a su lado version.json con la misma: si la
   publicada no es esta, la cinta y el panel lo avisan con «Recargar», y la carga no empieza. version.json no pasa por el service
   worker (static/sw.js lo deja ir a la red) y se pide sin caché. Se mira al abrir la página, al volver a ella o abrir el panel
   (una vez por minuto como mucho, y no con una prueba en marcha) y al pulsar «Esperar y empezar».
   Define: PAGE_PRINT, pubPrint, pubAt, PUB_EVERY, PUB_WAIT, STALE_TEXT, pageStale, checkPageVersion, checkPageIfDue, pageVersionText, pageVersionView, testRibbon, startRibbon  · acciones/registros: 1
*/
import { signedIn } from '../../cloud/session.js';
import { html, raw } from '../../core/html.js';
import { A } from '../../core/registry.js';
import { toast } from '../../core/toast.js';
import { diag, diagBusy } from './comun.js';
/** La huella de esta página: '' si no la lleva (la compila build.py --pruebas). */
export const PAGE_PRINT = (() => {
  const c = (document.querySelector('meta[name="ff-pruebas"]') || { getAttribute: () => '' }).getAttribute('content') || '';
  return /^[0-9a-f]{10}$/.test(c) ? c : '';
})();
/** La huella de la publicada ('' mientras no se sepa: sin conexión o sin version.json) y cuándo se miró por última vez. */
let pubPrint = '';
let pubAt = 0;
/** Cada cuánto, como mucho, se vuelve a mirar al volver a la página o al abrir el panel (ms). */
const PUB_EVERY = 6e4;
/** Lo que se espera a version.json (ms). */
const PUB_WAIT = 4e3;
export const STALE_TEXT = 'Hay una versión nueva de esta página: recarga antes de empezar';
/** ¿Es esta página una copia vieja? Solo si se ha podido saber. */
export const pageStale = () => !!(PAGE_PRINT && pubPrint && pubPrint != PAGE_PRINT);
/** Mira la huella de la publicada y, si cambia lo que se sabe, rehace la cinta y el panel (este, sin una prueba en marcha). */
export const checkPageVersion = async () => {
  if (!PAGE_PRINT)
    return;
  pubAt = Date.now();
  const before = pubPrint;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), PUB_WAIT);
  try {
    const r = await fetch('version.json', { cache: 'no-store', signal: ctl.signal });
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
  if (pubPrint != before) {
    testRibbon();
    if (!diagBusy())
      diag.repaint();
  }
};
/** Lo mira si toca: sin una prueba en marcha y si hace PUB_EVERY que no se mira. */
export const checkPageIfDue = () => {
  if (!diagBusy() && Date.now() - pubAt > PUB_EVERY)
    checkPageVersion();
};
/** La versión del panel, en una línea (la página y el informe). */
export const pageVersionText = () => !PAGE_PRINT ? 'sin huella' : PAGE_PRINT + (pageStale() ? ' · hay una nueva, la ' + pubPrint : pubPrint ? ' · la última' : ' · sin comprobar');
/** El aviso de arriba del panel, si esta página es una copia vieja. */
export const pageVersionView = () => pageStale() ? html`
  <div class="card supa-box supa-nueva" id="supa-nueva">
    <b>Hay una versión nueva de esta página</b>
    <small>
      Esta es la ${PAGE_PRINT}, y la publicada, la ${pubPrint}. Recarga antes de hacer pruebas: con esta, saldrían con el panel anterior.
    </small>
    <button class="primary w-full" data-a="supaReload"${raw(diagBusy() ? ' disabled' : '')}>Recargar</button>
  </div>` : '';
/** Recargar con la página nueva. Con el service worker de la app (la página está en su alcance), antes se pide a la red con
    ?fresh=, que él guarda en lugar de la vieja (como «Actualizar» en la app); sin él, recargar ya la pide al servidor. */
A.supaReload = async (i, b) => {
  if (diagBusy()) {
    toast('Espera a que termine la prueba en marcha');
    return;
  }
  if (b) {
    b.disabled = true;
    b.textContent = 'Recargando…';
  }
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller)
      await fetch(location.pathname + '?fresh=' + Date.now(), { cache: 'reload' });
  }
  catch (e) {
    /* sin red: se recarga igual */
  }
  location.reload();
};
/** La cinta «Versión de pruebas» (abajo, sobre la barra de pestañas); con la sesión iniciada, es el botón del diagnóstico. Si
    la página es una copia vieja, a su lado, «Versión nueva · recargar». Se rehace al pintarse la app (al entrar o salir de la
    cuenta) y al saberse si hay una versión nueva. */
const testRibbon = () => {
  let el = document.getElementById('pruebas');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pruebas';
    el.className = 'pruebas-cinta';
    document.body.appendChild(el);
  }
  const on = String(signedIn()) + (pageStale() ? ' nueva' : '');
  if (el.dataset.on === on)
    return;
  el.dataset.on = on;
  el.innerHTML = html`
    ${signedIn()
      ? html`<button data-a="openSupabaseDiag" aria-label="Diagnóstico de Supabase (versión de pruebas)">Pruebas · Supabase</button>`
      : html`<span>Versión de pruebas</span>`}
    ${pageStale() ? html`<button class="pruebas-nueva" data-a="supaReload">Versión nueva · recargar</button>` : ''}`;
};
const startRibbon = () => {
  testRibbon();
  const app = document.getElementById('app');
  if (app)
    new MutationObserver(testRibbon).observe(app, { childList: true });
  checkPageVersion();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState == 'visible')
      checkPageIfDue();
  });
};
if (document.readyState == 'loading')
  document.addEventListener('DOMContentLoaded', startRibbon);
else
  startRibbon();
