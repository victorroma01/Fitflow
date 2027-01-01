/* ═══ system/supabase/index ═══
   Diagnóstico de la integración entre Firebase Authentication y Supabase, la biblioteca de alimentos (solo en la versión de pruebas;
   la app publicada no lo lleva). No sustituye al buscador de alimentos de la app. Lo abre la cinta «Versión de prueba»
   (system/paquete), que lo descarga entonces, con cualquier cuenta desde el 29-11-2026 (antes, solo la de admin), para validar también
   una normal: no da a nadie permisos de admin ni nada más de la app, y no cambia los claims de nadie. Aquí, la página, el informe y sus botones; las
   pruebas, en ronda.js (la API v1), tandas.js (la v2) y carga.js (varias cuentas a la vez).
   El token sale de cloud/auth (idToken: el getIdToken() de la app, que lo renueva si le quedan menos de 5 minutos) y solo va en la
   cabecera Authorization: no se enseña, no se guarda y no se escribe en ningún registro. Los resultados se guardan en la pestaña
   (comun.js, tabList), sin nada de la cuenta salvo si es la de admin y las horas de su sesión y de su token.
   Solo en español: es una herramienta para el propietario (tools/i18n.js no pide su inglés). Qué hace cada prueba, cómo se pasa y
   cómo quitarlo: README.md.
   Define: pageVersionText, pageVersionView, diagReport, diagReportView, diagView  · acciones/registros: 4
*/
import { signedIn } from '../../cloud/session.js';
import { html, raw } from '../../core/html.js';
import { A } from '../../core/registry.js';
import { toast } from '../../core/toast.js';
import { confirmDialog, fullPage, pgHead, sheet } from '../../core/ui.js';
import { APPV } from '../../core/util.js';
import { copyText } from '../files.js';
import { checkPageIfDue, newPrint, onPageVersion, PAGE_PRINT, pageHeld, pageKnown, pageStale } from '../paquete/version.js';
import { loadReport, loads, loadView } from './carga.js';
import { browserText, diag, diagBusy, diagSleep, SUPA_API, SUPA_ISSUER } from './comun.js';
import { medianText, ROUND_TESTS, roundChecks, roundPassed, roundResText, roundResultsView, rounds, roundTestName, roundTestView, roundText, roundTimes, tokenView, WARM_ROUNDS } from './ronda.js';
import { tandaReport, tandas, tandaView } from './tandas.js';
/** La versión del panel, en una línea (la página y el informe). */
const pageVersionText = () => !PAGE_PRINT ? 'sin huella' : PAGE_PRINT + (pageStale() ? ' · hay una nueva, la ' + newPrint() : pageKnown() ? ' · la última' : ' · sin comprobar');
/** El aviso de arriba del panel, si esta página es una copia vieja. */
const pageVersionView = () => pageStale() ? html`
  <div class="card supa-box supa-nueva" id="supa-nueva">
    <b>Hay una versión nueva de esta página</b>
    <small>
      Esta es la ${PAGE_PRINT}, y la publicada, la ${newPrint()}. Recarga antes de hacer pruebas: con esta, saldrían con el panel anterior.
    </small>
    <button class="primary w-full" data-a="pageReload"${raw(diagBusy() ? ' disabled' : '')}>Recargar</button>
  </div>` : '';
/** El informe, en texto: sin tokens, contraseñas ni datos personales (de cada cuenta, solo si es la de admin o una normal). */
const diagReport = () => {
  const out = ['StrataFit · diagnóstico de Firebase Authentication con Supabase (versión de pruebas)', 'Informe del ' + new Date().toLocaleString('es-ES') + ' · app ' + APPV + ' · panel ' + pageVersionText() + ' · ' + browserText(), 'Supabase geczdfrycywzziphetfk, esquema ' + SUPA_API.schema + ' · Firebase ' + SUPA_ISSUER, 'Sin tokens, contraseñas ni datos personales: de cada cuenta, solo si es la de admin o una normal.', '', 'Comprobaciones'];
  for (const c of roundChecks())
    out.push('· ' + c[0] + ': ' + c[1]);
  out.push('', 'Tiempos: mediana en ms y, entre paréntesis, cuántas rondas');
  ROUND_TESTS.forEach((t, i) => {
    const tm = roundTimes(i);
    out.push(i + 1 + '. ' + roundTestName(t) + ': en frío ' + medianText(tm.cold) + ' · en caliente ' + medianText(tm.warm));
  });
  out.push('En frío: la primera ronda de la página o la que llega tras más de 5 min sin llamadas. En caliente: las demás.', '', 'Rondas');
  for (const r of rounds.list) {
    out.push(roundText(r));
    ROUND_TESTS.forEach((t, i) => out.push('  ' + (i + 1) + '. ' + (r.res[i] ? roundResText(t, r.res[i]) : 'sin hacer')));
  }
  return out.concat(tandas.list.length ? tandaReport() : [], loads.list.length ? loadReport() : []).join('\n');
};
/** El informe (de la v1 y de la v2) y lo que se hace con él: copiarlo o borrar los resultados. */
const diagReportView = () => html`
  <h2 class="supa-h">Informe</h2>
  <button class="w-full" data-a="supaCopy">Copiar el informe</button>
  <button class="w-full mt-8" data-a="supaClear"${raw(diagBusy() ? ' disabled' : '')}>Borrar los resultados</button>
  <details class="supa-report mt-10"><summary>Ver el informe</summary><pre id="supa-informe">${diagReport()}</pre></details>`;
/** La página del diagnóstico. */
const diagView = () => {
  const last = rounds.list[rounds.list.length - 1];
  const off = raw(diagBusy() ? ' disabled' : '');
  const sum = diag.round ? 'Probando… ronda ' + diag.round.n + (diag.round.of > 1 ? ' (' + diag.round.k + ' de ' + diag.round.of + ')' : '') : last ? 'Ronda ' + last.n + ', ' + (last.cold ? 'en frío' : 'en caliente') + ': ' + roundPassed(last) + ' de ' + ROUND_TESTS.length + ' pasan' : '';
  return html`
    <div id="supa">
      ${pgHead('Supabase · diagnóstico')}
      ${pageVersionView()}
      <p class="muted m-n6-0-10">
        Versión de pruebas. En cada ronda, siete llamadas a la API de la biblioteca de alimentos: seis con la sesión de Firebase de esta cuenta y una sin ella. Mientras duren las pruebas, se abre con cualquier cuenta. No cambia nada en Firebase ni en Supabase, y el token no se enseña ni se guarda.
      </p>
      <div class="card supa-box">
        <div class="supa-kv"><span>Supabase</span><b>geczdfrycywzziphetfk · ${SUPA_API.schema}</b></div>
        <div class="supa-kv"><span>Firebase</span><b>${SUPA_ISSUER}</b></div>
        <div class="supa-kv" id="supa-version"><span>Versión del panel</span><b>${pageVersionText()}</b></div>
        ${tokenView()}
      </div>
      ${diag.err ? html`<p class="supa-err">${diag.err}</p>` : ''}
      <button class="primary w-full mt-10" data-a="supaRun"${off}>
        ${diag.round ? 'Probando…' : rounds.list.length ? 'Repetir las 7 pruebas' : 'Hacer las 7 pruebas'}
      </button>
      <button class="w-full mt-8" data-a="supaMeasure"${off}>Medir en caliente: ${raw(WARM_ROUNDS)} rondas seguidas</button>
      <button class="w-full mt-8" data-a="supaRenew"${off}>Renovar el token y repetir</button>
      <small class="muted d-block mt-6">
        Cada ronda gasta 5 de las 60 llamadas por minuto que Supabase deja a cada cuenta (la 6 y la 7 no cuentan). Las rondas se guardan en esta pestaña, sin el token: siguen ahí al cerrar la sesión y volver a entrar.
      </small>
      ${sum ? html`<p class="supa-sum" id="supa-sum">${sum}</p>` : ''}
      ${ROUND_TESTS.map(roundTestView)}
      ${rounds.list.length ? roundResultsView() : ''}
      ${tandaView()}
      ${loadView()}
      ${rounds.list.length || tandas.list.length || loads.list.length ? diagReportView() : ''}
    </div>`;
};
/* la página, otra vez, si sigue abierta */
diag.repaint = () => {
  const s = document.getElementById('sh');
  if (s && s.className == 'full' && s.querySelector('#supa'))
    sheet(diagView());
};
/* si se publica otra versión, el panel lo dice; y con una prueba en marcha, ni se mira ni se recarga (system/paquete) */
onPageVersion(() => {
  if (!diagBusy())
    diag.repaint();
});
pageHeld(diagBusy);
/* — manejadores (registros A / C / U) — */
A.openSupabaseDiag = () => {
  if (!signedIn()) {
    toast('Entra con una cuenta para usar el diagnóstico');
    return;
  }
  fullPage(diagView());
  checkPageIfDue();
};
A.supaCopy = async () => {
  /* algunos navegadores no contestan nunca si no dejan copiar: a los 3 s, se da por no copiado */
  const ok = await Promise.race([copyText(diagReport()), diagSleep(3e3)]);
  toast(ok ? 'Informe copiado' : 'No se ha podido copiar: el informe está en «Ver el informe»');
};
A.supaClear = () => {
  if (!diagBusy())
    confirmDialog('Borrar los resultados', 'Se borran las rondas, las tandas y las pruebas de carga guardadas en esta pestaña, y el informe se queda sin ellas.', 'supaClearConfirmed', 'Borrar');
};
A.supaClearConfirmed = () => {
  for (const l of [rounds, tandas, loads])
    l.clear();
  diag.repaint();
  toast('Resultados borrados');
};
