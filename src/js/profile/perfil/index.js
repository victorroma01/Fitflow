/* ═══ profile/perfil ═══
   Versión de pruebas (pedido el 22-12-2026): Perfil, más simple. Todo cabe en una pantalla y cada cosa se abre con un toque, sin
   desplegables. Lo cuenta su README.md.
   - Arriba, junto al título, «Ajustes».
   - La ficha: la foto, el usuario y sus entrenos; y la edad, la altura y el peso, que llevan a Datos biométricos (biometricos.js),
     con las medidas dentro.
   - El plan no está: se ve y se cambia en Workout, y aquí se repetía (lo quitó el propietario al verlo).
   - Logros, Análisis mensual, Fallos y sugerencias y, para el admin, Administración. «Exportar datos (CSV)» pasa a Ajustes →
     Datos, junto a la copia de seguridad.
   Todo lo pinta profilePage, que va en lugar de profileTab (profile/home) por un parche (pruebas/parches/11-perfil.json). Los
   datos y sus acciones son los de siempre: nada de lo guardado cambia.
   Define: profileHooks, trendIcon, photoButton, trainedLine, bodyFigures, personCard, profileRow, analysisNote, profileRows  · acciones/registros: 2
*/
import { html, raw } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { A } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { dialog } from '../../core/ui.js';
import { APPV, dayKey, fmtDateShort, safeImage } from '../../core/util.js';
import { acctName, isAdmin } from '../../cloud/session.js';
import { ACHIEVEMENTS } from '../../extras/achievements.js';
import { reportsUnseen } from '../../system/report.js';
import { analysisFrom } from '../home.js';
import './biometricos.js';
import '../../i18n/en-perfil.js';
const profileHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* el icono del análisis mensual: una línea que sube, con sus ejes (hasta ahora llevaba el del código de barras) */
const trendIcon = html`
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
      stroke-linejoin="round">
    <path d="M4 4v14.5A1.5 1.5 0 0 0 5.5 20H20"></path>
    <path d="M8 14.5l3.6-4.2 3 2.4L19.5 7"></path>
    <path d="M15.8 7h3.7v3.7"></path>
  </svg>`;
/** La foto o, sin ella, la cámara. Lo que pasa al tocarla, en A.profilePhoto. */
const photoButton = () => {
  const img = safeImage(S.profile.img);
  return html`
    <button class="avatar pf-photo fs-0 p-0" data-a="profilePhoto" aria-label="Foto de perfil">
      ${img ? html`<img src="${img}" alt="" class="w-full h-full of-cover d-block">` : icon('camera', 30)}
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
  return [['age', 'años'], ['h', 'cm'], ['w', 'kg']].map(([k, unit]) => [+bio[k] > 0 ? bio[k] : '', unit]);
};
const personCard = () => {
  const figures = bodyFigures();
  const empty = figures.some(f => f[0] === '');
  return html`
    <div class="card pf-card">
      <div class="pf-who">
        ${photoButton()}
        <div class="pf-name">
          <b>${acctName()}</b>
          <small>${trainedLine()}</small>
          ${isAdmin() ? html`<small class="pf-role">Administrador</small>` : ''}
        </div>
      </div>
      <button class="pf-body" data-a="openBody">
        <span class="pf-figures">${figures.map(f => html`<span><b>${f[0] === '' ? '—' : f[0]}</b><small>${f[1]}</small></span>`)}</span>
        <span class="pf-open${empty ? ' pf-todo' : ''}">
          <span>${empty ? 'Completa tus datos biométricos' : 'Datos biométricos y medidas'}</span>
          ${icon('chr', 18)}
        </span>
      </button>
    </div>`;
};
/** Una fila: su icono, su nombre, una cifra a la derecha o un aviso debajo (si los hay) y a dónde lleva.
    @param {any} ic @param {string} label @param {{ value?: any, note?: any, news?: boolean }} o @param {string} action */
const profileRow = (ic, label, o, action) => html`
  <button class="setting-row" data-a="${action}">
    <span class="setting-icon">${ic}</span>
    <span class="setting-label pf-label">${label}${o.note ? html`<small class="${o.news ? 'pf-news' : ''}">${o.note}</small>` : ''}</span>
    ${o.value ? html`<span class="setting-value">${o.value}</span>` : ''}
    ${icon('chr', 18)}
  </button>`;
/** El análisis de cada mes: desde cuándo se puede ver, si aún no ha pasado el primero. */
const analysisNote = () => {
  const from = analysisFrom()[1];
  return !from ? 'Tras tu primer mes de uso' : from > dayKey(new Date()) ? say `Desde el ${fmtDateShort(from, { day: 'numeric', month: 'long' })}` : '';
};
const profileRows = () => {
  const won = S.achievements || {};
  const news = reportsUnseen();
  return html`
    <div class="card setting-group pf-rows">
      ${profileRow(icon('trf', 20), 'Logros', { value: say `${ACHIEVEMENTS.filter(x => won[x[0]]).length} de ${ACHIEVEMENTS.length}` }, 'openAchievements')}
      ${profileRow(trendIcon, 'Análisis mensual', { note: analysisNote() }, 'openAnalysis')}
      ${profileRow(icon('bug', 20), 'Fallos y sugerencias', { note: news ? say `${news}${news == 1 ? ' respuesta nueva' : ' respuestas nuevas'}` : '', news: true }, 'openMyReports')}
      ${isAdmin() ? profileRow(icon('adm', 20), 'Administración', {}, 'openAdmin') : ''}
    </div>`;
};
/** La pestaña Perfil (profile/home la pide aquí en lugar de la suya). */
profileHooks.profilePage = () => html`
  <div class="page-head">
    <h1>Perfil</h1>
    <button class="pf-settings" data-a="openSettings">${icon('gear', 20)}<span>Ajustes</span></button>
  </div>
  ${personCard()}
  ${profileRows()}
  <div class="brand" aria-label="${say `StrataFit, versión ${APPV}`}">
    <span class="brand-word">STRATAFIT</span>
    <span class="brand-version">V${raw(APPV)}</span>
  </div>`;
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
