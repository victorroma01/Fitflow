/* ═══ system/paquete ═══
   Solo en la versión de pruebas (la carga pruebas/paquete.js; README.md): cómo se abre y cómo se pone al día. Desde el 01-01-2027 va en
   el formato de la app publicada, partida en archivos que se cargan al usarlos y con su propio service worker (build.py, pruebas_build;
   pruebas/parches/28-paquete.json). Aquí, lo que hace la página:
   - la cinta «Versión de prueba», sobre la barra de pestañas: con la sesión iniciada, el botón del diagnóstico de Supabase
     (system/supabase), que se descarga al abrirlo;
   - si hay una versión nueva (version.js): al abrir la app, y mientras no se haya tocado nada, se cambia sola; si ya se está usando, la
     cinta lo avisa con «Versión nueva · recargar»;
   - el inglés de la versión de pruebas (i18n/en-pruebas), que solo se descarga con la app en inglés (core/lazy, loadEnglish).
   Define: pageHooks, OPENED_PLAIN, usedYet, renewing, NEW_KEY, testRibbon, renewPage, startRibbon  · acciones/registros: 1
*/
import { signedIn } from '../../cloud/session.js';
import { html } from '../../core/html.js';
import { tr } from '../../core/i18n.js';
import { lazyAction, lazyLoad } from '../../core/lazy.js';
import { A } from '../../core/registry.js';
import { W } from '../../core/state.js';
import { toast } from '../../core/toast.js';
import { checkPageIfDue, checkPageVersion, newPrint, onPageVersion, PAGE_PRINT, pageHeld, pageStale, takeNewPage } from './version.js';
const pageHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** Qué app es esta, para el informe de Diagnóstico. */
pageHooks.pageKind = 'versión de pruebas ' + PAGE_PRINT;
pageHooks.english = () => lazyLoad('en-pruebas', () => import('../../i18n/en-pruebas.js'));
lazyAction('supabase', () => import('../supabase/index.js'), ['openSupabaseDiag']);
/* ¿se ha abierto con su dirección de siempre? Con algo detrás (?a=peso, un acceso directo del icono), la app ya lo ha usado y, al
   recargar, no lo volvería a hacer */
const OPENED_PLAIN = !location.search && !location.hash;
/* ¿se ha tocado ya algo? Hasta entonces, cambiar la página por la nueva no interrumpe nada */
let usedYet = false;
for (const type of ['pointerdown', 'keydown', 'wheel'])
  window.addEventListener(type, () => {
    usedYet = true;
  }, { capture: true, passive: true, once: true });
/* ¿se está cambiando ya sola por la nueva? Entonces la cinta no lo avisa */
let renewing = false;
/* la versión por la que ya se ha recargado en esta pestaña: una vez por versión, para no dar vueltas si la web aún reparte la vieja */
const NEW_KEY = 'ffpr-nueva';
/** La cinta «Versión de prueba» (abajo, sobre la barra de pestañas); con la sesión iniciada, es el botón del diagnóstico. Si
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
  const fresh = pageStale() && !renewing;
  const on = String(signedIn()) + (fresh ? ' nueva' : '');
  if (el.dataset.on === on)
    return;
  el.dataset.on = on;
  el.innerHTML = html`
    ${signedIn()
      ? html`<button data-a="openSupabaseDiag" aria-label="Versión de prueba: diagnóstico de Supabase">Versión de prueba</button>`
      : html`<span>Versión de prueba</span>`}
    ${fresh ? html`<button class="pruebas-nueva" data-a="pageReload">Versión nueva · recargar</button>` : ''}`;
};
/** Al abrir la app con una versión que ya no es la última: se cambia sola, si no se ha tocado nada ni hay un entreno en marcha. */
const renewPage = async () => {
  const free = () => !usedYet && !W;
  if (!pageStale() || !OPENED_PLAIN || !free())
    return;
  try {
    if (sessionStorage.getItem(NEW_KEY) == newPrint())
      return;
    sessionStorage.setItem(NEW_KEY, newPrint());
  }
  catch (e) {
    /* sin sessionStorage no se sabría que ya se ha recargado: se queda la cinta */
    return;
  }
  renewing = true;
  testRibbon();
  await takeNewPage(free);
  /* si entretanto se ha empezado a usar, se queda esta y lo dice la cinta */
  renewing = free();
  testRibbon();
};
/** Recargar con la página nueva: la cinta y el aviso del diagnóstico. */
A.pageReload = async (i, b) => {
  if (pageHeld()) {
    toast('Espera a que termine la prueba en marcha');
    return;
  }
  if (b) {
    b.disabled = true;
    b.textContent = tr('Recargando…');
  }
  await takeNewPage();
};
const startRibbon = () => {
  testRibbon();
  onPageVersion(testRibbon);
  const app = document.getElementById('app');
  if (app)
    new MutationObserver(testRibbon).observe(app, { childList: true });
  checkPageVersion().then(renewPage);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState == 'visible')
      checkPageIfDue();
  });
};
/* con la app ya arrancada (core/boot, que va después de este módulo, deja window.__ffready), para no quitarle tiempo a la apertura */
setTimeout(() => Promise.resolve(/** @type {any} */ (window).__ffready).then(startRibbon));
