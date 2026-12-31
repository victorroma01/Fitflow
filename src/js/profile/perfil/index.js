/* ═══ profile/perfil ═══
   Versión de pruebas (pedido el 22-12-2026): Perfil, más simple. Cada cosa se abre con un toque, sin desplegables. Lo cuenta su
   README.md.
   - Arriba, junto al título, el icono de Ajustes, con un punto si hay una respuesta nueva en Fallos y sugerencias.
   - La ficha: la foto, el usuario, sus entrenos y su edad, altura y peso; debajo, Datos biométricos (biometricos.js), con el gasto
     diario, y Medidas (medidas.js), con la fecha de la última (23-12-2026).
   - El plan no está: se ve y se cambia en Workout, y aquí se repetía (lo quitó el propietario al verlo).
   - Análisis mensual y, para el admin, Administración. Los logros están en el Dashboard desde el 24-12-2026 (dashboard/logros), y
     «Exportar datos (CSV)», en Ajustes → Datos, junto a la copia de seguridad.
   - Abajo del todo, Información (Privacidad y Aviso legal), Contacto (system/contacto) y Compartir App (system/compartir), estos dos desde el
     25-12-2026, y, al final, «Cerrar sesión»: Información y «Cerrar sesión» salen de Ajustes (23-12-2026).
   Ajustes tiene, en su lugar, Soporte (supportCard): «Fallos y sugerencias» (avisos.js), donde también se informa de un fallo, y «Diagnóstico». Y, lo último,
   Datos, con «Borrar todos los datos» aparte, que pide escribir una palabra (borrar.js, 30-12-2026).
   Lo que otras pantallas dicen de dónde están estas cosas, en movedTexts.
   Todo lo pinta profilePage, que va en lugar de profileTab (profile/home) por un parche (pruebas/parches/11-perfil.json). Los
   datos y sus acciones son los de siempre: nada de lo guardado cambia.
   Define: profileHooks, lineIcon, trendIcon, newsLine, settingsButton, photoButton, trainedLine, bodyFigures, personCard, profileRow, analysisNote, profileRows, legalRows  · acciones/registros: 2
*/
import { html, raw } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { errorLog } from '../../core/errors.js';
import { icon } from '../../core/icons.js';
import { A } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { dialog } from '../../core/ui.js';
import { APPV, LOCALE, dayKey, fmtDateShort, roundInt, safeImage } from '../../core/util.js';
import { acctName, isAdmin } from '../../cloud/session.js';
import { reportsUnseen } from '../../system/report.js';
import { analysisFrom } from '../home.js';
import { tdee } from '../../nutrition/diet.js';
import { measureList } from '../../extras/measures.js';
import './avisos.js';
import './borrar.js';
import { bioText } from './biometricos.js';
import { askBodyPhoto } from './medidas.js';
import '../../i18n/en-perfil.js';
const profileHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** Un icono propio, con el trazo de los de la app (core/icons). @param {string[]} paths @param {number} [size] */
export const lineIcon = (paths, size = 20) => html`
  <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
      stroke-linejoin="round">${paths.map(d => html`<path d="${d}"></path>`)}</svg>`;
/* el del análisis mensual: una línea que sube, con sus ejes (hasta ahora llevaba el del código de barras) */
const trendIcon = lineIcon(['M4 4v14.5A1.5 1.5 0 0 0 5.5 20H20', 'M8 14.5l3.6-4.2 3 2.4L19.5 7', 'M15.8 7h3.7v3.7']);
/** «1 respuesta nueva», o '' si no hay ninguna sin ver en Fallos y sugerencias. */
const newsLine = () => {
  const n = reportsUnseen();
  return n ? say `${n}${n == 1 ? ' respuesta nueva' : ' respuestas nuevas'}` : '';
};
/** Ajustes: solo su icono, con un punto si dentro (Soporte) hay una respuesta nueva. */
const settingsButton = () => {
  const news = newsLine();
  return html`
    <button class="pf-settings" data-a="openSettings" aria-label="${news ? say `Ajustes, ${news}` : 'Ajustes'}">
      ${icon('gear', 24)}
      ${news ? html`<i class="pf-dot"></i>` : ''}
    </button>`;
};
/** La foto o, sin ella, la cámara. Lo que pasa al tocarla, en A.profilePhoto. */
const photoButton = () => {
  const img = safeImage(S.profile.img);
  return html`
    <button class="avatar pf-photo fs-0 p-0" data-a="profilePhoto" aria-label="Foto de perfil">
      ${img ? html`<img src="${img}" alt="" class="w-full h-full of-cover d-block">` : html`${icon('camera', 30)}<small>Añadir foto</small>`}
    </button>
    <input type="file" accept="image/*" data-c="photoFile" hidden id="avf">`;
};
/** Bajo el nombre: cuántos entrenos lleva y desde cuándo. */
const trainedLine = () => {
  const days = (S.logs || []).map(l => String(l && l.d || '')).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
  if (!days.length)
    return 'Aún sin entrenos';
  const since = fmtDateShort(days[0], days[0].slice(0, 4) == dayKey(new Date()).slice(0, 4) ? { month: 'long' } : { month: 'long', year: 'numeric' });
  return days.length == 1 ? say `1 entreno, en ${since}` : say `${days.length} entrenos desde ${since}`;
};
/** Las cifras de la ficha: [valor o '', unidad]. */
const bodyFigures = () => {
  const bio = S.biometrics || {};
  return [['age', 'años'], ['h', 'cm'], ['w', 'kg']].map(([k, unit]) => [bioText(bio[k]), unit]);
};
const personCard = () => {
  const figures = bodyFigures();
  const spend = tdee();
  const list = measureList();
  const last = list[list.length - 1];
  return html`
    <div class="card pf-card">
      <div class="pf-who">
        ${photoButton()}
        <div class="pf-name">
          <b>${acctName()}</b>
          <small>${trainedLine()}</small>
          ${isAdmin() ? html`<small class="pf-role">Administrador</small>` : ''}
          ${figures.every(f => !f[0]) ? '' : html`
            <span class="pf-figures">${figures.map(f => html`<span><b>${f[0] || '—'}</b><small>${f[1]}</small></span>`)}</span>`}
        </div>
      </div>
      ${profileRow(icon('scale', 20), 'Datos biométricos', 'openBody', spend ? { value: html`${roundInt(spend.td).toLocaleString(LOCALE, { useGrouping: true })} kcal` } : { note: 'Complétalos', news: true })}
      ${profileRow(icon('ruler', 20), 'Medidas', 'openMeasures', { value: last ? fmtDateShort(last.d, { day: 'numeric', month: 'short' }) : 'Sin registros' })}
    </div>`;
};
/** Una fila: su icono, su nombre y a dónde lleva (`v`, su data-v). Si los hay, una cifra a la derecha (`value`) y un aviso debajo
    (`note`; con `news`, resaltado). `act`: sin la flecha, porque no abre ninguna página; `red`: además, en rojo.
    @param {any} ic @param {string} label @param {string} action
    @param {{ value?: any, note?: any, news?: boolean, v?: string, act?: boolean, red?: boolean }} [o] */
export const profileRow = (ic, label, action, o = {}) => html`
  <button class="setting-row" data-a="${action}"${o.v ? html` data-v="${o.v}"` : ''}>
    <span class="setting-icon${o.red ? ' red' : ''}">${ic}</span>
    <span class="setting-label pf-label${o.red ? ' red' : ''}">
      ${label}
      ${o.note ? html`<small class="${o.news ? 'pf-news' : ''}">${o.note}</small>` : ''}
    </span>
    ${o.value ? html`<span class="setting-value">${o.value}</span>` : ''}
    ${o.act || o.red ? '' : icon('chr', 18)}
  </button>`;
/** El análisis de cada mes: desde cuándo se puede ver, si aún no ha pasado el primero. */
const analysisNote = () => {
  const from = analysisFrom()[1];
  return !from ? 'Tras tu primer mes de uso' : from > dayKey(new Date()) ? say `Desde el ${fmtDateShort(from, { day: 'numeric', month: 'long' })}` : '';
};
const profileRows = () => html`
  <div class="card setting-group pf-rows">
    ${profileRow(trendIcon, 'Análisis mensual', 'openAnalysis', { note: analysisNote() })}
    ${isAdmin() ? profileRow(icon('adm', 20), 'Administración', 'openAdmin', { note: profileHooks.adminNote ? profileHooks.adminNote() : '', news: true }) : ''}
  </div>`;
/** Información: las dos páginas legales (profile/legal), que al cerrarse vuelven aquí. */
const legalRows = () => html`
  <div class="section-label">Información</div>
  <div class="card setting-group">
    ${profileRow(icon('shd', 20), 'Privacidad', 'openLegal', { v: 'privacy' })}
    ${profileRow(icon('doc', 20), 'Aviso legal', 'openLegal', { v: 'terms' })}
  </div>`;
/** La pestaña Perfil (profile/home la pide aquí en lugar de la suya). */
profileHooks.profilePage = () => {
  setTimeout(askBodyPhoto, 0);
  return html`
    <div class="page-head"><h1>Perfil</h1>${settingsButton()}</div>
    ${personCard()}
    ${profileRows()}
    ${legalRows()}
    ${profileHooks.contactCard ? profileHooks.contactCard() : ''}
    ${profileHooks.shareCard ? profileHooks.shareCard() : ''}
    <div class="card setting-group pf-signout">${profileRow(icon('out', 20), 'Cerrar sesión', 'signOut', { red: true })}</div>
    <div class="brand" aria-label="${say `StrataFit, versión ${APPV}`}">
      <span class="brand-word">STRATAFIT</span>
      <span class="brand-version">V${raw(APPV)}</span>
    </div>`;
};
/** Ajustes → Soporte (profile/settings lo pide aquí). */
profileHooks.supportCard = () => {
  const errors = errorLog().length;
  return html`
    <div class="section-label">Soporte</div>
    <div class="card setting-group">
      ${profileRow(icon('bug', 20), 'Fallos y sugerencias', 'openMyReports', { note: newsLine(), news: true })}
      ${profileRow(icon('pulse', 20), 'Diagnóstico', 'openDiagnostics', { value: errors ? say `${errors}${errors == 1 ? ' error' : ' errores'}` : '' })}
      ${profileHooks.failsRow ? profileHooks.failsRow() : ''}
    </div>`;
};
/** Ajustes, lo último, debajo de Datos: «Borrar todos los datos», aparte (profile/settings lo pide aquí). */
profileHooks.eraseCard = () => html`
  <div class="card setting-group pf-erase">${profileRow(icon('del', 20), 'Borrar todos los datos', 'resetAllAsk', { red: true })}</div>`;
/** Lo que dicen otras pantallas de dónde están las cosas que han cambiado de sitio: al enviar un aviso (system/report) y al contestarlo
    (account/reports), en la bienvenida (system/welcome), si algo falla (core/boot), si el servidor no deja eliminar la cuenta (account/privacy) y si se
    entra con otra (account/login). */
profileHooks.movedTexts = {
  sent: 'Enviado. Te contestaremos en Ajustes → Fallos y sugerencias',
  reply: 'La verá el usuario en Ajustes → Fallos y sugerencias',
  welcome: 'StrataFit está en fase de pruebas, así que puede haber errores. Si encuentras alguno, cuéntanoslo en Ajustes → Fallos y sugerencias: nos ayuda mucho a mejorarla.',
  fail: 'Algo ha fallado. Si se repite, cuéntalo en Ajustes → Fallos y sugerencias.',
  erase: 'Tus datos se han borrado, pero el servidor no deja eliminar la cuenta desde la app. Pídelo en Ajustes → Fallos y sugerencias, con el tipo «Privacidad y datos».',
  relogin: 'Esa cuenta ya no es la de este móvil. Cierra la sesión en Perfil y vuelve a entrar.'
};
/* — manejadores (registros A / C / U) — */
/* abre el selector de fotos del móvil; lo elegido lo recoge C.photoFile (profile/home) */
A.profilePhotoPick = () => {
  const f = /** @type {HTMLInputElement | null} */ (document.getElementById('avf'));
  if (!f)
    return;
  /* vacío, para que la misma foto se pueda volver a elegir: el navegador solo avisa si el archivo cambia */
  f.value = '';
  f.click();
};
/* al tocar la foto: con ella puesta, se pregunta si cambiarla o quitarla; sin ella, se elige una (la primera vez, tras el
   consentimiento de siempre) */
A.profilePhoto = () => {
  if (safeImage(S.profile.img))
    dialog('Foto de perfil', 'Se guarda en tu cuenta y solo la ves tú.', [['Cancelar', 'doNothing', ''], ['Quitar', 'photoDeleteAsk', ''], ['Cambiar', 'profilePhotoPick', 'primary']]);
  else if (+S.profile.pc > 0)
    A.profilePhotoPick();
  else
    A.photoConsentAsk();
};
